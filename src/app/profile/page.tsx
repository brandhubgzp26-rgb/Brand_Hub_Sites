"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle, LockKeyhole, Mail, Phone, ShieldCheck, UserRound } from "lucide-react";

type Profile = {
  name: string;
  phone: string;
  email: string;
  company: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};

const profileFields: Array<{ key: "company" | "address" | "city" | "state" | "pincode"; label: string }> = [
  { key: "company", label: "Company (optional)" },
  { key: "address", label: "Billing address" },
  { key: "city", label: "City" },
  { key: "state", label: "State" },
  { key: "pincode", label: "Pincode" },
];

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile>({ name: "", phone: "", email: "", company: "", address: "", city: "", state: "", pincode: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [savingPassword, setSavingPassword] = useState(false);
  const [emailEditOpen, setEmailEditOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");
  const [emailOtp, setEmailOtp] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/user/me")
      .then(async (response) => {
        if (!response.ok) {
          router.replace("/login");
          return;
        }
        const data = await response.json();
        if (active) setProfile(data.user);
      })
      .catch(() => {
        if (active) setError("Unable to load your profile. Please refresh and try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [router]);

  useEffect(() => {
    if (loading || !window.location.hash) return;
    const targetId = window.location.hash.slice(1);
    const timer = window.setTimeout(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    return () => window.clearTimeout(timer);
  }, [loading]);

  const update = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSavingProfile(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/user/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Profile update failed.");
        return;
      }
      setMessage("Your profile details have been updated.");
      window.dispatchEvent(new Event("customer-session-changed"));
    } catch {
      setError("Unable to update your profile. Please try again.");
    } finally {
      setSavingProfile(false);
    }
  };

  const sendEmailCode = async () => {
    const email = newEmail.trim().toLowerCase();
    setEmailBusy(true);
    setEmailError("");
    setEmailMessage("");
    try {
      const response = await fetch("/api/user/profile/email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) {
        setEmailError(data.error || "Unable to send a verification code.");
        return;
      }
      setVerificationEmail(email);
      setEmailOtp("");
      setEmailMessage(`Verification code sent to ${email}.`);
    } catch {
      setEmailError("Unable to send a verification code. Please try again.");
    } finally {
      setEmailBusy(false);
    }
  };

  const confirmEmail = async () => {
    setEmailBusy(true);
    setError("");
    setMessage("");
    setEmailError("");
    setEmailMessage("");
    try {
      const response = await fetch("/api/user/profile/email", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationEmail, otp: emailOtp }),
      });
      const data = await response.json();
      if (!response.ok) {
        setEmailError(data.error || "Unable to update your email.");
        return;
      }
      setProfile((current) => ({ ...current, email: data.user.email }));
      setNewEmail("");
      setVerificationEmail("");
      setEmailOtp("");
      setEmailEditOpen(false);
      setMessage("Your email address has been verified and updated.");
      window.dispatchEvent(new Event("customer-session-changed"));
    } catch {
      setEmailError("Unable to update your email. Please try again.");
    } finally {
      setEmailBusy(false);
    }
  };

  const changePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setMessage("");
    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    setSavingPassword(true);
    try {
      const response = await fetch("/api/user/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwords),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || "Password change failed.");
        return;
      }
      setMessage("Your password has been changed.");
      setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch {
      setError("Unable to change your password. Please try again.");
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return <main className="min-h-[65vh] bg-slate-50 px-4 py-10"><div className="mx-auto max-w-4xl animate-pulse space-y-4"><div className="h-28 rounded-3xl bg-slate-200" /><div className="h-80 rounded-3xl bg-slate-200" /></div></main>;
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <Link href="/dashboard" className="mb-5 inline-flex items-center gap-2 text-sm font-bold text-slate-600 transition hover:text-primary">
          <ArrowLeft size={16} /> Back to overview
        </Link>
        <header className="rounded-3xl bg-gradient-to-r from-primary to-primary-dark px-6 py-7 text-white shadow-lg sm:px-8">
          <div className="flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15"><UserRound size={23} /></span>
            <div><p className="text-sm font-semibold text-blue-100">Customer account</p><h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Profile &amp; security</h1></div>
          </div>
          <p className="mt-4 max-w-xl text-sm leading-6 text-blue-100">Update your contact details and keep your Brand Hub account secure.</p>
        </header>

        {(error || message) && (
          <p role={error ? "alert" : "status"} className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
            {error || message}
          </p>
        )}

        <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary"><UserRound size={19} /></span>
            <div><h2 className="text-lg font-extrabold text-slate-900">Personal information</h2><p className="mt-1 text-sm text-slate-500">Keep your name and contact details current.</p></div>
          </div>
          <form onSubmit={update} className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Full name
              <input required maxLength={100} value={profile.name} onChange={(event) => setProfile((current) => ({ ...current, name: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              Mobile number
              <input required type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength={10} value={profile.phone} onChange={(event) => setProfile((current) => ({ ...current, phone: event.target.value.replace(/\D/g, "").slice(0, 10) }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
            </label>
            {profileFields.map((field) => (
              <label key={field.key} className={`block text-sm font-semibold text-slate-700 ${field.key === "address" ? "sm:col-span-2" : ""}`}>
                {field.label}
                <input value={profile[field.key] || ""} onChange={(event) => setProfile((current) => ({ ...current, [field.key]: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
              </label>
            ))}
            <button type="submit" disabled={savingProfile} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 font-bold text-white transition hover:bg-primary-dark disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
              {savingProfile ? "Saving..." : "Save profile"} <CheckCircle size={17} />
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-5">
            <span className="block text-sm font-semibold text-slate-700">Email address</span>
            <div className="mt-2 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
              <Mail size={17} className="shrink-0 text-slate-400" />
              <span className="min-w-0 flex-1 break-all text-sm font-medium text-slate-700">{profile.email}</span>
              <button type="button" onClick={() => { setEmailEditOpen((open) => !open); setNewEmail(""); setVerificationEmail(""); setEmailOtp(""); setEmailError(""); setEmailMessage(""); }} className="text-sm font-bold text-primary hover:underline">
                {emailEditOpen ? "Cancel" : "Change email"}
              </button>
            </div>
            {emailEditOpen && (
              <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
                <p className="text-sm font-bold text-slate-900">Verify your new email</p>
                <p className="mt-1 text-xs leading-5 text-slate-600">We&apos;ll send a one-time code to the new address before changing your login email.</p>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input type="email" required value={newEmail} onChange={(event) => { setNewEmail(event.target.value); setVerificationEmail(""); setEmailOtp(""); setEmailMessage(""); setEmailError(""); }} placeholder="new@email.com" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
                  <button type="button" disabled={emailBusy || !newEmail.trim()} onClick={() => void sendEmailCode()} className="rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50">
                    {emailBusy ? "Please wait..." : verificationEmail ? "Send new code" : "Send verification code"}
                  </button>
                </div>
                {verificationEmail && (
                  <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                    <input inputMode="numeric" maxLength={6} value={emailOtp} onChange={(event) => setEmailOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="6-digit code" aria-label="Email verification code" className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm tracking-[0.3em] outline-none focus:border-primary focus:ring-4 focus:ring-primary/10" />
                    <button type="button" onClick={() => void confirmEmail()} disabled={emailBusy || emailOtp.length !== 6} className="rounded-xl bg-slate-900 px-4 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
                      {emailBusy ? "Verifying..." : "Verify & update"}
                    </button>
                  </div>
                )}
                {emailError && <p role="alert" className="mt-3 text-sm font-semibold text-red-700">{emailError}</p>}
                {emailMessage && <p role="status" className="mt-3 text-sm font-semibold text-emerald-700">{emailMessage}</p>}
              </div>
            )}
          </div>
        </section>

        <section id="security" className="mt-5 scroll-mt-24 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="mb-6 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-accent"><ShieldCheck size={19} /></span>
            <div><h2 className="text-lg font-extrabold text-slate-900">Password &amp; security</h2><p className="mt-1 text-sm text-slate-500">Use a strong password that you don&apos;t use elsewhere.</p></div>
          </div>
          <form onSubmit={changePassword} className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-700">
              Current password
              <input required type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords((current) => ({ ...current, currentPassword: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
            </label>
            <label className="block text-sm font-semibold text-slate-700">
              New password
              <input required minLength={8} type="password" autoComplete="new-password" value={passwords.newPassword} onChange={(event) => setPasswords((current) => ({ ...current, newPassword: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10" />
            </label>
            <label className="block text-sm font-semibold text-slate-700 sm:col-span-2">
              Confirm new password
              <input required minLength={8} type="password" autoComplete="new-password" value={passwords.confirmPassword} onChange={(event) => setPasswords((current) => ({ ...current, confirmPassword: event.target.value }))} className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/10 sm:max-w-[calc(50%-0.5rem)]" />
            </label>
            <button type="submit" disabled={savingPassword} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 py-3 font-bold text-slate-700 transition hover:border-primary hover:text-primary disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
              {savingPassword ? "Updating..." : "Update password"} <LockKeyhole size={17} />
            </button>
          </form>
          <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500"><Phone size={14} /> Keep your mobile number up to date for order support.</div>
        </section>
      </div>
    </main>
  );
}
