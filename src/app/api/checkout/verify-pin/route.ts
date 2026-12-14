import { NextResponse } from "next/server";
import { metric } from "@vercel/functions";
import { callTicketCheckoutEdge } from "@/lib/edge";

interface VerifyPinResult {
  verified: boolean;
  otpId: string;
  verificationToken: string;
  eventId: string;
  email: string;
  mobilePhone: string;
  quantity: number;
}

export async function POST(request: Request) {
  const startedAt = performance.now();

  try {
    const body = await request.json();
    const otpId = String(body?.otpId ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const pin = String(body?.pin ?? "").trim();

    if (!otpId || !email || !/^\d{6}$/.test(pin)) {
      return NextResponse.json(
        { error: "Please enter the 6-digit PIN sent to your email." },
        { status: 400 }
      );
    }

    const edgeRes = await callTicketCheckoutEdge<VerifyPinResult>({
      action: "verify_pin",
      otpId,
      email,
      pin,
    });

    if (!edgeRes.ok) {
      metric("checkout.pin_verified", 1, { outcome: "invalid" });
      return NextResponse.json(
        { error: edgeRes.data.error || "Invalid verification PIN." },
        { status: edgeRes.status }
      );
    }

    metric("checkout.pin_verified", 1, { outcome: "success" });

    const response = NextResponse.json({
      verified: true,
      email: edgeRes.data.email,
      mobilePhone: edgeRes.data.mobilePhone,
      eventId: edgeRes.data.eventId,
      quantity: edgeRes.data.quantity,
    });

    const isHttps =
      request.url.startsWith("https://") ||
      request.headers.get("x-forwarded-proto") === "https";

    response.cookies.set(
      "wisco_checkout_token",
      `${edgeRes.data.otpId}.${edgeRes.data.verificationToken}`,
      {
        httpOnly: true,
        sameSite: "lax",
        secure: isHttps,
        path: "/api/checkout",
        maxAge: 60 * 30,
      }
    );

    return response;
  } catch (error) {
    console.error("verify-pin error:", error);
    metric("checkout.pin_verified", 1, { outcome: "error" });
    return NextResponse.json(
      { error: "Unable to verify PIN right now. Please try again." },
      { status: 500 }
    );
  } finally {
    metric("checkout.pin_verify_duration_ms", performance.now() - startedAt);
  }
}
