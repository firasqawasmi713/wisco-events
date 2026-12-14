import Link from "next/link";
import {
  ArrowDownRight,
  BadgeCheck,
  Building2,
  MailCheck,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { normalizeEventRow } from "@/lib/format";
import type { EventRecord } from "@/types/database";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { EventsExplorer } from "@/components/EventsExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .order("event_date", { ascending: true });

  const events: EventRecord[] = (data ?? []).map(
    (row) => normalizeEventRow(row) as EventRecord
  );

  const totalOpenSpots = events.reduce(
    (acc, ev) => acc + Math.max(0, ev.capacity - ev.confirmed_tickets),
    0
  );

  return (
    <>
      <Navbar active="events" />

      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="relative overflow-hidden border-b border-[#E4DFD4] bg-[#0F3D33] text-[#F7F5F0]">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                "linear-gradient(to right, #E2C282 1px, transparent 1px), linear-gradient(to bottom, #E2C282 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-22">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#E2C282]/35 bg-[#175749]/70 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#E9D19C]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Curated Business Gatherings · Amman</span>
              </div>

              <h1 className="font-display mt-6 text-4xl font-semibold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Executive rooms built for real business conversations.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#D8E2DE] sm:text-lg">
                Reserve general-admission tickets to WISCO founder roundtables,
                industry forums, and leadership dinners. No account sign-in and
                no assigned seating—just confirm your email with a quick 6-digit
                PIN and settle via CliQ to{" "}
                <span className="font-mono-nums rounded bg-[#175749] px-2 py-0.5 font-semibold text-[#F6EFE0]">
                  WISCO
                </span>
                .
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#events"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E2C282] px-6 py-3 text-sm font-bold text-[#141619] shadow-sm transition-colors hover:bg-[#EDD29C]"
                >
                  <span>Browse Gatherings</span>
                  <ArrowDownRight className="h-4 w-4" />
                </a>
                <Link
                  href="/status"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                >
                  Check Existing Ticket Status
                </Link>
              </div>
            </div>

            <div className="mt-12 grid gap-4 border-t border-white/15 pt-8 sm:grid-cols-3">
              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2C282]">
                  Active Calendar
                </div>
                <div className="font-mono-nums mt-1 text-2xl font-bold text-white">
                  {events.length} Gatherings
                </div>
                <p className="mt-1 text-xs text-[#C6D5D0]">
                  {totalOpenSpots} general-admission passes currently available
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2C282]">
                  No Seat Reservations
                </div>
                <div className="font-mono-nums mt-1 text-2xl font-bold text-white">
                  Open Floor
                </div>
                <p className="mt-1 text-xs text-[#C6D5D0]">
                  Designed for high-trust networking and fluid executive mingling
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.04] p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E2C282]">
                  CliQ Settlement Alias
                </div>
                <div className="font-mono-nums mt-1 text-2xl font-bold text-white">
                  WISCO
                </div>
                <p className="mt-1 text-xs text-[#C6D5D0]">
                  Tickets are confirmed immediately once your CliQ transfer is verified
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Event Catalog */}
        <EventsExplorer events={events} />

        {/* 4-Step Reservation Process Strip */}
        <section className="border-t border-[#E4DFD4] bg-white/80">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58A3E]">
                Zero-Friction Checkout
              </p>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#141619] sm:text-3xl">
                Reserve in four straightforward steps—no sign-in required
              </h2>
            </div>

            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0]/70 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D33] text-[#E2C282]">
                  <MailCheck className="h-5 w-5" />
                </div>
                <div className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#B58A3E]">
                  Step 01
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#141619]">
                  Enter Mobile & Email
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525866]">
                  Choose your business gathering and ticket quantity, then enter
                  your mobile phone and email address.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0]/70 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D33] text-[#E2C282]">
                  <BadgeCheck className="h-5 w-5" />
                </div>
                <div className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#B58A3E]">
                  Step 02
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#141619]">
                  Confirm Email PIN
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525866]">
                  Verify your email address with the one-time 6-digit PIN sent
                  directly to your inbox.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0]/70 p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0F3D33] text-[#E2C282]">
                  <Building2 className="h-5 w-5" />
                </div>
                <div className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#B58A3E]">
                  Step 03
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#141619]">
                  Add Executive Profile
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525866]">
                  Fill in your full name, job position, and company name for the
                  gathering guest list and badge.
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6C587] bg-[#FFF8EB] p-5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B58A3E] text-white">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div className="mt-4 text-xs font-bold uppercase tracking-[0.14em] text-[#92400E]">
                  Step 04
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#141619]">
                  Pay via CliQ (WISCO)
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#78350F]">
                  Transfer the JOD amount to CliQ alias{" "}
                  <strong className="font-mono-nums">WISCO</strong>. Your ticket
                  is officially reserved only after payment verification.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
