import { jsonError, logServerError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    const data = await req.json();
    const reel = await prisma.reel.update({
      where: { id },
      data: {
        title: typeof data.title === "string" ? data.title.trim().slice(0, 160) : undefined,
        url: typeof data.url === "string" ? data.url.trim() : undefined,
        platform: typeof data.platform === "string" ? data.platform : undefined,
        category: typeof data.category === "string" ? data.category : undefined,
        coverImage: typeof data.coverImage === "string" ? data.coverImage.trim() : undefined,
        isFeatured: typeof data.isFeatured === "boolean" ? data.isFeatured : undefined,
        sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : undefined,
        isActive: typeof data.isActive === "boolean" ? data.isActive : undefined,
      },
    });
    return NextResponse.json(reel);
  } catch (error) {
    logServerError("api.reels.id.PUT", error);
    return jsonError("Unable to update reel.", 500);
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;

  try {
    await prisma.reel.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    logServerError("api.reels.id.DELETE", error);
    return jsonError("Unable to delete reel.", 500);
  }
}
