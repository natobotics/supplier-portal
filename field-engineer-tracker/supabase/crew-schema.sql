-- NCONS Crew · production schema (P0 · foundations)
-- Supabase / Postgres. Lives in its own schema "crew" beside the supplier portal tables.
-- Safe to run more than once. Apply in the Supabase SQL editor, then:
--   Dashboard → Project Settings → Data API → Exposed schemas → add "crew".
--
-- Model: each table has real columns for keys, links and anything an access rule needs,
-- plus a "doc" jsonb column holding the rest of the screen object. Later phases move more
-- fields out of "doc" into columns as reports and integrations need them.
--
-- Access: row level security on every table.
--   Desk users (PM, Dispatcher, Recruiter, Onboarding, Finance, Compliance lead) must have
--   signed in with two-factor (aal2). What they can read or change depends on their role's
--   level per area in crew.role_permissions (0 none, 1 view, 2 edit).
--   Engineers see their own profile, their own jobs and the sites they are cleared for.
--   Clients (two-factor required) see their own contract's sites and jobs, never prices.

create schema if not exists crew;
grant usage on schema crew to authenticated;
revoke all on schema crew from anon;

-- ---------------------------------------------------------------- access tables
create table if not exists crew.role_permissions (
  role   text not null,
  area   text not null check (area in ('action','workforce','delivery','governance','commercials','reports','access')),
  level  smallint not null default 0 check (level between 0 and 2),
  primary key (role, area)
);

