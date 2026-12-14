import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { metric } from "@vercel/functions";
import { requireSuperAdmin } from "@/lib/supabase/server";
import { normalizeEventRow, slugifyTitle } from "@/lib/format";

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const { supabase, isAdmin, userId } = await requireSuperAdmin();
    if (!isAdmin) {
      return NextResponse.json({ error: "Super admin authentication required." }, { status: 401 });
    }

    const body = await request.json();
    const title = String(body?.title ?? "").trim();
    const summary = String(body?.summary ?? "").trim();
    const description = String(body?.description ?? "").trim();
    const category = String(body?.category ?? "Executive Forum").trim();
    const eventDate = String(body?.eventDate ?? "").trim();
    const endDate = body?.endDate ? String(body.endDate).trim() : null;
    const venueName = String(body?.venueName ?? "").trim();
    const city = String(body?.city ?? "Amman").trim();
    const address = body?.address ? String(body.address).trim() : null;
    const priceJod = Number(body?.priceJod ?? 0);
    const capacity = Number(body?.capacity ?? 50);
    const imageUrl = body?.imageUrl ? String(body.imageUrl).trim() : null;
    const status = String(body?.status ?? "published").trim();
    const highlights = Array.isArray(body?.highlights)
      ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
      : [];

    if (title.length < 3) {
      return NextResponse.json({ error: "Event title must be at least 3 characters." }, { status: 400 });
    }
    if (!summary || !description || !eventDate || !venueName) {
      return NextResponse.json(
        { error: "Title, summary, description, date, and venue are required." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(priceJod) || priceJod < 0) {
      return NextResponse.json({ error: "Ticket price must be a valid non-negative JOD amount." }, { status: 400 });
    }
    if (!Number.isInteger(capacity) || capacity < 1) {
      return NextResponse.json({ error: "Capacity must be a positive whole number." }, { status: 400 });
    }
    if (!["published", "draft", "cancelled", "completed"].includes(status)) {
      return NextResponse.json({ error: "Invalid event status." }, { status: 400 });
    }

    const baseSlug = slugifyTitle(String(body?.slug ?? "") || title) || `event-${Date.now()}`;
    const suffix = Math.random().toString(36).slice(2, 6);
    const { data: existingSlug } = await supabase
      .from("events")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = existingSlug ? `${baseSlug}-${suffix}` : baseSlug;

    const { data, error } = await supabase
      .from("events")
      .insert({
        title,
        slug: finalSlug,
        summary,
        description,
        category,
        event_date: new Date(eventDate).toISOString(),
        end_date: endDate ? new Date(endDate).toISOString() : null,
        venue_name: venueName,
        city,
        address,
        price_jod: Number(priceJod.toFixed(2)),
        capacity,
        image_url: imageUrl,
        highlights,
        status,
        created_by: userId,
      })
      .select("*")
      .single();

    if (error) {
      metric("admin.event_mutated", 1, { action: "created", outcome: "error" });
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    metric("admin.event_mutated", 1, { action: "created", outcome: "success" });
    revalidatePath("/");
    revalidatePath("/admin");

    return NextResponse.json({ event: normalizeEventRow(data) }, { status: 201 });
  } catch (error) {
    console.error("Create event error:", error);
    metric("admin.event_mutated", 1, { action: "created", outcome: "error" });
    return NextResponse.json({ error: "Failed to create event." }, { status: 500 });
  } finally {
    metric("admin.event_mutation_duration_ms", performance.now() - startedAt);
  }
}
