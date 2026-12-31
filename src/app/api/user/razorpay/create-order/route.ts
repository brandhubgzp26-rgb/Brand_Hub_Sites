import { getCustomerSession } from "@/lib/auth";
import { CustomerCheckoutError, getCheckoutFingerprint, prepareCustomerCheckout } from "@/lib/customerCheckout";
import { jsonError, logServerError } from "@/lib/api";
import { getRazorpayClient, isRazorpayAuthenticationError, RazorpayConfigurationError } from "@/lib/razorpay";
import { makeOrderNumber } from "@/lib/orders";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Please login before paying.", 401);

  const requestLimit = checkRateLimit({
    key: `razorpay-create:${getClientIdentifier(req)}:${session.id}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!requestLimit.allowed) return jsonError("Too many payment attempts. Please try again later.", 429);

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid checkout information.", 400);
    }
    const checkout = await prepareCustomerCheckout(session.id, body);
    if (checkout.totalPaise < 100) return jsonError("The payment amount must be at least ₹1.", 400);

    const { client, keyId, keySecret } = getRazorpayClient();
    const receipt = makeOrderNumber();
    const razorpayOrder = await client.orders.create({
      amount: checkout.totalPaise,
      currency: "INR",
      receipt,
      notes: {
        checkout_fingerprint: getCheckoutFingerprint(checkout, keySecret),
        coupon_id: checkout.coupon?.id || "",
        coupon_code: checkout.coupon?.code || "",
        coupon_discount_paise: checkout.coupon ? String(checkout.coupon.discountAmountPaise) : "",
      },
    });

    return NextResponse.json({
      order_id: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      receipt,
      key_id: keyId,
    });
  } catch (error) {
    if (error instanceof CustomerCheckoutError) return jsonError(error.message, error.status);
    if (error instanceof RazorpayConfigurationError) return jsonError(error.message, 503);
    if (isRazorpayAuthenticationError(error)) {
      logServerError("api.user.razorpay.createOrder", error);
      return jsonError("Razorpay authentication failed. Please contact support.", 401);
    }
    logServerError("api.user.razorpay.createOrder", error);
    return jsonError("Unable to start Razorpay checkout. Please try again.", 500);
  }
}
