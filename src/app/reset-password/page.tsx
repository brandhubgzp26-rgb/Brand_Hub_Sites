"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function ResetPasswordForm() {
  const params = useSearchParams(); const router = useRouter();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState(""); const [password, setPassword] = useState(""); const [confirm, setConfirm] = useState(""); const [error, setError] = useState("");
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError("");
    if (password !== confirm) return setError("Passwords do not match.");
    const response = await fetch("/api/user/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, otp, password }) });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Password reset failed.");
    else { router.push("/login"); router.refresh(); }
  };
  const resend = async () => {
    setError("");
    const response = await fetch("/api/user/resend-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, purpose: "password-reset" }) });
    const data = await response.json();
    setError(response.ok ? "" : data.error || "Unable to resend OTP.");
  };
  return <main className="min-h-[70vh] px-4 py-12"><section className="mx-auto max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
    <h1 className="text-3xl font-bold">Reset password</h1>
    {error && <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}
    <form onSubmit={submit} className="mt-6 space-y-4">
      <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border border-gray-200 px-4 py-3" />
      <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" className="w-full rounded-xl border border-gray-200 px-4 py-3 text-center text-2xl font-bold tracking-[0.4em]" />
      <input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="New password" className="w-full rounded-xl border border-gray-200 px-4 py-3" />
      <input required type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="Confirm new password" className="w-full rounded-xl border border-gray-200 px-4 py-3" />
      <button className="w-full rounded-xl bg-gray-900 py-3.5 font-bold text-white">Reset password</button>
      <button type="button" onClick={resend} className="w-full text-sm font-bold text-accent">Resend OTP</button>
    </form>
  </section></main>;
}

export default function ResetPasswordPage() {
  return <Suspense fallback={<main className="min-h-[70vh] px-4 py-12"><p className="text-center text-gray-500">Loading...</p></main>}><ResetPasswordForm /></Suspense>;
}
