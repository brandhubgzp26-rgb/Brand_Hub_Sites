import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyPassword, signCustomerToken } from "@/lib/auth";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { jsonError, logServerError } from "@/lib/api";

export async function POST(req: NextRequest) {
  try {
    const ipLimit = checkRateLimit({ key: `user-login:ip:${getClientIdentifier(req)}`, limit: 10, windowMs: 15 * 60 * 1000 });
    if (!ipLimit.allowed) return jsonError("Too many login attempts.", 429, { "Retry-After": String(ipLimit.retryAfter) });
    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (!email || !password) return jsonError("Email and password are required.", 400);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.password)) || !user.isActive) {
      return jsonError("Invalid email or password.", 401);
    }
    if (!user.emailVerified) {
      return NextResponse.json({ error: "Please verify your email first.", code: "EMAIL_NOT_VERIFIED", email }, { status: 403 });
    }

    const token = signCustomerToken({ id: user.id, email: user.email });
    const response = NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, emailVerified: user.emailVerified },
    });
    response.cookies.set("customer_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });
    return response;
  } catch (error) {
    logServerError("api.user.login", error);
    return jsonError("Unable to login.", 500);
  }
}
