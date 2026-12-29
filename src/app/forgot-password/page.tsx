"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function ForgotPasswordPage() {
  const router = useRouter(); const [email, setEmail] = useState(""); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setMessage("");
    const response = await fetch("/api/user/forgot-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Request failed.");
    else router.push(`/reset-password?email=${encodeURIComponent(email)}`);
  };
  return <main className="min-h-[70vh] px-4 py-12"><section className="mx-auto max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
    <h1 className="text-3xl font-bold">Forgot password</h1><p className="mt-2 text-sm text-gray-500">We will send a 6-digit OTP to your registered email.</p>
    {error && <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}{message && <div className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{message}</div>}
    <form onSubmit={submit} className="mt-6 space-y-4"><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border border-gray-200 px-4 py-3" /><button className="w-full rounded-xl bg-gray-900 py-3.5 font-bold text-white">Send OTP</button></form>
    <Link href="/login" className="mt-5 block text-center text-sm font-bold text-accent">Back to login</Link>
  </section></main>;
}
