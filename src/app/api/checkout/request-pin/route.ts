import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { callTicketCheckoutEdge } from "@/lib/edge";
import { sendVerificationPinEmail } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d][\d\s\-()]{7,19}$/;

interface StorePinResult {
  otpId: string;
  expiresAt: string;
  event: {
    id: string;
    title: string;
    eventDate: string;
    venueName: string;
    city: string;
    priceJod: number;
    totalAmountJod: number;
  };
}

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const body = await request.json();
    const eventId = String(body?.eventId ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const mobilePhone = String(body?.mobilePhone ?? "").trim();
    const quantity = Number(body?.quantity ?? 1);

    if (!eventId) {
      return NextResponse.json({ error: "Event ID is required." }, { status: 400 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!PHONE_RE.test(mobilePhone)) {
      return NextResponse.json(
        { error: "Please enter a valid mobile phone number (e.g., +962 79 123 4567)." },
        { status: 400 }
      );
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return NextResponse.json(
        { error: "Ticket quantity must be between 1 and 20." },
        { status: 400 }
      );
    }

    const pin = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString("hex");
    const pinHash = crypto
      .createHash("sha256")
      .update(`${salt}:${pin}`)
      .digest("hex");

    const edgeRes = await callTicketCheckoutEdge<StorePinResult>({
      action: "store_pin",
      eventId,
      email,
      mobilePhone,
      quantity,
      pinHash,
      salt,
    });

    if (!edgeRes.ok) {
      metric("checkout.pin_requested", 1, { outcome: "rejected" });
      return NextResponse.json(
        { error: edgeRes.data.error || "Could not create verification PIN." },
        { status: edgeRes.status }
      );
    }

    const emailResult = await sendVerificationPinEmail({
      to: email,
      pin,
      eventTitle: edgeRes.data.event.title,
      eventDate: edgeRes.data.event.eventDate,
      venueName: edgeRes.data.event.venueName,
      quantity,
      totalAmountJod: edgeRes.data.event.totalAmountJod,
    });

    metric("checkout.pin_requested", 1, {
      outcome: "success",
      delivery: emailResult.deliveryMode,
    });

    return NextResponse.json({
      otpId: edgeRes.data.otpId,
      expiresAt: edgeRes.data.expiresAt,
      deliveryMode: emailResult.deliveryMode,
      ...(emailResult.deliveryMode === "preview"
        ? {
            previewPin: pin,
            previewNote: emailResult.previewNote,
          }
        : {}),
    });
  } catch (error) {
    console.error("request-pin error:", error);
    metric("checkout.pin_requested", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Unable to send verification PIN right now. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("checkout.pin_request_duration_ms", performance.now() - startedAt);
  }
}
