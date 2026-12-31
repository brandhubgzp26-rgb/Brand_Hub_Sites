"use client";

import type { FormEvent } from "react";
import { useState } from "react";
import { CheckCircle, Star } from "lucide-react";
import type { PublicProductReview, ReviewablePurchase } from "@/lib/productReviews";
import Link from "next/link";

function StarRating({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} size={size} className={star <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />
      ))}
    </span>
  );
}

function formatReviewDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

export default function ProductReviews({
  productId,
  reviews: initialReviews,
  reviewablePurchase,
  alreadyReviewed: initiallyReviewed,
  isCustomerSignedIn,
  loadError,
}: {
  productId?: string;
  reviews: PublicProductReview[];
  reviewablePurchase: ReviewablePurchase | null;
  alreadyReviewed: boolean;
  isCustomerSignedIn: boolean;
  loadError: boolean;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const [purchase, setPurchase] = useState(reviewablePurchase);
  const [alreadyReviewed, setAlreadyReviewed] = useState(initiallyReviewed);
  const [rating, setRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  const reviewCount = reviews.length;
  const averageRating = reviewCount ? reviews.reduce((total, review) => total + review.rating, 0) / reviewCount : 0;
  const visibleReviews = showAllReviews ? reviews : reviews.slice(0, 3);

  const submitReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!productId || !purchase) return;
    setSubmitting(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const response = await fetch("/api/user/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          orderItemId: purchase.orderItemId,
          rating,
          title,
          comment,
        }),
      });
      const data = await response.json().catch(() => null) as { error?: unknown; review?: PublicProductReview } | null;
      if (!response.ok) {
        setErrorMessage(typeof data?.error === "string" ? data.error : "Unable to submit your review. Please try again.");
        return;
      }
      if (!data?.review) {
        setErrorMessage("Your review was submitted, but we couldn't refresh it. Please reload this page.");
        return;
      }

      const submittedReview = data.review;
      setReviews((current) => [submittedReview, ...current]);
      setPurchase(null);
      setAlreadyReviewed(true);
      setRating(0);
      setTitle("");
      setComment("");
      setFormOpen(false);
      setSuccessMessage("Thank you. Your verified review has been published.");
    } catch {
      setErrorMessage("Unable to submit your review. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section id="reviews" className="scroll-mt-24">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-accent">Verified customer feedback</p>
          <h2 className="mt-1 text-xl font-extrabold text-slate-900 sm:text-2xl">Ratings &amp; Reviews</h2>
        </div>
      </div>

      {loadError && (
        <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Reviews are temporarily unavailable. Please try again later.
        </p>
      )}

      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="text-3xl font-extrabold leading-none text-slate-900">{reviewCount ? averageRating.toFixed(1) : "—"}</div>
          <div>
            <StarRating rating={Math.round(averageRating)} size={16} />
            <p className="mt-1 text-xs text-slate-500">{reviewCount} verified {reviewCount === 1 ? "review" : "reviews"}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:justify-end">
          {purchase && !alreadyReviewed ? (
            <>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><CheckCircle size={14} /> Delivered purchase</span>
              <button type="button" onClick={() => setFormOpen((open) => !open)} className="rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-dark">
                {formOpen ? "Close form" : "Write a review"}
              </button>
            </>
          ) : alreadyReviewed ? (
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700"><CheckCircle size={16} /> You reviewed this product</span>
          ) : isCustomerSignedIn ? (
            <span className="text-xs text-slate-500">Reviews unlock after delivery</span>
          ) : (
            <span className="text-xs text-slate-500"><Link href="/login" className="font-bold text-primary hover:underline">Sign in</Link> to review </span>
          )}
        </div>
      </div>

      {successMessage && <p role="status" className="mt-3 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm font-medium text-emerald-800">{successMessage}</p>}

      {purchase && !alreadyReviewed && formOpen && (
        <form onSubmit={submitReview} className="mt-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Review your purchase</h3>
              <p className="mt-1 text-xs text-slate-500">Order {purchase.orderNumber} · Delivered</p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">
              <CheckCircle size={13} /> Verified
            </span>
          </div>

          <fieldset className="mt-3">
            <legend className="text-sm font-semibold text-slate-700">Your rating</legend>
            <div className="mt-1 flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setRating(value)}
                  aria-label={`Rate ${value} out of 5 stars`}
                  aria-pressed={rating === value}
                  className="rounded p-1 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <Star size={23} className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300"} />
                </button>
              ))}
              <span className="ml-2 text-xs text-slate-500">{rating ? `${rating} out of 5` : "Select stars"}</span>
            </div>
          </fieldset>

          <label className="mt-3 block text-sm font-semibold text-slate-700">
            Review title <span className="font-normal text-slate-400">(optional)</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
              placeholder="Sum up your experience"
            />
          </label>

          <label className="mt-3 block text-sm font-semibold text-slate-700">
            Your review
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              className="mt-1 w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
              placeholder="What did you like or think could be better?"
            />
            <span className="mt-1 block text-right text-[11px] font-normal text-slate-400">{comment.length}/2000</span>
          </label>

          {errorMessage && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">{errorMessage}</p>}
          <button
            type="submit"
            disabled={submitting || !rating || comment.trim().length < 10}
            className="mt-3 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            {submitting ? "Submitting review..." : "Submit review"}
          </button>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {visibleReviews.map((review) => (
          <article key={review.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <StarRating rating={review.rating} />
                {review.title && <h3 className="mt-1.5 text-sm font-bold text-slate-900">{review.title}</h3>}
              </div>
              <time dateTime={review.createdAt} className="text-xs text-slate-400">{formatReviewDate(review.createdAt)}</time>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{review.comment}</p>
            <p className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <CheckCircle size={14} className="text-emerald-600" /> {review.reviewerName} · Verified purchase
            </p>
          </article>
        ))}
        {!reviews.length && !loadError && (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-5 py-6 text-center">
            <p className="text-sm font-semibold text-slate-700">No reviews yet</p>
            <p className="mt-1 text-xs text-slate-500">Be the first verified buyer to share feedback.</p>
          </div>
        )}
        {reviewCount > 3 && (
          <button type="button" onClick={() => setShowAllReviews((show) => !show)} className="text-sm font-bold text-primary hover:underline">
            {showAllReviews ? "Show fewer reviews" : `Show all ${reviewCount} reviews`}
          </button>
        )}
      </div>
    </section>
  );
}
