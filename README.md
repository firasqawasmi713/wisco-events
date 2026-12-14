# WISCO Gatherings — Business Event Ticketing Platform

A full-stack Next.js + Supabase + Vercel web application for selling and reserving open-admission business gathering tickets with Email PIN verification and CliQ (`WISCO`) manual payment confirmation.

## Features

### Public Attendee Experience (No Sign-In Required)
- Browse curated business gatherings in Jordan with live pass availability (general admission, no seat reservations).
- **4-Step Ticket Reservation Flow**:
  1. Enter **Mobile Phone**, **Email**, and ticket quantity (priced in JOD).
  2. Confirm email address with a **6-digit verification PIN** (delivered via Resend API when `RESEND_API_KEY` is configured, with a clearly labeled Email Preview Mode fallback for testing).
  3. Complete attendee executive profile: **Full Name**, **Job Position**, and **Company Name**.
  4. Receive the **CliQ alias `WISCO`**, exact JOD amount, unique reference code (`WSC-XXXXXX`), and a clear **caution** explaining that tickets are not reserved unless paid through CliQ.
- **No-Login Reservation Status Tracker** (`/status`) using Reference Code + Email.

### Super Admin Portal (`/admin`)
- Protected by Supabase Auth + `app_metadata.role = 'super_admin'` + Postgres Row Level Security (RLS).
- **Events Performance Tab**: KPI summary cards (confirmed JOD revenue, pending pipeline, fill rate, approval rate), Recharts event revenue chart, top attending companies, and per-event metrics table.
- **Add / Delete Events Tab**: Create new gatherings, switch status (`published`, `draft`, `completed`, `cancelled`), and delete events with confirmation.
- **Pending Requests Tab**: Inspect pending requests with verified attendee details, verify CliQ transfers to `WISCO`, **Accept Payment** (atomically confirming passes and enforcing capacity) or **Reject**, plus one-click CSV export of confirmed attendees.

## Environment Variables

Copy `.env.example` to `.env.local` and configure:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `WISCO_SERVER_SECRET`
- `RESEND_API_KEY` (optional until ready for live email delivery)
- `RESEND_FROM_EMAIL` (optional, defaults to `WISCO Events <onboarding@resend.dev>`)
