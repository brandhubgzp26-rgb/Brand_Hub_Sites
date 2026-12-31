import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: "desc" } });
    return NextResponse.json(coupons);
  } catch (error) {
    logServerError("api.admin.coupons.GET", error);
    return jsonError("Unable to load coupons.", 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  try {
    let input: unknown;
    try {
      input = await req.json();
    } catch {
      return jsonError("Invalid coupon information.", 400);
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) return jsonError("Invalid coupon information.", 400);
    const body = input as Record<string, unknown>;
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const discountType = body.discountType;
    const discountValue = Number(body.discountValue);
    const validCode = /^[A-Z0-9_-]{3,30}$/.test(code);
    const validType = discountType === "percentage" || discountType === "fixed";
    const validValue = Number.isFinite(discountValue) && discountValue > 0
      && (discountType !== "percentage" || discountValue <= 100)
      && discountValue <= 1000000000;

    if (!validCode || !validType || !validValue) {
      return jsonError("Enter a valid code and discount amount. Percentage discounts must be 100% or less.", 400);
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        discountType,
        discountValue: discountValue.toFixed(2),
        isActive: body.isActive !== false,
      },
    });
    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    logServerError("api.admin.coupons.POST", error);
    const isUniqueError = typeof error === "object" && error !== null && "code" in error && (error as { code: string }).code === "P2002";
    return jsonError(isUniqueError ? "A coupon with this code already exists." : "Unable to create coupon.", isUniqueError ? 409 : 500);
  }
}
