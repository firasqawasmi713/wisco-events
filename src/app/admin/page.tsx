import { redirect } from "next/navigation";
import { requireSuperAdmin } from "@/lib/supabase/server";
import { normalizeEventRow } from "@/lib/format";
import type { EventRecord, ReservationRecord } from "@/types/database";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { supabase, isAdmin, email } = await requireSuperAdmin();
  if (!isAdmin) {
    redirect("/admin/login");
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

  const initialEvents: EventRecord[] = (eventsRes.data ?? []).map(
    (row) => normalizeEventRow(row) as EventRecord
  );
  const initialReservations: ReservationRecord[] = (reservationsRes.data ?? []).map(
    (row) => ({
      ...row,
      quantity: Number(row.quantity),
      unit_price_jod: Number(row.unit_price_jod),
      total_amount_jod: Number(row.total_amount_jod),
    })
  );

  return (
    <AdminDashboard
      adminEmail={email ?? "Super Admin"}
      initialEvents={initialEvents}
      initialReservations={initialReservations}
    />
  );
}
