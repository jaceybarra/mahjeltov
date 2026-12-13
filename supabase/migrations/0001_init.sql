-- =========================================================================
-- Mahjletov: initial schema
-- Run once in Supabase: Dashboard → SQL Editor → paste → Run
-- (or `supabase db push` with the Supabase CLI).
--
-- Security model: every table has Row Level Security ON and NO policies,
-- so the public "anon" key can read nothing. The website reads and writes
-- only from the server using the secret service-role key. Private addresses
-- and attendee details therefore never reach visitors' browsers.
-- =========================================================================

create extension if not exists pgcrypto;

-- ---------- Events ----------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null check (char_length(title) between 1 and 140),
  event_type text not null default 'monthly-social'
    check (event_type in ('monthly-social', 'learn-to-play', 'open-play', 'special')),
  description text not null default '',
  what_to_bring text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  rsvp_deadline timestamptz,
  image_url text,
  experience_level text not null default 'all'
    check (experience_level in ('all', 'beginner', 'intermediate', 'experienced')),
  capacity integer not null check (capacity between 1 and 500),
  price text not null default '',
  public_location text not null default '',
  private_location text not null default '',
  share_location_on_confirm boolean not null default true,
  waitlist_enabled boolean not null default true,
  status text not null default 'published' check (status in ('draft', 'published', 'cancelled')),
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index if not exists events_starts_at_idx on public.events (starts_at);

-- ---------- Registrations (RSVPs) ----------
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null default '',
  experience text not null default '',
  note text not null default '',
  status text not null check (status in ('confirmed', 'waitlisted', 'cancelled')),
  token text not null unique default encode(gen_random_bytes(24), 'hex'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists registrations_event_idx on public.registrations (event_id, status, created_at);
-- One active RSVP per email per event (prevents duplicates even under load).
create unique index if not exists registrations_one_active_per_email
  on public.registrations (event_id, lower(email)) where status <> 'cancelled';

-- ---------- Club signups ----------
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null default '',
  experience text not null default 'never',
  interests text[] not null default '{}',
  contact_prefs text[] not null default '{}',
  consent boolean not null default false,
  note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists members_email_unique on public.members (lower(email));

-- ---------- Contact messages ----------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  message text not null,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------- Gallery ----------
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  storage_path text not null,
  alt text not null default '',
  caption text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- Editable site words ----------
create table if not exists public.site_content (
  key text primary key,
  value text not null default '',
  updated_at timestamptz not null default now()
);

-- ---------- Row Level Security: on, with no public policies ----------
alter table public.events enable row level security;
alter table public.registrations enable row level security;
alter table public.members enable row level security;
alter table public.contact_messages enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.site_content enable row level security;

-- ---------- Seat counts ----------
create or replace view public.event_seat_counts
with (security_invoker = true) as
select event_id,
       count(*) filter (where status = 'confirmed')::int as confirmed,
       count(*) filter (where status = 'waitlisted')::int as waitlisted
from public.registrations
group by event_id;

-- ---------- Fill open seats from the waitlist (oldest first) ----------
create or replace function public.fill_from_waitlist(p_event_id uuid)
returns setof public.registrations
language plpgsql
security definer
set search_path = public
as $$
declare
  ev public.events;
  taken int;
  r public.registrations;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found or ev.status <> 'published' then
    return;
  end if;
  select count(*) into taken from public.registrations where event_id = p_event_id and status = 'confirmed';
  for r in
    select * from public.registrations
    where event_id = p_event_id and status = 'waitlisted'
    order by created_at
    for update
  loop
    exit when taken >= ev.capacity;
    update public.registrations set status = 'confirmed', updated_at = now() where id = r.id returning * into r;
    taken := taken + 1;
    return next r;
  end loop;
end;
$$;

-- ---------- Register atomically (no overbooking, no duplicates) ----------
create or replace function public.register_for_event(
  p_event_id uuid, p_first_name text, p_last_name text, p_email text,
  p_phone text, p_experience text, p_note text
)
returns table (result text, registration_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  ev public.events;
  taken int;
  existing uuid;
  new_status text;
  new_id uuid;
begin
  -- Lock the event row: concurrent RSVPs for this event queue up here.
  select * into ev from public.events where id = p_event_id for update;
  if not found then
    return query select 'not-found'::text, null::uuid; return;
  end if;
  if ev.status <> 'published' or ev.starts_at < now()
     or (ev.rsvp_deadline is not null and ev.rsvp_deadline < now()) then
    return query select 'closed'::text, null::uuid; return;
  end if;

  select id into existing from public.registrations
   where event_id = p_event_id and lower(email) = lower(p_email) and status <> 'cancelled'
   limit 1;
  if existing is not null then
    return query select 'duplicate'::text, existing; return;
  end if;

  select count(*) into taken from public.registrations where event_id = p_event_id and status = 'confirmed';
  if taken < ev.capacity then
    new_status := 'confirmed';
  elsif ev.waitlist_enabled then
    new_status := 'waitlisted';
  else
    return query select 'full'::text, null::uuid; return;
  end if;

  insert into public.registrations (event_id, first_name, last_name, email, phone, experience, note, status)
  values (p_event_id, p_first_name, p_last_name, lower(p_email), coalesce(p_phone, ''), coalesce(p_experience, ''), coalesce(p_note, ''), new_status)
  returning id into new_id;

  return query select new_status, new_id;
end;
$$;

-- ---------- Cancel by personal link token; promote the waitlist ----------
create or replace function public.cancel_registration(p_token text)
returns table (result text, registration_id uuid, promoted_ids uuid[])
language plpgsql
security definer
set search_path = public
as $$
declare
  reg public.registrations;
  ids uuid[];
begin
  select * into reg from public.registrations where token = p_token;
  if not found then
    return query select 'not-found'::text, null::uuid, null::uuid[]; return;
  end if;
  perform 1 from public.events where id = reg.event_id for update;
  select * into reg from public.registrations where id = reg.id for update;
  if reg.status = 'cancelled' then
    return query select 'already-cancelled'::text, reg.id, null::uuid[]; return;
  end if;
  update public.registrations set status = 'cancelled', updated_at = now() where id = reg.id;
  select coalesce(array_agg(f.id), '{}') into ids from public.fill_from_waitlist(reg.event_id) f;
  return query select 'cancelled'::text, reg.id, ids;
end;
$$;

-- Only the server (service role) may call these functions.
revoke all on function public.fill_from_waitlist(uuid) from public, anon, authenticated;
revoke all on function public.register_for_event(uuid, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.cancel_registration(text) from public, anon, authenticated;
grant execute on function public.fill_from_waitlist(uuid) to service_role;
grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to service_role;
grant execute on function public.cancel_registration(text) to service_role;
revoke all on public.event_seat_counts from anon, authenticated;

-- ---------- Photo storage ----------
-- Public bucket: gallery photos are meant to be seen. Uploads happen only
-- from the server with the service-role key.
insert into storage.buckets (id, name, public)
values ('gallery', 'gallery', true)
on conflict (id) do nothing;
