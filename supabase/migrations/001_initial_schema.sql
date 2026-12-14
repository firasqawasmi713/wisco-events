-- Reference mirror of applied migration: initial_wisco_events_schema
create schema if not exists private;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(trim(title)) >= 3),
  slug text not null unique,
  summary text not null,
  description text not null,
  category text not null default 'Executive Forum',
  event_date timestamptz not null,
  end_date timestamptz,
  venue_name text not null,
  city text not null default 'Amman',
  address text,
  price_jod numeric(10, 2) not null check (price_jod >= 0),
  capacity integer not null check (capacity > 0),
  confirmed_tickets integer not null default 0 check (confirmed_tickets >= 0),
  pending_tickets integer not null default 0 check (pending_tickets >= 0),
  image_url text,
  highlights jsonb not null default '[]'::jsonb,
  status text not null default 'published' check (status in ('published', 'draft', 'cancelled', 'completed')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_reservations (
  id uuid primary key default gen_random_uuid(),
  reference_code text not null unique,
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null,
  mobile_phone text not null,
  email_verified boolean not null default true,
  full_name text not null,
  job_position text not null,
  company_name text not null,
  quantity integer not null default 1 check (quantity >= 1 and quantity <= 20),
  unit_price_jod numeric(10, 2) not null check (unit_price_jod >= 0),
  total_amount_jod numeric(10, 2) not null check (total_amount_jod >= 0),
  cliq_alias text not null default 'WISCO',
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'rejected')),
  admin_notes text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists private.api_keys (
  key_name text primary key,
  key_hash text not null,
  created_at timestamptz not null default now()
);

create table if not exists private.email_otps (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  email text not null,
  mobile_phone text not null,
  quantity integer not null default 1 check (quantity >= 1 and quantity <= 20),
  pin_hash text not null,
  salt text not null,
  attempts integer not null default 0,
  verified boolean not null default false,
  verification_token_hash text,
  consumed boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
