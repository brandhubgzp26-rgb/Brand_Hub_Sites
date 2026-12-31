"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  Headset,
  LayoutDashboard,
  LockKeyhole,
  LogOut,
  Mail,
  MapPin,
  PackageSearch,
  Phone,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";

type User = { id: string; name: string; email: string; phone: string; createdAt: string };
type Inquiry = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  quantity: string;
  productName: string;
  product?: { name: string } | null;
  source: string;
  status: string;
  createdAt: string;
};
type Order = { id: string; orderNumber: string; status: string; paymentStatus: string; totalAmount: string; createdAt: string; statusHistory?: Array<{ status: string; note: string; createdAt: string }> };

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/user/me"), fetch("/api/user/inquiries?all=true"), fetch("/api/user/orders")]).then(async ([meRes, inquiryRes, orderRes]) => {
      if (!active) return;
      if (!meRes.ok) {
        router.replace("/login");
        return;
      }
      const me = await meRes.json();
      setUser(me.user);
      if (inquiryRes.ok) {
        const data = await inquiryRes.json();
        setInquiries(Array.isArray(data) ? data : data.items || []);
      }
      if (orderRes.ok) setOrders(await orderRes.json());
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (!selectedInquiry) return;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedInquiry(null);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [selectedInquiry]);

  useEffect(() => {
    if (loading || !window.location.hash) return;
    const targetId = window.location.hash.slice(1);
    const timer = window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const logout = async () => {
    await fetch("/api/user/logout", { method: "POST" });
    window.dispatchEvent(new Event("customer-session-changed"));
    window.location.replace("/login");
  };

  if (loading) {
    return (
      <main className="min-h-[68vh] bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-6xl animate-pulse">
          <div className="h-32 rounded-3xl bg-slate-200" />
          <div className="mt-5 grid gap-4 sm:grid-cols-3"><div className="h-28 rounded-2xl bg-slate-200" /><div className="h-28 rounded-2xl bg-slate-200" /><div className="h-28 rounded-2xl bg-slate-200" /></div>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const firstName = user.name.split(" ")[0];
  const joinDate = new Date(user.createdAt).toLocaleDateString("en-IN", { month: "short", year: "numeric" });

  return (
    <main className="min-h-[70vh] bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="h-fit rounded-3xl border border-slate-200/70 bg-white p-3 shadow-sm lg:sticky lg:top-24">
            <div className="flex items-center gap-3 rounded-2xl bg-slate-950 px-3 py-4 text-white">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-bold">{user.name.charAt(0).toUpperCase()}</span>
              <div className="min-w-0"><p className="truncate text-sm font-bold">{user.name}</p><p className="mt-0.5 text-[11px] text-slate-300">Customer account</p></div>
            </div>
            <nav className="mt-3 space-y-1">
              <Link href="/dashboard" className="flex items-center gap-3 rounded-xl bg-primary/8 px-3 py-3 text-sm font-bold text-primary"><LayoutDashboard size={18} />Overview</Link>
              <Link href="/dashboard#orders" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><ShoppingBag size={18} />My orders</Link>
              <Link href="/dashboard#inquiries" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><ClipboardList size={18} />My inquiries</Link>
              <Link href="/addresses" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><MapPin size={18} />Saved addresses</Link>
              <Link href="/profile" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><UserRound size={18} />Profile</Link>
              <Link href="/profile#security" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><LockKeyhole size={18} />Password &amp; security</Link>
              <Link href="/contact" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-primary"><Headset size={18} />Support</Link>
              <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-50"><LogOut size={18} />Logout</button>
            </nav>
          </aside>

          <div className="min-w-0">
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-primary to-primary-dark px-6 py-7 text-white shadow-[0_18px_50px_rgba(11,61,145,0.18)] sm:px-8">
              <div className="absolute right-0 top-0 h-48 w-48 translate-x-20 -translate-y-24 rounded-full bg-accent/20" />
              <p className="relative text-sm font-medium text-blue-100">Customer dashboard</p>
              <h1 className="relative mt-1 text-2xl font-bold sm:text-3xl">Welcome back, {firstName}</h1>
              <p className="relative mt-2 max-w-xl text-sm text-blue-100">Manage your profile, track your orders and follow your Brand Hub inquiries from one place.</p>
            </section>

            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <article className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-primary"><ShoppingBag size={20} /></span><span className="text-2xl font-bold text-slate-900">{orders.length}</span></div><p className="mt-4 text-sm font-bold text-slate-700">My orders</p></article>
              <article className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-accent"><PackageSearch size={20} /></span><span className="text-sm font-bold text-accent">{orders.filter((item) => !["delivered", "cancelled"].includes(item.status)).length} active</span></div><p className="mt-4 text-sm font-bold text-slate-700">Orders in progress</p></article>
              <article className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-green"><UserRound size={20} /></span><span className="text-sm font-bold text-green-700">Verified</span></div><p className="mt-4 text-sm font-bold text-slate-700">Account security</p></article>
            </div>

            <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_280px]">
              <div className="space-y-5">
              <section id="orders" className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">My orders</h2><p className="mt-0.5 text-xs text-slate-500">Track each order&apos;s delivery progress</p></div><Link href="/products" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-primary hover:text-primary">Shop products</Link></div>
                {orders.length ? <div className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto overscroll-contain">{orders.map((order) => <Link key={order.id} href={`/dashboard/orders/${order.id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-slate-50"><div className="min-w-0"><p className="truncate text-sm font-bold text-primary">{order.orderNumber}</p><p className="mt-1 text-xs text-slate-500">{new Date(order.createdAt).toLocaleDateString("en-IN")} · ₹{Number(order.totalAmount).toLocaleString("en-IN")}</p>{order.status === "cancelled" && <p className="mt-1 text-xs font-medium text-red-700">{order.statusHistory?.find((event) => event.status === "cancelled")?.note || "Cancellation reason unavailable"}</p>}</div><div className="flex shrink-0 items-center gap-2"><span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-bold capitalize text-primary">{order.status.replaceAll("_", " ")}</span><ArrowRight size={16} className="text-slate-400" /></div></Link>)}</div> : <div className="px-5 py-10 text-center"><p className="font-bold text-slate-700">No orders yet</p><p className="mt-1 text-sm text-slate-500">Your placed orders and delivery updates will appear here.</p><Link href="/products" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Browse products <ArrowRight size={16} /></Link></div>}
              </section>
              <section id="inquiries" className="scroll-mt-24 overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4"><div><h2 className="font-bold text-slate-900">My inquiries</h2><p className="mt-0.5 text-xs text-slate-500">Latest submitted requirements</p></div><Link href="/contact" className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-primary hover:text-primary">New inquiry</Link></div>
                {inquiries.length ? (
                  <div className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto overscroll-contain">
                    {inquiries.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedInquiry(item)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50"
                      >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-800">{item.product?.name || item.productName || "General inquiry"}</p>
                            <p className="mt-1 text-xs text-slate-500">{new Date(item.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            <span className="rounded-full bg-orange-50 px-3 py-1.5 text-xs font-bold capitalize text-accent">{item.status}</span>
                            <span className="hidden items-center gap-1 text-xs font-semibold text-primary sm:inline-flex">View details <ArrowRight size={14} /></span>
                          </div>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="px-5 py-12 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400"><ClipboardList size={22} /></span><p className="mt-3 font-bold text-slate-700">No inquiries yet</p><p className="mt-1 text-sm text-slate-500">Send a requirement and it will appear here.</p><Link href="/contact" className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Submit inquiry <ArrowRight size={16} /></Link></div>
                )}
              </section>
              </div>

              <aside className="space-y-5">
                <section className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">Account details</h2><Link href="/profile" className="text-xs font-bold text-primary">Edit</Link></div><div className="mt-4 space-y-3"><div className="flex gap-3"><Mail size={16} className="mt-0.5 shrink-0 text-slate-400" /><p className="break-all text-xs font-semibold text-slate-600">{user.email}</p></div><div className="flex gap-3"><Phone size={16} className="mt-0.5 shrink-0 text-slate-400" /><p className="text-xs font-semibold text-slate-600">{user.phone}</p></div></div><p className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-400">Member since {joinDate}</p></section>
                <section className="rounded-2xl bg-slate-950 p-5 text-white shadow-sm"><p className="text-xs font-bold uppercase tracking-wider text-orange-300">Need assistance?</p><h3 className="mt-2 text-lg font-bold">Talk to Brand Hub</h3><p className="mt-2 text-xs leading-5 text-slate-300">Our team can help with product, wholesale or bulk requirements.</p><a href="/contact" className="mt-4 flex items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-bold text-slate-900">Contact support <ArrowRight size={16} /></a></section>
              </aside>
            </div>
          </div>
        </div>
      </div>
      {selectedInquiry && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
          onClick={() => setSelectedInquiry(null)}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="inquiry-dialog-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-accent">Inquiry details</p>
                <h2 id="inquiry-dialog-title" className="mt-1 text-xl font-bold text-slate-900">
                  {selectedInquiry.product?.name || selectedInquiry.productName || "General inquiry"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Submitted {new Date(selectedInquiry.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" })}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close inquiry details"
              >
                <X size={20} />
              </button>
            </header>
            <div className="space-y-5 px-6 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <InquiryDetail label="Status" value={selectedInquiry.status.replaceAll("-", " ")} />
                <InquiryDetail label="Customer" value={selectedInquiry.name || "—"} />
                <InquiryDetail label="Product" value={selectedInquiry.product?.name || selectedInquiry.productName || "General inquiry"} />
                <InquiryDetail label="Quantity" value={selectedInquiry.quantity || "Not specified"} />
                <InquiryDetail label="Company" value={selectedInquiry.company || "Not specified"} />
                <InquiryDetail label="Email" value={selectedInquiry.email || "Not provided"} />
                <InquiryDetail label="Phone" value={selectedInquiry.phone || "Not provided"} />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-400">Message</p>
                <p className="mt-2 whitespace-pre-wrap rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  {selectedInquiry.message || "No message provided."}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function InquiryDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <p className="text-xs font-semibold text-slate-400">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-700">{value}</p>
    </div>
  );
}
