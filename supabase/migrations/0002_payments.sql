-- =========================================================================
-- Mahjletov: online seat payments (Stripe Checkout)
-- Run after 0001_init.sql: Dashboard → SQL Editor → paste → Run.
--
-- A paid seat is HELD while the guest pays (status 'pending_payment' with
-- hold_expires_at). Held seats count as taken, so two people can never pay
-- for the last seat. If the hold runs out first, the seat goes back
-- ('expired') and is offered to the waitlist. Card details never touch this
-- database: Stripe keeps them. We store only Stripe's reference ids.
-- =========================================================================

-- ---------- Events: seat price and refund choice ----------
alter table public.events
  add column if not exists seat_price_cents integer check (seat_price_cents is null or seat_price_cents between 50 and 100000),
  add column if not exists refund_on_cancel boolean not null default false;

-- ---------- Registrations: payment fields ----------
alter table public.registrations
  add column if not exists payment_status text not null default 'none',
  add column if not exists amount_cents integer,
  add column if not exists stripe_session_id text,
  add column if not exists stripe_payment_intent text,
  add column if not exists hold_expires_at timestamptz,
  add column if not exists paid_at timestamptz;

alter table public.registrations drop constraint if exists registrations_status_check;
alter table public.registrations add constraint registrations_status_check
  check (status in ('confirmed', 'waitlisted', 'cancelled', 'pending_payment', 'expired'));
alter table public.registrations drop constraint if exists registrations_payment_status_check;
alter table public.registrations add constraint registrations_payment_status_check
  check (payment_status in ('none', 'pending', 'paid', 'refunded'));

-- One active reservation per email per event. Expired holds don't count.
drop index if exists public.registrations_one_active_per_email;
create unique index if not exists registrations_one_active_per_email
  on public.registrations (event_id, lower(email)) where status not in ('cancelled', 'expired');
create index if not exists registrations_holds_idx
  on public.registrations (hold_expires_at) where status = 'pending_payment';
create unique index if not exists registrations_stripe_session_idx
  on public.registrations (stripe_session_id) where stripe_session_id is not null;

-- ---------- Seat counts now include live holds ----------
drop view if exists public.event_seat_counts;
create view public.event_seat_counts
with (security_invoker = true) as
select event_id,
       count(*) filter (where status = 'confirmed')::int as confirmed,
       count(*) filter (where status = 'waitlisted')::int as waitlisted,
       count(*) filter (where status = 'pending_payment' and hold_expires_at > now())::int as held
from public.registrations
group by event_id;
revoke all on public.event_seat_counts from anon, authenticated;

-- Seats in use: confirmed guests plus live payment holds.
create or replace function public.seats_taken(p_event_id uuid, p_except uuid default null)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int from public.registrations
  where event_id = p_event_id
    and (p_except is null or id <> p_except)
    and (status = 'confirmed' or (status = 'pending_payment' and hold_expires_at > now()));
$$;

-- ---------- Fill open seats from the waitlist (oldest first) ----------
-- Free events confirm the guest. Paid events hold the seat for a day (or
-- until the event starts) and the server emails a payment link.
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
  paid boolean;
begin
  select * into ev from public.events where id = p_event_id for update;
  if not found or ev.status <> 'published' then
    return;
  end if;
  paid := coalesce(ev.seat_price_cents, 0) > 0;
  if paid and ev.starts_at <= now() then
    return;
  end if;
  taken := public.seats_taken(p_event_id);
  for r in
    select * from public.registrations
    where event_id = p_event_id and status = 'waitlisted'
    order by created_at
    for update
  loop
    exit when taken >= ev.capacity;
    if paid then
      update public.registrations
         set status = 'pending_payment', payment_status = 'pending', amount_cents = ev.seat_price_cents,
             hold_expires_at = least(now() + interval '24 hours', ev.starts_at), stripe_session_id = null, updated_at = now()
       where id = r.id returning * into r;
    else
      update public.registrations set status = 'confirmed', updated_at = now() where id = r.id returning * into r;
    end if;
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
  existing uuid;
  new_status text;
  new_id uuid;
  paid boolean;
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

  -- A lapsed hold no longer blocks the same email from trying again.
  update public.registrations
     set status = 'expired', payment_status = 'none', hold_expires_at = null, updated_at = now()
   where event_id = p_event_id and lower(email) = lower(p_email)
     and status = 'pending_payment' and hold_expires_at <= now();

  select id into existing from public.registrations
   where event_id = p_event_id and lower(email) = lower(p_email) and status not in ('cancelled', 'expired')
   limit 1;
  if existing is not null then
    return query select 'duplicate'::text, existing; return;
  end if;

  paid := coalesce(ev.seat_price_cents, 0) > 0;
  if public.seats_taken(p_event_id) < ev.capacity then
    new_status := case when paid then 'pending_payment' else 'confirmed' end;
  elsif ev.waitlist_enabled then
    new_status := 'waitlisted';
  else
    return query select 'full'::text, null::uuid; return;
  end if;

  insert into public.registrations (event_id, first_name, last_name, email, phone, experience, note, status,
                                    payment_status, amount_cents, hold_expires_at)
  values (p_event_id, p_first_name, p_last_name, lower(p_email), coalesce(p_phone, ''), coalesce(p_experience, ''),
          coalesce(p_note, ''), new_status,
          case when new_status = 'pending_payment' then 'pending' else 'none' end,
          case when new_status = 'pending_payment' then ev.seat_price_cents end,
          case when new_status = 'pending_payment' then now() + interval '35 minutes' end)
  returning id into new_id;

  return query select (case when new_status = 'pending_payment' then 'payment' else new_status end), new_id;
