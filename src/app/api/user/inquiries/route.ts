import { DATABASE_UNAVAILABLE_MESSAGE, isDatabaseUnavailableError, jsonError, logServerError } from "@/lib/api";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Unauthorized", 401);

  try {
    const { searchParams } = new URL(req.url);
    const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(searchParams.get("pageSize") || "10", 10) || 10));
    const isRead = searchParams.get("isRead");
    const fetchAll = searchParams.get("all") === "true";
    const where: Prisma.InquiryWhereInput = {
      userId: session.id,
      ...(isRead === "true" ? { isRead: true } : isRead === "false" ? { isRead: false } : {}),
    };

    const findManyArgs = {
      where,
      include: { product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" as const },
    };

    if (fetchAll) {
      const items = await prisma.inquiry.findMany(findManyArgs);
      return NextResponse.json({
        items,
        pagination: { page: 1, pageSize: items.length, total: items.length, totalPages: 1 },
      });
    }

    const [items, total] = await prisma.$transaction([
      prisma.inquiry.findMany({
        ...findManyArgs,
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.inquiry.count({ where }),
    ]);

    return NextResponse.json({
      items,
      pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
    });
  } catch (error) {
    logServerError("api.user.inquiries.GET", error);
    const status = isDatabaseUnavailableError(error) ? 503 : 500;
    return jsonError(status === 503 ? DATABASE_UNAVAILABLE_MESSAGE : "Unable to load inquiries.", status);
  }
}
