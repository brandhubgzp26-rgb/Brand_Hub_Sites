"use client";

import AdminShell from "@/components/admin/AdminShell";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { Check, Edit3, Plus, Ticket, Trash2, X } from "lucide-react";

type Coupon = {
  id: string;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  isActive: boolean;
  usesCount: number;
  createdAt: string;
};

type CouponForm = { code: string; discountType: "percentage" | "fixed"; discountValue: string; isActive: boolean };
const emptyForm: CouponForm = { code: "", discountType: "percentage", discountValue: "", isActive: true };

function formatDiscount(coupon: Coupon) {
  const value = Number(coupon.discountValue).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return coupon.discountType === "percentage" ? `${value}% off` : `₹${value} off`;
}

export default function AdminCouponsPage() {
  const router = useRouter();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const loadCoupons = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/coupons");
      if (response.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const data = await response.json() as Coupon[] | { error?: string };
      if (!response.ok || !Array.isArray(data)) {
        setError(!Array.isArray(data) && data.error ? data.error : "Unable to load coupons.");
        return;
      }
      setCoupons(data);
      setError("");
    } catch {
      setError("Unable to load coupons.");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadCoupons(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCoupons]);

  const saveCoupon = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(editId ? `/api/admin/coupons/${editId}` : "/api/admin/coupons", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, code: form.code.trim().toUpperCase(), discountValue: Number(form.discountValue) }),
      });
      const data = await response.json() as Coupon | { error?: string };
      if (!response.ok) {
        setError("error" in data && typeof data.error === "string" ? data.error : "Unable to create coupon.");
        return;
      }
      setForm(emptyForm);
      setEditId(null);
      setShowForm(false);
      await loadCoupons();
    } catch {
      setError("Unable to create coupon.");
    } finally {
      setSaving(false);
    }
  };

  const toggleCoupon = async (coupon: Coupon) => {
    setSavingId(coupon.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      const data = await response.json() as Coupon | { error?: string };
      if (!response.ok || !("id" in data)) {
        setError("error" in data && typeof data.error === "string" ? data.error : "Unable to update coupon.");
        return;
      }
      setCoupons((current) => current.map((item) => item.id === data.id ? data : item));
    } catch {
      setError("Unable to update coupon.");
    } finally {
      setSavingId("");
    }
  };

  const editCoupon = (coupon: Coupon) => {
    setEditId(coupon.id);
    setForm({
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: String(Number(coupon.discountValue)),
      isActive: coupon.isActive,
    });
    setShowForm(true);
    setError("");
  };

  const deleteCoupon = async (coupon: Coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}? Existing orders will keep their discount details.`)) return;
    setSavingId(coupon.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/coupons/${coupon.id}`, { method: "DELETE" });
      const data = await response.json() as { error?: string };
      if (!response.ok) {
        setError(data.error || "Unable to delete coupon.");
        return;
      }
      setCoupons((current) => current.filter((item) => item.id !== coupon.id));
    } catch {
      setError("Unable to delete coupon.");
    } finally {
      setSavingId("");
    }
  };

  return (
    <AdminShell
      title="Coupons"
      description="Create checkout discounts and control which coupon codes customers can apply."
      action={<button onClick={() => { setShowForm(true); setEditId(null); setForm(emptyForm); setError(""); }} className="inline-flex w-full items-center justify-center gap-2 bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto"><Plus size={16} /> Create coupon</button>}
    >
      {error && <div role="alert" className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">{error}</div>}
      {showForm && <section className="mb-6 border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div><h2 className="text-lg font-semibold text-slate-950">{editId ? "Update coupon" : "New coupon"}</h2><p className="mt-1 text-sm text-slate-500">{editId ? "Updates apply to new checkouts; an in-progress Razorpay payment keeps its quoted discount." : "Active coupons appear as an optional checkout discount."}</p></div>
          <button type="button" onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); setError(""); }} aria-label="Close coupon form" className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
        </div>
        <form onSubmit={saveCoupon} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Coupon code *</span><input required minLength={3} maxLength={30} pattern="[A-Za-z0-9_-]+" value={form.code} onChange={(event) => setForm((current) => ({ ...current, code: event.target.value.toUpperCase() }))} placeholder="SAVE10" className="w-full border border-slate-200 px-4 py-2.5 text-sm uppercase outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" /></label>
            <label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">Discount type</span><select value={form.discountType} onChange={(event) => setForm((current) => ({ ...current, discountType: event.target.value as "percentage" | "fixed" }))} className="w-full border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"><option value="percentage">Percentage</option><option value="fixed">Fixed rupee amount</option></select></label>
            <label className="block"><span className="mb-1 block text-sm font-medium text-slate-700">{form.discountType === "percentage" ? "Percentage off *" : "Rupees off *"}</span><input required type="number" min="0.01" max={form.discountType === "percentage" ? 100 : undefined} step="0.01" value={form.discountValue} onChange={(event) => setForm((current) => ({ ...current, discountValue: event.target.value }))} placeholder={form.discountType === "percentage" ? "10" : "500"} className="w-full border border-slate-200 px-4 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" /></label>
          </div>
          {!editId && <label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={form.isActive} onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))} className="h-4 w-4 accent-primary" /> Activate immediately</label>}
          <div className="flex flex-wrap gap-2 pt-1"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">{saving ? "Saving..." : editId ? "Update coupon" : "Create coupon"} <Check size={15} /></button><button type="button" onClick={() => { setShowForm(false); setEditId(null); setForm(emptyForm); setError(""); }} className="border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button></div>
        </form>
      </section>}

      {loading ? <div className="h-36 animate-pulse border border-slate-200 bg-white" /> : coupons.length === 0 ? <div className="border border-dashed border-slate-300 bg-white px-5 py-16 text-center"><Ticket className="mx-auto text-slate-300" size={28} /><p className="mt-3 text-sm text-slate-500">No coupons created yet.</p></div> : <div className="overflow-hidden border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3 font-semibold">Coupon</th><th className="px-5 py-3 font-semibold">Discount</th><th className="px-5 py-3 font-semibold">Uses</th><th className="px-5 py-3 font-semibold">Created</th><th className="px-5 py-3 text-right font-semibold">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-100">{coupons.map((coupon) => <tr key={coupon.id}>
            <td className="px-5 py-4"><span className="font-bold tracking-wide text-slate-900">{coupon.code}</span></td>
            <td className="px-5 py-4 font-semibold text-emerald-700">{formatDiscount(coupon)}</td>
            <td className="px-5 py-4 text-slate-600">{coupon.usesCount}</td>
            <td className="px-5 py-4 text-slate-500">{new Date(coupon.createdAt).toLocaleDateString("en-IN")}</td>
            <td className="px-5 py-4"><div className="flex items-center justify-end gap-3">
              <button type="button" disabled={savingId === coupon.id} onClick={() => editCoupon(coupon)} className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline disabled:opacity-50"><Edit3 size={14} /> Edit</button>
              <button type="button" disabled={savingId === coupon.id} onClick={() => void toggleCoupon(coupon)} className={`rounded-full px-3 py-1.5 text-xs font-bold transition disabled:opacity-50 ${coupon.isActive ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{savingId === coupon.id ? "Updating..." : coupon.isActive ? "Active" : "Inactive"}</button>
              <button type="button" disabled={savingId === coupon.id} onClick={() => void deleteCoupon(coupon)} aria-label={`Delete ${coupon.code}`} className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"><Trash2 size={14} /> Delete</button>
            </div></td>
          </tr>)}</tbody>
        </table></div>
      </div>}
    </AdminShell>
  );
}
