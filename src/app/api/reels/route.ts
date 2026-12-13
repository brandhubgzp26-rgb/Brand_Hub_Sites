import { jsonError, logServerError } from "@/lib/api";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  try {
    const session = req.nextUrl.searchParams.get("admin") === "true" ? await getSession() : null;
    if (req.nextUrl.searchParams.get("admin") === "true" && !session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const reels = await prisma.reel.findMany({
      where: session ? undefined : { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json(reels);
  } catch (error) {
    logServerError("api.reels.GET", error);
    return jsonError("Unable to load reels.", 500);
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data = await req.json();
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const url = typeof data.url === "string" ? data.url.trim() : "";
    const platform = typeof data.platform === "string" ? data.platform : "";
    const category = typeof data.category === "string" ? data.category : "";
    const coverImage = typeof data.coverImage === "string" ? data.coverImage.trim() : "";

    if (!title || !url || !platform || !category) {
      return jsonError("Title, URL, platform and category are required.", 400);
    }
    if (!["Instagram", "YouTube Shorts"].includes(platform)) {
      return jsonError("Invalid platform.", 400);
    }

    const reel = await prisma.reel.create({
      data: {
        title: title.slice(0, 160),
        url,
        platform,
        category,
        coverImage,
        isFeatured: data.isFeatured === true,
        sortOrder: Number.isFinite(Number(data.sortOrder)) ? Number(data.sortOrder) : 0,
        isActive: data.isActive !== false,
      },
    });
    return NextResponse.json(reel, { status: 201 });
  } catch (error) {
    logServerError("api.reels.POST", error);
    return jsonError("Unable to create reel.", 500);
  }
}
