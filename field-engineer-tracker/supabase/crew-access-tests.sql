-- NCONS Crew · access tests for the row level security in crew-schema.sql
-- Runs as one transaction with fictional test users and rows, then rolls everything back.
-- A failing check stops with "ACCESS TEST FAILED: ...". Success ends with a notice.
begin;

-- the tests check the production rules, so two-factor is required here even if staging has it off
update crew.settings set value = 'true' where key = 'require_mfa';

-- test logins (fictional; removed again by the rollback)
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-a000-0000000000a1', 't-pm@example.com',     'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a2', 't-disp@example.com',   'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a3', 't-rec@example.com',    'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a4', 't-fin@example.com',    'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a5', 't-eng@example.com',    'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a6', 't-client@example.com', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000a7', 't-off@example.com',    'authenticated', 'authenticated');

insert into crew.contracts (id, client, ref, sites, doc) values
  ('tc1', 'Test Client One', 'T-1', '{T-SITE-1}', '{"price":{"P1":400}}'),
  ('tc2', 'Test Client Two', 'T-2', '{T-SITE-2}', '{"price":{"P1":300}}');
insert into crew.people (id, name, stage, type, cluster) values
  ('tp1', 'Test Engineer One', 'active', 'contractor', 'T1'),
  ('tp2', 'Test Engineer Two', 'active', 'permanent',  'T1'),
  ('tp3', 'Test Candidate',    'cv',     'contractor', 'T1');
insert into crew.sites (code, cluster, cleared) values ('T-SITE-1', 'T1', '{tp1}'), ('T-SITE-2', 'T1', '{tp2}');
insert into crew.jobs (id, site, eng, st) values ('tj1', 'T-SITE-1', 'tp1', 'assigned'), ('tj2', 'T-SITE-2', 'tp2', 'assigned');
insert into crew.escalations (id, job) values ('te1', 'tj1'), ('te2', 'tj2');
insert into crew.kv (key, area, doc) values ('t.commercials', 'commercials', '{"pay":1}'), ('t.desk', 'action', '{"queue":[]}');

insert into crew.users (id, email, name, role, person_id, contract_id, status) values
  ('00000000-0000-4000-a000-0000000000a1', 't-pm@example.com',     'Test PM',         'Project manager', null,  null,  'active'),
  ('00000000-0000-4000-a000-0000000000a2', 't-disp@example.com',   'Test Dispatcher', 'Dispatcher',      null,  null,  'active'),
  ('00000000-0000-4000-a000-0000000000a3', 't-rec@example.com',    'Test Recruiter',  'Recruiter',       null,  null,  'active'),
  ('00000000-0000-4000-a000-0000000000a4', 't-fin@example.com',    'Test Finance',    'Finance',         null,  null,  'active'),
  ('00000000-0000-4000-a000-0000000000a5', 't-eng@example.com',    'Test Engineer',   'Engineer',        'tp1', null,  'active'),
  ('00000000-0000-4000-a000-0000000000a6', 't-client@example.com', 'Test Client',     'Client',          null,  'tc1', 'active'),
  ('00000000-0000-4000-a000-0000000000a7', 't-off@example.com',    'Test Disabled',   'Project manager', null,  null,  'disabled');

do $$
declare
  n int; m int; k int; passed int := 0;
  linked text;
