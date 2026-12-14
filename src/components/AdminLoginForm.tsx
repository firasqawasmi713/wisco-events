"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Loader2, Lock, Mail, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(signInError.message || "Invalid super admin credentials.");
        return;
      }

      const role = data.user?.app_metadata?.role;
      if (role !== "super_admin") {
        await supabase.auth.signOut();
        setError("This account does not have Super Admin permissions.");
        return;
      }

      router.push(nextPath.startsWith("/admin") ? nextPath : "/admin");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-2xl border border-[#DFD8CA] bg-white shadow-[0_14px_40px_rgba(15,61,51,0.08)]">
      <div className="bg-[#0F3D33] px-7 py-6 text-white">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#E2C282]">
          <ShieldCheck className="h-4 w-4" />
          <span>WISCO Super Admin</span>
        </div>
        <h1 className="font-display mt-2 text-2xl font-semibold">
          Sign in to Operations Console
        </h1>
        <p className="mt-1 text-xs text-[#CFE0DA]">
          Manage business gatherings, analyze ticket performance, and verify CliQ
          payments.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-7">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="adminEmail"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
          >
            Admin Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
            <input
              id="adminEmail"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@wisco-events.com"
              className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="adminPassword"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A919E]" />
            <input
              id="adminPassword"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#175749] disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Signing In...</span>
            </>
          ) : (
            <span>Sign In to Dashboard</span>
          )}
        </button>
      </form>
    </div>
  );
}
