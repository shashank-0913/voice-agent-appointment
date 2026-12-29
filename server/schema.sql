-- Matches the live Supabase tables used by server/supabase.js and server/tools.js.
-- Your tables (slots, bookings, feedback) already exist in Supabase; keep this for reference.

create table if not exists public.slots (
  id text primary key,
  date text not null,
  time text not null,
  status text not null default 'available'
);

create table if not exists public.bookings (
  booking_id text primary key,
  slot_id text references public.slots (id),
  customer_name text not null,
  phone text,
  date text,
  time text,
  created_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id text primary key,
  rating integer,
  comment text,
  customer_name text,
  created_at timestamptz not null default now()
);

-- Enable Supabase Realtime for ExoCall live transcript & outcomes feed
-- Run once in Supabase Dashboard -> SQL Editor:
alter publication supabase_realtime add table public.call_logs;
