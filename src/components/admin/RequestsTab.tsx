"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  Mail,
  Phone,
  Search,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type {
  EventRecord,
  ReservationRecord,
  ReservationStatus,
} from "@/types/database";
import { formatEventDate, formatJod, formatRelativeDateTime } from "@/lib/format";

interface RequestsTabProps {
  events: EventRecord[];
  reservations: ReservationRecord[];
  onRefresh: () => Promise<void>;
}

export function RequestsTab({
  events,
  reservations,
  onRefresh,
}: RequestsTabProps) {
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">("pending");
  const [eventFilter, setEventFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const counts = useMemo(() => {
    let pending = 0;
    let confirmed = 0;
    let rejected = 0;
    for (const r of reservations) {
      if (r.status === "pending") pending += 1;
      else if (r.status === "confirmed") confirmed += 1;
      else rejected += 1;
    }
    return { pending, confirmed, rejected, all: reservations.length };
  }, [reservations]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reservations.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (eventFilter !== "all" && r.event_id !== eventFilter) return false;
      if (!q) return true;
      return (
        r.reference_code.toLowerCase().includes(q) ||
        r.full_name.toLowerCase().includes(q) ||
        r.company_name.toLowerCase().includes(q) ||
        r.job_position.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.mobile_phone.toLowerCase().includes(q)
      );
    });
  }, [reservations, statusFilter, eventFilter, searchQuery]);

  async function handleReview(
    reservation: ReservationRecord,
    decision: "confirmed" | "rejected"
  ) {
    setError(null);
    setFeedback(null);
    setBusyId(reservation.id);

    try {
      const adminNotes = (notesById[reservation.id] ?? reservation.admin_notes ?? "").trim();
      const res = await fetch(`/api/admin/reservations/${reservation.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: decision,
          adminNotes: adminNotes || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update reservation status.");
        return;
      }

      setFeedback(
        decision === "confirmed"
          ? `Approved ${reservation.reference_code} (${reservation.full_name}) — ticket confirmed!${
              data.emailNotified ? " Confirmation email sent." : ""
            }`
          : `Marked ${reservation.reference_code} (${reservation.full_name}) as rejected.`
      );
      await onRefresh();
    } catch {
      setError("Network error while updating reservation.");
    } finally {
      setBusyId(null);
    }
  }

  function exportConfirmedCsv() {
    const rows = reservations.filter((r) => r.status === "confirmed");
    const header = [
      "Reference Code",
      "Event",
      "Full Name",
      "Job Position",
      "Company",
      "Email",
      "Mobile Phone",
      "Passes",
      "Total (JOD)",
      "Confirmed At",
    ];
    const csvLines = [
      header.join(","),
      ...rows.map((r) =>
        [
          r.reference_code,
          r.events?.title ?? "",
          r.full_name,
          r.job_position,
          r.company_name,
          r.email,
          r.mobile_phone,
          r.quantity,
          r.total_amount_jod.toFixed(2),
          r.reviewed_at ?? "",
        ]
          .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
          .join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `wisco-confirmed-attendees-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      {/* CliQ Verification Guidance Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#D8C7A4] bg-[#FAF4E6] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0F3D33] text-[#E2C282]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold text-[#141619]">
              CliQ Payment Verification Queue
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#5C4924]">
              Confirm incoming transfers in your bank statement for CliQ alias{" "}
              <strong className="font-mono-nums text-[#0F3D33]">WISCO</strong>{" "}
              matching the attendee&apos;s exact JOD amount and{" "}
              <span className="font-mono-nums font-semibold">WSC-XXXXXX</span>{" "}
              reference before clicking <strong>Accept Payment</strong>.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={exportConfirmedCsv}
          disabled={counts.confirmed === 0}
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#C9B791] bg-white px-4 py-2 text-xs font-semibold text-[#141619] hover:border-[#0F3D33] disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5 text-[#0F3D33]" />
          <span>Export Confirmed CSV ({counts.confirmed})</span>
        </button>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: "pending", label: "Pending", count: counts.pending },
              { key: "confirmed", label: "Confirmed", count: counts.confirmed },
              { key: "rejected", label: "Rejected", count: counts.rejected },
              { key: "all", label: "All", count: counts.all },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#0F3D33] text-white"
                    : "border border-[#D6CFC2] bg-white text-[#4A4F57] hover:border-[#0F3D33]/40"
                }`}
              >
                <span>{item.label}</span>
                <span
                  className={`font-mono-nums rounded-full px-1.5 py-0.5 text-[10px] ${
                    active
                      ? "bg-white/20 text-white"
                      : item.key === "pending" && item.count > 0
                      ? "bg-amber-100 text-amber-900"
                      : "bg-[#EFECE4] text-[#525866]"
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            aria-label="Filter by gathering"
            className="rounded-xl border border-[#D6CFC2] bg-white px-3.5 py-2 text-xs font-medium text-[#141619] focus:border-[#0F3D33] focus:outline-none"
          >
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev.id} value={ev.id}>
                {ev.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ref, name, company..."
              className="w-full rounded-xl border border-[#D6CFC2] bg-white py-2 pl-9 pr-3 text-xs text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none sm:w-56"
            />
          </div>
        </div>
      </div>

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      ) : null}

      {feedback ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {feedback}
        </div>
      ) : null}

      {/* Requests Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D6CFC2] bg-white p-12 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-[#0F3D33]" />
          <h3 className="font-display mt-3 text-xl font-semibold text-[#141619]">
            {statusFilter === "pending"
              ? "No pending CliQ requests"
              : "No matching ticket requests"}
          </h3>
          <p className="mt-1 text-sm text-[#525866]">
            {statusFilter === "pending"
              ? "All submitted ticket requests have been reviewed."
              : "Try adjusting your status or search filters."}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((req) => {
            const isBusy = busyId === req.id;
            const noteVal = notesById[req.id] ?? req.admin_notes ?? "";

            return (
              <div
                key={req.id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition-all ${
                  req.status === "pending"
                    ? "border-amber-300/90"
                    : "border-[#E4DFD4]"
                }`}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  {/* Left: Attendee & Event Details */}
                  <div className="space-y-3 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-nums rounded-lg bg-[#0F3D33] px-2.5 py-1 text-xs font-bold text-[#F6EFE0]">
                        {req.reference_code}
                      </span>

                      {req.status === "pending" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                          <Clock className="h-3 w-3" />
                          Pending CliQ Verification
                        </span>
                      ) : req.status === "confirmed" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                          <CheckCircle2 className="h-3 w-3" />
                          Confirmed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-800">
                          <XCircle className="h-3 w-3" />
                          Rejected
                        </span>
                      )}

                      <span className="text-xs text-[#6B7280]">
                        Submitted {formatRelativeDateTime(req.created_at)}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-display text-xl font-semibold text-[#141619]">
                        {req.full_name}
                      </h3>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#4A4F57]">
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Briefcase className="h-3.5 w-3.5 text-[#B58A3E]" />
                          {req.job_position}
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium">
                          <Building2 className="h-3.5 w-3.5 text-[#B58A3E]" />
                          {req.company_name}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Mail className="h-3.5 w-3.5 text-[#0F3D33]" />
                          {req.email}
                          {req.email_verified ? (
                            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800">
                              PIN Verified
                            </span>
                          ) : null}
                        </span>
                        <span className="font-mono-nums inline-flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-[#0F3D33]" />
                          {req.mobile_phone}
                        </span>
                      </div>
                    </div>

                    <div className="inline-flex flex-wrap items-center gap-2 rounded-xl bg-[#F7F5F0] px-3.5 py-2 text-xs text-[#374151]">
                      <strong className="text-[#141619]">
                        {req.events?.title ?? "Event"}
                      </strong>
                      {req.events?.event_date ? (
                        <>
                          <span className="text-[#C4BCB0]">·</span>
                          <span>{formatEventDate(req.events.event_date)}</span>
                        </>
                      ) : null}
                      <span className="text-[#C4BCB0]">·</span>
                      <span className="font-mono-nums font-semibold">
                        {req.quantity} pass(es) × {formatJod(req.unit_price_jod)}
                      </span>
                    </div>
                  </div>

                  {/* Right: Payment Amount & Accept / Reject Controls */}
                  <div className="flex flex-col gap-3 rounded-xl border border-[#EAE4D7] bg-[#FAF8F3] p-4 lg:w-80 shrink-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-[#525866]">
                        CliQ Transfer ({req.cliq_alias})
                      </span>
                      <span className="font-mono-nums text-lg font-bold text-[#0F3D33]">
                        {formatJod(req.total_amount_jod)}
                      </span>
                    </div>

                    <input
                      type="text"
                      value={noteVal}
                      disabled={isBusy}
                      onChange={(e) =>
                        setNotesById((prev) => ({
                          ...prev,
                          [req.id]: e.target.value,
                        }))
                      }
                      placeholder="Optional note (e.g., CliQ bank ref #)"
                      className="w-full rounded-lg border border-[#D6CFC2] bg-white px-3 py-1.5 text-xs text-[#141619] placeholder:text-[#9CA3AF] focus:border-[#0F3D33] focus:outline-none"
                    />

                    {req.status === "pending" ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReview(req, "confirmed")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F3D33] px-3 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#175749] disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          )}
                          <span>Accept Payment</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleReview(req, "rejected")}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                        <span>
                          Reviewed{" "}
                          {req.reviewed_at
                            ? formatRelativeDateTime(req.reviewed_at)
                            : ""}
                        </span>
                        {req.status === "rejected" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(req, "confirmed")}
                            className="font-semibold text-[#0F3D33] hover:underline"
                          >
                            Approve instead
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleReview(req, "rejected")}
                            className="font-semibold text-red-700 hover:underline"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
