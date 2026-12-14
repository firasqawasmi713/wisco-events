import { NextResponse } from "next/server";
import { callTicketCheckoutEdge } from "@/lib/edge";

interface LookupResult {
  reservation: {
    referenceCode: string;
    status: "pending" | "confirmed" | "rejected";
    fullName: string;
    jobPosition: string;
    companyName: string;
    quantity: number;
    totalAmountJod: number;
    cliqAlias: string;
    reviewedAt: string | null;
    createdAt: string;
    event: {
      title: string;
      eventDate: string;
      venueName: string;
      city: string;
    };
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const referenceCode = String(body?.referenceCode ?? "").trim().toUpperCase();
    const email = String(body?.email ?? "").trim().toLowerCase();

    if (!referenceCode || !email) {
      return NextResponse.json(
        { error: "Please enter both your reference code and email address." },
        { status: 400 }
      );
    }

    const edgeRes = await callTicketCheckoutEdge<LookupResult>({
      action: "lookup_status",
      referenceCode,
      email,
    });

    if (!edgeRes.ok) {
      return NextResponse.json(
        { error: edgeRes.data.error || "Reservation not found." },
        { status: edgeRes.status }
      );
    }

    return NextResponse.json({ reservation: edgeRes.data.reservation });
  } catch (error) {
    console.error("status lookup error:", error);
    return NextResponse.json(
      { error: "Unable to check reservation status right now." },
      { status: 500 }
    );
  }
}
