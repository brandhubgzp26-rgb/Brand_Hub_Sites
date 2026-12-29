"use client";

import AdminShell from "@/components/admin/AdminShell";
import Pagination from "@/components/admin/Pagination";
import { Mail, Phone, Search, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Customer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  city: string;
  state: string;
  emailVerified: boolean;
  isActive: boolean;
  createdAt: string;
  _count: { orders: number; inquiries: number };
};
type PaginationState = { page: number; pageSize: number; total: number; totalPages: number };

export default function AdminCustomersPage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<PaginationState>({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const auth = await fetch("/api/auth/me");
        if (auth.status === 401) { router.replace("/admin/login"); return; }
        const params = new URLSearchParams({ page: String(page), pageSize: "20", q: query });
        const response = await fetch(`/api/admin/users?${params}`);
        const data = await response.json();
        if (!cancelled && response.ok) { setCustomers(data.items); setPagination(data.pagination); setError(""); }
        else if (!cancelled) setError(data.error || "Unable to load customers.");
      } catch {
        if (!cancelled) setError("Unable to load customers.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, query ? 250 : 0);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [page, query, router]);

  return (
    <AdminShell title="Customers" description="Customer directory with verified contact details, order and inquiry history.">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{pagination.total} registered customers</p>
        <label className="flex w-full max-w-sm items-center gap-2 border border-slate-200 bg-white px-3 py-2.5 focus-within:border-primary"><Search size={17} className="text-slate-400" /><input value={query} onChange={(e) => { setPage(1); setQuery(e.target.value); }} placeholder="Search name, email, mobile..." className="min-w-0 flex-1 text-sm outline-none" /></label>
      </div>
      {error ? <div className="border border-red-200 bg-red-50 px-5 py-6 text-sm text-red-700">{error}</div> : loading ? <div className="h-64 animate-pulse border border-slate-200 bg-white" /> : customers.length === 0 ? <div className="border border-dashed border-slate-300 bg-white px-5 py-16 text-center text-sm text-slate-500">No customers found.</div> : (
        <>
          <div className="grid gap-3 lg:hidden">{customers.map((customer) => <CustomerCard key={customer.id} customer={customer} />)}</div>
          <div className="hidden overflow-x-auto border border-slate-200 bg-white shadow-sm lg:block">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Contact</th><th className="px-5 py-3">Location</th><th className="px-5 py-3">Orders</th><th className="px-5 py-3">Email status</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3">Details</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{customers.map((customer) => <tr key={customer.id} className="hover:bg-slate-50"><td className="px-5 py-4"><p className="font-bold text-slate-900">{customer.name}</p><p className="mt-1 text-xs text-slate-500">{customer.company || "Individual customer"}</p></td><td className="px-5 py-4"><a className="block text-slate-700 hover:text-primary" href={`mailto:${customer.email}`}>{customer.email}</a><a className="mt-1 block text-slate-500 hover:text-primary" href={`tel:${customer.phone}`}>{customer.phone}</a></td><td className="px-5 py-4 text-slate-600">{[customer.city, customer.state].filter(Boolean).join(", ") || "-"}</td><td className="px-5 py-4 font-semibold">{customer._count.orders}</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${customer.emailVerified ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{customer.emailVerified ? "Verified" : "Unverified"}</span></td><td className="px-5 py-4 text-slate-500">{new Date(customer.createdAt).toLocaleDateString("en-IN")}</td><td className="px-5 py-4"><Link href={`/admin/customers/${customer.id}`} className="font-bold text-primary hover:text-primary-dark">View details</Link></td></tr>)}</tbody>
            </table>
          </div>
          <Pagination page={pagination.page} totalPages={pagination.totalPages} total={pagination.total} pageSize={pagination.pageSize} onPageChange={setPage} />
        </>
      )}
    </AdminShell>
  );
}

function CustomerCard({ customer }: { customer: Customer }) {
  return <article className="border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-primary"><UserRound size={19} /></span><div><p className="font-bold text-slate-900">{customer.name}</p><p className="text-xs text-slate-500">{customer.company || "Individual customer"}</p></div></div><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold">{customer._count.orders} orders</span></div><div className="mt-4 space-y-2 text-xs text-slate-600"><p className="flex gap-2"><Mail size={14} />{customer.email}</p><p className="flex gap-2"><Phone size={14} />{customer.phone}</p></div><Link href={`/admin/customers/${customer.id}`} className="mt-4 block border-t border-slate-100 pt-3 text-sm font-bold text-primary">View customer details</Link></article>;
}
