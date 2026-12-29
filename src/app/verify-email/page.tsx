"use client";
import { useSearchParams, useRouter } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";

function VerifyEmailForm() {
  const params = useSearchParams(); const router = useRouter();
  const [email, setEmail] = useState(params.get("email") || "");
  const [otp, setOtp] = useState(""); const [error, setError] = useState(""); const [message, setMessage] = useState(""); const [loading, setLoading] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault(); setLoading(true); setError("");
    const response = await fetch("/api/user/verify-email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, otp }) });
    const data = await response.json(); setLoading(false);
    if (!response.ok) setError(data.error || "Verification failed.");
    else { setMessage("Email verified successfully."); setTimeout(() => router.push("/login"), 700); }
  };
  const resend = async () => {
    setError(""); setMessage("");
    const response = await fetch("/api/user/resend-otp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, purpose: "verification" }) });
    const data = await response.json();
    setMessage(response.ok ? "A new OTP has been sent." : data.error || "Unable to resend OTP.");
  };
  return (
    <main className="min-h-[70vh] px-4 py-12"><section className="mx-auto max-w-md rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
      <h1 className="text-3xl font-bold">Verify email</h1><p className="mt-2 text-sm text-gray-500">Enter the 6-digit OTP sent to your email.</p>
      {error && <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}
      {message && <div className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{message}</div>}
      <form onSubmit={submit} className="mt-6 space-y-4">
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border border-gray-200 px-4 py-3" />
        <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="6-digit OTP" className="w-full rounded-xl border border-gray-200 px-4 py-3 text-center text-2xl font-bold tracking-[0.4em]" />
        <button disabled={loading} className="w-full rounded-xl bg-gray-900 py-3.5 font-bold text-white">{loading ? "Verifying..." : "Verify email"}</button>
      </form>
      <button type="button" onClick={resend} className="mt-5 w-full text-sm font-bold text-accent">Resend OTP</button>
    </section></main>
  );
}

export default function VerifyEmailPage() {
  return <Suspense fallback={<main className="min-h-[70vh] px-4 py-12"><p className="text-center text-gray-500">Loading...</p></main>}><VerifyEmailForm /></Suspense>;
}
