import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { CustomerCheckoutError, createCustomerOrder, prepareCustomerCheckout, sendCustomerOrderEmail } from "@/lib/customerCheckout";
import { checkRateLimit, getClientIdentifier } from "@/lib/rateLimit";

export async function GET() {
  const session = await getCustomerSession();
  if (!session) return jsonError("Unauthorized", 401);
  try {
    const orders = await prisma.order.findMany({
      where: { userId: session.id },
      include: { items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json(orders);
  } catch (error) {
    logServerError("api.user.orders.GET", error);
    return jsonError("Unable to load orders.", 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Please login before placing an order.", 401);
  try {
    const requestLimit = checkRateLimit({
      key: `checkout-request:v2:${getClientIdentifier(req)}:${session.id}`,
      limit: 30,
      windowMs: 15 * 60 * 1000,
    });
    if (!requestLimit.allowed) return jsonError("Too many checkout requests. Please try again shortly.", 429);
    const body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) return jsonError("Invalid checkout information.", 400);
    if (body.paymentMethod !== "cod") return jsonError("Choose a supported payment method.", 400);
    const checkout = await prepareCustomerCheckout(session.id, body);
    const orderLimit = checkRateLimit({
      key: `checkout-order:v2:${getClientIdentifier(req)}:${session.id}`,
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!orderLimit.allowed) return jsonError("Order limit reached. Please try again later.", 429);

    const order = await createCustomerOrder(checkout, body.paymentMethod);
    await sendCustomerOrderEmail(order);
    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error) {
    logServerError("api.user.orders.POST", error);
    if (error instanceof CustomerCheckoutError) {
      return jsonError(error.message, error.status);
    }
    return jsonError("Unable to place order. Please review your details and try again.", 500);
  }
}
