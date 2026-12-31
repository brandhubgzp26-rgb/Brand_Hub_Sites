import { jsonError, logServerError } from "@/lib/api";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Prisma } from "@/generated/prisma/client";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const session = await getCustomerSession();
  if (!session) return jsonError("Sign in to review a delivered purchase.", 401);

  try {
    let body: unknown;
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid review information.", 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return jsonError("Invalid review information.", 400);
    }
    const data = body as Record<string, unknown>;
    const productId = typeof data.productId === "string" ? data.productId : "";
    const orderItemId = typeof data.orderItemId === "string" ? data.orderItemId : "";
    const rating = data.rating;
    const title = typeof data.title === "string" ? data.title.trim() : "";
    const comment = typeof data.comment === "string" ? data.comment.trim() : "";

    if (!productId || !orderItemId || productId.length > 200 || orderItemId.length > 200) {
      return jsonError("Choose a valid delivered product to review.", 400);
    }
    if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      return jsonError("Select a rating from 1 to 5 stars.", 400);
    }
    if (title.length > 120 || comment.length < 10 || comment.length > 2000) {
      return jsonError("Add a review between 10 and 2,000 characters. The title must be 120 characters or less.", 400);
    }

    const purchase = await prisma.orderItem.findFirst({
      where: {
        id: orderItemId,
        productId,
        order: { userId: session.id, status: "delivered" },
      },
      select: { id: true },
    });
    if (!purchase) return jsonError("A delivered purchase of this product is required before reviewing it.", 403);

    const existingReview = await prisma.productReview.findUnique({
      where: { userId_productId: { userId: session.id, productId } },
      select: { id: true },
    });
    if (existingReview) return jsonError("You have already reviewed this product.", 409);

    const review = await prisma.productReview.create({
      data: { userId: session.id, productId, orderItemId, rating, title, comment },
      include: { user: { select: { name: true } } },
    });
    const nameParts = review.user.name.trim().split(/\s+/);
    const reviewerName = nameParts.length > 1
      ? `${nameParts[0]} ${nameParts[nameParts.length - 1][0]}.`
      : nameParts[0] || "Verified customer";

    return NextResponse.json({
      review: {
        id: review.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        reviewerName,
        createdAt: review.createdAt.toISOString(),
      },
    }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return jsonError("You have already reviewed this product.", 409);
    }
    logServerError("api.user.reviews.POST", error);
    return jsonError("Unable to submit your review right now.", 500);
  }
}
