"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirmPassword: "", company: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    fetch("/api/user/me").then((response) => {
      if (response.ok) router.replace("/dashboard");
    }).catch(() => undefined);
  }, [router]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) return setError("Passwords do not match.");
    setLoading(true);
    try {
      const response = await fetch("/api/user/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) return setError(data.error || "Registration failed.");
      router.push(`/verify-email?email=${encodeURIComponent(form.email)}`);
    } catch {
      setError("Unable to register. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const update = (name: keyof typeof form, value: string) => setForm((current) => ({ ...current, [name]: value }));

  return (
    <main className="min-h-[70vh] px-4 py-12">
      <section className="mx-auto max-w-lg rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
        <h1 className="text-3xl font-bold text-gray-900">Create account</h1>
        <p className="mt-2 text-sm text-gray-500">Register to view profile and inquiry history.</p>
        {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          {[
            ["name", "Full name", "text"],
            ["email", "Email", "email"],
            ["phone", "Mobile number", "tel"],
            ["company", "Company (optional)", "text"],
            ["password", "Password", "password"],
            ["confirmPassword", "Confirm password", "password"],
          ].map(([field, label, type]) => (
            <label key={field} className="block">
              <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-gray-500">{label}</span>
              <input required={field !== "company"} type={type} value={form[field as keyof typeof form]} onChange={(event) => update(field as keyof typeof form, event.target.value)} className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" />
            </label>
          ))}
          <button disabled={loading} className="w-full rounded-xl bg-gray-900 py-3.5 font-bold text-white hover:bg-black disabled:opacity-60">{loading ? "Creating..." : "Create account"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">Already registered? <Link className="font-bold text-accent" href="/login">Login</Link></p>
      </section>
    </main>
  );
}
