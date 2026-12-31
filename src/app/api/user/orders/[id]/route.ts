import { NextRequest, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { jsonError, logServerError } from "@/lib/api";
import {
  CUSTOMER_CANCELLABLE_ORDER_STATUSES,
  canCustomerCancelOrder,
  isCustomerCancellationReason,
} from "@/lib/orders";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/user/orders/[id]">) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Unauthorized", 401);
  try {
    const { id } = await ctx.params;
    const order = await prisma.order.findFirst({
      where: { id, userId: session.id },
      include: {
        items: { include: { product: { select: { slug: true, category: { select: { slug: true } } } } } },
        statusHistory: { orderBy: { createdAt: "asc" } },
      },
    });
    if (!order) return jsonError("Order not found.", 404);
    return NextResponse.json(order);
  } catch (error) {
    logServerError("api.user.orders.detail", error);
    return jsonError("Unable to load order.", 500);
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/user/orders/[id]">) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Unauthorized", 401);
  try {
    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return jsonError("Invalid cancellation request.", 400);
    }
    if (!payload || typeof payload !== "object" || Array.isArray(payload) || !("status" in payload) || payload.status !== "cancelled") {
      return jsonError("Only order cancellation is supported.", 400);
    }
    if (!("cancellationReason" in payload) || !isCustomerCancellationReason(payload.cancellationReason)) {
      return jsonError("Choose a valid cancellation reason.", 400);
    }
    const rawCancellationNote = "cancellationNote" in payload ? payload.cancellationNote : "";
    const cancellationNote = payload.cancellationReason === "Other Reason" && typeof rawCancellationNote === "string"
      ? rawCancellationNote.trim().slice(0, 400)
      : "";
    if (payload.cancellationReason === "Other Reason" && !cancellationNote) {
      return jsonError("Please enter your reason for choosing Other Reason.", 400);
    }
    const historyNote = `Cancelled by customer - ${payload.cancellationReason}${cancellationNote ? `: ${cancellationNote}` : ""}`;

    const { id } = await ctx.params;
    const current = await prisma.order.findFirst({
      where: { id, userId: session.id },
      select: { status: true },
    });
    if (!current) return jsonError("Order not found.", 404);
    if (!canCustomerCancelOrder(current.status)) {
      return jsonError("Orders can only be cancelled before processing starts.", 409);
    }

    const cancelledOrder = await prisma.$transaction(async (transaction) => {
      const result = await transaction.order.updateMany({
        where: { id, userId: session.id, status: { in: [...CUSTOMER_CANCELLABLE_ORDER_STATUSES] } },
        data: { status: "cancelled" },
      });
      if (result.count !== 1) return null;

      await transaction.orderStatusEvent.create({
        data: { orderId: id, status: "cancelled", note: historyNote.slice(0, 500) },
      });
      return transaction.order.findFirst({
        where: { id, userId: session.id },
        include: {
          items: {
            include: {
              product: { select: { slug: true, category: { select: { slug: true } } } },
            },
          },
          statusHistory: { orderBy: { createdAt: "asc" } },
        },
      });
    });
    if (!cancelledOrder) return jsonError("Order status changed. Refresh and try again.", 409);
    return NextResponse.json(cancelledOrder);
  } catch (error) {
    logServerError("api.user.orders.cancel", error);
    return jsonError("Unable to cancel order. Please try again.", 500);
  }
}
