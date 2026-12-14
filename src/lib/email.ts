import { Resend } from "resend";
import { formatEventDate, formatJod } from "@/lib/format";

export interface PinEmailResult {
  deliveryMode: "email" | "preview";
  messageId?: string;
  previewNote?: string;
}

function getResendClient() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getFromEmail() {
  return (
    process.env.RESEND_FROM_EMAIL?.trim() ||
    "WISCO Events <onboarding@resend.dev>"
  );
}

export async function sendVerificationPinEmail(params: {
  to: string;
  pin: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  quantity: number;
  totalAmountJod: number;
}): Promise<PinEmailResult> {
  const resend = getResendClient();
  if (!resend) {
    return {
      deliveryMode: "preview",
      previewNote:
        "RESEND_API_KEY is not configured yet. Showing your 6-digit PIN directly below so you can test the full checkout flow.",
    };
  }

  const formattedDate = formatEventDate(params.eventDate);
  const formattedTotal = formatJod(params.totalAmountJod);

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#F7F5F0; padding:32px 16px; color:#141619;">
      <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E0D5; border-radius:16px; overflow:hidden;">
        <div style="background:#0F3D33; padding:24px 28px; color:#FFFFFF;">
          <div style="font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:#D8B878; font-weight:700;">WISCO Business Gatherings</div>
          <h1 style="margin:8px 0 0; font-size:22px; font-weight:600;">Verify your email address</h1>
        </div>
        <div style="padding:28px;">
          <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#374151;">
            Use the 6-digit verification PIN below to continue your ticket request for <strong>${escapeHtml(params.eventTitle)}</strong>.
          </p>
          <div style="background:#F7F5F0; border:1px solid #DDD6C7; border-radius:12px; padding:20px; text-align:center; margin:20px 0;">
            <div style="font-size:11px; text-transform:uppercase; letter-spacing:0.16em; color:#6B7280; margin-bottom:8px;">Verification PIN</div>
            <div style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:34px; font-weight:700; letter-spacing:0.28em; color:#0F3D33;">${params.pin}</div>
            <div style="font-size:12px; color:#6B7280; margin-top:8px;">Expires in 10 minutes</div>
          </div>
          <div style="font-size:13px; color:#4B5563; line-height:1.6; border-top:1px solid #EEEAE0; padding-top:16px;">
            <div><strong>Event:</strong> ${escapeHtml(params.eventTitle)}</div>
            <div><strong>Date:</strong> ${escapeHtml(formattedDate)}</div>
            <div><strong>Venue:</strong> ${escapeHtml(params.venueName)}</div>
            <div><strong>Tickets:</strong> ${params.quantity} pass(es) · ${escapeHtml(formattedTotal)}</div>
          </div>
          <p style="margin:20px 0 0; font-size:12px; color:#6B7280;">
            Reminder: Tickets are confirmed only after payment via CliQ to alias <strong>WISCO</strong> is verified by our team.
          </p>
        </div>
      </div>
    </div>
  `;

  const { data, error } = await resend.emails.send({
    from: getFromEmail(),
    to: [params.to],
    subject: `${params.pin} is your WISCO Events verification PIN`,
    html,
  });

  if (error) {
    throw new Error(`Email delivery failed: ${error.message}`);
  }

  return {
    deliveryMode: "email",
    messageId: data?.id,
  };
}

export async function sendReservationStatusEmail(params: {
  to: string;
  fullName: string;
  referenceCode: string;
  eventTitle: string;
  eventDate: string;
  venueName: string;
  quantity: number;
  totalAmountJod: number;
  decision: "confirmed" | "rejected";
  adminNotes?: string | null;
}): Promise<boolean> {
  const resend = getResendClient();
  if (!resend) return false;

  const isConfirmed = params.decision === "confirmed";
  const subject = isConfirmed
    ? `Ticket Confirmed (${params.referenceCode}) — ${params.eventTitle}`
    : `Reservation Update (${params.referenceCode}) — ${params.eventTitle}`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#F7F5F0; padding:32px 16px; color:#141619;">
      <div style="max-width:540px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E0D5; border-radius:16px; overflow:hidden;">
        <div style="background:${isConfirmed ? "#0F3D33" : "#7F1D1D"}; padding:24px 28px; color:#FFFFFF;">
          <div style="font-size:11px; letter-spacing:0.18em; text-transform:uppercase; color:#D8B878; font-weight:700;">WISCO Business Gatherings</div>
          <h1 style="margin:8px 0 0; font-size:22px; font-weight:600;">${isConfirmed ? "Your Ticket Is Confirmed" : "Reservation Request Not Approved"}</h1>
        </div>
        <div style="padding:28px;">
          <p style="margin:0 0 16px; font-size:15px; line-height:1.6; color:#374151;">
            Hello ${escapeHtml(params.fullName)},
          </p>
          <p style="margin:0 0 18px; font-size:15px; line-height:1.6; color:#374151;">
            ${
              isConfirmed
                ? `We have verified your CliQ payment to <strong>WISCO</strong>. Your general-admission pass for <strong>${escapeHtml(params.eventTitle)}</strong> is now officially reserved.`
                : `We could not verify payment for reservation <strong>${escapeHtml(params.referenceCode)}</strong>, so the request has been marked as rejected.`
            }
          </p>
          <div style="background:#F7F5F0; border:1px solid #DDD6C7; border-radius:12px; padding:16px 20px; font-size:13px; color:#374151; line-height:1.7;">
            <div><strong>Reference Code:</strong> ${escapeHtml(params.referenceCode)}</div>
            <div><strong>Event:</strong> ${escapeHtml(params.eventTitle)}</div>
            <div><strong>Date:</strong> ${escapeHtml(formatEventDate(params.eventDate))}</div>
            <div><strong>Venue:</strong> ${escapeHtml(params.venueName)}</div>
            <div><strong>Passes:</strong> ${params.quantity} (Open Floor · No Assigned Seats)</div>
            <div><strong>Amount:</strong> ${escapeHtml(formatJod(params.totalAmountJod))}</div>
            ${params.adminNotes ? `<div><strong>Note:</strong> ${escapeHtml(params.adminNotes)}</div>` : ""}
          </div>
        </div>
      </div>
    </div>
  `;

  try {
    await resend.emails.send({
      from: getFromEmail(),
      to: [params.to],
      subject,
      html,
    });
    return true;
  } catch (err) {
    console.error("Failed to send reservation status email:", err);
    return false;
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
