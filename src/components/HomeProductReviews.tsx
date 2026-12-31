"use client";

import type { HomepageProductReview } from "@/lib/productReviews";
import { ChevronLeft, ChevronRight, Pause, Play, Star } from "lucide-react";
import { useEffect, useState } from "react";

function reviewDate(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function ReviewCard({ review }: { review: HomepageProductReview }) {
  return (
    <article className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              size={15}
              className={star <= review.rating ? "fill-amber-400 text-amber-400" : "text-slate-200"}
            />
          ))}
          <span className="ml-1 text-sm font-bold text-slate-700">{review.rating}.0</span>
        </div>
        <time dateTime={review.createdAt} className="shrink-0 text-xs text-slate-400">
          {reviewDate(review.createdAt)}
        </time>
      </div>

      <p className="mt-3 text-xs font-bold uppercase tracking-wide text-primary">
        Product: {review.productName}
      </p>
      {review.title && <h3 className="mt-1.5 text-sm font-bold text-slate-900">{review.title}</h3>}
      <p className="mt-1.5 line-clamp-4 whitespace-pre-wrap text-sm leading-5 text-slate-600">{review.comment}</p>

      <div className="mt-3 border-t border-slate-100 pt-3">
        <p className="text-sm font-bold text-slate-900">{review.reviewerName}</p>
        <p className="mt-1 text-xs font-medium text-emerald-700">Verified purchase</p>
      </div>
    </article>
  );
}

export default function HomeProductReviews({
  reviews,
  loadError,
}: {
  reviews: HomepageProductReview[];
  loadError: boolean;
}) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [paused, setPaused] = useState(false);
  const slides: HomepageProductReview[][] = [];
  for (let index = 0; index < reviews.length; index += 3) {
    slides.push(reviews.slice(index, index + 3));
  }

  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [paused, slides.length]);

  if (loadError) {
    return (
      <p role="alert" className="mx-auto max-w-3xl rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-center text-sm text-amber-800">
        Customer reviews are temporarily unavailable. Please try again later.
      </p>
    );
  }

  if (!reviews.length) {
    return (
      <p className="mx-auto max-w-3xl rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-600">
        No product reviews yet. Customer reviews will appear here after verified purchases.
      </p>
    );
  }

  const changeSlide = (direction: number) => {
    setActiveSlide((current) => (current + direction + slides.length) % slides.length);
  };

  return (
    <div>
      <div className="overflow-hidden" aria-roledescription="carousel" aria-label="Customer product reviews">
        <div
          className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${activeSlide * 100}%)` }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide[0].id}
              className={`grid w-full shrink-0 grid-cols-1 items-stretch gap-4 ${slide.length > 1 ? "sm:grid-cols-2 lg:grid-cols-3" : ""}`}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
              aria-hidden={activeSlide !== index}
            >
              {slide.map((review) => (
                <div key={review.id} className={slide.length === 1 ? "mx-auto w-full max-w-3xl" : ""}>
                  <ReviewCard review={review} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>

      {slides.length > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => changeSlide(-1)}
            aria-label="Previous reviews"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-primary hover:text-primary"
          >
            <ChevronLeft size={18} />
          </button>
          <div className="flex items-center gap-2" aria-label="Choose review slide">
            {slides.map((slide, index) => (
              <button
                key={slide[0].id}
                type="button"
                onClick={() => setActiveSlide(index)}
                aria-label={`Go to review slide ${index + 1}`}
                aria-current={activeSlide === index ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all ${activeSlide === index ? "w-7 bg-primary" : "w-2.5 bg-slate-300 hover:bg-slate-400"}`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPaused((current) => !current)}
            aria-label={paused ? "Resume automatic review slides" : "Pause automatic review slides"}
            aria-pressed={paused}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-primary hover:text-primary"
          >
            {paused ? <Play size={16} /> : <Pause size={16} />}
          </button>
          <button
            type="button"
            onClick={() => changeSlide(1)}
            aria-label="Next reviews"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 transition hover:border-primary hover:text-primary"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </div>
  );
}
