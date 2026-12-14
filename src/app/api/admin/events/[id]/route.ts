import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { metric } from "@vercel/functions";
import { requireSuperAdmin } from "@/lib/supabase/server";
import { normalizeEventRow } from "@/lib/format";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();

  try {
    const { supabase, isAdmin } = await requireSuperAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: "Super admin authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();

    const updates: Record<string, unknown> = {};
    if (typeof body.status === "string") {
      if (!["published", "draft", "cancelled", "completed"].includes(body.status)) {
        return NextResponse.json({ error: "Invalid event status." }, { status: 400 });
      }
      updates.status = body.status;
    }
    if (typeof body.title === "string" && body.title.trim().length >= 3) {
      updates.title = body.title.trim();
    }
    if (body.priceJod !== undefined) {
      const price = Number(body.priceJod);
      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json({ error: "Invalid price." }, { status: 400 });
      }
      updates.price_jod = Number(price.toFixed(2));
    }
    if (body.capacity !== undefined) {
      const capacity = Number(body.capacity);
      if (!Number.isInteger(capacity) || capacity < 1) {
        return NextResponse.json({ error: "Invalid capacity." }, { status: 400 });
      }
      updates.capacity = capacity;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields to update." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("events")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      metric("admin.event_mutated", 1, { action: "updated", outcome: "error" });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    metric("admin.event_mutated", 1, { action: "updated", outcome: "success" });
    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ event: normalizeEventRow(data) });
  } catch (error) {
    console.error("Update event error:", error);
    metric("admin.event_mutated", 1, { action: "updated", outcome: "error" });
    return NextResponse.json({ error: "Failed to update event." }, { status: 500 });
  } finally {
    metric("admin.event_mutation_duration_ms", performance.now() - startedAt);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const startedAt = performance.now();

  try {
    const { supabase, isAdmin } = await requireSuperAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: "Super admin authentication required." }, { status: 401 });
    }

    const { id } = await context.params;
    const { error } = await supabase.from("events").delete().eq("id", id);

    if (error) {
      metric("admin.event_mutated", 1, { action: "deleted", outcome: "error" });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    metric("admin.event_mutated", 1, { action: "deleted", outcome: "success" });
    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    console.error("Delete event error:", error);
    metric("admin.event_mutated", 1, { action: "deleted", outcome: "error" });
    return NextResponse.json({ error: "Failed to delete event." }, { status: 500 });
  } finally {
    metric("admin.event_mutation_duration_ms", performance.now() - startedAt);
  }
}
