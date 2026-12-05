-- Run once in hosted Supabase after deploying the Edge Function.
-- Vault names below must already exist. Keep the token out of Git.
create extension if not exists pg_cron;
create extension if not exists pg_net;

do $$
begin
  if not exists (select 1 from vault.decrypted_secrets where name = 'aura_push_project_url')
    or not exists (select 1 from vault.decrypted_secrets where name = 'aura_push_cron_token') then
    raise exception 'Set aura_push_project_url and aura_push_cron_token in Vault first';
  end if;
end;
$$;

select cron.schedule(
  'aura-web-push',
  '* * * * *',
  $job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'aura_push_project_url') || '/functions/v1/aura-push',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-aura-cron-token', (select decrypted_secret from vault.decrypted_secrets where name = 'aura_push_cron_token')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
  $job$
);
