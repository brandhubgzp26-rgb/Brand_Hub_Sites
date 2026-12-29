import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createOtp, hashOtp } from "@/lib/customerOtp";
import { sendCustomerOtp } from "@/lib/email";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { jsonError, logServerError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const purpose = body.purpose === "password-reset" ? "password-reset" : "verification";
    if (!email) return jsonError("Email is required.", 400);
    const limit = checkRateLimit({ key: `otp-resend:ip:${getClientIdentifier(req)}:${email}`, limit: 3, windowMs: 10 * 60 * 1000 });
    if (!limit.allowed) return jsonError("Please wait before requesting another OTP.", 429);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return jsonError("Account not found.", 404);
    if (purpose === "verification" && user.emailVerified) return NextResponse.json({ success: true, alreadyVerified: true });

    await prisma.emailOtp.deleteMany({ where: { email, purpose, usedAt: null } });
    const otp = createOtp();
    await prisma.emailOtp.create({
      data: { userId: user.id, email, otpHash: hashOtp(otp), purpose, expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    });
    const delivery = await sendCustomerOtp(email, user.name, otp, purpose);
    if (!delivery.ok) {
      logServerError("api.user.resend-otp.email", new Error(delivery.error || "OTP email failed"));
      return jsonError("OTP could not be sent. Please try again.", 503);
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.user.resend-otp", error);
    return jsonError("Unable to resend OTP.", 500);
  }
}
