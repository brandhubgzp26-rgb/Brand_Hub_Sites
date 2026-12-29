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
    if (!email) return jsonError("Email is required.", 400);
    const limit = checkRateLimit({ key: `forgot-password:ip:${getClientIdentifier(req)}:${email}`, limit: 3, windowMs: 15 * 60 * 1000 });
    if (!limit.allowed) return jsonError("Please wait before requesting another OTP.", 429);

    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      await prisma.emailOtp.deleteMany({ where: { email, purpose: "password-reset", usedAt: null } });
      const otp = createOtp();
      await prisma.emailOtp.create({
        data: { userId: user.id, email, otpHash: hashOtp(otp), purpose: "password-reset", expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
      });
      const delivery = await sendCustomerOtp(email, user.name, otp, "password-reset");
      if (!delivery.ok) logServerError("api.user.forgot-password.email", new Error(delivery.error || "OTP email failed"));
    }
    return NextResponse.json({ success: true, message: "If an account exists, an OTP has been sent." });
  } catch (error) {
    logServerError("api.user.forgot-password", error);
    return jsonError("Unable to process request.", 500);
  }
}
