"use client";

import AdminShell from "@/components/admin/AdminShell";
import Pagination from "@/components/admin/Pagination";
import OrderProgress from "@/components/OrderProgress";
import { ADMIN_CANCELLATION_REASONS, ORDER_STATUS_LABELS, ORDER_STEPS } from "@/lib/orders";
import { parseProductSizes } from "@/lib/productSizes";
import { ArrowRight, Plus, Search, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type CustomerOption = { id: string; name: string; email: string; phone: string; address: string; city: string; state: string; pincode: string };
type ProductOption = { id: string; name: string; pricePerMeter: string; image: string; sizes: string };
type Order = {
  id: string; orderNumber: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: string; createdAt: string;
  subtotal?: string; shippingCharge?: string; couponCode?: string; discountAmount?: string;
  customerName: string; customerEmail: string; customerPhone: string; address: string; city: string; state: string; pincode: string;
  user: { id: string; name: string; email: string; phone: string };
  items: Array<{ id: string; productName: string; size: string; quantity: number; unitPrice: string; lineTotal: string; productImage: string }>;
  statusHistory?: Array<{ status: string; note: string; createdAt: string }>;
};
type PaginationState = { page: number; pageSize: number; total: number; totalPages: number };

function getCancellationNote(order: Order) {
  return order.statusHistory?.find((event) => event.status === "cancelled")?.note;
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [products, setProducts] = useState<ProductOption[]>([]);
  const [createForm, setCreateForm] = useState({ userId: "", productId: "", size: "", quantity: "1", paymentMethod: "cod" });
  const [saving, setSaving] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Order | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelNote, setCancelNote] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [cancelSaving, setCancelSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Order | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleteSaving, setDeleteSaving] = useState(false);
  const selectedProduct = products.find((product) => product.id === createForm.productId);
  const selectedProductSizes = parseProductSizes(selectedProduct?.sizes);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/orders?page=${page}&pageSize=20`).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { router.replace("/admin/login"); return; }
      if (!response.ok) throw new Error(data.error || "Unable to load orders.");
      if (!cancelled) { setOrders(data.items); setPagination(data.pagination); setError(""); }
    }).catch((loadError) => { if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Unable to load orders."); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, refresh, router]);

  const openCreate = async () => {
    setCreateOpen(true);
    const [userResponse, productResponse] = await Promise.all([
      fetch("/api/admin/users?pageSize=50"),
      fetch("/api/products?admin=true&pageSize=50"),
    ]);
    const userData = await userResponse.json(); const productData = await productResponse.json();
    if (userResponse.ok) setCustomers(userData.items || []);
    if (productResponse.ok) setProducts(productData.items || []);
  };

  const updateStatus = async (order: Order, status: string) => {
    const response = await fetch(`/api/admin/orders/${order.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Unable to update status."); return; }
    setSelected(data);
    setRefresh((value) => value + 1);
  };

  const openCancellation = (order: Order) => {
    setCancelTarget(order);
    setCancelReason("");
    setCancelNote("");
    setCancelError("");
  };

  const openDeleteConfirmation = (order: Order) => {
    setDeleteTarget(order);
    setDeleteError("");
  };

  const deleteOrder = async () => {
    if (!deleteTarget) return;
    setDeleteSaving(true);
    setDeleteError("");
    try {
      const response = await fetch(`/api/admin/orders/${deleteTarget.id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setDeleteError(data.error || "Unable to delete order.");
        return;
      }

      if (selected?.id === deleteTarget.id) setSelected(null);
      setDeleteTarget(null);
      if (orders.length === 1 && page > 1) setPage((current) => current - 1);
      else setRefresh((current) => current + 1);
    } catch {
      setDeleteError("Unable to delete order. Please try again.");
    } finally {
      setDeleteSaving(false);
    }
  };

  const submitCancellation = async () => {
    if (!cancelTarget) return;
    if (!cancelReason || (cancelReason === "Other Reason" && !cancelNote.trim())) {
      setCancelError("Choose a reason and enter details for Other Reason.");
      return;
    }

    setCancelSaving(true);
    setCancelError("");
    try {
      const response = await fetch(`/api/admin/orders/${cancelTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled", cancellationReason: cancelReason, cancellationNote: cancelNote }),
      });
      const data = await response.json();
      if (!response.ok) {
        setCancelError(data.error || "Unable to cancel order.");
        return;
      }
      setCancelTarget(null);
      setSelected(data);
      setRefresh((value) => value + 1);
    } catch {
      setCancelError("Unable to cancel order. Please try again.");
    } finally {
      setCancelSaving(false);
    }
  };

  const updatePayment = async (order: Order, paymentStatus: string) => {
    const response = await fetch(`/api/admin/orders/${order.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ paymentStatus }) });
    const data = await response.json();
    if (!response.ok) { setError(data.error || "Unable to update payment."); return; }
    setSelected(data);
    setRefresh((value) => value + 1);
  };

  const submitCreate = async (event: FormEvent) => {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const response = await fetch("/api/admin/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(createForm) });
      const data = await response.json();
      if (!response.ok) { setError(data.error || "Unable to create order."); return; }
      setCreateOpen(false); setCreateForm({ userId: "", productId: "", size: "", quantity: "1", paymentMethod: "cod" }); setRefresh((value) => value + 1);
    } catch { setError("Unable to create order."); } finally { setSaving(false); }
  };

  const loadDetails = async (order: Order) => {
    const response = await fetch(`/api/admin/orders/${order.id}`);
    const data = await response.json();
    if (response.ok) setSelected(data);
    else setError(data.error || "Unable to load order details.");
  };

  return (
    <AdminShell title="Orders" description="Manage order fulfillment, payments and customer delivery details." action={<button onClick={() => void openCreate()} className="inline-flex w-full items-center justify-center gap-2 bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto"><Plus size={16} />Create order</button>}>
      {error && <div className="mb-4 border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</div>}
      <div className="mb-4 flex items-center justify-between"><p className="text-sm text-slate-500">{pagination.total} orders total</p><span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500"><Search size={14} />Newest first</span></div>
      {loading ? <div className="h-64 animate-pulse border border-slate-200 bg-white" /> : orders.length === 0 ? <div className="border border-dashed border-slate-300 bg-white px-5 py-16 text-center text-sm text-slate-500">No orders yet. Create a customer order or wait for website checkout.</div> : <>
        <div className="grid gap-3 lg:hidden">{orders.map((order) => <article key={order.id} className="border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between gap-3"><div><button onClick={() => void loadDetails(order)} className="font-bold text-primary">{order.orderNumber}</button><p className="mt-1 text-sm font-semibold">{order.customerName}</p><p className="text-xs text-slate-500">{order.customerPhone}</p></div><p className="font-bold">₹{Number(order.totalAmount).toLocaleString("en-IN")}</p></div><div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-3"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-primary">{ORDER_STATUS_LABELS[order.status as keyof typeof ORDER_STATUS_LABELS] || order.status}</span><span className="text-xs capitalize text-slate-500">{order.paymentMethod} · {order.paymentStatus}</span></div>{order.status === "cancelled" && getCancellationNote(order) && <p className="mt-2 text-xs font-medium text-red-700">{getCancellationNote(order)}</p>}<OrderActions order={order} onStatus={(status) => void updateStatus(order, status)} onCancel={() => openCancellation(order)} onPayment={(status) => void updatePayment(order, status)} onDelete={() => openDeleteConfirmation(order)} /></article>)}</div>
        <div className="hidden overflow-x-auto border border-slate-200 bg-white shadow-sm lg:block"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Items</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Next action</th></tr></thead><tbody className="divide-y divide-slate-100">{orders.map((order) => <tr key={order.id} className="hover:bg-slate-50"><td className="px-5 py-4"><button onClick={() => void loadDetails(order)} className="font-bold text-primary hover:underline">{order.orderNumber}</button><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p></td><td className="px-5 py-4"><p className="font-semibold">{order.customerName}</p><p className="text-xs text-slate-500">{order.customerPhone}</p></td><td className="px-5 py-4 text-slate-600">{order.items.map((item) => `${item.productName}${item.size ? ` (${item.size})` : ""} × ${item.quantity}`).join(", ")}</td><td className="px-5 py-4 font-bold">₹{Number(order.totalAmount).toLocaleString("en-IN")}</td><td className="px-5 py-4 capitalize"><span className="font-semibold">{order.paymentMethod}</span><p className="text-xs text-slate-500">{order.paymentStatus}</p></td><td className="px-5 py-4"><span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-primary">{ORDER_STATUS_LABELS[order.status as keyof typeof ORDER_STATUS_LABELS] || order.status}</span>{order.status === "cancelled" && getCancellationNote(order) && <p className="mt-1 max-w-xs text-xs text-red-700">{getCancellationNote(order)}</p>}</td><td className="px-5 py-4"><OrderActions order={order} onStatus={(status) => void updateStatus(order, status)} onCancel={() => openCancellation(order)} onPayment={(status) => void updatePayment(order, status)} onDelete={() => openDeleteConfirmation(order)} /></td></tr>)}</tbody></table></div>
        <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} pageSize={pagination.pageSize} onPageChange={(next) => { setLoading(true); setPage(next); }} />
      </>}

      {cancelTarget && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-4 py-6" role="presentation" onClick={() => { if (!cancelSaving) setCancelTarget(null); }}><section role="dialog" aria-modal="true" aria-labelledby="admin-cancel-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}><h2 id="admin-cancel-title" className="text-lg font-bold text-slate-950">Cancel order {cancelTarget.orderNumber}?</h2><p className="mt-2 text-sm leading-6 text-slate-600">Select the reason for cancellation. This action cannot be undone.</p><label className="mt-4 block text-sm font-semibold text-slate-700">Cancellation reason <span className="text-red-600">*</span><select required value={cancelReason} onChange={(event) => { setCancelReason(event.target.value); setCancelNote(""); setCancelError(""); }} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"><option value="">Select a reason</option>{ADMIN_CANCELLATION_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}</select></label>{cancelReason === "Other Reason" && <label className="mt-4 block text-sm font-semibold text-slate-700">Please add a note <span className="text-red-600">*</span><textarea required maxLength={400} rows={3} value={cancelNote} onChange={(event) => setCancelNote(event.target.value)} placeholder="Enter the cancellation details" className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/10" /></label>}{cancelError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{cancelError}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" disabled={cancelSaving} onClick={() => setCancelTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 disabled:opacity-50">Keep order</button><button type="button" disabled={cancelSaving || !cancelReason || (cancelReason === "Other Reason" && !cancelNote.trim())} onClick={() => void submitCancellation()} className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50">{cancelSaving ? "Cancelling..." : "Confirm cancellation"}</button></div></section></div>}

      {deleteTarget && <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/55 px-4 py-6" role="presentation" onClick={() => { if (!deleteSaving) setDeleteTarget(null); }}><section role="dialog" aria-modal="true" aria-labelledby="admin-delete-order-title" className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600"><Trash2 size={19} /></span><div><h2 id="admin-delete-order-title" className="text-lg font-bold text-slate-950">Delete cancelled order {deleteTarget.orderNumber}?</h2><p className="mt-2 text-sm leading-6 text-slate-600">This permanently removes the cancelled order, its items and delivery history. Orders cancelled by either the customer or admin can be deleted; other orders are protected.</p></div></div>{deleteError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{deleteError}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" disabled={deleteSaving} onClick={() => setDeleteTarget(null)} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 disabled:opacity-50">Keep order</button><button type="button" disabled={deleteSaving} onClick={() => void deleteOrder()} className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={15} />{deleteSaving ? "Deleting..." : "Delete order"}</button></div></section></div>}

      {selected && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 px-3 py-5" onClick={() => setSelected(null)}><section className="max-h-[92vh] w-full max-w-5xl overflow-y-auto rounded-2xl bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}><header className="sticky top-0 z-10 flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Order details</p><h2 className="mt-1 text-xl font-bold text-slate-950">{selected.orderNumber}</h2></div><button onClick={() => setSelected(null)} aria-label="Close order details"><X size={22} /></button></header><div className="grid gap-6 p-5 lg:grid-cols-2"><div><h3 className="mb-3 font-bold">Delivery progress</h3><OrderProgress status={selected.status} history={selected.statusHistory || []} /><div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm leading-6"><p className="font-bold">{selected.customerName}</p><p>{selected.customerEmail} · {selected.customerPhone}</p><p className="mt-2">{selected.address}, {selected.city}, {selected.state} - {selected.pincode}</p></div></div><div><h3 className="mb-3 font-bold">Items & payment</h3>{selected.items.map((item) => <div key={item.id} className="flex items-center gap-3 border-b border-slate-100 py-3 text-sm">
        {item.productImage ? <Image src={item.productImage} alt={item.productName} width={72} height={72} unoptimized className="h-[72px] w-[72px] shrink-0 rounded-xl border border-slate-100 bg-slate-50 object-cover" /> : <div className="h-[72px] w-[72px] shrink-0 rounded-xl bg-slate-100" />}
        <span className="min-w-0 flex-1"><strong className="block truncate">{item.productName}</strong><span className="block text-xs text-slate-500">{item.size ? `Size ${item.size} · ` : ""}{item.quantity} units × ₹{Number(item.unitPrice).toLocaleString("en-IN")} each</span></span><b className="shrink-0">₹{Number(item.lineTotal).toLocaleString("en-IN")}</b>
      </div>)}<div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
        {selected.subtotal !== undefined && <p className="flex justify-between text-slate-500"><span>Subtotal</span><span>₹{Number(selected.subtotal).toLocaleString("en-IN")}</span></p>}
        {selected.shippingCharge !== undefined && <p className="flex justify-between text-slate-500"><span>Delivery charge</span><span>₹{Number(selected.shippingCharge).toLocaleString("en-IN")}</span></p>}
        {Number(selected.discountAmount || 0) > 0 && <p className="flex justify-between font-semibold text-emerald-700"><span>Coupon ({selected.couponCode})</span><span>−₹{Number(selected.discountAmount).toLocaleString("en-IN")}</span></p>}
        <p className="flex justify-between pt-2 text-lg font-bold"><span>Order total</span><span>₹{Number(selected.totalAmount).toLocaleString("en-IN")}</span></p>
      </div><label className="mt-4 block text-sm font-semibold">Payment status<select value={selected.paymentStatus} onChange={(event) => void updatePayment(selected, event.target.value)} className="mt-2 w-full border border-slate-200 px-3 py-2.5"><option value="pending">Pending</option><option value="paid">Paid / verified</option><option value="failed">Failed</option><option value="refunded">Refunded</option></select></label><p className="mt-2 text-xs text-slate-500">Method: {selected.paymentMethod === "razorpay" ? "Razorpay" : selected.paymentMethod === "upi" ? "UPI transfer (manual verification)" : "Cash on delivery"}</p></div></div></section></div>}

      {createOpen && <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/55 px-4" onClick={() => setCreateOpen(false)}><section className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-start justify-between"><div><h2 className="text-xl font-bold">Create customer order</h2><p className="mt-1 text-sm text-slate-500">Uses the saved delivery address and current product price.</p></div><button onClick={() => setCreateOpen(false)} aria-label="Close"><X size={21} /></button></div><form onSubmit={submitCreate} className="mt-5 space-y-4"><label className="block text-sm font-semibold">Customer<select required value={createForm.userId} onChange={(e) => setCreateForm({ ...createForm, userId: e.target.value })} className="mt-1.5 w-full border border-slate-200 px-3 py-3"><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name} · {customer.phone}</option>)}</select></label><label className="block text-sm font-semibold">Product<select required value={createForm.productId} onChange={(e) => setCreateForm({ ...createForm, productId: e.target.value, size: "" })} className="mt-1.5 w-full border border-slate-200 px-3 py-3"><option value="">Select product</option>{products.map((product) => <option key={product.id} value={product.id}>{product.name} · {product.pricePerMeter || "No price"}</option>)}</select></label><fieldset><legend className="mb-2 text-sm font-semibold">Size <span className="text-red-600">*</span></legend>{selectedProductSizes.length ? <div className="flex flex-wrap gap-2">{selectedProductSizes.map((size, index) => <label key={size} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm font-bold ${createForm.size === size ? "border-primary bg-primary text-white" : "border-slate-200 text-slate-600"}`}><input type="radio" name="admin-order-size" required={index === 0} value={size} checked={createForm.size === size} onChange={() => setCreateForm({ ...createForm, size })} className="sr-only" />{size}</label>)}</div> : <p className="text-xs text-slate-500">Select a product with available sizes.</p>}</fieldset><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Quantity<input required type="number" min="1" max="999" value={createForm.quantity} onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })} className="mt-1.5 w-full border border-slate-200 px-3 py-3" /></label><label className="block text-sm font-semibold">Payment method<select value={createForm.paymentMethod} onChange={(e) => setCreateForm({ ...createForm, paymentMethod: e.target.value })} className="mt-1.5 w-full border border-slate-200 px-3 py-3"><option value="cod">Cash on delivery</option><option value="upi">UPI transfer</option></select></label></div><button disabled={saving || !selectedProductSizes.length || !createForm.size} className="flex w-full items-center justify-center gap-2 bg-primary py-3 font-bold text-white disabled:opacity-60">{saving ? "Creating..." : "Create order"} <ArrowRight size={17} /></button></form></section></div>}
    </AdminShell>
  );
}

