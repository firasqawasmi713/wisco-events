import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  Users,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import {
  formatEventDate,
  formatEventTime,
  formatJod,
  normalizeEventRow,
} from "@/lib/format";
import type { EventRecord } from "@/types/database";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { BookingFlow } from "@/components/BookingFlow";

export const dynamic = "force-dynamic";

export default async function EventDetailPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const event = normalizeEventRow(data) as EventRecord;
  const remaining = Math.max(0, event.capacity - event.confirmed_tickets);
  const fillPct = Math.min(
    100,
    Math.round((event.confirmed_tickets / Math.max(1, event.capacity)) * 100)
  );

  return (
    <>
      <Navbar active="events" />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#525866] hover:text-[#0F3D33] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to all gatherings</span>
          </Link>

          <div className="mt-6 grid gap-8 lg:grid-cols-12 lg:items-start">
            {/* Left column: Event details */}
            <div className="lg:col-span-7 space-y-6">
              <div className="overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white shadow-sm">
                <div className="relative h-64 w-full bg-[#182B26] sm:h-80">
                  {event.image_url ? (
                    <img
                      src={event.image_url}
                      alt={event.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-[#0F3D33] to-[#245348]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141619]/80 via-[#141619]/25 to-transparent" />
                  <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#F7F5F0] px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em] text-[#0F3D33]">
                      {event.category}
                    </span>
                    <span className="rounded-full bg-[#141619]/75 px-3 py-1 text-xs font-medium text-[#F6EFE0] backdrop-blur-sm">
                      General Admission · No Seat Selection
                    </span>
                  </div>
                  <div className="absolute bottom-5 left-5 right-5">
                    <h1 className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
                      {event.title}
                    </h1>
                  </div>
                </div>

                <div className="grid gap-4 border-b border-[#EEEAE0] bg-[#FAF8F3] p-5 sm:grid-cols-3">
                  <div className="flex items-start gap-2.5">
                    <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A3E]" />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                        Date
                      </div>
                      <div className="text-sm font-semibold text-[#141619]">
                        {formatEventDate(event.event_date)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A3E]" />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                        Schedule
                      </div>
                      <div className="text-sm font-semibold text-[#141619]">
                        {formatEventTime(event.event_date, event.end_date)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#B58A3E]" />
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6B7280]">
                        Venue
                      </div>
                      <div className="text-sm font-semibold text-[#141619]">
                        {event.venue_name}
                      </div>
                      <div className="text-xs text-[#525866]">
                        {event.address ? `${event.address}, ` : ""}
                        {event.city}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-6">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#141619]">
                      About This Gathering
                    </h2>
                    <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-[#4A4F57] sm:text-base">
                      {event.description}
                    </p>
                  </div>

                  {event.highlights.length > 0 ? (
                    <div className="border-t border-[#EEEAE0] pt-5">
                      <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#B58A3E]">
                        What&apos;s Included
                      </h3>
                      <ul className="mt-3 space-y-2.5">
                        {event.highlights.map((highlight, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-sm text-[#374151]"
                          >
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D33]" />
                            <span>{highlight}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="rounded-xl border border-[#DFD8CA] bg-[#F7F5F0] p-4">
                    <div className="flex items-start gap-3">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0F3D33]" />
                      <div className="text-xs leading-relaxed text-[#4A4F57]">
                        <strong className="text-[#141619]">
                          Open-Admission Business Format:
                        </strong>{" "}
                        There are no reserved or numbered seats. Confirmed pass
                        holders enjoy open-floor access to all sessions,
                        networking lounges, and hospitality receptions.
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#EEEAE0] pt-5">
                    <div className="flex items-center gap-2 text-sm text-[#374151]">
                      <Users className="h-4 w-4 text-[#0F3D33]" />
                      <span>
                        <strong className="font-mono-nums text-[#141619]">
                          {remaining}
                        </strong>{" "}
                        of{" "}
                        <span className="font-mono-nums">{event.capacity}</span>{" "}
                        passes remaining ({fillPct}% confirmed)
                      </span>
                    </div>
                    <div className="font-mono-nums text-base font-bold text-[#0F3D33]">
                      {formatJod(event.price_jod)} / ticket
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right column: Sticky 4-step Ticket Booking Flow */}
            <div className="lg:col-span-5 lg:sticky lg:top-24">
              <BookingFlow event={event} />
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
