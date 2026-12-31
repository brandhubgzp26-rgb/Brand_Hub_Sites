"use client";

import OrderProgress from "@/components/OrderProgress";
import { canCustomerCancelOrder, CUSTOMER_CANCELLATION_REASONS } from "@/lib/orders";
import { ArrowLeft, MapPin, PackageCheck, Star } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  subtotal: string;
  shippingCharge: string;
  couponCode: string;
  discountAmount: string;
  totalAmount: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  items: Array<{ id: string; productName: string; productImage: string; size: string; unitLabel: string; unitPrice: string; quantity: number; lineTotal: string; product: { slug: string; category: { slug: string } } | null }>;
  statusHistory: Array<{ status: string; note: string; createdAt: string }>;
};

export default function CustomerOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const router = useRouter();
  const [order, setOrder] = useState<Order | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false); const [cancelling, setCancelling] = useState(false); const [cancelError, setCancelError] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/user/orders/${id}`).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { router.replace("/login"); return; }
      if (!response.ok) { setError(data.error || "Unable to load order."); return; }
      if (!cancelled) setOrder(data);
    }).catch(() => { if (!cancelled) setError("Unable to load order."); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, router]);

  const cancelOrder = async () => {
    if (!order) return;
    if (!cancelReason || (cancelReason === "Other Reason" && !cancelNote.trim())) {
      setCancelError("Choose a reason and enter details for Other Reason.");
      return;
    }
    setCancelling(true);
    setCancelError("");
    try {
      const response = await fetch(`/api/user/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", cancellationReason: cancelReason, cancellationNote: cancelNote }),
      });
      const data = await response.json();
      if (!response.ok) {
        setCancelError(data.error || "Unable to cancel order.");
        return;
      }
      setOrder(data);
      setCancelConfirmOpen(false);
      setCancelReason("");
      setCancelNote("");
    } catch {
      setCancelError("Unable to cancel order. Please try again.");
    } finally {
      setCancelling(false);
    }
  };

  return <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:py-12"><div className="mx-auto max-w-5xl">
    <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-primary"><ArrowLeft size={17} />Back to dashboard</Link>
    {loading ? <div className="mt-6 h-80 animate-pulse rounded-2xl bg-slate-200" /> : error ? <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div> : order ? <>
      <section className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-primary to-primary-dark p-6 text-white shadow-lg"><div><p className="text-xs font-bold uppercase tracking-wider text-blue-100">Order tracking</p><h1 className="mt-1 text-2xl font-bold">{order.orderNumber}</h1><p className="mt-2 text-sm text-blue-100">Placed {new Date(order.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>{canCustomerCancelOrder(order.status) && <button type="button" onClick={() => { setCancelError(""); setCancelReason(""); setCancelNote(""); setCancelConfirmOpen(true); }} className="mt-4 rounded-lg border border-white/40 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10">Cancel order</button>}</div><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10"><PackageCheck size={25} /></span></section>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><h2 className="mb-6 text-lg font-bold">Delivery status</h2><OrderProgress status={order.status} history={order.statusHistory} /></section>
        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-bold">Order summary</h2>{order.items.map((item) => <div key={item.id} className="border-b border-slate-100 py-3 text-sm">
            <div className="flex items-center gap-3">
              {item.productImage ? <Image src={item.productImage} alt={item.productName} width={64} height={64} unoptimized className="h-16 w-16 shrink-0 rounded-xl border border-slate-100 bg-slate-50 object-cover" /> : <div className="h-16 w-16 shrink-0 rounded-xl bg-slate-100" />}
              <span className="min-w-0 flex-1 text-slate-700"><strong className="block truncate">{item.productName}</strong><span className="mt-1 block text-xs text-slate-500">{item.size ? `Size ${item.size} · ` : ""}{item.quantity} {item.unitLabel} × ₹{Number(item.unitPrice).toLocaleString("en-IN")}</span></span><b className="shrink-0">₹{Number(item.lineTotal).toLocaleString("en-IN")}</b>
            </div>
            {order.status === "delivered" && item.product && (
              <Link href={`/products/${item.product.category.slug}/${item.product.slug}#reviews`} className="ml-[76px] mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline">
                <Star size={14} />Rate &amp; review
              </Link>
            )}
          </div>)}<div className="space-y-2 border-t border-slate-100 pt-4 text-sm"><p className="flex justify-between text-slate-500"><span>Subtotal</span><span>₹{Number(order.subtotal).toLocaleString("en-IN")}</span></p><p className="flex justify-between text-slate-500"><span>Delivery charge</span><span>₹{Number(order.shippingCharge).toLocaleString("en-IN")}</span></p>{Number(order.discountAmount || 0) > 0 && <p className="flex justify-between font-semibold text-emerald-700"><span>Coupon ({order.couponCode})</span><span>−₹{Number(order.discountAmount).toLocaleString("en-IN")}</span></p>}<p className="flex justify-between pt-2 font-bold text-slate-900"><span>Total</span><span>₹{Number(order.totalAmount).toLocaleString("en-IN")}</span></p></div><p className="mt-3 text-xs capitalize text-slate-500">Payment: {order.paymentMethod === "razorpay" ? "Razorpay" : order.paymentMethod === "upi" ? "UPI transfer" : "Cash on delivery"} · {order.paymentStatus}</p>
            {order.paymentMethod === "upi" && order.status !== "cancelled" && process.env.NEXT_PUBLIC_UPI_ID && order.paymentStatus !== "paid" && <a href={`upi://pay?pa=${encodeURIComponent(process.env.NEXT_PUBLIC_UPI_ID)}&pn=Brand%20Hub&am=${encodeURIComponent(order.totalAmount)}&cu=INR&tn=${encodeURIComponent(order.orderNumber)}`} className="mt-4 block rounded-xl bg-primary px-4 py-3 text-center text-sm font-bold text-white">Pay with UPI app</a>}
            {order.paymentMethod === "upi" && order.status !== "cancelled" && order.paymentStatus !== "paid" && <p className="mt-2 text-xs leading-5 text-slate-500">Payment is marked complete after Brand Hub verifies the transfer.</p>}
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center gap-2"><MapPin size={17} className="text-primary" /><h2 className="font-bold">Delivery address</h2></div><p className="mt-3 text-sm font-semibold">{order.customerName}</p><p className="mt-1 text-sm leading-6 text-slate-600">{order.customerPhone}<br />{order.address}<br />{order.city}, {order.state} - {order.pincode}</p></section>
        </aside>
      </div>
    </> : null}
  </div>
  {cancelConfirmOpen && order && (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-4 py-6" role="presentation" onClick={() => { if (!cancelling) setCancelConfirmOpen(false); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="cancel-order-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
        <h2 id="cancel-order-title" className="text-lg font-bold text-slate-950">Cancel this order?</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">Tell us why you are cancelling. This action cannot be undone.</p>
        {(order.paymentMethod === "upi" || order.paymentMethod === "razorpay") && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">If you already paid, contact Brand Hub to arrange a refund. Cancelling does not issue an automatic refund.</p>}
        <label className="mt-4 block text-sm font-semibold text-slate-700">
          Cancellation reason <span className="text-red-600">*</span>
          <select required value={cancelReason} onChange={(event) => { setCancelReason(event.target.value); setCancelNote(""); setCancelError(""); }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10">
            <option value="">Select a reason</option>
            {CUSTOMER_CANCELLATION_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
          </select>
        </label>
        {cancelReason === "Other Reason" && <label className="mt-4 block text-sm font-semibold text-slate-700">
          Please tell us more <span className="text-red-600">*</span>
          <textarea required maxLength={400} rows={3} value={cancelNote} onChange={(event) => setCancelNote(event.target.value)} placeholder="Enter your cancellation reason" className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" />
        </label>}
        {cancelError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{cancelError}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" disabled={cancelling} onClick={() => setCancelConfirmOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 disabled:opacity-50">Keep order</button>
          <button type="button" disabled={cancelling || !cancelReason || (cancelReason === "Other Reason" && !cancelNote.trim())} onClick={() => void cancelOrder()} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{cancelling ? "Cancelling..." : "Confirm cancellation"}</button>
        </div>
      </section>
    </div>
  )}
  </main>;
}