end;
$$;

-- ---------- Cancel by personal link token; refill from the waitlist ----------
drop function if exists public.cancel_registration(text);
create function public.cancel_registration(p_token text)
returns table (result text, registration_id uuid, previous_status text, promoted_ids uuid[])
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
    return query select 'not-found'::text, null::uuid, null::text, null::uuid[]; return;
  end if;
  perform 1 from public.events where id = reg.event_id for update;
  select * into reg from public.registrations where id = reg.id for update;
  if reg.status in ('cancelled', 'expired') then
    return query select 'already-cancelled'::text, reg.id, reg.status, null::uuid[]; return;
  end if;
  update public.registrations
     set status = 'cancelled', hold_expires_at = null,
         payment_status = case when payment_status = 'pending' then 'none' else payment_status end,
         updated_at = now()
   where id = reg.id;
  select coalesce(array_agg(f.id), '{}') into ids from public.fill_from_waitlist(reg.event_id) f;
  return query select 'cancelled'::text, reg.id, reg.status, ids;
end;
$$;

-- ---------- Record a verified payment (idempotent) ----------
create or replace function public.mark_registration_paid(
  p_id uuid, p_session_id text, p_payment_intent text, p_amount_cents int
)
returns table (result text)
language plpgsql
security definer
set search_path = public
as $$
declare
  reg public.registrations;
  ev public.events;
  keep boolean;
begin
  select * into reg from public.registrations where id = p_id;
  if not found then
    return query select 'not-found'::text; return;
  end if;
  select * into ev from public.events where id = reg.event_id for update;
  select * into reg from public.registrations where id = p_id for update;
  if reg.payment_status in ('paid', 'refunded') then
    return query select 'already'::text; return;
  end if;

  -- A live hold keeps its seat; a lapsed one only if a seat is still free.
  -- Payments for a cancelled event are never kept (the server refunds them).
  keep := ev.status = 'published' and (
            reg.status = 'confirmed'
         or (reg.status = 'pending_payment' and reg.hold_expires_at > now())
         or (reg.status in ('pending_payment', 'expired')
             and public.seats_taken(reg.event_id, reg.id) < ev.capacity));

  update public.registrations
     set payment_status = 'paid', paid_at = now(), amount_cents = p_amount_cents,
         stripe_session_id = p_session_id, stripe_payment_intent = p_payment_intent,
         status = case when keep then 'confirmed' else status end,
         hold_expires_at = case when keep then null else hold_expires_at end,
         updated_at = now()
   where id = p_id;

  return query select (case when keep then 'confirmed' else 'no-seat' end)::text;
end;
$$;

-- ---------- Expire lapsed holds and refill from the waitlist ----------
create or replace function public.release_expired_holds(p_event_id uuid default null)
returns table (kind text, registration_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  ev_id uuid;
  r record;
begin
  for ev_id in
    select distinct event_id from public.registrations
    where status = 'pending_payment' and hold_expires_at <= now()
      and (p_event_id is null or event_id = p_event_id)
  loop
    perform 1 from public.events where id = ev_id for update;
    for r in
      update public.registrations
         set status = 'expired', payment_status = 'none', hold_expires_at = null, updated_at = now()
       where event_id = ev_id and status = 'pending_payment' and hold_expires_at <= now()
      returning id
    loop
      kind := 'expired'; registration_id := r.id; return next;
    end loop;
    for r in select f.id from public.fill_from_waitlist(ev_id) f loop
      kind := 'promoted'; registration_id := r.id; return next;
    end loop;
  end loop;
end;
$$;

-- Only the server (service role) may call these functions.
revoke all on function public.seats_taken(uuid, uuid) from public, anon, authenticated;
revoke all on function public.fill_from_waitlist(uuid) from public, anon, authenticated;
revoke all on function public.register_for_event(uuid, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.cancel_registration(text) from public, anon, authenticated;
revoke all on function public.mark_registration_paid(uuid, text, text, int) from public, anon, authenticated;
revoke all on function public.release_expired_holds(uuid) from public, anon, authenticated;
grant execute on function public.seats_taken(uuid, uuid) to service_role;
grant execute on function public.fill_from_waitlist(uuid) to service_role;
grant execute on function public.register_for_event(uuid, text, text, text, text, text, text) to service_role;
grant execute on function public.cancel_registration(text) to service_role;
grant execute on function public.mark_registration_paid(uuid, text, text, int) to service_role;
grant execute on function public.release_expired_holds(uuid) to service_role;
