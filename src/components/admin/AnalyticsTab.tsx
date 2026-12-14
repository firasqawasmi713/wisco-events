"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ArrowUpRight,
  Banknote,
  Building2,
  CheckCircle2,
  Clock,
  TrendingUp,
  Users,
} from "lucide-react";
import type { EventRecord, ReservationRecord } from "@/types/database";
import { formatEventDate, formatJod } from "@/lib/format";

interface AnalyticsTabProps {
  events: EventRecord[];
  reservations: ReservationRecord[];
  onGoToPending: () => void;
}

export function AnalyticsTab({
  events,
  reservations,
  onGoToPending,
}: AnalyticsTabProps) {
  const stats = useMemo(() => {
    let confirmedRevenue = 0;
    let pendingRevenue = 0;
    let confirmedTickets = 0;
    let pendingTickets = 0;
    let confirmedCount = 0;
    let pendingCount = 0;
    let rejectedCount = 0;

    const perEventMap = new Map<
      string,
      {
        confirmedRevenue: number;
        pendingRevenue: number;
        confirmedTickets: number;
        pendingTickets: number;
        requests: number;
      }
    >();

    const companyMap = new Map<string, { tickets: number; revenue: number; requests: number }>();

    for (const r of reservations) {
      const evEntry = perEventMap.get(r.event_id) ?? {
        confirmedRevenue: 0,
        pendingRevenue: 0,
        confirmedTickets: 0,
        pendingTickets: 0,
        requests: 0,
      };
      evEntry.requests += 1;

      if (r.status === "confirmed") {
        confirmedRevenue += r.total_amount_jod;
        confirmedTickets += r.quantity;
        confirmedCount += 1;
        evEntry.confirmedRevenue += r.total_amount_jod;
        evEntry.confirmedTickets += r.quantity;
      } else if (r.status === "pending") {
        pendingRevenue += r.total_amount_jod;
        pendingTickets += r.quantity;
        pendingCount += 1;
        evEntry.pendingRevenue += r.total_amount_jod;
        evEntry.pendingTickets += r.quantity;
      } else {
        rejectedCount += 1;
      }
      perEventMap.set(r.event_id, evEntry);

      if (r.status !== "rejected") {
        const compKey = r.company_name.trim() || "Independent";
        const compEntry = companyMap.get(compKey) ?? { tickets: 0, revenue: 0, requests: 0 };
        compEntry.tickets += r.quantity;
        compEntry.revenue += r.total_amount_jod;
        compEntry.requests += 1;
        companyMap.set(compKey, compEntry);
      }
    }

    const totalCapacity = events.reduce((acc, ev) => acc + ev.capacity, 0);
    const fillRate =
      totalCapacity > 0 ? Math.round((confirmedTickets / totalCapacity) * 100) : 0;
    const decided = confirmedCount + rejectedCount;
    const approvalRate = decided > 0 ? Math.round((confirmedCount / decided) * 100) : 100;

    const eventBreakdown = events.map((ev) => {
      const m = perEventMap.get(ev.id) ?? {
        confirmedRevenue: 0,
        pendingRevenue: 0,
        confirmedTickets: ev.confirmed_tickets,
        pendingTickets: ev.pending_tickets,
        requests: 0,
      };
      const fillPct =
        ev.capacity > 0 ? Math.min(100, Math.round((ev.confirmed_tickets / ev.capacity) * 100)) : 0;
      return {
        id: ev.id,
        title: ev.title,
        shortName: ev.title.length > 22 ? `${ev.title.slice(0, 22)}…` : ev.title,
        date: ev.event_date,
        status: ev.status,
        priceJod: ev.price_jod,
        capacity: ev.capacity,
        confirmedTickets: ev.confirmed_tickets,
        pendingTickets: ev.pending_tickets,
        fillPct,
        confirmedRevenue: Number(m.confirmedRevenue.toFixed(2)),
        pendingRevenue: Number(m.pendingRevenue.toFixed(2)),
      };
    });

    const topCompanies = Array.from(companyMap.entries())
      .map(([name, info]) => ({ name, ...info }))
      .sort((a, b) => b.tickets - a.tickets || b.revenue - a.revenue)
      .slice(0, 6);

    return {
      confirmedRevenue,
      pendingRevenue,
      confirmedTickets,
      pendingTickets,
      confirmedCount,
      pendingCount,
      rejectedCount,
      totalCapacity,
      fillRate,
      approvalRate,
      eventBreakdown,
      topCompanies,
    };
  }, [events, reservations]);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#525866]">
              Confirmed Revenue
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F1EE] text-[#0F3D33]">
              <Banknote className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-nums mt-3 text-2xl font-bold text-[#141619]">
            {formatJod(stats.confirmedRevenue)}
          </div>
          <p className="mt-1 text-xs text-[#525866]">
            +{formatJod(stats.pendingRevenue)} pending CliQ verification
          </p>
        </div>

        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#525866]">
              Confirmed Passes
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E6F1EE] text-[#0F3D33]">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-nums mt-3 text-2xl font-bold text-[#141619]">
            {stats.confirmedTickets}{" "}
            <span className="text-sm font-medium text-[#6B7280]">
              / {stats.totalCapacity}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#525866]">
            {stats.fillRate}% overall capacity fill rate
          </p>
        </div>

        <button
          type="button"
          onClick={onGoToPending}
          className="group rounded-2xl border border-amber-300 bg-[#FFF8EB] p-5 text-left shadow-sm transition-all hover:border-amber-400 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-amber-900">
              Pending Requests
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-nums mt-3 flex items-baseline gap-2 text-2xl font-bold text-amber-950">
            <span>{stats.pendingCount}</span>
            <span className="text-xs font-semibold text-amber-800">
              ({stats.pendingTickets} passes)
            </span>
          </div>
          <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-amber-800 group-hover:underline">
            <span>Review CliQ transfers</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </p>
        </button>

        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#525866]">
              Approval Rate
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F6EFE0] text-[#9A7028]">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div className="font-mono-nums mt-3 text-2xl font-bold text-[#141619]">
            {stats.approvalRate}%
          </div>
          <p className="mt-1 text-xs text-[#525866]">
            {stats.confirmedCount} approved · {stats.rejectedCount} rejected ·{" "}
            {events.length} events
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#141619]">
                Revenue by Business Gathering (JOD)
              </h2>
              <p className="text-xs text-[#525866]">
                Confirmed CliQ payments vs. pending payment pipeline per event
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-[#374151]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#0F3D33]" />
                Confirmed JOD
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#374151]">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#D8A44B]" />
                Pending JOD
              </span>
            </div>
          </div>

          <div className="mt-6 h-72 w-full">
            {stats.eventBreakdown.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#6B7280]">
                Add an event to start tracking performance.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.eventBreakdown}
                  margin={{ top: 8, right: 8, left: 0, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#ECE7DC" vertical={false} />
                  <XAxis
                    dataKey="shortName"
                    tick={{ fill: "#525866", fontSize: 11 }}
                    axisLine={{ stroke: "#E4DFD4" }}
                    tickLine={false}
                    interval={0}
                    angle={-10}
                    textAnchor="end"
                    height={54}
                  />
                  <YAxis
                    tick={{ fill: "#525866", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => `${v} JD`}
                  />
                  <Tooltip
                    formatter={(value: number | string) => formatJod(Number(value))}
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      borderColor: "#E4DFD4",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="confirmedRevenue"
                    name="Confirmed Revenue"
                    fill="#0F3D33"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                  <Bar
                    dataKey="pendingRevenue"
                    name="Pending Pipeline"
                    fill="#D8A44B"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={40}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Top Attending Companies */}
        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-sm lg:col-span-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#B58A3E]" />
            <h2 className="font-display text-xl font-semibold text-[#141619]">
              Top Companies
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#525866]">
            Organizations booking the most passes (confirmed & pending)
          </p>

          {stats.topCompanies.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#6B7280]">
              No ticket requests recorded yet.
            </p>
          ) : (
            <ul className="mt-5 space-y-3">
              {stats.topCompanies.map((company) => (
                <li
                  key={company.name}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#EEEAE0] bg-[#FAF8F3] px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#141619]">
                      {company.name}
                    </div>
                    <div className="text-[11px] text-[#525866]">
                      {company.requests} request(s)
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-nums text-sm font-bold text-[#0F3D33]">
                      {company.tickets} pass(es)
                    </div>
                    <div className="font-mono-nums text-[11px] text-[#6B7280]">
                      {formatJod(company.revenue)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Event Performance Matrix Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white shadow-sm">
        <div className="border-b border-[#EEEAE0] px-6 py-4">
          <h2 className="font-display text-xl font-semibold text-[#141619]">
            Event Performance Breakdown
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#EEEAE0] bg-[#FAF8F3] text-xs uppercase tracking-[0.08em] text-[#525866]">
              <tr>
                <th className="px-6 py-3.5 font-semibold">Gathering</th>
                <th className="px-4 py-3.5 font-semibold">Price</th>
                <th className="px-4 py-3.5 font-semibold">Capacity Fill</th>
                <th className="px-4 py-3.5 font-semibold">Pending</th>
                <th className="px-4 py-3.5 font-semibold">Confirmed Rev.</th>
                <th className="px-6 py-3.5 font-semibold">Pending Rev.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE3]">
              {stats.eventBreakdown.map((row) => (
                <tr key={row.id} className="hover:bg-[#FAF8F3]/60">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-[#141619]">{row.title}</div>
                    <div className="text-xs text-[#6B7280]">
                      {formatEventDate(row.date)} ·{" "}
                      <span className="capitalize">{row.status}</span>
                    </div>
                  </td>
                  <td className="font-mono-nums px-4 py-4 font-medium text-[#374151]">
                    {formatJod(row.priceJod)}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#0F3D33]" />
                      <span className="font-mono-nums font-semibold text-[#141619]">
                        {row.confirmedTickets}/{row.capacity}
                      </span>
                      <span className="font-mono-nums text-xs text-[#6B7280]">
                        ({row.fillPct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-28 overflow-hidden rounded-full bg-[#E8E3D8]">
                      <div
                        className="h-full rounded-full bg-[#0F3D33]"
                        style={{ width: `${row.fillPct}%` }}
                      />
                    </div>
                  </td>
                  <td className="font-mono-nums px-4 py-4">
                    {row.pendingTickets > 0 ? (
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                        {row.pendingTickets} passes
                      </span>
                    ) : (
                      <span className="text-xs text-[#9CA3AF]">0</span>
                    )}
                  </td>
                  <td className="font-mono-nums px-4 py-4 font-bold text-[#0F3D33]">
                    {formatJod(row.confirmedRevenue)}
                  </td>
                  <td className="font-mono-nums px-6 py-4 font-medium text-amber-800">
                    {formatJod(row.pendingRevenue)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
