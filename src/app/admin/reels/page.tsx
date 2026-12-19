"use client";

import AdminShell from "@/components/admin/AdminShell";
import ImageUpload from "@/components/ImageUpload";
import { Edit3, Plus, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Reel = {
  id: string;
  title: string;
  url: string;
  platform: "Instagram" | "YouTube Shorts";
  category: string;
  coverImage: string;
  isFeatured: boolean;
  sortOrder: number;
  isActive: boolean;
};

type ProductCategory = {
  id: string;
  name: string;
  slug: string;
};

const emptyForm = {
  title: "",
  url: "",
  platform: "Instagram" as Reel["platform"],
  category: "",
  coverImage: "",
  isFeatured: false,
  sortOrder: 0,
  isActive: true,
};

export default function AdminReelsPage() {
  const router = useRouter();
  const [reels, setReels] = useState<Reel[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editId, setEditId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function loadReels() {
    try {
      const auth = await fetch("/api/auth/me");
      if (auth.status === 401) {
        router.replace("/admin/login");
        return;
      }
      const [reelsResponse, categoriesResponse] = await Promise.all([
        fetch("/api/reels?admin=true"),
        fetch("/api/categories"),
      ]);
      const reelsData = await reelsResponse.json().catch(() => null);
      const categoriesData = await categoriesResponse.json().catch(() => null);
      if (!reelsResponse.ok) throw new Error(reelsData?.error || "Unable to load reels.");
      if (!categoriesResponse.ok) throw new Error(categoriesData?.error || "Unable to load categories.");
      setReels(Array.isArray(reelsData) ? reelsData : []);
      setCategories(Array.isArray(categoriesData) ? categoriesData : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load reels.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function loadInitialReels() {
      try {
        const auth = await fetch("/api/auth/me");
        if (auth.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const [reelsResponse, categoriesResponse] = await Promise.all([
          fetch("/api/reels?admin=true"),
          fetch("/api/categories"),
        ]);
        const [reelsData, categoriesData] = await Promise.all([
          reelsResponse.json().catch(() => null),
          categoriesResponse.json().catch(() => null),
        ]);
        if (cancelled) return;
        if (!reelsResponse.ok) throw new Error(reelsData?.error || "Unable to load reels.");
        if (!categoriesResponse.ok) throw new Error(categoriesData?.error || "Unable to load categories.");
        setReels(Array.isArray(reelsData) ? reelsData : []);
        setCategories(Array.isArray(categoriesData) ? categoriesData : []);
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Unable to load reels.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void loadInitialReels();
    return () => { cancelled = true; };
  }, [router]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditId(null);
    setShowForm(false);
  };

  const handleEdit = (reel: Reel) => {
    setForm({
      title: reel.title,
      url: reel.url,
      platform: reel.platform,
      category: reel.category,
      coverImage: reel.coverImage,
      isFeatured: reel.isFeatured,
      sortOrder: reel.sortOrder,
      isActive: reel.isActive,
    });
    setEditId(reel.id);
    setShowForm(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(editId ? `/api/reels/${editId}` : "/api/reels", {
        method: editId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Unable to save reel.");
      resetForm();
      await loadReels();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save reel.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (reel: Reel) => {
    if (!confirm(`Delete ${reel.title}?`)) return;
    const response = await fetch(`/api/reels/${reel.id}`, { method: "DELETE" });
    if (response.ok) {
      setReels((current) => current.filter((item) => item.id !== reel.id));
      if (editId === reel.id) resetForm();
    } else {
      const data = await response.json().catch(() => null);
      setError(data?.error || "Unable to delete reel.");
    }
  };

  return (
    <AdminShell
      title="ReelVerse"
      description="Add and manage Instagram Reels and YouTube Shorts shown on the public ReelVerse page."
      action={
        <button
          onClick={() => { setForm(emptyForm); setEditId(null); setShowForm(true); setError(""); }}
          className="inline-flex w-full items-center justify-center gap-2 bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark sm:w-auto"
        >
          <Plus size={16} /> Add Reel
        </button>
      }
    >
      {error && <p className="mb-5 border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {showForm && (
        <section className="mb-6 border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-950">{editId ? "Edit Reel" : "New Reel"}</h2>
              <p className="text-sm text-slate-500">Paste a public Instagram Reel or YouTube Shorts URL.</p>
            </div>
            <button type="button" onClick={resetForm} aria-label="Close reel form" className="text-slate-400 hover:text-slate-700"><X size={20} /></button>
          </div>
          <form onSubmit={handleSubmit} className="grid gap-5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Title *</span>
              <input required maxLength={160} value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="admin-input" />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Video URL *</span>
              <input required type="url" value={form.url} onChange={(event) => setForm({ ...form, url: event.target.value })} className="admin-input" placeholder="https://..." />
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Platform *</span>
              <select value={form.platform} onChange={(event) => setForm({ ...form, platform: event.target.value as Reel["platform"] })} className="admin-input">
                <option>Instagram</option>
                <option>YouTube Shorts</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Category *</span>
              <select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="admin-input">
                <option value="">Select category</option>
                {form.category && !categories.some((category) => category.name === form.category) && (
                  <option value={form.category}>{form.category}</option>
                )}
                {categories.map((category) => <option key={category.id} value={category.name}>{category.name}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Sort Order</span>
              <input type="number" value={form.sortOrder} onChange={(event) => setForm({ ...form, sortOrder: Number.parseInt(event.target.value, 10) || 0 })} className="admin-input" />
            </label>
            <ImageUpload folder="projects" currentImage={form.coverImage} onImageSelect={(coverImage) => setForm({ ...form, coverImage })} label="Cover Image (optional)" />
            <div className="flex flex-wrap gap-5 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />
                Featured reel
              </label>
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
                Show on public website
              </label>
            </div>
            <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row">
              <button type="submit" disabled={saving} className="bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">
                {saving ? "Saving..." : editId ? "Update Reel" : "Add Reel"}
              </button>
              <button type="button" onClick={resetForm} className="border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Cancel</button>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="h-48 animate-pulse border border-slate-200 bg-white" />
      ) : reels.length === 0 ? (
        <div className="border border-dashed border-slate-300 bg-white px-5 py-16 text-center text-sm text-slate-500">No reels yet.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reels.map((reel) => (
            <article key={reel.id} className="border border-slate-200 bg-white p-4 shadow-sm">
              <div className="relative mb-4 h-44 overflow-hidden bg-slate-100">
                {reel.coverImage ? (
                  <Image src={reel.coverImage} alt={reel.title} fill sizes="(min-width: 1024px) 33vw, 50vw" unoptimized className="object-cover" />
                ) : (
                  <div className="flex h-full items-center justify-center text-sm font-bold text-slate-400">No cover image</div>
                )}
              </div>
              <h2 className="font-bold text-slate-950">{reel.title}</h2>
              <p className="mt-1 text-xs text-slate-500">{reel.platform} · {reel.category} · Order {reel.sortOrder}</p>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className={`text-xs font-bold ${reel.isActive ? "text-green-700" : "text-slate-400"}`}>{reel.isActive ? "Public" : "Hidden"}{reel.isFeatured ? " · Featured" : ""}</span>
                <div className="flex gap-3">
                  <button onClick={() => handleEdit(reel)} className="inline-flex items-center gap-1 text-sm font-semibold text-primary"><Edit3 size={15} /> Edit</button>
                  <button onClick={() => void handleDelete(reel)} className="inline-flex items-center gap-1 text-sm font-semibold text-red-600"><Trash2 size={15} /> Delete</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
