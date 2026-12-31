import { getCustomerSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { CustomerCheckoutError, previewCustomerCoupon } from "@/lib/customerCheckout";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return jsonError("Please login to use coupons.", 401);

  try {
    const available = await prisma.coupon.count({ where: { isActive: true } });
    return NextResponse.json({ available: available > 0 });
  } catch (error) {
    logServerError("api.user.coupons.GET", error);
    return jsonError("Unable to check coupon availability.", 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Please login to apply a coupon.", 401);

  const limit = checkRateLimit({
    key: `coupon-preview:${getClientIdentifier(req)}:${session.id}`,
    limit: 12,
    windowMs: 15 * 60 * 1000,
  });
  if (!limit.allowed) return jsonError("Too many coupon attempts. Please try again later.", 429);

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid coupon information.", 400);
    }

    const quote = await previewCustomerCoupon(body);
    return NextResponse.json({
      coupon: {
        code: quote.coupon.code,
        discountType: quote.coupon.discountType,
        discountValue: quote.coupon.discountValue,
        discountAmountPaise: quote.coupon.discountAmountPaise,
      },
      subtotalPaise: quote.subtotalPaise,
      totalPaise: quote.totalPaise,
    });
  } catch (error) {
    if (error instanceof CustomerCheckoutError) return jsonError(error.message, error.status);
    logServerError("api.user.coupons.POST", error);
    return jsonError("Unable to apply this coupon. Please try again.", 500);
  }
}
