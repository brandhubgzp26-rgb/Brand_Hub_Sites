import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession, signCustomerToken } from "@/lib/auth";
import { createOtp, hashOtp } from "@/lib/customerOtp";
import { sendCustomerOtp } from "@/lib/email";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

function isUniqueEmailError(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export async function POST(request: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);
    const limit = checkRateLimit({
      key: `user-email-change:${session.id}:${getClientIdentifier(request)}`,
      limit: 3,
      windowMs: 15 * 60 * 1000,
    });
    if (!limit.allowed) return jsonError("Too many email verification requests. Please try again later.", 429, { "Retry-After": String(limit.retryAfter) });

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Enter a valid email address.", 400);
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonError("Enter a valid email address.", 400);
    }
    const email = String((payload as Record<string, unknown>).email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Enter a valid email address.", 400);
    if (email === session.email.toLowerCase()) return jsonError("This is already your current email address.", 400);

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing && existing.id !== session.id) return jsonError("An account with this email already exists.", 409);

    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { name: true } });
    if (!user) return jsonError("Account not found.", 404);
    await prisma.emailOtp.deleteMany({ where: { userId: session.id, purpose: "email-change", usedAt: null } });

    const otp = createOtp();
    const record = await prisma.emailOtp.create({
      data: {
        userId: session.id,
        email,
        otpHash: hashOtp(otp),
        purpose: "email-change",
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
    const delivery = await sendCustomerOtp(email, user.name, otp, "email-change");
    if (!delivery.ok) {
      await prisma.emailOtp.delete({ where: { id: record.id } });
      logServerError("api.user.profile.email.send", new Error(delivery.error || "OTP email failed"));
      return jsonError("Verification code could not be sent. Please try again.", 503);
    }
    return NextResponse.json({ success: true, email });
  } catch (error) {
    logServerError("api.user.profile.email.POST", error);
    return jsonError(error instanceof Error && error.message === "Unauthorized" ? "Unauthorized" : "Unable to send verification code.", error instanceof Error && error.message === "Unauthorized" ? 401 : 500);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getCustomerSession();
    if (!session) return jsonError("Unauthorized", 401);

    let payload: unknown;
    try {
      payload = await request.json();
    } catch {
      return jsonError("Enter the email address and 6-digit verification code.", 400);
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return jsonError("Enter the email address and 6-digit verification code.", 400);
    }
    const body = payload as Record<string, unknown>;
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^\d{6}$/.test(otp)) {
      return jsonError("Enter the email address and 6-digit verification code.", 400);
    }

    const record = await prisma.emailOtp.findFirst({
      where: { userId: session.id, email, purpose: "email-change", usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    });
    if (!record) return jsonError("Verification code is invalid or expired.", 400);
    if (record.attempts >= 5) return jsonError("Too many incorrect attempts. Request a new code.", 429);
    if (record.otpHash !== hashOtp(otp)) {
      await prisma.emailOtp.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      return jsonError("Incorrect verification code.", 400);
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing && existing.id !== session.id) return jsonError("An account with this email already exists.", 409);

    const user = await prisma.$transaction(async (transaction) => {
      const claim = await transaction.emailOtp.updateMany({
        where: { id: record.id, usedAt: null, attempts: { lt: 5 }, expiresAt: { gt: new Date() } },
        data: { usedAt: new Date() },
      });
      if (claim.count !== 1) return null;
      return transaction.user.update({
        where: { id: session.id },
        data: { email, emailVerified: true },
        select: { id: true, name: true, email: true, phone: true },
      });
    });
    if (!user) return jsonError("Verification code is invalid or already used.", 409);

    const response = NextResponse.json({ success: true, user });
    response.cookies.set("customer_token", signCustomerToken({ id: user.id, email: user.email }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return response;
  } catch (error) {
    logServerError("api.user.profile.email.PATCH", error);
    if (isUniqueEmailError(error)) return jsonError("An account with this email already exists.", 409);
    return jsonError(error instanceof Error && error.message === "Unauthorized" ? "Unauthorized" : "Unable to update email.", error instanceof Error && error.message === "Unauthorized" ? 401 : 500);
  }
}
