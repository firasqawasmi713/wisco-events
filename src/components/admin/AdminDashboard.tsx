"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  BarChart3,
  CalendarPlus,
  ClipboardCheck,
  ExternalLink,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import type { EventRecord, ReservationRecord } from "@/types/database";
import { createClient } from "@/lib/supabase/client";
import { AnalyticsTab } from "@/components/admin/AnalyticsTab";
import { EventsTab } from "@/components/admin/EventsTab";
import { RequestsTab } from "@/components/admin/RequestsTab";

interface AdminDashboardProps {
  adminEmail: string;
  initialEvents: EventRecord[];
  initialReservations: ReservationRecord[];
}

type AdminTab = "analytics" | "events" | "requests";

export function AdminDashboard({
  adminEmail,
  initialEvents,
  initialReservations,
}: AdminDashboardProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [events, setEvents] = useState<EventRecord[]>(initialEvents);
  const [reservations, setReservations] =
    useState<ReservationRecord[]>(initialReservations);
  const [refreshing, setRefreshing] = useState(false);

  const pendingCount = reservations.filter((r) => r.status === "pending").length;

  async function refreshOverview() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events ?? []);
        setReservations(data.reservations ?? []);
      }
    } finally {
      setRefreshing(false);
    }
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0]">
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-[#E4DFD4] bg-[#0F3D33] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-[#E2C282]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-lg font-semibold leading-tight">
                  WISCO Super Admin
                </h1>
                <span className="rounded-full bg-[#E2C282]/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#E2C282]">
                  CliQ: WISCO
                </span>
              </div>
              <p className="text-xs text-[#C6D8D2]">{adminEmail}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={refreshOverview}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>

            <Link
              href="/"
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#E2C282] px-3.5 py-2 text-xs font-bold text-[#141619] hover:bg-[#EDD29C]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="border-t border-white/10 bg-[#0B3028]">
          <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setActiveTab("analytics")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === "analytics"
                  ? "border-[#E2C282] text-white"
                  : "border-transparent text-[#B9CEC8] hover:text-white"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              <span>Events Performance</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("events")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === "events"
                  ? "border-[#E2C282] text-white"
                  : "border-transparent text-[#B9CEC8] hover:text-white"
              }`}
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Add / Delete Events</span>
              <span className="font-mono-nums rounded-full bg-white/15 px-2 py-0.5 text-[11px]">
                {events.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("requests")}
              className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
                activeTab === "requests"
                  ? "border-[#E2C282] text-white"
                  : "border-transparent text-[#B9CEC8] hover:text-white"
              }`}
            >
              <ClipboardCheck className="h-4 w-4" />
              <span>Pending Requests</span>
              {pendingCount > 0 ? (
                <span className="font-mono-nums rounded-full bg-amber-400 px-2 py-0.5 text-[11px] font-bold text-[#141619]">
                  {pendingCount}
                </span>
              ) : (
                <span className="font-mono-nums rounded-full bg-white/15 px-2 py-0.5 text-[11px]">
                  0
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {activeTab === "analytics" ? (
          <AnalyticsTab
            events={events}
            reservations={reservations}
            onGoToPending={() => setActiveTab("requests")}
          />
        ) : null}

        {activeTab === "events" ? (
          <EventsTab events={events} onRefresh={refreshOverview} />
        ) : null}

        {activeTab === "requests" ? (
          <RequestsTab
            events={events}
            reservations={reservations}
            onRefresh={refreshOverview}
          />
        ) : null}
      </main>
    </div>
  );
}
