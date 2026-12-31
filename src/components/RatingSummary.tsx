import { Star } from "lucide-react";
import { overallRating } from "@/data/reviews";

export default function RatingSummary({
  reviewCount,
  ratingSum,
  satisfiedReviewCount,
}: {
  reviewCount?: number;
  ratingSum?: number;
  satisfiedReviewCount?: number;
}) {
  const totalReviews = overallRating.total + (reviewCount ?? 0);
  const average = (
    (overallRating.average * overallRating.total + (ratingSum ?? 0)) /
    totalReviews
  ).toFixed(1);
  const baselineSatisfiedCount = Math.round(
    (Number.parseFloat(overallRating.satisfaction) / 100) * overallRating.total,
  );
  const satisfaction = `${Math.round(
    ((baselineSatisfiedCount + (satisfiedReviewCount ?? 0)) / totalReviews) * 100,
  )}%`;

  return (
    <div className="mx-auto mb-6 max-w-5xl rounded-2xl border border-gray-100 bg-white px-5 py-4 shadow-sm sm:px-7">
      <div className="flex flex-col items-center gap-5 sm:flex-row sm:justify-between">
        <div className="text-center sm:min-w-36">
          <div className="mb-1 text-4xl font-bold text-primary">{average}</div>
          <div className="mb-1.5 flex items-center justify-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} size={17} className={star <= Math.round(Number(average)) ? "fill-accent text-accent" : "text-gray-300"} />
            ))}
          </div>
          <div className="text-sm text-gray-500">{totalReviews} Reviews</div>
        </div>
        <div className="grid w-full flex-1 grid-cols-3 gap-3 sm:gap-6">
          <div className="text-center"><div className="text-xl font-bold text-green sm:text-2xl">{overallRating.quality}</div><div className="text-xs text-gray-500">Quality</div></div>
          <div className="text-center"><div className="text-xl font-bold text-green sm:text-2xl">{overallRating.delivery}</div><div className="text-xs text-gray-500">Delivery</div></div>
          <div className="text-center"><div className="text-xl font-bold text-accent sm:text-2xl">{satisfaction}</div><div className="text-xs text-gray-500">Satisfaction</div></div>
        </div>
      </div>
    </div>
  );
}