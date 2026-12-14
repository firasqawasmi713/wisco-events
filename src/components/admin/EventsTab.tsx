"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  ExternalLink,
  Loader2,
  MapPin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { EventRecord, EventStatus } from "@/types/database";
import { formatEventDate, formatJod } from "@/lib/format";

interface EventsTabProps {
  events: EventRecord[];
  onRefresh: () => Promise<void>;
}

const IMAGE_PRESETS = [
  {
    label: "Executive Ballroom",
    url: "https://images.unsplash.com/photo-1511578314322-379afb476865?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Summit Stage",
    url: "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Founders Dinner",
    url: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Business Forum",
    url: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80",
  },
];

const CATEGORIES = [
  "Executive Roundtable",
  "Leadership Summit",
  "Founders Dinner",
  "Industry Forum",
  "Networking Mixer",
  "Private Briefing",
];

export function EventsTab({ events, onRefresh }: EventsTabProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyEventId, setBusyEventId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EventRecord | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [eventDate, setEventDate] = useState("2027-04-15T18:30");
  const [endDate, setEndDate] = useState("2027-04-15T21:30");
  const [venueName, setVenueName] = useState("");
  const [city, setCity] = useState("Amman");
  const [address, setAddress] = useState("");
  const [priceJod, setPriceJod] = useState("50");
  const [capacity, setCapacity] = useState("80");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [imageUrl, setImageUrl] = useState(IMAGE_PRESETS[0].url);
  const [highlightsText, setHighlightsText] = useState(
    "Open-floor executive networking (no assigned seats)\nModerated founder & leadership Q&A\nHospitality reception included"
  );
  const [status, setStatus] = useState<EventStatus>("published");

  function resetForm() {
    setTitle("");
    setVenueName("");
    setAddress("");
    setSummary("");
    setDescription("");
    setPriceJod("50");
    setCapacity("80");
    setStatus("published");
  }

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    try {
      const highlights = highlightsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const res = await fetch("/api/admin/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          eventDate,
          endDate: endDate || null,
          venueName,
          city,
          address: address || null,
          priceJod: Number(priceJod),
          capacity: Number(capacity),
          summary,
          description,
          imageUrl: imageUrl || null,
          highlights,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create event.");
        return;
      }

      resetForm();
      setShowCreateForm(false);
      setSuccessMsg(`Created "${data.event.title}" successfully.`);
      await onRefresh();
    } catch {
      setError("Network error while creating event.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusChange(eventId: string, nextStatus: EventStatus) {
    setError(null);
    setSuccessMsg(null);
    setBusyEventId(eventId);
    try {
      const res = await fetch(`/api/admin/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to update event status.");
        return;
      }
      setSuccessMsg(`Updated status for "${data.event.title}" to ${nextStatus}.`);
      await onRefresh();
    } catch {
      setError("Network error while updating event.");
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setError(null);
    setSuccessMsg(null);
    setBusyEventId(deleteTarget.id);
    try {
      const res = await fetch(`/api/admin/events/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete event.");
        return;
      }
      setSuccessMsg(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await onRefresh();
    } catch {
      setError("Network error while deleting event.");
    } finally {
      setBusyEventId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#141619]">
            Manage Business Gatherings
          </h2>
          <p className="text-sm text-[#525866]">
            Add new open-admission events, switch publication status, or delete
            gatherings.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError(null);
            setShowCreateForm((prev) => !prev);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#175749] transition-colors"
        >
          {showCreateForm ? (
            <>
              <X className="h-4 w-4" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" />
              <span>Add New Event</span>
            </>
          )}
        </button>
      </div>

      {error ? (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      ) : null}

      {successMsg ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {successMsg}
        </div>
      ) : null}

      {/* Add New Event Form */}
      {showCreateForm ? (
        <form
          onSubmit={handleCreateEvent}
          className="rounded-2xl border border-[#DFD8CA] bg-white p-6 shadow-sm space-y-5"
        >
          <div className="border-b border-[#EEEAE0] pb-4">
            <h3 className="font-display text-xl font-semibold text-[#141619]">
              Create New Business Gathering
            </h3>
            <p className="text-xs text-[#525866]">
              All WISCO gatherings use open-floor admission with no assigned
              seating.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Event Title *
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Amman Executive AI & Strategy Forum"
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC2] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Publication Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EventStatus)}
                className="w-full rounded-xl border border-[#D6CFC2] bg-white px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              >
                <option value="published">Published (Live on storefront)</option>
                <option value="draft">Draft (Hidden from public)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Start Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                End Date & Time
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Venue Name *
              </label>
              <input
                type="text"
                required
                value={venueName}
                onChange={(e) => setVenueName(e.target.value)}
                placeholder="e.g., Four Seasons Hotel Amman"
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                  Street / District
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="5th Circle"
                  className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Ticket Price (JOD) *
              </label>
              <input
                type="number"
                required
                min="0"
                step="0.5"
                value={priceJod}
                onChange={(e) => setPriceJod(e.target.value)}
                className="font-mono-nums w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Total Pass Capacity *
              </label>
              <input
                type="number"
                required
                min="1"
                step="1"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="font-mono-nums w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Short Summary *
              </label>
              <input
                type="text"
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="One-sentence executive pitch shown on event cards"
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Full Description *
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe who should attend, discussion topics, and networking structure..."
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Highlights (one bullet per line)
              </label>
              <textarea
                rows={3}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.08em] text-[#374151]">
                Cover Image URL
              </label>
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-xl border border-[#D6CFC2] px-3.5 py-2.5 text-sm focus:border-[#0F3D33] focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {IMAGE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setImageUrl(preset.url)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      imageUrl === preset.url
                        ? "border-[#0F3D33] bg-[#E6F1EE] text-[#0F3D33]"
                        : "border-[#DDD6C7] bg-[#FAF8F3] text-[#4A4F57] hover:border-[#0F3D33]/40"
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#EEEAE0] pt-4">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-xl border border-[#D6CFC2] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#FAF8F3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F3D33] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#175749] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Publish Gathering</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : null}

      {/* Existing Events List */}
      <div className="grid gap-4">
        {events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6CFC2] bg-white p-12 text-center text-sm text-[#525866]">
            No events created yet. Click &ldquo;Add New Event&rdquo; above to launch your first gathering.
          </div>
        ) : (
          events.map((ev) => {
            const isBusy = busyEventId === ev.id;
            return (
              <div
                key={ev.id}
                className="flex flex-col gap-4 rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <div className="hidden h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-[#182B26] sm:block">
                    {ev.image_url ? (
                      <img
                        src={ev.image_url}
                        alt={ev.title}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#F6EFE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#8B6523]">
                        {ev.category}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          ev.status === "published"
                            ? "bg-emerald-100 text-emerald-900"
                            : ev.status === "draft"
                            ? "bg-slate-100 text-slate-700"
                            : "bg-red-100 text-red-800"
                        }`}
                      >
                        {ev.status}
                      </span>
                    </div>
                    <h3 className="font-display mt-1.5 text-lg font-semibold text-[#141619]">
                      {ev.title}
                    </h3>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#525866]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-[#B58A3E]" />
                        {formatEventDate(ev.event_date)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-[#B58A3E]" />
                        {ev.venue_name}, {ev.city}
                      </span>
                      <span className="font-mono-nums font-semibold text-[#0F3D33]">
                        {formatJod(ev.price_jod)}
                      </span>
                      <span className="font-mono-nums">
                        {ev.confirmed_tickets}/{ev.capacity} confirmed ·{" "}
                        {ev.pending_tickets} pending
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={ev.status}
                    disabled={isBusy}
                    aria-label={`Change status for ${ev.title}`}
                    onChange={(e) =>
                      handleStatusChange(ev.id, e.target.value as EventStatus)
                    }
                    className="rounded-xl border border-[#D6CFC2] bg-[#FAF8F3] px-3 py-2 text-xs font-semibold text-[#141619] focus:border-[#0F3D33] focus:outline-none"
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  {ev.status === "published" ? (
                    <Link
                      href={`/events/${ev.slug}`}
                      target="_blank"
                      className="inline-flex items-center gap-1 rounded-xl border border-[#D6CFC2] bg-white px-3 py-2 text-xs font-semibold text-[#374151] hover:border-[#0F3D33]"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => setDeleteTarget(ev)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget ? (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-xl">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                <Trash2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-xl font-semibold text-[#141619]">
                  Delete Gathering?
                </h3>
                <p className="mt-1 text-sm text-[#525866]">
                  Are you sure you want to permanently delete{" "}
                  <strong className="text-[#141619]">{deleteTarget.title}</strong>?
                  {deleteTarget.confirmed_tickets + deleteTarget.pending_tickets > 0
                    ? ` This will also delete ${
                        deleteTarget.confirmed_tickets + deleteTarget.pending_tickets
                      } associated ticket reservation(s).`
                    : ""}
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl border border-[#D6CFC2] px-4 py-2 text-sm font-semibold text-[#374151] hover:bg-[#FAF8F3]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyEventId === deleteTarget.id}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {busyEventId === deleteTarget.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : null}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
