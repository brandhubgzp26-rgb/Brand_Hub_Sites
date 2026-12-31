import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "20", 10) || 20));
    const [items, total] = await prisma.$transaction([
      prisma.productReview.findMany({
        include: {
          product: {
            select: {
              id: true,
              slug: true,
              name: true,
              description: true,
              image: true,
              pricePerMeter: true,
              category: { select: { name: true, slug: true } },
            },
          },
          user: { select: { id: true, name: true, email: true, phone: true, createdAt: true } },
          orderItem: {
            select: {
              id: true,
              size: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
              order: { select: { id: true, orderNumber: true, status: true, createdAt: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.productReview.count(),
    ]);

    return NextResponse.json({
      items,
      pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    });
  } catch (error) {
    logServerError("api.admin.reviews.GET", error);
    return jsonError("Unable to load product reviews.", 500);
  }
}
