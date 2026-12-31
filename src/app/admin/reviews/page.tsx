"use client";

import AdminShell from "@/components/admin/AdminShell";
import Pagination from "@/components/admin/Pagination";
import { ORDER_STATUS_LABELS } from "@/lib/orders";
import { CheckCircle, Star, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Review = {
  id: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
  product: {
    id: string;
    slug: string;
    name: string;
    description: string;
    image: string;
    pricePerMeter: string;
    category: { name: string; slug: string };
  };
  user: { id: string; name: string; email: string; phone: string; createdAt: string };
  orderItem: {
    id: string;
    size: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
    order: { id: string; orderNumber: string; status: string; createdAt: string };
  };
};

type PaginationState = { page: number; pageSize: number; total: number; totalPages: number };

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
}

function RatingStars({ rating }: { rating: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star key={value} size={15} className={value <= rating ? "fill-amber-400 text-amber-400" : "text-slate-200"} />
      ))}
    </span>
  );
}

export default function AdminReviewsPage() {
  const router = useRouter();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [selected, setSelected] = useState<Review | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/reviews?page=${page}&pageSize=20`).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      if (!response.ok) throw new Error(data.error || "Unable to load product reviews.");
      if (!cancelled) {
        setReviews(data.items);
        setPagination(data.pagination);
        setError("");
      }
    }).catch((loadError) => {
      if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Unable to load product reviews.");
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [page, router]);

  return (
    <AdminShell title="Product Reviews" description="Review verified customer feedback with the related product, buyer and delivered order details.">
      {error && <p role="alert" className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-slate-500">{pagination.total} verified product reviews</p>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700"><CheckCircle size={14} /> Delivered purchases</span>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse border border-slate-200 bg-white" />
      ) : reviews.length ? (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article key={review.id} className="border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RatingStars rating={review.rating} />
                    <span className="text-xs font-semibold text-slate-500">{formatDate(review.createdAt)}</span>
                  </div>
                  <h2 className="mt-2 font-bold text-slate-900">{review.title || "Product review"}</h2>
                  <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-600">{review.comment}</p>
                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                    <span><strong className="text-slate-700">Product:</strong> {review.product.name}</span>
                    <span><strong className="text-slate-700">Customer:</strong> {review.user.name}</span>
                    <span><strong className="text-slate-700">Order:</strong> {review.orderItem.order.orderNumber}</span>
                  </div>
                </div>
                <button type="button" onClick={() => setSelected(review)} className="shrink-0 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:border-primary hover:text-primary">
                  View full details
                </button>
              </div>
            </article>
          ))}
          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            pageSize={pagination.pageSize}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
          />
        </div>
      ) : (
        <div className="border border-dashed border-slate-300 bg-white px-5 py-16 text-center text-sm text-slate-500">
          No product reviews have been submitted yet.
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-3 py-5" role="presentation" onClick={() => setSelected(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="review-detail-title" className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Verified product review</p>
                <h2 id="review-detail-title" className="mt-1 text-xl font-bold text-slate-950">{selected.product.name}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close review details" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button>
            </header>
            <div className="grid gap-5 p-5 md:grid-cols-2">
              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Product details</h3>
                {selected.product.image && (
                  <div className="relative mb-3 h-28 overflow-hidden rounded-lg bg-slate-50">
                    <Image src={selected.product.image} alt={selected.product.name} fill unoptimized className="object-contain p-2" />
                  </div>
                )}
                <dl className="space-y-2 text-sm">
                  <div><dt className="inline font-semibold text-slate-700">Name: </dt><dd className="inline text-slate-600">{selected.product.name}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Category: </dt><dd className="inline text-slate-600">{selected.product.category.name}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Product ID: </dt><dd className="break-all text-slate-600">{selected.product.id}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Slug: </dt><dd className="break-all text-slate-600">{selected.product.slug}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Listed price: </dt><dd className="text-slate-600">{selected.product.pricePerMeter || "Not set"}</dd></div>
                  <p className="pt-1 leading-6 text-slate-600">{selected.product.description}</p>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Customer details</h3>
                <dl className="space-y-2 text-sm">
                  <div><dt className="inline font-semibold text-slate-700">Name: </dt><dd className="inline text-slate-600">{selected.user.name}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Email: </dt><dd className="break-all text-slate-600">{selected.user.email}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Phone: </dt><dd className="text-slate-600">{selected.user.phone}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Customer ID: </dt><dd className="break-all text-slate-600">{selected.user.id}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Account created: </dt><dd className="text-slate-600">{formatDate(selected.user.createdAt)}</dd></div>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Delivered order</h3>
                <dl className="space-y-2 text-sm">
                  <div><dt className="inline font-semibold text-slate-700">Order: </dt><dd className="inline text-primary">{selected.orderItem.order.orderNumber}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Status: </dt><dd className="capitalize text-emerald-700">{ORDER_STATUS_LABELS[selected.orderItem.order.status as keyof typeof ORDER_STATUS_LABELS] || selected.orderItem.order.status}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Size: </dt><dd className="text-slate-600">{selected.orderItem.size || "Not specified"}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Quantity: </dt><dd className="text-slate-600">{selected.orderItem.quantity}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Unit price: </dt><dd className="text-slate-600">₹{Number(selected.orderItem.unitPrice).toLocaleString("en-IN")}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Line total: </dt><dd className="text-slate-600">₹{Number(selected.orderItem.lineTotal).toLocaleString("en-IN")}</dd></div>
                  <div><dt className="inline font-semibold text-slate-700">Order placed: </dt><dd className="text-slate-600">{formatDate(selected.orderItem.order.createdAt)}</dd></div>
                </dl>
              </section>

              <section className="rounded-xl border border-amber-100 bg-amber-50/50 p-4">
                <h3 className="mb-3 text-sm font-bold uppercase tracking-wide text-slate-500">Customer review</h3>
                <RatingStars rating={selected.rating} />
                <p className="mt-2 font-bold text-slate-900">{selected.title || "No review title"}</p>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">{selected.comment}</p>
                <p className="mt-3 text-xs text-slate-500">Submitted {formatDate(selected.createdAt)}</p>
              </section>
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
