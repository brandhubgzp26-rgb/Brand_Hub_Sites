import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { isAdminCancellationReason, isOrderStatus, isValidNextOrderStatus } from "@/lib/orders";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]">) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const { id } = await ctx.params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: { user: { select: { id: true, name: true, email: true, phone: true } }, items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
    });
    if (!order) return jsonError("Order not found.", 404);
    return NextResponse.json(order);
  } catch (error) {
    logServerError("api.admin.orders.detail", error);
    return jsonError("Unable to load order.", 500);
  }
}

export async function PATCH(req: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]">) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const { id } = await ctx.params;
    const body = await req.json();
    const current = await prisma.order.findUnique({ where: { id }, select: { status: true, paymentStatus: true } });
    if (!current) return jsonError("Order not found.", 404);

    const updateData: { status?: string; paymentStatus?: string; adminNote?: string } = {};
    let cancellationHistoryNote: string | null = null;
    if (body.status !== undefined) {
      if (!isOrderStatus(body.status) || !isValidNextOrderStatus(current.status, body.status)) {
        return jsonError("Order status must move to the next step or be cancelled.", 400);
      }
      updateData.status = body.status;
      if (body.status === "cancelled") {
        if (!isAdminCancellationReason(body.cancellationReason)) return jsonError("Choose a valid cancellation reason.", 400);
        const cancellationNote = body.cancellationReason === "Other Reason" && typeof body.cancellationNote === "string"
          ? body.cancellationNote.trim().slice(0, 400)
          : "";
        if (body.cancellationReason === "Other Reason" && !cancellationNote) {
          return jsonError("Please enter your reason for choosing Other Reason.", 400);
        }
        cancellationHistoryNote = `Cancelled by admin - ${body.cancellationReason}${cancellationNote ? `: ${cancellationNote}` : ""}`.slice(0, 500);
      }
    }

    if (body.paymentStatus !== undefined) {
      if (!["pending", "paid", "failed", "refunded"].includes(body.paymentStatus)) return jsonError("Invalid payment status.", 400);
      if (current.paymentStatus === "refunded" && body.paymentStatus !== "refunded") return jsonError("Refunded payments cannot be changed.", 400);
      updateData.paymentStatus = body.paymentStatus;
    }
    if (body.adminNote !== undefined) updateData.adminNote = String(body.adminNote).trim().slice(0, 1000);
    if (!Object.keys(updateData).length) return jsonError("No valid order changes were provided.", 400);

    const result = await prisma.$transaction(async (tx) => {
      if (updateData.status) {
        const statusUpdate = await tx.order.updateMany({
          where: { id, status: current.status },
          data: updateData,
        });
        if (statusUpdate.count !== 1) return null;
        await tx.orderStatusEvent.create({
          data: {
            orderId: id,
            status: updateData.status,
            note: cancellationHistoryNote || String(body.note || "").trim().slice(0, 500),
          },
        });
        return tx.order.findUnique({
          where: { id },
          include: { user: { select: { id: true, name: true, email: true, phone: true } }, items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
        });
      }
      return tx.order.update({
        where: { id },
        data: updateData,
        include: { user: { select: { id: true, name: true, email: true, phone: true } }, items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
      });
    });
    if (!result) return jsonError("Order status changed. Refresh and try again.", 409);
    return NextResponse.json(result);
  } catch (error) {
    logServerError("api.admin.orders.PATCH", error);
    return jsonError("Unable to update order.", 500);
  }
}

export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/admin/orders/[id]">) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);

  try {
    const { id } = await ctx.params;
    const result = await prisma.order.deleteMany({
      where: { id, status: "cancelled" },
    });
    if (result.count === 1) return NextResponse.json({ success: true });

    const order = await prisma.order.findUnique({ where: { id }, select: { status: true } });
    if (!order) return jsonError("Order not found.", 404);
    return jsonError("Only cancelled orders can be deleted.", 409);
  } catch (error) {
    logServerError("api.admin.orders.DELETE", error);
    return jsonError("Unable to delete order.", 500);
  }
}
