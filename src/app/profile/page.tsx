"use client";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";

type Profile = { name: string; phone: string; email: string; company: string; address: string; city: string; state: string; pincode: string };

export default function ProfilePage() {
  const router = useRouter(); const [profile, setProfile] = useState<Profile>({ name: "", phone: "", email: "", company: "", address: "", city: "", state: "", pincode: "" }); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  const [passwords, setPasswords] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  useEffect(() => { fetch("/api/user/me").then(async (response) => { if (!response.ok) { router.replace("/login"); return; } const data = await response.json(); setProfile(data.user); }); }, [router]);
  const update = async (event: FormEvent) => { event.preventDefault(); setError(""); setMessage("");
    const response = await fetch("/api/user/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(profile) }); const data = await response.json();
    if (!response.ok) setError(data.error || "Update failed."); else setMessage("Profile updated.");
  };
  const changePassword = async (event: FormEvent) => {
    event.preventDefault(); setError(""); setMessage("");
    if (passwords.newPassword !== passwords.confirmPassword) return setError("New passwords do not match.");
    const response = await fetch("/api/user/profile", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(passwords) });
    const data = await response.json();
    if (!response.ok) setError(data.error || "Password change failed.");
    else { setMessage("Password changed successfully."); setPasswords({ currentPassword: "", newPassword: "", confirmPassword: "" }); }
  };
  return <main className="min-h-[70vh] px-4 py-10"><section className="mx-auto max-w-2xl rounded-3xl border border-gray-100 bg-white p-6 shadow-xl sm:p-10">
    <h1 className="text-3xl font-bold">My profile</h1>{error && <div className="mt-5 rounded-xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-600">{error}</div>}{message && <div className="mt-5 rounded-xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-700">{message}</div>}
    <form onSubmit={update} className="mt-6 grid gap-4 sm:grid-cols-2">
      {(["name","phone","company","address","city","state","pincode"] as (keyof Profile)[]).map((field) => <label key={field} className={field === "address" ? "sm:col-span-2" : ""}><span className="mb-2 block text-xs font-bold uppercase text-gray-500">{field}</span><input required={field === "name" || field === "phone"} value={profile[field] || ""} onChange={(e) => setProfile((current) => ({ ...current, [field]: e.target.value }))} className="w-full rounded-xl border border-gray-200 px-4 py-3" /></label>)}
      <label className="sm:col-span-2"><span className="mb-2 block text-xs font-bold uppercase text-gray-500">Email</span><input value={profile.email} disabled className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-gray-500" /></label>
      <button className="sm:col-span-2 rounded-xl bg-gray-900 py-3.5 font-bold text-white">Save profile</button>
    </form>
    <form onSubmit={changePassword} className="mt-10 grid gap-4 border-t border-gray-100 pt-8 sm:grid-cols-2">
      <h2 className="sm:col-span-2 text-xl font-bold">Change password</h2>
      {(["currentPassword", "newPassword", "confirmPassword"] as const).map((field) => (
        <label key={field} className={field === "confirmPassword" ? "sm:col-span-2" : ""}>
          <span className="mb-2 block text-xs font-bold uppercase text-gray-500">{field === "currentPassword" ? "Current password" : field === "newPassword" ? "New password" : "Confirm password"}</span>
          <input required type="password" value={passwords[field]} onChange={(e) => setPasswords((current) => ({ ...current, [field]: e.target.value }))} className="w-full rounded-xl border border-gray-200 px-4 py-3" />
        </label>
      ))}
      <button className="sm:col-span-2 rounded-xl border border-gray-900 py-3.5 font-bold text-gray-900">Change password</button>
    </form>
  </section></main>;
}
