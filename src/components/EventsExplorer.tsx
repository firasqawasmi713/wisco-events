"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  MapPin,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import type { EventRecord } from "@/types/database";
import { formatEventDate, formatEventTime, formatJod } from "@/lib/format";

interface EventsExplorerProps {
  events: EventRecord[];
}

export function EventsExplorer({ events }: EventsExplorerProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const ev of events) {
      if (ev.category) set.add(ev.category);
    }
    return ["All", ...Array.from(set)];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((ev) => {
      if (selectedCategory !== "All" && ev.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.venue_name.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q)
      );
    });
  }, [events, selectedCategory, searchQuery]);

  return (
    <section id="events" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="flex flex-col gap-5 border-b border-[#E4DFD4] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#B58A3E]">
            Calendar · Open Admission
          </p>
          <h2 className="font-display mt-1 text-3xl font-semibold tracking-tight text-[#141619]">
            Upcoming Business Gatherings
          </h2>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events, venues, cities..."
            aria-label="Search business gatherings"
            className="w-full rounded-xl border border-[#DDD6C7] bg-white py-2.5 pl-10 pr-4 text-sm text-[#141619] placeholder:text-[#8A919E] focus:border-[#0F3D33] focus:outline-none focus:ring-2 focus:ring-[#0F3D33]/15"
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {categories.map((category) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                active
                  ? "bg-[#0F3D33] text-white shadow-sm"
                  : "border border-[#DDD6C7] bg-white text-[#4A4F57] hover:border-[#0F3D33]/40 hover:text-[#141619]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#D6CFC2] bg-white/70 p-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-[#B58A3E]" />
          <h3 className="font-display mt-3 text-xl font-semibold text-[#141619]">
            No matching gatherings found
          </h3>
          <p className="mt-1 text-sm text-[#525866]">
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setSearchQuery("");
            }}
            className="mt-5 rounded-xl bg-[#0F3D33] px-4 py-2 text-sm font-semibold text-white hover:bg-[#175749] transition-colors"
          >
            Show all events
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {filteredEvents.map((event) => {
            const remaining = Math.max(0, event.capacity - event.confirmed_tickets);
            const fillPct = Math.min(
              100,
              Math.round((event.confirmed_tickets / Math.max(1, event.capacity)) * 100)
            );
            const isSoldOut = remaining <= 0;

            return (
              <article
                key={event.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white shadow-[0_2px_12px_rgba(20,22,25,0.04)] transition-all hover:-translate-y-0.5 hover:border-[#C9BFA9] hover:shadow-[0_14px_30px_rgba(15,61,51,0.09)]"
              >
                <div className="relative h-52 w-full overflow-hidden bg-[#182B26]">
                  {event.image_url ? (
                    <img
                      src={event.image_url}
                      alt={event.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="h-full w-full bg-gradient-to-br from-[#0F3D33] to-[#234E44]" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141619]/75 via-[#141619]/20 to-transparent" />

                  <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#F7F5F0]/95 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#0F3D33] backdrop-blur-sm">
                      {event.category}
                    </span>
                    <span className="rounded-full bg-[#141619]/75 px-3 py-1 text-[11px] font-medium text-[#F6EFE0] backdrop-blur-sm">
                      Open Admission · No Seat Map
                    </span>
                  </div>

                  <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-3">
                    <div className="text-white">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-[#E9DFC9]">
                        <Calendar className="h-3.5 w-3.5" />
                        <span>{formatEventDate(event.event_date)}</span>
                      </div>
                      <h3 className="font-display mt-1 text-xl font-semibold leading-snug text-white sm:text-2xl">
                        {event.title}
                      </h3>
                    </div>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-[#525866]">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-[#B58A3E]" />
                      {formatEventTime(event.event_date, event.end_date)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-[#B58A3E]" />
                      {event.venue_name}, {event.city}
                    </span>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-[#4A4F57]">
                    {event.summary}
                  </p>

                  <div className="mt-5 rounded-xl bg-[#F7F5F0] p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#374151]">
                        <Users className="h-3.5 w-3.5 text-[#0F3D33]" />
                        {isSoldOut
                          ? "At Full Capacity"
                          : `${remaining} of ${event.capacity} passes available`}
                      </span>
                      <span className="font-mono-nums text-[11px] font-semibold text-[#0F3D33]">
                        {fillPct}% reserved
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DFD4]">
                      <div
                        className="h-full rounded-full bg-[#0F3D33] transition-all"
                        style={{ width: `${Math.max(fillPct, 4)}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[#EEEAE0] pt-5">
                    <div>
                      <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                        Pass Price
                      </div>
                      <div className="font-mono-nums text-xl font-bold text-[#141619]">
                        {formatJod(event.price_jod)}
                      </div>
                    </div>

                    <Link
                      href={`/events/${event.slug}`}
                      className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all ${
                        isSoldOut
                          ? "border border-[#DDD6C7] bg-[#F7F5F0] text-[#6B7280]"
                          : "bg-[#0F3D33] text-white shadow-sm hover:bg-[#175749]"
                      }`}
                    >
                      <span>{isSoldOut ? "View Details" : "Reserve Ticket"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