create table if not exists crew.users (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null,
  name          text not null,
  role          text not null check (role in ('Project manager','Dispatcher','Recruiter','Onboarding','Finance','Compliance lead','Engineer','Client')),
  status        text not null default 'active' check (status in ('active','invited','disabled')),
  person_id     text,                 -- engineers: their crew.people row
  contract_id   text,                 -- clients: their contract
  mfa           boolean not null default false,
  last_sign_in  timestamptz,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------- data tables
create table if not exists crew.people (
  id        text primary key,
  name      text not null,
  stage     text not null,            -- lead, cv, screened, interview, shortlist, onboarding, active, offboarding, rejected, hold
  type      text not null,            -- permanent, parttime, fixedterm, retainer, contractor, agency, adhoc
  cluster   text,
  user_id   uuid references auth.users(id) on delete set null,
  doc       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists crew.contracts (
  id        text primary key,
  client    text not null,
  ref       text,
  sites     text[] not null default '{}',   -- SALCODEs on this contract
  doc       jsonb not null default '{}'::jsonb,  -- includes SLA targets and client prices
  updated_at timestamptz not null default now()
);

create table if not exists crew.sites (
  code        text primary key,         -- SALCODE (real codes live only in the database)
  cluster     text,
  contract_id text references crew.contracts(id) on delete set null,  -- kept in step by trigger
  cleared     text[] not null default '{}',  -- person ids cleared for this site
  doc         jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists crew.documents (
  id        text primary key,
  kind      text,
  aud       text,
  doc       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists crew.jobs (
  id        text primary key,            -- Freshservice ticket number
  site      text references crew.sites(code) on delete set null,
  eng       text references crew.people(id) on delete set null,
  st        text not null default 'new',
  doc       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists crew.escalations (
  id        text primary key,
  job       text references crew.jobs(id) on delete cascade,
  doc       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- singletons and small collections that do not need their own table yet
create table if not exists crew.kv (
  key       text primary key,
  area      text not null check (area in ('action','workforce','delivery','governance','commercials','reports','access')),
  doc       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists crew.audit_log (
  id        bigint generated always as identity primary key,
  at        timestamptz not null default now(),
  user_id   uuid,
  tbl       text not null,
  op        text not null,
  row_key   text,
  message   text,
  before    jsonb,
  after     jsonb
);
create index if not exists audit_log_at on crew.audit_log (at desc);
create index if not exists jobs_eng on crew.jobs (eng);
create index if not exists jobs_site on crew.jobs (site);
create index if not exists sites_contract on crew.sites (contract_id);

-- ---------------------------------------------------------------- default role levels
-- Columns: action, workforce, delivery, governance, commercials, reports, access
insert into crew.role_permissions (role, area, level)
select r.role, a.area, r.lv[a.n]
from (values
  ('Project manager', array[2,2,2,2,2,2,2]),
  ('Dispatcher',      array[2,1,2,1,0,1,0]),
  ('Recruiter',       array[1,2,0,0,0,1,0]),
  ('Onboarding',      array[1,2,0,1,0,1,0]),
  ('Finance',         array[1,1,1,1,2,2,0]),
  ('Compliance lead', array[1,1,1,2,0,2,0])
) as r(role, lv)
cross join (values (1,'action'),(2,'workforce'),(3,'delivery'),(4,'governance'),(5,'commercials'),(6,'reports'),(7,'access')) as a(n, area)
on conflict (role, area) do nothing;

-- ---------------------------------------------------------------- settings
-- require_mfa: true (default, production) = desk and client users need two-factor (aal2).
-- Staging may turn it off for demo logins:  update crew.settings set value = 'false' where key = 'require_mfa';
create table if not exists crew.settings (
  key   text primary key,
  value jsonb not null
);
alter table crew.settings enable row level security;
revoke all on crew.settings from anon, authenticated;
insert into crew.settings (key, value) values ('require_mfa', 'true') on conflict (key) do nothing;

create or replace function crew.mfa_required() returns boolean
language sql stable security definer set search_path = crew, public as $$
  select coalesce((select value = 'true'::jsonb from crew.settings where key = 'require_mfa'), true)
$$;

-- ---------------------------------------------------------------- helper functions
-- true when the login has two-factor, or two-factor is switched off (staging demo only)
create or replace function crew.aal2() returns boolean
language sql stable as $$ select coalesce(auth.jwt() ->> 'aal', '') = 'aal2' or not crew.mfa_required() $$;

create or replace function crew.can(p_area text, p_level int) returns boolean
language sql stable security definer set search_path = crew, public as $$
  select crew.aal2() and exists (
    select 1 from crew.users u
    join crew.role_permissions rp on rp.role = u.role
    where u.id = auth.uid() and u.status = 'active' and rp.area = p_area and rp.level >= p_level)
$$;

create or replace function crew.is_desk() returns boolean
language sql stable security definer set search_path = crew, public as $$
  select crew.aal2() and exists (select 1 from crew.users u where u.id = auth.uid() and u.status = 'active' and u.role not in ('Engineer','Client'))
$$;

create or replace function crew.my_person() returns text
language sql stable security definer set search_path = crew, public as $$
  select u.person_id from crew.users u where u.id = auth.uid() and u.status = 'active' and u.role = 'Engineer'
$$;

create or replace function crew.my_contract() returns text
language sql stable security definer set search_path = crew, public as $$
  select u.contract_id from crew.users u where u.id = auth.uid() and u.status = 'active' and u.role = 'Client' and crew.aal2()
$$;

-- records a readable line from the app in the audit log (who is taken from the login)
create or replace function crew.log(p_message text) returns void
language sql security definer set search_path = crew, public as $$
  insert into crew.audit_log (user_id, tbl, op, message)
  select auth.uid(), 'app', 'NOTE', left(p_message, 500)
  where exists (select 1 from crew.users where id = auth.uid() and status = 'active')
$$;

-- stamps two-factor and last sign-in on the caller's own user row
create or replace function crew.touch_login() returns void
language sql security definer set search_path = crew, public as $$
  update crew.users set last_sign_in = now(), mfa = (mfa or coalesce(auth.jwt() ->> 'aal', '') = 'aal2'), status = case when status = 'invited' then 'active' else status end
  where id = auth.uid()
$$;

revoke all on function crew.log(text), crew.touch_login() from public, anon;
grant execute on function crew.mfa_required(), crew.aal2(), crew.can(text,int), crew.is_desk(), crew.my_person(), crew.my_contract(), crew.log(text), crew.touch_login() to authenticated;

-- ---------------------------------------------------------------- triggers
create or replace function crew.touch() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create or replace function crew.audit() returns trigger
language plpgsql security definer set search_path = crew, public as $$
declare r jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
  insert into crew.audit_log (user_id, tbl, op, row_key, before, after)
  values (auth.uid(), tg_table_name, tg_op, coalesce(r ->> 'id', r ->> 'code', r ->> 'key', r ->> 'role'),
          case when tg_op <> 'INSERT' then to_jsonb(old) end,
          case when tg_op <> 'DELETE' then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

-- keeps sites.contract_id in step with contracts.sites
create or replace function crew.link_sites() returns trigger
language plpgsql security definer set search_path = crew, public as $$
begin
  update crew.sites set contract_id = null where contract_id = new.id and not (code = any (new.sites));
  update crew.sites set contract_id = new.id where code = any (new.sites);
  return new;
end $$;

-- a site saved by someone who cannot see contracts must not lose its contract link
create or replace function crew.keep_site_contract() returns trigger
language plpgsql security definer set search_path = crew, public as $$
begin
  new.contract_id := (select c.id from crew.contracts c where new.code = any (c.sites) limit 1);
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['people','contracts','sites','documents','jobs','escalations','kv','users','role_permissions'] loop
    execute format('drop trigger if exists audit_%1$s on crew.%1$s', t);
    execute format('create trigger audit_%1$s after insert or update or delete on crew.%1$s for each row execute function crew.audit()', t);
  end loop;
  foreach t in array array['people','contracts','sites','documents','jobs','escalations','kv'] loop
    execute format('drop trigger if exists touch_%1$s on crew.%1$s', t);
    execute format('create trigger touch_%1$s before update on crew.%1$s for each row execute function crew.touch()', t);
  end loop;
end $$;
drop trigger if exists link_sites on crew.contracts;
create trigger link_sites after insert or update of sites on crew.contracts for each row execute function crew.link_sites();
drop trigger if exists keep_site_contract on crew.sites;
create trigger keep_site_contract before insert or update on crew.sites for each row execute function crew.keep_site_contract();

-- ---------------------------------------------------------------- grants
grant select, insert, update, delete on crew.people, crew.contracts, crew.sites, crew.documents, crew.jobs, crew.escalations, crew.kv, crew.users, crew.role_permissions to authenticated;
grant select on crew.audit_log to authenticated;
revoke all on all tables in schema crew from anon;

-- ---------------------------------------------------------------- row level security
alter table crew.role_permissions enable row level security;
alter table crew.users            enable row level security;
alter table crew.people           enable row level security;
alter table crew.contracts        enable row level security;
alter table crew.sites            enable row level security;
alter table crew.documents        enable row level security;
alter table crew.jobs             enable row level security;
alter table crew.escalations      enable row level security;
alter table crew.kv               enable row level security;
alter table crew.audit_log        enable row level security;

do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'crew' loop
    execute format('drop policy %I on crew.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- role levels: every desk user reads them (the menu depends on them); access editors change them
create policy rp_read  on crew.role_permissions for select using (crew.is_desk());
create policy rp_write on crew.role_permissions for all    using (crew.can('access', 2)) with check (crew.can('access', 2) and role <> 'Project manager');

-- users: yourself, or anyone with access rights
create policy users_read  on crew.users for select using (id = auth.uid() or crew.can('access', 1));
create policy users_write on crew.users for all    using (crew.can('access', 2)) with check (crew.can('access', 2));

-- people
create policy people_read on crew.people for select using (
  crew.can('workforce', 1) or crew.can('delivery', 1) or crew.can('governance', 1) or crew.can('reports', 1) or id = crew.my_person());
create policy people_write on crew.people for all using (crew.can('workforce', 2)) with check (crew.can('workforce', 2));
-- dispatch pauses engineers and records gate results on profiles; compliance records renewals
create policy people_update_ops on crew.people for update using (crew.can('delivery', 2) or crew.can('governance', 2)) with check (crew.can('delivery', 2) or crew.can('governance', 2));

-- contracts carry client prices: commercials only
create policy contracts_read  on crew.contracts for select using (crew.can('commercials', 1));
create policy contracts_write on crew.contracts for all    using (crew.can('commercials', 2)) with check (crew.can('commercials', 2));

-- sites
create policy sites_read on crew.sites for select using (
  crew.is_desk() or crew.my_person() = any (cleared) or (contract_id is not null and contract_id = crew.my_contract()));
create policy sites_write on crew.sites for all using (crew.can('delivery', 2)) with check (crew.can('delivery', 2));

-- knowledge base
create policy docs_read  on crew.documents for select using (crew.is_desk() or crew.my_person() is not null);
create policy docs_write on crew.documents for all    using (crew.can('delivery', 2) or crew.can('workforce', 2)) with check (crew.can('delivery', 2) or crew.can('workforce', 2));

-- jobs (job detail needs delivery, quality or commercials rights; reports get aggregate views later)
create policy jobs_read on crew.jobs for select using (
  crew.can('delivery', 1) or crew.can('governance', 1) or crew.can('commercials', 1)
  or (eng is not null and eng = crew.my_person())
  or exists (select 1 from crew.sites s where s.code = jobs.site and s.contract_id is not null and s.contract_id = crew.my_contract()));
create policy jobs_write  on crew.jobs for all    using (crew.can('delivery', 2)) with check (crew.can('delivery', 2));
create policy jobs_qa     on crew.jobs for update using (crew.can('governance', 2)) with check (crew.can('governance', 2));
create policy jobs_engineer on crew.jobs for update using (eng is not null and eng = crew.my_person()) with check (eng = crew.my_person());

-- escalations
create policy esc_read on crew.escalations for select using (
  crew.can('delivery', 1) or crew.can('governance', 1)
  or exists (select 1 from crew.jobs j where j.id = escalations.job and j.eng = crew.my_person()));
create policy esc_write on crew.escalations for all using (crew.can('delivery', 2)) with check (crew.can('delivery', 2));
create policy esc_raise on crew.escalations for insert with check (exists (select 1 from crew.jobs j where j.id = escalations.job and j.eng = crew.my_person()));

-- key/value documents, each tagged with its area
create policy kv_read  on crew.kv for select using (crew.can(area, 1));
create policy kv_write on crew.kv for all    using (crew.can(area, 2)) with check (crew.can(area, 2));

-- audit log: read only, written by triggers and crew.log()
create policy audit_read on crew.audit_log for select using (crew.can('access', 1) or crew.can('governance', 1));

-- ---------------------------------------------------------------- client portal view (no prices)
create or replace view crew.portal_contract with (security_barrier = true) as
  select c.id, c.client, c.ref, c.sites,
         c.doc -> 'sla' as sla, c.doc -> 'month' as month, c.doc -> 'weeks' as weeks, c.doc -> 'issue' as issue, c.doc -> 'manager' as manager
  from crew.contracts c
  where c.id = crew.my_contract() or crew.is_desk();
grant select on crew.portal_contract to authenticated;

-- ---------------------------------------------------------------- live updates
do $$
declare t text;
begin
  foreach t in array array['people','contracts','sites','documents','jobs','escalations','kv','users','role_permissions'] loop
    begin
      execute format('alter publication supabase_realtime add table crew.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
