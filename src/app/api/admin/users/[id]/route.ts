import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET(_req: NextRequest, ctx: RouteContext<"/api/admin/users/[id]">) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const { id } = await ctx.params;
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, phone: true, company: true, address: true, city: true,
        state: true, pincode: true, emailVerified: true, isActive: true, createdAt: true, updatedAt: true,
        orders: {
          include: { items: true, statusHistory: { orderBy: { createdAt: "asc" } } },
          orderBy: { createdAt: "desc" },
        },
        inquiries: { include: { product: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
      },
    });
    if (!user) return jsonError("Customer not found.", 404);
    return NextResponse.json(user);
  } catch (error) {
    logServerError("api.admin.users.detail", error);
    return jsonError("Unable to load customer details.", 500);
  }
}
