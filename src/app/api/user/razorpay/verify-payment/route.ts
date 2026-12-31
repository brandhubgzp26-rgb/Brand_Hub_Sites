import { createHmac, timingSafeEqual } from "node:crypto";
import { getCustomerSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import {
  createCustomerOrder,
  CustomerCheckoutError,
  getCheckoutFingerprint,
  prepareCustomerCheckout,
  sendCustomerOrderEmail,
} from "@/lib/customerCheckout";
import { getRazorpayClient, isRazorpayAuthenticationError, RazorpayConfigurationError } from "@/lib/razorpay";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Please login to verify this payment.", 401);

  const requestLimit = checkRateLimit({
    key: `razorpay-verify:${getClientIdentifier(req)}:${session.id}`,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!requestLimit.allowed) return jsonError("Too many payment verification attempts. Please try again later.", 429);

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("Payment verification details are incomplete.", 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("Payment verification details are incomplete.", 400);
    }
    const paymentBody = body as Record<string, unknown>;
    const orderId = typeof paymentBody.razorpay_order_id === "string" ? paymentBody.razorpay_order_id : "";
    const paymentId = typeof paymentBody.razorpay_payment_id === "string" ? paymentBody.razorpay_payment_id : "";
    const signature = typeof paymentBody.razorpay_signature === "string" ? paymentBody.razorpay_signature : "";
    const receipt = typeof paymentBody.receipt === "string" ? paymentBody.receipt : "";
    if (
      !/^order_[A-Za-z\d]+$/.test(orderId) ||
      !/^pay_[A-Za-z\d]+$/.test(paymentId) ||
      !receipt ||
      receipt.length > 40 ||
      !/^[a-f\d]{64}$/i.test(signature)
    ) {
      return jsonError("Payment verification details are incomplete.", 400);
    }

    const { client, keySecret } = getRazorpayClient();
    const expectedSignature = createHmac("sha256", keySecret).update(`${orderId}|${paymentId}`).digest();
    const submittedSignature = Buffer.from(signature, "hex");
    if (submittedSignature.length !== expectedSignature.length || !timingSafeEqual(submittedSignature, expectedSignature)) {
      return jsonError("Razorpay payment signature is invalid.", 400);
    }

    const [razorpayOrder, payment] = await Promise.all([
      client.orders.fetch(orderId),
      client.payments.fetch(paymentId),
    ]);
    const notes = razorpayOrder.notes || {};
    const rawCouponId = notes.coupon_id;
    const rawCouponCode = notes.coupon_code;
    const rawCouponDiscountPaise = notes.coupon_discount_paise;
    const hasCouponNote = [rawCouponId, rawCouponCode, rawCouponDiscountPaise].some((value) => value !== undefined && value !== "");
    let couponSnapshot: { id: string; code: string; discountAmountPaise: number } | undefined;
    if (hasCouponNote) {
      if (typeof rawCouponId !== "string" || typeof rawCouponCode !== "string" || typeof rawCouponDiscountPaise !== "string") {
        return jsonError("Payment details do not match this checkout.", 400);
      }
      const couponId = rawCouponId;
      const couponCode = rawCouponCode;
      const couponDiscountPaise = rawCouponDiscountPaise;
      if (!couponId || !couponCode || !/^\d+$/.test(couponDiscountPaise)) {
        return jsonError("Payment details do not match this checkout.", 400);
      }
      couponSnapshot = { id: couponId, code: couponCode, discountAmountPaise: Number(couponDiscountPaise) };
    }

    const checkout = await prepareCustomerCheckout(session.id, body, {
      allowInactiveCoupon: true,
      couponSnapshot,
    });
    if (checkout.totalPaise < 100) return jsonError("The payment amount must be at least ₹1.", 400);

    const fingerprint = getCheckoutFingerprint(checkout, keySecret);
    if (
      razorpayOrder.receipt !== receipt ||
      razorpayOrder.amount !== checkout.totalPaise ||
      razorpayOrder.amount_paid !== checkout.totalPaise ||
      razorpayOrder.currency !== "INR" ||
      razorpayOrder.status !== "paid" ||
      razorpayOrder.notes?.checkout_fingerprint !== fingerprint ||
      payment.order_id !== orderId ||
      payment.amount !== checkout.totalPaise ||
      payment.currency !== "INR" ||
      payment.status !== "captured"
    ) {
      return jsonError("Payment details do not match this checkout.", 400);
    }

    const existingOrder = await prisma.order.findUnique({
      where: { orderNumber: receipt },
      include: { items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
    });
    if (existingOrder) {
      if (existingOrder.userId !== session.id || existingOrder.paymentMethod !== "razorpay" || existingOrder.paymentStatus !== "paid") {
        return jsonError("This payment receipt has already been used.", 409);
      }
      return NextResponse.json({ success: true, order: existingOrder });
    }

    const order = await createCustomerOrder(checkout, "razorpay", "paid", receipt, true);
    await sendCustomerOrderEmail(order);
    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error) {
    if (error instanceof CustomerCheckoutError) return jsonError(error.message, error.status);
    if (error instanceof RazorpayConfigurationError) return jsonError(error.message, 503);
    if (isRazorpayAuthenticationError(error)) {
      logServerError("api.user.razorpay.verifyPayment", error);
      return jsonError("Razorpay authentication failed. Please contact support.", 401);
    }
    logServerError("api.user.razorpay.verifyPayment", error);
    return jsonError("Unable to verify payment. Please contact support if money was deducted.", 500);
  }
}