function OrderActions({ order, onStatus, onCancel, onPayment, onDelete }: { order: Order; onStatus: (status: string) => void; onCancel: () => void; onPayment: (status: string) => void; onDelete: () => void }) {
  const index = ORDER_STEPS.findIndex((step) => step.status === order.status);
  const next = index >= 0 ? ORDER_STEPS[index + 1] : undefined;
  return <div className="flex flex-wrap items-center gap-2">
    {next && <button type="button" onClick={() => onStatus(next.status)} className="inline-flex items-center gap-1 rounded-lg bg-primary px-2.5 py-2 text-xs font-bold text-white hover:bg-primary-dark">Mark {next.label} <ArrowRight size={13} /></button>}
    {order.status !== "delivered" && order.status !== "cancelled" && <button type="button" onClick={onCancel} className="rounded-lg border border-red-200 px-2.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50">Cancel</button>}
    {order.status === "cancelled" && <button type="button" onClick={onDelete} className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-2 text-xs font-bold text-red-700 hover:bg-red-50"><Trash2 size={13} />Delete</button>}
    {order.paymentStatus !== "paid" && order.paymentStatus !== "refunded" && <button type="button" onClick={() => onPayment("paid")} className="rounded-lg border border-emerald-200 px-2.5 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-50">Verify payment</button>}
  </div>;
}
