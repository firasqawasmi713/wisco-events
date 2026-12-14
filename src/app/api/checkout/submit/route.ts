import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { callTicketCheckoutEdge } from "@/lib/edge";
import type { ReservationReceipt } from "@/types/database";

interface CreateReservationResult {
  reservation: ReservationReceipt;
}

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const cookieStore = await cookies();
    const rawCookie = cookieStore.get("wisco_checkout_token")?.value ?? "";
    const [otpId, verificationToken] = rawCookie.split(".");

    if (!otpId || !verificationToken) {
      return NextResponse.json(
        { error: "Your email verification session expired. Please verify your email again." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const fullName = String(body?.fullName ?? "").trim();
    const jobPosition = String(body?.jobPosition ?? "").trim();
    const companyName = String(body?.companyName ?? "").trim();

    if (fullName.length < 2) {
      return NextResponse.json({ error: "Please enter your full name." }, { status: 400 });
    }
    if (jobPosition.length < 2) {
      return NextResponse.json({ error: "Please enter your job position." }, { status: 400 });
    }
    if (companyName.length < 2) {
      return NextResponse.json({ error: "Please enter your company name." }, { status: 400 });
    }

    const edgeRes = await callTicketCheckoutEdge<CreateReservationResult>({
      action: "create_reservation",
      otpId,
      verificationToken,
      fullName,
      jobPosition,
      companyName,
    });

    if (!edgeRes.ok) {
      metric("checkout.reservation_submitted", 1, { outcome: "rejected" });
      return NextResponse.json(
        { error: edgeRes.data.error || "Could not submit your reservation request." },
        { status: edgeRes.status }
      );
    }

    metric("checkout.reservation_submitted", 1, { outcome: "success" });

    const response = NextResponse.json(
      { reservation: edgeRes.data.reservation },
      { status: 201 }
    );
    response.cookies.delete({ name: "wisco_checkout_token", path: "/api/checkout" });
    return response;
  } catch (error) {
    console.error("checkout submit error:", error);
    metric("checkout.reservation_submitted", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Unable to submit your reservation right now. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("checkout.reservation_duration_ms", performance.now() - startedAt);
  }
}
