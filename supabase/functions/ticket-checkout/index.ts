import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "postgres";

const connectionString = Deno.env.get("SUPABASE_DB_URL")!;
const sql = postgres(connectionString, { prepare: false, max: 3 });

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function randomHex(byteLen = 32): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function generateReferenceCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `WSC-${suffix}`;
}

async function authorizeRequest(req: Request): Promise<boolean> {
  const provided = req.headers.get("x-wisco-server-secret");
  if (!provided || provided.length < 32) return false;

  const providedHash = await sha256Hex(provided);
  const rows = await sql<{ key_hash: string }[]>`
    select key_hash from private.api_keys where key_name = 'vercel_checkout' limit 1
  `;
  if (!rows.length) return false;
  return timingSafeEqualHex(providedHash, rows[0].key_hash);
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const authorized = await authorizeRequest(req);
    if (!authorized) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const body = await req.json();
    const action = typeof body?.action === "string" ? body.action : "";

    if (action === "store_pin") {
      const eventId = String(body.eventId ?? "").trim();
      const email = String(body.email ?? "").trim().toLowerCase();
      const mobilePhone = String(body.mobilePhone ?? "").trim();
      const quantity = Number(body.quantity ?? 1);
      const pinHash = String(body.pinHash ?? "").trim();
      const salt = String(body.salt ?? "").trim();

      if (!eventId || !email || !mobilePhone || !pinHash || !salt) {
        return jsonResponse({ error: "Missing required fields." }, 400);
      }
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
        return jsonResponse({ error: "Ticket quantity must be between 1 and 20." }, 400);
      }

      const events = await sql<
        {
          id: string;
          title: string;
          event_date: string;
          venue_name: string;
          city: string;
          price_jod: string;
          capacity: number;
          confirmed_tickets: number;
          status: string;
        }[]
      >`
        select id, title, event_date, venue_name, city, price_jod, capacity, confirmed_tickets, status
        from public.events
        where id = ${eventId}::uuid
        limit 1
      `;

      if (!events.length || events[0].status !== "published") {
        return jsonResponse({ error: "This event is not currently open for registration." }, 404);
      }

      const event = events[0];
      const remaining = event.capacity - event.confirmed_tickets;
      if (remaining < quantity) {
        return jsonResponse(
          {
            error:
              remaining <= 0
                ? "This event has reached full capacity."
                : `Only ${remaining} ticket(s) currently remain available.`,
          },
          409
        );
      }

      const rateRows = await sql<{ count: string }[]>`
        select count(*)::text as count
        from private.email_otps
        where email = ${email}
          and created_at > now() - interval '15 minutes'
      `;
      if (Number(rateRows[0]?.count ?? 0) >= 6) {
        return jsonResponse(
          { error: "Too many PIN requests for this email. Please wait 15 minutes and try again." },
          429
        );
      }

      const inserted = await sql<{ id: string; expires_at: string }[]>`
        insert into private.email_otps (
          event_id, email, mobile_phone, quantity, pin_hash, salt, expires_at
        ) values (
          ${eventId}::uuid, ${email}, ${mobilePhone}, ${quantity}, ${pinHash}, ${salt},
          now() + interval '10 minutes'
        )
        returning id, expires_at
      `;

      const unitPrice = Number(event.price_jod);
      return jsonResponse({
        otpId: inserted[0].id,
        expiresAt: inserted[0].expires_at,
        event: {
          id: event.id,
          title: event.title,
          eventDate: event.event_date,
          venueName: event.venue_name,
          city: event.city,
          priceJod: unitPrice,
          totalAmountJod: Number((unitPrice * quantity).toFixed(2)),
        },
      });
    }

    if (action === "verify_pin") {
      const otpId = String(body.otpId ?? "").trim();
      const email = String(body.email ?? "").trim().toLowerCase();
      const pin = String(body.pin ?? "").trim();

      if (!otpId || !email || !/^\d{6}$/.test(pin)) {
        return jsonResponse({ error: "Please enter a valid 6-digit verification PIN." }, 400);
      }

      const rows = await sql<
        {
          id: string;
          event_id: string;
          email: string;
          mobile_phone: string;
          quantity: number;
          pin_hash: string;
          salt: string;
          attempts: number;
          verified: boolean;
          consumed: boolean;
          expires_at: string;
        }[]
      >`
        select id, event_id, email, mobile_phone, quantity, pin_hash, salt, attempts, verified, consumed, expires_at
        from private.email_otps
        where id = ${otpId}::uuid and email = ${email}
        limit 1
      `;

      if (!rows.length) {
        return jsonResponse({ error: "Verification session not found. Please request a new PIN." }, 404);
      }

      const record = rows[0];
      if (record.consumed) {
        return jsonResponse({ error: "This verification session has already been used." }, 409);
      }
      if (new Date(record.expires_at).getTime() < Date.now()) {
        return jsonResponse({ error: "Verification PIN has expired. Please request a new code." }, 410);
      }
      if (record.attempts >= 5) {
        return jsonResponse({ error: "Too many incorrect attempts. Please request a new PIN." }, 429);
      }

      const candidateHash = await sha256Hex(`${record.salt}:${pin}`);
      if (!timingSafeEqualHex(candidateHash, record.pin_hash)) {
        const nextAttempts = record.attempts + 1;
        await sql`
          update private.email_otps set attempts = ${nextAttempts} where id = ${record.id}::uuid
        `;
        const remainingAttempts = Math.max(0, 5 - nextAttempts);
        return jsonResponse(
          {
            error:
              remainingAttempts > 0
                ? `Incorrect PIN. ${remainingAttempts} attempt(s) remaining.`
                : "Too many incorrect attempts. Please request a new PIN.",
          },
          401
        );
      }

      const verificationToken = randomHex(32);
      const tokenHash = await sha256Hex(verificationToken);

      await sql`
        update private.email_otps
        set
          verified = true,
          verification_token_hash = ${tokenHash},
          expires_at = now() + interval '30 minutes'
        where id = ${record.id}::uuid
      `;

      return jsonResponse({
        verified: true,
        otpId: record.id,
        verificationToken,
        eventId: record.event_id,
        email: record.email,
        mobilePhone: record.mobile_phone,
        quantity: record.quantity,
      });
    }

    if (action === "create_reservation") {
      const otpId = String(body.otpId ?? "").trim();
      const verificationToken = String(body.verificationToken ?? "").trim();
      const fullName = String(body.fullName ?? "").trim();
      const jobPosition = String(body.jobPosition ?? "").trim();
      const companyName = String(body.companyName ?? "").trim();

      if (!otpId || !verificationToken) {
        return jsonResponse({ error: "Email verification session is missing or expired." }, 401);
      }
      if (fullName.length < 2 || jobPosition.length < 2 || companyName.length < 2) {
        return jsonResponse(
          { error: "Please provide your full name, job position, and company name." },
          400
        );
      }

      const tokenHash = await sha256Hex(verificationToken);

      const result = await sql.begin(async (tx) => {
        const otpRows = await tx<
          {
            id: string;
            event_id: string;
            email: string;
            mobile_phone: string;
            quantity: number;
            verified: boolean;
            consumed: boolean;
            verification_token_hash: string | null;
            expires_at: string;
          }[]
        >`
          select id, event_id, email, mobile_phone, quantity, verified, consumed, verification_token_hash, expires_at
          from private.email_otps
          where id = ${otpId}::uuid
          for update
        `;

        if (!otpRows.length) {
          return { status: 401, body: { error: "Verification session not found." } };
        }
        const otp = otpRows[0];
        if (!otp.verified || !otp.verification_token_hash) {
          return { status: 401, body: { error: "Email has not been verified with a PIN yet." } };
        }
        if (otp.consumed) {
          return { status: 409, body: { error: "A reservation was already submitted for this verification session." } };
        }
        if (new Date(otp.expires_at).getTime() < Date.now()) {
          return { status: 410, body: { error: "Verification session expired. Please verify your email again." } };
        }
        if (!timingSafeEqualHex(tokenHash, otp.verification_token_hash)) {
          return { status: 401, body: { error: "Invalid verification session." } };
        }

        const eventRows = await tx<
          {
            id: string;
            title: string;
            event_date: string;
            venue_name: string;
            city: string;
            price_jod: string;
            capacity: number;
            confirmed_tickets: number;
            status: string;
          }[]
        >`
          select id, title, event_date, venue_name, city, price_jod, capacity, confirmed_tickets, status
          from public.events
          where id = ${otp.event_id}::uuid
          for update
        `;

        if (!eventRows.length || eventRows[0].status !== "published") {
          return { status: 404, body: { error: "This event is no longer open for registration." } };
        }
        const event = eventRows[0];
        const remaining = event.capacity - event.confirmed_tickets;
        if (remaining < otp.quantity) {
          return { status: 409, body: { error: "Sorry, this event no longer has enough remaining tickets." } };
        }

        await tx`
          update private.email_otps set consumed = true where id = ${otp.id}::uuid
        `;

        const unitPrice = Number(event.price_jod);
        const totalAmount = Number((unitPrice * otp.quantity).toFixed(2));
        let referenceCode = generateReferenceCode();

        for (let attempt = 0; attempt < 5; attempt++) {
          const existing = await tx`select 1 from public.ticket_reservations where reference_code = ${referenceCode} limit 1`;
          if (!existing.length) break;
          referenceCode = generateReferenceCode();
        }

        const created = await tx<
          {
            id: string;
            reference_code: string;
            status: string;
            cliq_alias: string;
            total_amount_jod: string;
            quantity: number;
            created_at: string;
          }[]
        >`
          insert into public.ticket_reservations (
            reference_code, event_id, email, mobile_phone, email_verified,
            full_name, job_position, company_name, quantity,
            unit_price_jod, total_amount_jod, cliq_alias, status
          ) values (
            ${referenceCode}, ${otp.event_id}::uuid, ${otp.email}, ${otp.mobile_phone}, true,
            ${fullName}, ${jobPosition}, ${companyName}, ${otp.quantity},
            ${unitPrice}, ${totalAmount}, 'WISCO', 'pending'
          )
          returning id, reference_code, status, cliq_alias, total_amount_jod, quantity, created_at
        `;

        return {
          status: 201,
          body: {
            reservation: {
              id: created[0].id,
              referenceCode: created[0].reference_code,
              status: created[0].status,
              cliqAlias: created[0].cliq_alias,
              quantity: created[0].quantity,
              unitPriceJod: unitPrice,
              totalAmountJod: Number(created[0].total_amount_jod),
              fullName,
              jobPosition,
              companyName,
              email: otp.email,
              mobilePhone: otp.mobile_phone,
              createdAt: created[0].created_at,
              event: {
                id: event.id,
                title: event.title,
                eventDate: event.event_date,
                venueName: event.venue_name,
                city: event.city,
              },
            },
          },
        };
      });

      return jsonResponse(result.body, result.status);
    }

    if (action === "lookup_status") {
      const referenceCode = String(body.referenceCode ?? "").trim().toUpperCase();
      const email = String(body.email ?? "").trim().toLowerCase();

      if (!referenceCode || !email) {
        return jsonResponse({ error: "Please provide both reference code and email." }, 400);
      }

      const rows = await sql<
        {
          reference_code: string;
          status: string;
          full_name: string;
          job_position: string;
          company_name: string;
          quantity: number;
          total_amount_jod: string;
          cliq_alias: string;
          reviewed_at: string | null;
          created_at: string;
          event_title: string;
          event_date: string;
          venue_name: string;
          city: string;
        }[]
      >`
        select
          r.reference_code, r.status, r.full_name, r.job_position, r.company_name,
          r.quantity, r.total_amount_jod, r.cliq_alias, r.reviewed_at, r.created_at,
          e.title as event_title, e.event_date, e.venue_name, e.city
        from public.ticket_reservations r
        join public.events e on e.id = r.event_id
        where upper(r.reference_code) = ${referenceCode}
          and lower(r.email) = ${email}
        limit 1
      `;

      if (!rows.length) {
        return jsonResponse({ error: "No ticket request matched that reference code and email." }, 404);
      }

      const row = rows[0];
      return jsonResponse({
        reservation: {
          referenceCode: row.reference_code,
          status: row.status,
          fullName: row.full_name,
          jobPosition: row.job_position,
          companyName: row.company_name,
          quantity: row.quantity,
          totalAmountJod: Number(row.total_amount_jod),
          cliqAlias: row.cliq_alias,
          reviewedAt: row.reviewed_at,
          createdAt: row.created_at,
          event: {
            title: row.event_title,
            eventDate: row.event_date,
            venueName: row.venue_name,
            city: row.city,
          },
        },
      });
    }

    return jsonResponse({ error: "Unknown action" }, 400);
  } catch (err) {
    console.error("ticket-checkout error:", err);
    return jsonResponse({ error: "Internal checkout error" }, 500);
  }
});
