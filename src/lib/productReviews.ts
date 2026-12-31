import { logServerError } from "@/lib/api";
import { prisma } from "@/lib/db";

export type PublicProductReview = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  reviewerName: string;
  createdAt: string;
};

export type HomepageProductReview = PublicProductReview & {
  productName: string;
};

export type ReviewablePurchase = {
  orderItemId: string;
  orderNumber: string;
};

function publicReviewerName(name: string) {
  const [firstName, ...remainingNames] = name.trim().split(/\s+/);
  if (!firstName) return "Verified customer";
  return remainingNames.length ? `${firstName} ${remainingNames[remainingNames.length - 1][0]}.` : firstName;
}

export async function getHomepageProductReviews() {
  try {
    const [reviews, ratingSummary, satisfiedReviewCount] = await Promise.all([
      prisma.productReview.findMany({
        where: { product: { isActive: true } },
        take: 12,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          createdAt: true,
          user: { select: { name: true } },
          product: { select: { name: true } },
        },
      }),
      prisma.productReview.aggregate({
        where: { product: { isActive: true } },
        _count: { _all: true },
        _sum: { rating: true },
      }),
      prisma.productReview.count({
        where: { product: { isActive: true }, rating: { gte: 4 } },
      }),
    ]);

    return {
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        reviewerName: publicReviewerName(review.user.name),
        createdAt: review.createdAt.toISOString(),
        productName: review.product.name,
      })),
      reviewCount: ratingSummary._count._all,
      ratingSum: ratingSummary._sum.rating ?? 0,
      satisfiedReviewCount,
      error: false,
    };
  } catch (error) {
    logServerError("productReviews.homepage", error);
    return { reviews: [] as HomepageProductReview[], reviewCount: 0, ratingSum: 0, satisfiedReviewCount: 0, error: true };
  }
}

export async function getProductReviewPageData(productId: string | undefined, userId?: string) {
  if (!productId) {
    return { reviews: [] as PublicProductReview[], reviewablePurchase: null, alreadyReviewed: false, error: false };
  }

  try {
    const [reviews, existingReview, purchase] = await Promise.all([
      prisma.productReview.findMany({
        where: { productId },
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          createdAt: true,
          user: { select: { name: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      userId ? prisma.productReview.findUnique({ where: { userId_productId: { userId, productId } }, select: { id: true } }) : null,
      userId
        ? prisma.orderItem.findFirst({
            where: { productId, review: null, order: { userId, status: "delivered" } },
            select: { id: true, order: { select: { orderNumber: true } } },
            orderBy: { order: { createdAt: "desc" } },
          })
        : null,
    ]);

    return {
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        reviewerName: publicReviewerName(review.user.name),
        createdAt: review.createdAt.toISOString(),
      })),
      reviewablePurchase: !existingReview && purchase
        ? { orderItemId: purchase.id, orderNumber: purchase.order.orderNumber }
        : null,
      alreadyReviewed: Boolean(existingReview),
      error: false,
    };
  } catch (error) {
    logServerError("productReviews.pageData", error, { productId });
    return { reviews: [] as PublicProductReview[], reviewablePurchase: null, alreadyReviewed: false, error: true };
  }
}
