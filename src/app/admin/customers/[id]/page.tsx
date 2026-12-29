"use client";

import AdminShell from "@/components/admin/AdminShell";
import OrderProgress from "@/components/OrderProgress";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";

type Customer = {
  id: string; name: string; email: string; phone: string; company: string; address: string; city: string; state: string; pincode: string;
  emailVerified: boolean; isActive: boolean; createdAt: string; updatedAt: string;
  orders: Array<{
    id: string; orderNumber: string; status: string; paymentMethod: string; paymentStatus: string; totalAmount: string; createdAt: string;
    customerName: string; customerEmail: string; customerPhone: string; address: string; city: string; state: string; pincode: string;
    items: Array<{ id: string; productName: string; size: string; quantity: number; unitPrice: string; lineTotal: string }>;
    statusHistory: Array<{ status: string; note: string; createdAt: string }>;
  }>;
  inquiries: Array<{ id: string; productName: string; message: string; quantity: string; createdAt: string; status: string; product?: { name: string } | null }>;
};

export default function AdminCustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params); const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/admin/users/${id}`).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { router.replace("/admin/login"); return; }
      if (!response.ok) { setError(data.error || "Unable to load customer."); return; }
      if (!cancelled) setCustomer(data);
    }).catch(() => { if (!cancelled) setError("Unable to load customer."); }).finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [id, router]);
  return <AdminShell title="Customer Details" description="Complete profile, orders, payment and inquiry history." action={<button onClick={() => router.push("/admin/customers")} className="border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600">All customers</button>}>
    {loading ? <div className="h-64 animate-pulse bg-white" /> : error ? <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div> : customer ? <div className="space-y-6">
      <section className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_280px]">
        <div className="border border-slate-200 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-slate-400">Customer profile</p><h2 className="mt-1 text-2xl font-bold text-slate-950">{customer.name}</h2></div><span className={`px-3 py-1.5 text-xs font-bold ${customer.emailVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{customer.emailVerified ? "Email verified" : "Email not verified"}</span></div><div className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2">{[[ "Email", customer.email ], ["Mobile", customer.phone], ["Company", customer.company || "-"], ["Address", customer.address || "-"], ["City", customer.city || "-"], ["State", customer.state || "-"], ["Pincode", customer.pincode || "-"], ["Account status", customer.isActive ? "Active" : "Disabled"], ["Joined", new Date(customer.createdAt).toLocaleString("en-IN")], ["Last updated", new Date(customer.updatedAt).toLocaleString("en-IN")]].map(([label, value]) => <div key={label}><p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 break-words text-sm font-medium text-slate-800">{value}</p></div>)}</div></div>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-1"><Metric label="Orders" value={customer.orders.length} /><Metric label="Inquiries" value={customer.inquiries.length} /><Metric label="Total ordered" value={`₹${customer.orders.reduce((sum, order) => sum + Number(order.totalAmount), 0).toLocaleString("en-IN")}`} /></div>
      </section>
      <section className="border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Orders ({customer.orders.length})</h2></div>{customer.orders.length ? <div className="divide-y divide-slate-100">{customer.orders.map((order) => <details key={order.id} className="group px-5 py-4"><summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-3"><div><p className="font-bold text-primary">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleString("en-IN")} · {order.items.map((item) => `${item.productName}${item.size ? ` (${item.size})` : ""} × ${item.quantity}`).join(", ")}</p></div><div className="text-right"><p className="font-bold">₹{Number(order.totalAmount).toLocaleString("en-IN")}</p><p className="text-xs capitalize text-slate-500">{order.paymentMethod} · {order.paymentStatus}</p></div></summary><div className="mt-5 grid gap-6 border-t border-slate-100 pt-5 lg:grid-cols-2"><div><h3 className="mb-4 text-sm font-bold">Delivery progress</h3><OrderProgress status={order.status} history={order.statusHistory} /></div><div><h3 className="mb-3 text-sm font-bold">Delivery address</h3><p className="text-sm leading-6 text-slate-600">{order.customerName}<br />{order.customerPhone}<br />{order.address}, {order.city}, {order.state} - {order.pincode}</p><h3 className="mb-3 mt-5 text-sm font-bold">Line items</h3>{order.items.map((item) => <p key={item.id} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm"><span>{item.productName}{item.size ? ` · Size ${item.size}` : ""} × {item.quantity}</span><span className="font-semibold">₹{Number(item.lineTotal).toLocaleString("en-IN")}</span></p>)}</div></div></details>)}</div> : <p className="px-5 py-10 text-center text-sm text-slate-500">No orders recorded.</p>}</section>
      <section className="border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-bold text-slate-900">Inquiry history ({customer.inquiries.length})</h2></div>{customer.inquiries.length ? <div className="divide-y divide-slate-100">{customer.inquiries.map((inquiry) => <div key={inquiry.id} className="px-5 py-4"><div className="flex flex-wrap justify-between gap-2"><p className="font-semibold">{inquiry.product?.name || inquiry.productName || "General inquiry"}</p><span className="text-xs capitalize text-slate-500">{inquiry.status} · {new Date(inquiry.createdAt).toLocaleDateString("en-IN")}</span></div>{inquiry.quantity && <p className="mt-1 text-xs text-slate-500">Quantity: {inquiry.quantity}</p>}<p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{inquiry.message}</p></div>)}</div> : <p className="px-5 py-10 text-center text-sm text-slate-500">No inquiries.</p>}</section>
    </div> : null}
  </AdminShell>;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <div className="border border-slate-200 bg-white p-5 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p></div>;
}
