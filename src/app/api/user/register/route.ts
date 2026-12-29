import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { createOtp, hashOtp } from "@/lib/customerOtp";
import { sendCustomerOtp } from "@/lib/email";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { jsonError, logServerError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const ipLimit = checkRateLimit({
      key: `user-register:ip:${getClientIdentifier(req)}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!ipLimit.allowed) return jsonError("Too many registration attempts.", 429, { "Retry-After": String(ipLimit.retryAfter) });

    const body = await req.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").replace(/\D/g, "").slice(-10);
    const password = String(body.password || "");
    const company = String(body.company || "").trim();

    if (!name || !email || !phone || !password) {
      return jsonError("Name, email, mobile number and password are required.", 400);
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonError("Invalid email address.", 400);
    if (!/^[0-9]{10}$/.test(phone)) return jsonError("Enter a valid 10-digit mobile number.", 400);
    if (password.length < 8) return jsonError("Password must be at least 8 characters.", 400);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return jsonError("An account with this email already exists.", 409);

    const hashedPassword = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name: name.slice(0, 100), email, phone, password: hashedPassword, company: company.slice(0, 200) },
    });

    await prisma.emailOtp.deleteMany({ where: { email, purpose: "verification", usedAt: null } });
    const otp = createOtp();
    await prisma.emailOtp.create({
      data: { userId: user.id, email, otpHash: hashOtp(otp), purpose: "verification", expiresAt: new Date(Date.now() + 10 * 60 * 1000) },
    });

    const delivery = await sendCustomerOtp(email, name, otp, "verification");
    if (!delivery.ok) logServerError("api.user.register.email", new Error(delivery.error || "OTP email failed"));

    return NextResponse.json({
      success: true,
      email,
      warning: delivery.ok ? undefined : "Account created, but the verification email could not be sent. Use resend OTP.",
    }, { status: 201 });
  } catch (error) {
    logServerError("api.user.register", error);
    return jsonError("Unable to create account. Please try again.", 500);
  }
}
