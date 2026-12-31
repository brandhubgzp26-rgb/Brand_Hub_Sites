"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { ArrowLeft, Check, MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";

type Address = {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
};

type AddressDraft = Omit<Address, "id"> & { id?: string };

const emptyAddress: AddressDraft = {
  label: "Home",
  name: "",
  phone: "",
  address: "",
  city: "",
  state: "",
  pincode: "",
  isDefault: false,
};

export default function AddressesPage() {
  const router = useRouter();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [draft, setDraft] = useState<AddressDraft>(emptyAddress);
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadAddresses = useCallback(async () => {
    const response = await fetch("/api/user/addresses");
    const data = await response.json();
    if (response.status === 401) {
      router.replace("/login");
      return;
    }
    if (!response.ok) throw new Error(data.error || "Unable to load saved addresses.");
    setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
  }, [router]);

  useEffect(() => {
    let active = true;
    fetch("/api/user/addresses")
      .then(async (response) => {
        const data = await response.json();
        if (response.status === 401) {
          router.replace("/login");
          return;
        }
        if (!response.ok) throw new Error(data.error || "Unable to load saved addresses.");
        if (active) setAddresses(Array.isArray(data.addresses) ? data.addresses : []);
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load saved addresses.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadAddresses, router]);

  const startAdd = () => {
    setDraft({ ...emptyAddress, isDefault: addresses.length === 0 });
    setError("");
    setMessage("");
    setEditing(true);
  };

  const startEdit = (address: Address) => {
    setDraft({ ...address });
    setError("");
    setMessage("");
    setEditing(true);
  };

  const saveAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/user/addresses", {
        method: draft.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to save address.");
        return;
      }
      await loadAddresses();
      setEditing(false);
      setMessage(draft.id ? "Address updated." : "Address saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save address.");
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (address: Address) => {
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/user/addresses", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...address, isDefault: true }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to set default address.");
        return;
      }
      await loadAddresses();
      setMessage(`${address.label} address is now your default.`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to set default address.");
    }
  };

  const deleteAddress = async (address: Address) => {
    if (!window.confirm(`Delete the ${address.label.toLowerCase()} address?`)) return;
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/user/addresses", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: address.id }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Unable to delete address.");
        return;
      }
      await loadAddresses();
      setMessage("Address deleted.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Unable to delete address.");
    }
  };

  if (loading) {
    return <main className="min-h-[65vh] bg-slate-50 px-4 py-10"><div className="mx-auto max-w-5xl animate-pulse space-y-4"><div className="h-28 rounded-3xl bg-slate-200" /><div className="h-56 rounded-3xl bg-slate-200" /></div></main>;
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary">
          <ArrowLeft size={16} /> Back to overview
        </Link>
        <header className="flex flex-col gap-4 rounded-3xl bg-gradient-to-r from-primary to-primary-dark px-6 py-7 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15"><MapPin size={23} /></span>
            <div><p className="text-sm font-semibold text-blue-100">Customer account</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Saved addresses</h1></div>
          </div>
          {!editing && <button type="button" onClick={startAdd} className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-bold text-primary transition hover:bg-blue-50"><Plus size={17} /> Add address</button>}
        </header>

        {(error || message) && <p role={error ? "alert" : "status"} className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{error || message}</p>}

        {editing && (
          <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div><h2 className="text-lg font-extrabold text-slate-900">{draft.id ? "Edit address" : "Add a delivery address"}</h2><p className="mt-1 text-sm text-slate-500">Save multiple addresses and choose one default for checkout.</p></div>
              <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-3 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100">Cancel</button>
            </div>
            <form onSubmit={saveAddress} className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">Address label<select value={draft.label} onChange={(event) => setDraft((current) => ({ ...current, label: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"><option>Home</option><option>Work</option><option>Other</option></select></label>
              <label className="block text-sm font-semibold text-slate-700">Recipient name<input required maxLength={100} value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className="block text-sm font-semibold text-slate-700">Mobile number<input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={draft.phone} onChange={(event) => setDraft((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 10) }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">Street address<input required maxLength={500} value={draft.address} onChange={(event) => setDraft((current) => ({ ...current, address: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className="block text-sm font-semibold text-slate-700">City<input required maxLength={100} value={draft.city} onChange={(event) => setDraft((current) => ({ ...current, city: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className="block text-sm font-semibold text-slate-700">State<input required maxLength={100} value={draft.state} onChange={(event) => setDraft((current) => ({ ...current, state: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className="block text-sm font-semibold text-slate-700">Pincode<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={draft.pincode} onChange={(event) => setDraft((current) => ({ ...current, pincode: event.target.value.replace(/\D/g, "").slice(0, 6) }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" /></label>
              <label className={`flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 sm:mt-6 ${draft.isDefault ? "bg-blue-50/60" : ""}`}>
                <input type="checkbox" checked={draft.isDefault} disabled={Boolean(draft.id && draft.isDefault)} onChange={(event) => setDraft((current) => ({ ...current, isDefault: event.target.checked }))} className="h-4 w-4 accent-primary" />
                Make this my default address
              </label>
              <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-white transition hover:bg-primary-dark disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
                {saving ? "Saving..." : draft.id ? "Save changes" : "Save address"} <Check size={17} />
              </button>
            </form>
          </section>
        )}

        {!addresses.length && !editing ? (
          <section className="mt-5 rounded-3xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <MapPin size={28} className="mx-auto text-slate-400" />
            <h2 className="mt-3 font-bold text-slate-800">No saved addresses yet</h2>
            <p className="mt-1 text-sm text-slate-500">Add a delivery address to make checkout quicker.</p>
            <button type="button" onClick={startAdd} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white"><Plus size={16} /> Add your first address</button>
          </section>
        ) : (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {addresses.map((address) => (
              <article key={address.id} className={`rounded-2xl border bg-white p-5 shadow-sm ${address.isDefault ? "border-primary/30 ring-1 ring-primary/10" : "border-slate-200"}`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary"><MapPin size={18} /></span>
                    <div className="min-w-0"><h2 className="truncate font-extrabold text-slate-900">{address.label}</h2>{address.isDefault && <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700"><Star size={11} className="fill-current" /> Default</span>}</div>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => startEdit(address)} aria-label={`Edit ${address.label} address`} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-primary"><Pencil size={16} /></button>
                    <button type="button" onClick={() => void deleteAddress(address)} aria-label={`Delete ${address.label} address`} className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"><Trash2 size={16} /></button>
                  </div>
                </div>
                <div className="mt-4 space-y-1 text-sm text-slate-600">
                  <p className="font-bold text-slate-800">{address.name}</p>
                  <p>{address.phone}</p>
                  <p className="leading-6">{address.address}, {address.city}, {address.state} - {address.pincode}</p>
                </div>
                {!address.isDefault && <button type="button" onClick={() => void setDefault(address)} className="mt-4 text-xs font-bold text-primary hover:underline">Set as default</button>}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
