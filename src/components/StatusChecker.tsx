"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Search,
  Ticket,
  XCircle,
} from "lucide-react";
import { formatEventDate, formatJod, formatRelativeDateTime } from "@/lib/format";

interface StatusPayload {
  referenceCode: string;
  status: "pending" | "confirmed" | "rejected";
  fullName: string;
  jobPosition: string;
  companyName: string;
  quantity: number;
  totalAmountJod: number;
  cliqAlias: string;
  reviewedAt: string | null;
  createdAt: string;
  event: {
    title: string;
    eventDate: string;
    venueName: string;
    city: string;
  };
}

export function StatusChecker() {
  const searchParams = useSearchParams();
  const initialRef = searchParams.get("ref") ?? "";
  const initialEmail = searchParams.get("email") ?? "";

  const [referenceCode, setReferenceCode] = useState(initialRef);
  const [email, setEmail] = useState(initialEmail);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<StatusPayload | null>(null);

  async function lookup(refValue: string, emailValue: string) {
    setError(null);
    setResult(null);
    setLoading(true);
    try {
      const res = await fetch("/api/reservations/status", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          referenceCode: refValue.trim(),
          email: emailValue.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Reservation not found.");
        return;
      }
      setResult(data.reservation);
    } catch {
      setError("Network error while checking status. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!initialRef || !initialEmail) return;
    let active = true;

    fetch("/api/reservations/status", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        referenceCode: initialRef.trim(),
        email: initialEmail.trim(),
      }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error || "Reservation not found.");
          return;
        }
        setResult(data.reservation);
      })
      .catch(() => {
        if (active) {
          setError("Network error while checking status. Please try again.");
        }
      });

    return () => {
      active = false;
    };
  }, [initialRef, initialEmail]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void lookup(referenceCode, email);
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0F3D33] text-[#E2C282]">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-semibold text-[#141619]">
              Track Your Ticket Reservation
            </h1>
            <p className="text-sm text-[#525866]">
              No sign-in required. Enter your reference code and email to verify
              payment approval.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="refCode"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
            >
              Reference Code
            </label>
            <input
              id="refCode"
              type="text"
              required
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value.toUpperCase())}
              placeholder="WSC-XXXXXX"
              className="font-mono-nums w-full rounded-xl border border-[#D6CFC2] bg-white px-3.5 py-2.5 text-sm uppercase text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
            />
          </div>

          <div>
            <label
              htmlFor="lookupEmail"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]"
            >
              Email Address
            </label>
            <input
              id="lookupEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full rounded-xl border border-[#D6CFC2] bg-white px-3.5 py-2.5 text-sm text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-3 text-sm font-semibold text-white hover:bg-[#175749] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Checking...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  <span>Check Reservation Status</span>
                </>
              )}
            </button>
          </div>
        </form>

        {error ? (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        ) : null}

        {result ? (
          <div className="mt-6 space-y-4 border-t border-[#EEEAE0] pt-6">
            {result.status === "confirmed" ? (
              <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5">
                <div className="flex items-center gap-2.5 text-emerald-900">
                  <CheckCircle2 className="h-6 w-6 text-emerald-700" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">
                      Payment Verified
                    </div>
                    <h2 className="font-display text-xl font-semibold">
                      Your Ticket Is Officially Reserved
                    </h2>
                  </div>
                </div>
                <p className="mt-2 text-sm text-emerald-800">
                  Present reference code{" "}
                  <strong className="font-mono-nums">{result.referenceCode}</strong>{" "}
                  at the registration desk. General admission — no assigned seats.
                </p>
              </div>
            ) : result.status === "pending" ? (
              <div className="rounded-2xl border-2 border-amber-400 bg-[#FFF8EB] p-5">
                <div className="flex items-center gap-2.5 text-amber-950">
                  <Clock className="h-6 w-6 text-amber-600" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.12em] text-amber-700">
                      Pending CliQ Verification
                    </div>
                    <h2 className="font-display text-xl font-semibold">
                      Not Reserved Yet — Awaiting CliQ Payment
                    </h2>
                  </div>
                </div>
                <p className="mt-2 text-sm text-amber-900">
                  Your ticket will <strong>NOT</strong> be reserved unless{" "}
                  <strong>{formatJod(result.totalAmountJod)}</strong> is sent via
                  CliQ to alias{" "}
                  <strong className="font-mono-nums">{result.cliqAlias}</strong>{" "}
                  with reference{" "}
                  <strong className="font-mono-nums">{result.referenceCode}</strong>.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-red-300 bg-red-50 p-5">
                <div className="flex items-center gap-2.5 text-red-900">
                  <XCircle className="h-6 w-6 text-red-600" />
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.12em] text-red-700">
                      Request Not Approved
                    </div>
                    <h2 className="font-display text-xl font-semibold">
                      Reservation Rejected
                    </h2>
                  </div>
                </div>
                <p className="mt-2 text-sm text-red-800">
                  Payment could not be verified for this ticket request. Please
                  contact WISCO support or submit a new reservation.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-[#EAE4D7] bg-[#F7F5F0] p-4 text-sm space-y-2">
              <div className="flex justify-between gap-4">
                <span className="text-[#525866]">Event</span>
                <strong className="text-right text-[#141619]">
                  {result.event.title}
                </strong>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#525866]">Date & Venue</span>
                <span className="text-right font-medium text-[#141619]">
                  {formatEventDate(result.event.eventDate)} ·{" "}
                  {result.event.venueName}, {result.event.city}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#525866]">Attendee</span>
                <span className="text-right font-medium text-[#141619]">
                  {result.fullName} ({result.jobPosition}, {result.companyName})
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-[#525866]">Passes & Total</span>
                <strong className="font-mono-nums text-[#0F3D33]">
                  {result.quantity} pass(es) · {formatJod(result.totalAmountJod)}
                </strong>
              </div>
              <div className="flex justify-between gap-4 text-xs text-[#6B7280]">
                <span>Submitted</span>
                <span>{formatRelativeDateTime(result.createdAt)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
