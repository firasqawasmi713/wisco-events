import { NextResponse } from "next/server";
import { requireSuperAdmin } from "@/lib/supabase/server";
import { normalizeEventRow } from "@/lib/format";

export async function GET() {
  const { supabase, isAdmin } = await requireSuperAdmin();
  if (!isAdmin) {
    return NextResponse.json({ error: "Super admin authentication required." }, { status: 401 });
  }

  const [eventsRes, reservationsRes] = await Promise.all([
    supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: true }),
    supabase
      .from("ticket_reservations")
      .select(
        "*, events(id, title, slug, event_date, venue_name, city, capacity, confirmed_tickets)"
      )
      .order("created_at", { ascending: false }),
  ]);

  if (eventsRes.error || reservationsRes.error) {
    return NextResponse.json(
      { error: eventsRes.error?.message || reservationsRes.error?.message || "Failed to load admin overview." },
      { status: 500 }
    );
  }

  return NextResponse.json({
    events: (eventsRes.data ?? []).map((row) => normalizeEventRow(row)),
    reservations: (reservationsRes.data ?? []).map((row) => ({
      ...row,
      quantity: Number(row.quantity),
      unit_price_jod: Number(row.unit_price_jod),
      total_amount_jod: Number(row.total_amount_jod),
    })),
  });
}
