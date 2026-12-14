import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { metric } from "@vercel/functions";
import { requireSuperAdmin } from "@/lib/supabase/server";
import { sendReservationStatusEmail } from "@/lib/email";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();

  try {
    const { supabase, isAdmin, userId } = await requireSuperAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: "Super admin authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();
    const decision = String(body?.status ?? "").trim();
    const adminNotes = body?.adminNotes ? String(body.adminNotes).trim() : null;

    if (!["confirmed", "rejected", "pending"].includes(decision)) {
      return NextResponse.json(
        { error: "Status must be confirmed, rejected, or pending." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("ticket_reservations")
      .update({
        status: decision,
        admin_notes: adminNotes,
        reviewed_by: decision === "pending" ? null : userId,
        reviewed_at: decision === "pending" ? null : new Date().toISOString(),
      })
      .eq("id", id)
      .select(
        "*, events(id, title, slug, event_date, venue_name, city, capacity, confirmed_tickets)"
      )
      .single();

    if (error) {
      metric("admin.reservation_reviewed", 1, { decision, outcome: "error" });
      return NextResponse.json(
        { error: error.message || "Could not update reservation status." },
        { status: 400 }
      );
    }

    let emailNotified = false;
    if (
      (decision === "confirmed" || decision === "rejected") &&
      data?.events
    ) {
      emailNotified = await sendReservationStatusEmail({
        to: data.email,
        fullName: data.full_name,
        referenceCode: data.reference_code,
        eventTitle: data.events.title,
        eventDate: data.events.event_date,
        venueName: data.events.venue_name,
        quantity: Number(data.quantity),
        totalAmountJod: Number(data.total_amount_jod),
        decision,
        adminNotes,
      });
    }

    metric("admin.reservation_reviewed", 1, { decision, outcome: "success" });
    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({
      reservation: {
        ...data,
        unit_price_jod: Number(data.unit_price_jod),
        total_amount_jod: Number(data.total_amount_jod),
        quantity: Number(data.quantity),
      },
      emailNotified,
    });
  } catch (error) {
    console.error("Review reservation error:", error);
    metric("admin.reservation_reviewed", 1, { decision: "unknown", outcome: "error" });
    return NextResponse.json({ error: "Failed to update reservation." }, { status: 500 });
  } finally {
    metric("admin.reservation_review_duration_ms", performance.now() - startedAt);
  }
}
