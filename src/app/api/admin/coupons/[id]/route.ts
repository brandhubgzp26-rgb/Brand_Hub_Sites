import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await params;
  try {
    let input: unknown;
    try {
      input = await req.json();
    } catch {
      return jsonError("Invalid coupon status.", 400);
    }
    if (!input || typeof input !== "object" || Array.isArray(input)) return jsonError("Invalid coupon status.", 400);
    const body = input as Record<string, unknown>;
    if (typeof body.isActive !== "boolean") return jsonError("Coupon status is required.", 400);
    const result = await prisma.coupon.updateMany({
      where: { id },
      data: { isActive: body.isActive },
    });
    if (result.count !== 1) return jsonError("Coupon not found.", 404);
    const coupon = await prisma.coupon.findUnique({ where: { id } });
    return NextResponse.json(coupon);
  } catch (error) {
    logServerError("api.admin.coupons.id.PATCH", error);
    return jsonError("Unable to update coupon status.", 500);
  }
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await params;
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

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { code, discountType, discountValue: discountValue.toFixed(2) },
    });
    return NextResponse.json(coupon);
  } catch (error) {
    logServerError("api.admin.coupons.id.PUT", error);
    const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
    if (code === "P2002") return jsonError("A coupon with this code already exists.", 409);
    if (code === "P2025") return jsonError("Coupon not found.", 404);
    return jsonError("Unable to update coupon.", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return jsonError("Unauthorized", 401);

  const { id } = await params;
  try {
    await prisma.coupon.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.admin.coupons.id.DELETE", error);
    const isNotFound = typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
    return jsonError(isNotFound ? "Coupon not found." : "Unable to delete coupon.", isNotFound ? 404 : 500);
  }
}
