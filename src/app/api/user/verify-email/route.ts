import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashOtp } from "@/lib/customerOtp";
import { jsonError, logServerError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const otp = String(body.otp || "").trim();
    if (!email || !/^[0-9]{6}$/.test(otp)) return jsonError("Email and 6-digit OTP are required.", 400);

    const record = await prisma.emailOtp.findFirst({
      where: { email, purpose: "verification", usedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
      include: { user: true },
    });
    if (!record) return jsonError("OTP is invalid or expired.", 400);
    if (record.attempts >= 5) return jsonError("Too many incorrect attempts. Resend a new OTP.", 429);
    if (record.otpHash !== hashOtp(otp)) {
      await prisma.emailOtp.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } });
      return jsonError("Incorrect OTP.", 400);
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId as string }, data: { emailVerified: true } }),
      prisma.emailOtp.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    ]);
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.user.verify-email", error);
    return jsonError("Unable to verify email.", 500);
  }
}
