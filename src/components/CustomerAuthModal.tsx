"use client";

import { FormEvent, useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Phone, User, X } from "lucide-react";
import Link from "next/link";

type Props = {
  open: boolean;
  initialMode?: "login" | "register";
  onClose: () => void;
  onAuthenticated: () => void;
};

export default function CustomerAuthModal({ open, initialMode = "login", onClose, onAuthenticated }: Props) {
  const [mode, setMode] = useState<"login" | "register" | "verify">(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);

  if (!open) return null;

  const resetForm = (nextMode: "login" | "register") => {
    setMode(nextMode);
    setError("");
    setMessage("");
  };

  const login = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/user/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED") {
          setMode("verify");
          setMessage("Your email is not verified. Enter the OTP sent to your email.");
        } else {
          setError(data.error || "Login failed.");
        }
        return;
      }
      window.dispatchEvent(new Event("customer-session-changed"));
      onAuthenticated();
    } catch {
      setError("Unable to login. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const register = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch("/api/user/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, password }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Registration failed.");
        return;
      }
      setMode("verify");
      setMessage("Account created. Enter the 6-digit OTP sent to your email.");
    } catch {
      setError("Unable to create account. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const verifyEmail = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/user/verify-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      setMode("login");
      setPassword("");
      setOtp("");
      setMessage("Email verified successfully. Login to continue.");
    } catch {
      setError("Unable to verify email.");
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/user/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "verification" }),
      });
      const data = await response.json();
      setMessage(response.ok ? "A new OTP has been sent." : data.error || "Unable to resend OTP.");
    } catch {
      setError("Unable to resend OTP.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center px-4 py-6" role="dialog" aria-modal="true" aria-label="Customer account">
      <button type="button" className="absolute inset-0 bg-slate-950/55 backdrop-blur-sm" onClick={onClose} aria-label="Close account popup" />
      <section className="relative max-h-[92vh] w-full max-w-[460px] overflow-y-auto rounded-[28px] border border-white/70 bg-white shadow-[0_30px_90px_rgba(15,23,42,0.28)]">
        <div className="relative overflow-hidden rounded-t-[28px] bg-gradient-to-br from-primary to-primary-dark px-7 py-6 text-white">
          <div className="absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10" />
          <button type="button" onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-white/80 transition hover:bg-white/10 hover:text-white" aria-label="Close">
            <X size={20} />
          </button>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-orange-200">Brand Hub Account</p>
          <h2 className="mt-2 text-2xl font-bold">{mode === "login" ? "Welcome back" : mode === "register" ? "Create your account" : "Verify email"}</h2>
        </div>

        <div className="p-6 sm:p-7">
          {mode !== "verify" && (
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button type="button" onClick={() => resetForm("login")} className={`rounded-lg py-2.5 text-sm font-bold transition ${mode === "login" ? "bg-white text-primary shadow-sm" : "text-slate-500"}`}>Login</button>
              <button type="button" onClick={() => resetForm("register")} className={`rounded-lg py-2.5 text-sm font-bold transition ${mode === "register" ? "bg-white text-primary shadow-sm" : "text-slate-500"}`}>Create account</button>
            </div>
          )}

          {error && <div className="mb-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}
          {message && <div className="mb-4 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{message}</div>}

          {mode === "login" && (
            <form onSubmit={login} className="space-y-4">
              <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Email</span><div className="relative"><Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="you@example.com" /></div></label>
              <label className="block"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Password</span><div className="relative"><LockKeyhole size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input required type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-11 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Your password" /><button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400" aria-label="Toggle password">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
              <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Secure sign-in</span><Link href="/forgot-password" onClick={onClose} className="font-bold text-primary">Forgot password?</Link></div>
              <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-60">{loading ? "Signing in..." : "Login"} {!loading && <ArrowRight size={18} />}</button>
            </form>
          )}

          {mode === "register" && (
            <form onSubmit={register} className="grid gap-4 sm:grid-cols-2">
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Full name</span><div className="relative"><User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Full name" /></div></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Email</span><div className="relative"><Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="you@example.com" /></div></label>
              <label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Mobile number</span><div className="relative"><Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" /><input required inputMode="numeric" maxLength={10} value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))} className="w-full rounded-xl border border-slate-200 py-3 pl-11 pr-4 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="10-digit number" /></div></label>
              <label><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Password</span><input required type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Min. 8 chars" /></label>
              <label><span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Confirm</span><input required type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" placeholder="Confirm" /></label>
              <button disabled={loading} className="sm:col-span-2 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-3.5 text-sm font-bold text-white transition hover:bg-primary-dark disabled:opacity-60">{loading ? "Creating account..." : "Create account"} {!loading && <ArrowRight size={18} />}</button>
            </form>
          )}

          {mode === "verify" && (
            <form onSubmit={verifyEmail} className="space-y-4">
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3 outline-none focus:border-primary" placeholder="Email" />
              <input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} className="w-full rounded-xl border border-slate-200 px-4 py-4 text-center text-2xl font-bold tracking-[0.45em] outline-none focus:border-primary" placeholder="000000" />
              <button disabled={loading} className="w-full rounded-xl bg-primary py-3.5 text-sm font-bold text-white disabled:opacity-60">{loading ? "Verifying..." : "Verify email"}</button>
              <button type="button" onClick={resendOtp} disabled={loading} className="w-full text-sm font-bold text-primary">Resend OTP</button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