begin
  -- helper pattern: claims → role authenticated → query → reset role → check

  ------------------------------------------------------------ project manager, two-factor
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a1","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs where id like 'tj%';
  select count(*) into m from crew.contracts where id like 'tc%';
  reset role;
  if n <> 2 then raise exception 'ACCESS TEST FAILED: PM should see 2 test jobs, saw %', n; end if;
  if m <> 2 then raise exception 'ACCESS TEST FAILED: PM should see 2 test contracts, saw %', m; end if;
  passed := passed + 2;

  ------------------------------------------------------------ project manager without two-factor sees nothing
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a1","role":"authenticated","aal":"aal1"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs;
  select count(*) into m from crew.people;
  reset role;
  if n <> 0 or m <> 0 then raise exception 'ACCESS TEST FAILED: PM without two-factor saw % jobs and % people', n, m; end if;
  passed := passed + 1;

  ------------------------------------------------------------ dispatcher: jobs yes, contract prices and commercials no
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a2","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs where id like 'tj%';
  select count(*) into m from crew.contracts;
  reset role;
  if n <> 2 then raise exception 'ACCESS TEST FAILED: dispatcher should see 2 test jobs, saw %', n; end if;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: dispatcher must not see contracts (prices), saw %', m; end if;
  set local role authenticated;
  select count(*) into n from crew.kv where key = 't.commercials';
  update crew.jobs set st = 'enroute' where id = 'tj1';
  get diagnostics m = row_count;
  reset role;
  if n <> 0 then raise exception 'ACCESS TEST FAILED: dispatcher must not read commercials data'; end if;
  if m <> 1 then raise exception 'ACCESS TEST FAILED: dispatcher should be able to update a job'; end if;
  set local role authenticated;
  update crew.role_permissions set level = 2 where role = 'Dispatcher' and area = 'commercials';
  get diagnostics m = row_count;
  reset role;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: dispatcher must not change role levels'; end if;
  passed := passed + 4;

  ------------------------------------------------------------ recruiter: people yes, jobs no
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a3","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.people where id like 'tp%';
  select count(*) into m from crew.jobs;
  reset role;
  if n <> 3 then raise exception 'ACCESS TEST FAILED: recruiter should see 3 test people, saw %', n; end if;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: recruiter must not see jobs, saw %', m; end if;
  passed := passed + 2;

  ------------------------------------------------------------ finance: commercials yes, user access no
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a4","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.kv where key = 't.commercials';
  select count(*) into m from crew.users;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: finance should read commercials data'; end if;
  if m <> 1 then raise exception 'ACCESS TEST FAILED: finance should see only their own user row, saw %', m; end if;
  passed := passed + 2;

  ------------------------------------------------------------ engineer: own job, own site, nothing else
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a5","role":"authenticated","aal":"aal1"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs;
  select count(*) into m from crew.sites;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: engineer should see only their own job, saw %', n; end if;
  if m <> 1 then raise exception 'ACCESS TEST FAILED: engineer should see only cleared sites, saw %', m; end if;
  set local role authenticated;
  select count(*) into n from crew.people;
  select count(*) into m from crew.contracts;
  update crew.jobs set st = 'onsite' where id = 'tj2';
  get diagnostics k = row_count;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: engineer should see only their own profile, saw %', n; end if;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: engineer must not see contracts'; end if;
  if k <> 0 then raise exception 'ACCESS TEST FAILED: engineer changed someone else''s job'; end if;
  set local role authenticated;
  select count(*) into n from crew.escalations;
  update crew.jobs set st = 'onsite' where id = 'tj1';
  get diagnostics m = row_count;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: engineer should see only escalations on their own jobs, saw %', n; end if;
  if m <> 1 then raise exception 'ACCESS TEST FAILED: engineer should be able to update their own job'; end if;
  passed := passed + 7;

  ------------------------------------------------------------ client: own contract only, no prices, two-factor needed
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a6","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs;
  select count(*) into m from crew.contracts;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: client should see only jobs on their sites, saw %', n; end if;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: client must not read contract prices'; end if;
  set local role authenticated;
  select count(*) into n from crew.portal_contract;
  select count(*) into m from crew.people;
  reset role;
  if n <> 1 then raise exception 'ACCESS TEST FAILED: client should see their own contract terms, saw %', n; end if;
  if m <> 0 then raise exception 'ACCESS TEST FAILED: client must not see engineer profiles'; end if;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a6","role":"authenticated","aal":"aal1"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs;
  reset role;
  if n <> 0 then raise exception 'ACCESS TEST FAILED: client without two-factor saw % jobs', n; end if;
  passed := passed + 5;

  ------------------------------------------------------------ disabled user sees nothing
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-a000-0000000000a7","role":"authenticated","aal":"aal2"}', true);
  set local role authenticated;
  select count(*) into n from crew.jobs;
  reset role;
  if n <> 0 then raise exception 'ACCESS TEST FAILED: disabled user saw % jobs', n; end if;
  passed := passed + 1;

  ------------------------------------------------------------ audit log and site link
  select count(*) into n from crew.audit_log where row_key = 'tj1' and op = 'UPDATE';
  if n < 2 then raise exception 'ACCESS TEST FAILED: job updates were not written to the audit log (% rows)', n; end if;
  select contract_id into linked from crew.sites where code = 'T-SITE-1';
  if linked is distinct from 'tc1' then raise exception 'ACCESS TEST FAILED: site was not linked to its contract'; end if;
  passed := passed + 2;

  raise notice 'All % Crew access tests passed.', passed;
end $$;

rollback;
