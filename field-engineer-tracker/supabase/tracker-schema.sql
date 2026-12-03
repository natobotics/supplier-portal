-- Field Engineer Network tracker · shared engineer list
-- Supabase / Postgres. Safe to run more than once. Applied as migration "tracker_shared_engineers".
--
-- The list lives in its own schema "tracker", which is NOT exposed through the Data API and has
-- row level security on with no policies, so no API role can read the tables directly.
-- The only way in is the two public functions at the bottom. Each checks a server-held key; only the
-- key's SHA-256 hash is stored here. The key itself is the Netlify variable TRACKER_DB_KEY and is
-- used by netlify/edge-lib/tracker-store.ts after the site login has been checked. Browsers never see it.
--
-- To issue or rotate the key:
--   1. generate a long random value and set it as TRACKER_DB_KEY on the Netlify site (secret), redeploy;
--   2. insert into tracker.api_keys (key_hash, label)
--        values (encode(sha256(convert_to('<the value>', 'UTF8')), 'hex'), 'netlify production');
--   3. delete the old row from tracker.api_keys.
--
-- Deleting an engineer in the app sets deleted_at (soft delete), so a record can be brought back:
--   update tracker.engineers set deleted_at = null where id = '<id>';

create schema if not exists tracker;
revoke all on schema tracker from public, anon, authenticated;

create table if not exists tracker.engineers (
  id          text primary key,
  doc         jsonb not null,            -- the engineer record exactly as the app holds it
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz
);
alter table tracker.engineers enable row level security;

create table if not exists tracker.api_keys (
  key_hash    text primary key,
  label       text not null,
  created_at  timestamptz not null default now()
);
alter table tracker.api_keys enable row level security;

revoke all on all tables in schema tracker from public, anon, authenticated;

create or replace function tracker.check_key(p_key text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_key is null or not exists (
    select 1 from tracker.api_keys k
    where k.key_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
end $$;

create or replace function public.tracker_engineers_list(p_key text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform tracker.check_key(p_key);
  return coalesce(
    (select jsonb_agg(e.doc order by e.doc->>'created' nulls last, e.id)
       from tracker.engineers e where e.deleted_at is null),
    '[]'::jsonb);
end $$;

create or replace function public.tracker_engineers_apply(p_key text, p_upsert jsonb, p_remove text[]) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r jsonb;
begin
  perform tracker.check_key(p_key);
  if p_upsert is not null and jsonb_typeof(p_upsert) = 'array' then
    for r in select * from jsonb_array_elements(p_upsert) loop
      if jsonb_typeof(r) = 'object' and coalesce(r->>'id', '') <> '' and length(r->>'id') <= 80 then
        insert into tracker.engineers as e (id, doc, updated_at, deleted_at)
        values (r->>'id', r, now(), null)
        on conflict (id) do update set doc = excluded.doc, updated_at = now(), deleted_at = null;
      end if;
    end loop;
  end if;
  if p_remove is not null then
    update tracker.engineers set deleted_at = now(), updated_at = now()
     where id = any(p_remove) and deleted_at is null;
  end if;
  return public.tracker_engineers_list(p_key);
end $$;

revoke all on function tracker.check_key(text) from public, anon, authenticated;
revoke all on function public.tracker_engineers_list(text) from public;
revoke all on function public.tracker_engineers_apply(text, jsonb, text[]) from public;
grant execute on function public.tracker_engineers_list(text) to anon;
grant execute on function public.tracker_engineers_apply(text, jsonb, text[]) to anon;
