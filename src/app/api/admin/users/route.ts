import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { jsonError, logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";

export async function GET(req: NextRequest) {
  if (!(await getSession())) return jsonError("Unauthorized", 401);
  try {
    const params = req.nextUrl.searchParams;
    const page = Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(params.get("pageSize") || "20", 10) || 20));
    const query = (params.get("q") || "").trim();
    const where = query ? {
      OR: [
        { name: { contains: query, mode: "insensitive" as const } },
        { email: { contains: query, mode: "insensitive" as const } },
        { phone: { contains: query } },
      ],
    } : {};
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: {
          id: true, name: true, email: true, phone: true, company: true, city: true, state: true,
          emailVerified: true, isActive: true, createdAt: true, _count: { select: { orders: true, inquiries: true } },
        },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.user.count({ where }),
    ]);
    return NextResponse.json({ items: users, pagination: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) } });
  } catch (error) {
    logServerError("api.admin.users.GET", error);
    return jsonError("Unable to load customers.", 500);
  }
}
