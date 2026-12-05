create table public.aura_push_devices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) between 24 and 2048),
  p256dh text not null check (length(p256dh) between 64 and 120),
  auth_key text not null check (length(auth_key) between 16 and 40),
  timezone text not null check (length(timezone) between 1 and 100),
  updated_at timestamptz not null default now()
);

alter table public.aura_push_devices enable row level security;
revoke all on public.aura_push_devices from public, anon, authenticated;
grant select, insert, update, delete on public.aura_push_devices to authenticated, service_role;
create policy aura_push_devices_owner on public.aura_push_devices
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create table public.aura_push_deliveries (
  device_id uuid not null references public.aura_push_devices(id) on delete cascade,
  reminder_key text not null check (length(reminder_key) <= 256),
  claim_id uuid not null,
  claimed_at timestamptz not null default now(),
  sent_at timestamptz,
  primary key (device_id, reminder_key)
);
create index aura_push_deliveries_claimed_at on public.aura_push_deliveries (claimed_at);

alter table public.aura_push_deliveries enable row level security;
revoke all on public.aura_push_deliveries from public, anon, authenticated;
grant select, insert, update, delete on public.aura_push_deliveries to service_role;

create function public.aura_claim_push(p_device uuid, p_key text, p_claim uuid)
returns boolean
language sql
set search_path = ''
as $$
  with claimed as (
    insert into public.aura_push_deliveries (device_id, reminder_key, claim_id)
    values (p_device, p_key, p_claim)
    on conflict (device_id, reminder_key) do update
      set claim_id = excluded.claim_id, claimed_at = now()
      where aura_push_deliveries.sent_at is null
        and aura_push_deliveries.claimed_at < now() - interval '90 seconds'
    returning 1
  )
  select exists (select 1 from claimed);
$$;
revoke execute on function public.aura_claim_push(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.aura_claim_push(uuid, text, uuid) to service_role;
