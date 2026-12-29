"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    fetch("/api/user/me").then((response) => {
      if (response.ok) router.replace("/dashboard");
    }).catch(() => undefined);
  }, [router]);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/user/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
      const data = await response.json();
      if (!response.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED") router.push(`/verify-email?email=${encodeURIComponent(email)}`);
        else setError(data.error || "Login failed.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch { setError("Unable to login."); } finally { setLoading(false); }
  };
  return (
    <main className="min-h-[70vh] px-4 py-12">
      <section className="mx-auto max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
        <h1 className="text-3xl font-bold text-gray-900">Customer login</h1>
        {error && <div className="mt-6 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-accent" />
          <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password" className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-accent" />
          <div className="text-right"><Link href="/forgot-password" className="text-sm font-bold text-accent">Forgot password?</Link></div>
          <button disabled={loading} className="w-full rounded-xl bg-gray-900 py-3.5 font-bold text-white disabled:opacity-60">{loading ? "Signing in..." : "Login"}</button>
        </form>
        <p className="mt-6 text-center text-sm text-gray-500">New here? <Link className="font-bold text-accent" href="/register">Create account</Link></p>
      </section>
    </main>
  );
}
