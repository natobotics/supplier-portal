/* NCONS Crew · data layer (production P0).
   Demo mode (default): nothing changes; the desk keeps its sample data in this browser.
   Live mode: when /crew/config.js returns a Supabase project for this host, the desk signs in
   (password + two-factor), loads its state from the "crew" schema, writes every change back as
   row updates and receives other people's changes live. The screens keep using one state object;
   this file maps it to tables. Only the anon key is used here; the service key never reaches the browser. */
window.CrewData = (function () {
  'use strict';
  const cfg = window.CREW_CONFIG || null;
  const live = !!(cfg && cfg.url && cfg.anon);
  if (!live) return { live: false, ready: f => f() };

  const AREAS = ['action', 'workforce', 'delivery', 'governance', 'commercials', 'reports', 'access'];
  const COLS = ['Action centre', 'Workforce', 'Service delivery', 'Quality and compliance', 'Commercials and client prices', 'Reports', 'User access'];
  const NAVAREA = {
    'action-centre': ['action'], recruitment: ['workforce'], onboarding: ['workforce'], engineers: ['workforce', 'delivery'], offboarding: ['workforce'],
    scheduling: ['delivery'], dispatch: ['delivery'], escalations: ['delivery'], sites: ['delivery', 'workforce'], inventory: ['delivery'],
    quality: ['governance'], compliance: ['governance'], contracts: ['commercials'], commercials: ['commercials'], reports: ['reports'],
    knowledge: ['delivery', 'workforce'], users: ['access'], portal: ['commercials']
  };
  // collections: state path ⇄ table
  const TABLES = [
    { t: 'people', key: 'id', get: S => S.people, set: (S, v) => { S.people = v; }, cols: p => ({ name: p.name, stage: p.stage, type: p.type, cluster: p.cluster || null }) },
    { t: 'sites', key: 'code', get: S => S.sites, set: (S, v) => { S.sites = v; }, cols: s => ({ cluster: s.cluster || null, cleared: Object.keys(s.cleared || {}) }) },
    { t: 'documents', key: 'id', get: S => S.kb && S.kb.docs, set: (S, v) => { S.kb = S.kb || {}; S.kb.docs = v; }, cols: d => ({ kind: d.kind || null, aud: d.aud || null }) },
    { t: 'jobs', key: 'id', get: S => S.dl && S.dl.jobs, set: (S, v) => { S.dl.jobs = v; }, cols: j => ({ site: j.site || null, eng: j.eng || null, st: j.st || 'new' }) },
    { t: 'escalations', key: 'id', get: S => S.dl && S.dl.esc, set: (S, v) => { S.dl.esc = v; }, cols: e => ({ job: e.job || null }) },
    { t: 'contracts', key: 'id', get: S => S.gov && S.gov.contracts, set: (S, v) => { S.gov.contracts = v; }, cols: c => ({ client: c.client, ref: c.ref || null, sites: c.sites || [] }) }
  ];
  const DESK = ['queue', 'kpi', 'ready', 'widgets', 'notifs', 'unread', 'qDone'];
  const GOVC = ['pay', 'vol', 'avg', 'inv'];
  const GOVSKIP = ['contracts', 'users', 'audit', 'roles'].concat(GOVC);
  const KV = [
    { k: 'desk', area: 'action', get: S => pick(S, DESK), set: (S, d) => Object.assign(S, d) },
    { k: 'kb.receipts', area: 'delivery', get: S => S.kb && S.kb.receipts, set: (S, d) => { S.kb.receipts = d; } },
    { k: 'dl.inv', area: 'delivery', get: S => S.dl && S.dl.inv, set: (S, d) => { S.dl.inv = d; } },
    { k: 'dl.meta', area: 'delivery', get: S => S.dl && { sync: S.dl.sync, seq: S.dl.seq, pool: S.dl.pool }, set: (S, d) => Object.assign(S.dl, d) },
    { k: 'expenses', area: 'delivery', get: S => S.expenses, set: (S, d) => { S.expenses = d; } },
    { k: 'gov.commercials', area: 'commercials', get: S => S.gov && pick(S.gov, GOVC), set: (S, d) => Object.assign(S.gov, d) },
    { k: 'gov.ops', area: 'governance', get: S => S.gov && omit(S.gov, GOVSKIP), set: (S, d) => Object.assign(S.gov, d) }
  ];
  function pick(o, ks) { const r = {}; ks.forEach(k => { if (o[k] !== undefined) r[k] = o[k]; }); return Object.keys(r).length ? r : undefined; }
  function omit(o, ks) { const r = {}; Object.keys(o).forEach(k => { if (!ks.includes(k)) r[k] = o[k]; }); return r; }
  const J = v => JSON.stringify(v === undefined ? null : v);

  let sb = null, me = null, perms = {}, S = null, snap = {}, readyFns = [], booted = false, listeners = [], saving = null, again = false, auditSeen = 0;

  /* ---------------- sign-in screen ---------------- */
  const css = document.createElement('style');
  css.textContent = `
  .cd-wrap{position:fixed;inset:0;z-index:200;background:var(--canvas,#F0F2FF);display:grid;place-items:center;padding:20px;font-family:var(--font,system-ui)}
  .cd-card{width:min(420px,100%);background:var(--surface,#fff);border-radius:20px;box-shadow:0 10px 40px rgba(17,21,31,.12);overflow:hidden}
  .cd-hd{background:var(--slate,#2F3A56);color:#fff;padding:22px 24px 18px;display:flex;align-items:center;gap:12px}
  .cd-hd img{width:38px;height:38px}.cd-hd b{letter-spacing:.08em;font-size:18px}.cd-hd small{display:block;color:var(--slate-text,#C9CFE3);font-size:12.5px;letter-spacing:0}
  .cd-bar{display:flex;height:4px}.cd-bar i{flex:1}.cd-bar i:nth-child(1){background:#5E68AA}.cd-bar i:nth-child(2){background:#C7BC30}.cd-bar i:nth-child(3){background:#C61A1C}.cd-bar i:nth-child(4){background:#059948}
  .cd-bd{padding:22px 24px 24px;display:flex;flex-direction:column;gap:12px;color:var(--ink,#1A2035)}
  .cd-bd h1{font-size:22px;margin:0}.cd-bd p{margin:0;color:var(--ink-2,#4A5068);font-size:14px}
  .cd-bd label{display:flex;flex-direction:column;gap:5px;font-size:13px;font-weight:600}
  .cd-bd input{font:inherit;font-size:15px;padding:11px 12px;border-radius:12px;border:1px solid var(--line-2,#D3D8E8);background:var(--surface,#fff);color:inherit}
  .cd-bd input.code{font-family:var(--mono,monospace);letter-spacing:.3em;font-size:20px;text-align:center}
  .cd-bd button{font:inherit;font-weight:600;border:0;border-radius:999px;padding:12px 16px;cursor:pointer}
  .cd-pri{background:var(--blue,#5E68AA);color:#fff}.cd-ter{background:transparent;color:var(--accent-text,#3C4485)}
  .cd-err{background:var(--red-bg,#FBE9E9);color:var(--red-ink,#8A1214);border-radius:10px;padding:9px 12px;font-size:13.5px}
  .cd-qr{display:grid;place-items:center;background:#fff;border-radius:12px;padding:10px}.cd-qr img{width:180px;height:180px}
  .cd-sec{font-family:var(--mono,monospace);font-size:12px;word-break:break-all;color:var(--ink-3,#6B7189);text-align:center}
  .cd-tag{display:inline-block;background:var(--info-bg,#E8EAF6);color:var(--info-ink,#3C4485);border-radius:999px;padding:2px 10px;font-size:12px;font-weight:600}`;
  document.head.appendChild(css);
  const logo = () => { const i = document.getElementById('mlogo'); return (i && i.src) || '../ncons-logo.png'; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function screen(title, body, onSubmit) {
    let w = document.getElementById('cdWrap');
    if (!w) { w = document.createElement('div'); w.id = 'cdWrap'; w.className = 'cd-wrap'; document.body.appendChild(w); }
    w.innerHTML = `<form class="cd-card" novalidate><div class="cd-hd"><img src="${logo()}" alt="NCONS logo"><div><b>NCONS</b> Crew<small>Staging · live data</small></div></div><div class="cd-bar"><i></i><i></i><i></i><i></i></div>
      <div class="cd-bd"><h1>${title}</h1>${body}<div class="cd-err" id="cdErr" hidden></div></div></form>`;
    const f = w.querySelector('form');
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('button[type=submit]'); if (b) b.disabled = true; try { await onSubmit(f); } catch (x) { err(x.message || String(x)); } if (b) b.disabled = false; };
    const first = f.querySelector('input'); if (first) first.focus();
    return f;
  }
  const err = m => { const e = document.getElementById('cdErr'); if (e) { e.textContent = m; e.hidden = false; } };
  const closeScreen = () => { const w = document.getElementById('cdWrap'); if (w) w.remove(); };

  function signInScreen(note) {
    const f = screen('Sign in', `${note ? `<p>${esc(note)}</p>` : '<p>Use your own NCONS Crew login.</p>'}
      <label>Email<input type="email" name="email" autocomplete="username" required></label>
      <label>Password<input type="password" name="password" autocomplete="current-password" required></label>
      <button class="cd-pri" type="submit">Sign in</button><button class="cd-ter" type="button" id="cdForgot">Forgot password</button>`, async f => {
      const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.password.value });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Email or password is not right.' : error.message);
      await afterPassword();
    });
    f.querySelector('#cdForgot').onclick = async () => {
      const email = f.email.value.trim(); if (!email) { err('Type your email first.'); return; }
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/crew/' });
      if (error) err(error.message); else { const e = document.getElementById('cdErr'); e.hidden = false; e.className = 'cd-tag'; e.textContent = 'If that email has a login, a reset link is on its way.'; }
    };
  }
  function setPasswordScreen() {
    screen('Set your password', `<p>Choose a password of at least 12 characters.</p><label>New password<input type="password" name="p1" autocomplete="new-password" minlength="12" required></label><label>Repeat password<input type="password" name="p2" autocomplete="new-password" required></label><button class="cd-pri" type="submit">Save password</button>`, async f => {
      if (f.p1.value.length < 12) throw new Error('Use at least 12 characters.');
      if (f.p1.value !== f.p2.value) throw new Error('The two passwords are different.');
      const { error } = await sb.auth.updateUser({ password: f.p1.value });
      if (error) throw error;
      history.replaceState(null, '', location.pathname);
      await afterPassword();
    });
  }
  let mfaOff = false;
  async function afterPassword() {
    // staging can switch two-factor off (crew.settings require_mfa); production keeps it on
    const { data: need } = await sb.rpc('mfa_required');
    mfaOff = need === false;
    if (mfaOff) return enter();
    const { data: a } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
    if (a.currentLevel === 'aal2') return enter();
    const { data: fl } = await sb.auth.mfa.listFactors();
    const totp = (fl.totp || []).find(x => x.status === 'verified');
    if (totp) return codeScreen(totp.id, null);
    // stale unverified factors block a new enrolment with the same name
    for (const x of (fl.all || []).filter(x => x.status !== 'verified')) await sb.auth.mfa.unenroll({ factorId: x.id });
    const { data: en, error } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'NCONS Crew ' + new Date().toISOString().slice(0, 10) });
    if (error) throw error;
    codeScreen(en.id, en.totp);
  }
  function codeScreen(factorId, totp) {
    screen(totp ? 'Set up two-factor sign-in' : 'Enter your code', `${totp ? `<p>Scan this with an authenticator app (Microsoft Authenticator, Google Authenticator or 1Password), then enter the 6-digit code.</p><div class="cd-qr"><img src="${totp.qr_code}" alt="QR code for two-factor sign-in"></div><div class="cd-sec">Or type this key: ${esc(totp.secret)}</div>` : '<p>Open your authenticator app and enter the 6-digit code for NCONS Crew.</p>'}
      <label>Code<input class="code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required></label><button class="cd-pri" type="submit">Verify</button><button class="cd-ter" type="button" id="cdOut">Use another account</button>`, async f => {
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code: f.code.value.trim() });
      if (error) throw new Error(/invalid|expired/i.test(error.message) ? 'That code did not work. Wait for the next one and try again.' : error.message);
      await enter();
    }).querySelector('#cdOut').onclick = () => signOut();
  }
  async function enter() {
    const { data: u } = await sb.auth.getUser();
    const { data: row } = await sb.from('users').select('*').eq('id', u.user.id).maybeSingle();
    if (!row || row.status === 'disabled') { await sb.auth.signOut(); return signInScreen('This login has no access to NCONS Crew yet. Ask a project manager to add you.'); }
    if (['Engineer', 'Client'].includes(row.role)) { await sb.auth.signOut(); return signInScreen(row.role === 'Engineer' ? 'Engineers use the engineer app. The desk is for office roles.' : 'Clients use the client portal.'); }
    me = row;
    await sb.rpc('touch_login');
    const { data: rp } = await sb.from('role_permissions').select('*').eq('role', me.role);
    perms = {}; (rp || []).forEach(r => { perms[r.area] = r.level; });
    await load();
    closeScreen();
    subscribe();
    if (!booted) { booted = true; readyFns.forEach(f => f()); }
  }

  /* ---------------- load and save ---------------- */
  async function all(t, q) { const { data, error } = await (q || sb.from(t).select('*')); if (error) throw new Error(t + ': ' + error.message); return data || []; }
  async function load() {
    const [people, sites, docs, jobs, esc2, contracts, kv, users, rps, audit] = await Promise.all([
      all('people'), all('sites'), all('documents'), all('jobs'), all('escalations'), all('contracts'), all('kv'),
      all('users'), all('role_permissions'), all('audit_log', sb.from('audit_log').select('at,user_id,tbl,op,row_key,message').order('at', { ascending: false }).limit(300))
    ]);
    const n = { people: people.map(r => r.doc), sites: sites.map(r => r.doc), kb: { docs: docs.map(r => r.doc), receipts: {} },
      dl: { jobs: jobs.map(r => r.doc), esc: esc2.map(r => r.doc), inv: { wh: {}, out: [], rma: [] }, sync: Date.now(), seq: 48300, pool: 0 },
      gov: { contracts: contracts.map(r => r.doc), users: [], audit: [], roles: null } };
    const kvm = {}; kv.forEach(r => { kvm[r.key] = r.doc; });
    KV.forEach(x => { if (kvm[x.k] !== undefined) x.set(n, kvm[x.k]); });
    const byId = {}; users.forEach(u => { byId[u.id] = u; });
    n.gov.users = users.map(u => ({ id: u.id, n: u.name, e: u.email, role: u.role, mfa: u.mfa, last: u.last_sign_in ? Date.parse(u.last_sign_in) : null, st: u.status, client: u.contract_id || undefined, pid: u.person_id || undefined }));
    const rows = {}; rps.forEach(r => { (rows[r.role] = rows[r.role] || Array(7).fill(0))[AREAS.indexOf(r.area)] = r.level; });
    n.gov.roles = { cols: COLS, rows };
    n.gov.audit = audit.map(a => ({ t: Date.parse(a.at), who: a.user_id ? (byId[a.user_id] ? byId[a.user_id].name : 'Former user') : 'System', m: a.message || describe(a) }));
    auditSeen = n.gov.audit.length;
    S = n; snapshot();
    return S;
  }
  function describe(a) { const v = { INSERT: 'Added', UPDATE: 'Changed', DELETE: 'Removed' }[a.op] || a.op; return v + ' ' + a.tbl.replace(/_/g, ' ') + (a.row_key ? ' ' + a.row_key : ''); }
  function snapshot() {
    snap = {};
    TABLES.forEach(x => { snap[x.t] = {}; (x.get(S) || []).forEach(o => { snap[x.t][o[x.key]] = J(o); }); });
    snap.kv = {}; KV.forEach(x => { snap.kv[x.k] = J(x.get(S)); });
    snap.users = {}; (S.gov.users || []).forEach(u => { snap.users[u.id] = J([u.role, u.st]); });
    snap.roles = J(S.gov.roles && S.gov.roles.rows);
  }
  function save(state) {
    S = state;
    if (saving) { again = true; return saving; }
    saving = (async () => {
      await new Promise(r => setTimeout(r, 250));
      try { await flush(); } catch (e) { notify('Not saved: ' + e.message); }
      saving = null;
      if (again) { again = false; save(S); }
    })();
    return saving;
  }
  async function flush() {
    const ops = [], done = [];
    TABLES.forEach(x => {
      const list = x.get(S); if (!list) return;
      const seen = {}, up = [];
      list.forEach(o => { const id = o[x.key]; if (id == null) return; seen[id] = 1; const j = J(o); if (snap[x.t][id] !== j) { up.push(Object.assign({ [x.key]: id }, x.cols(o), { doc: o })); done.push(() => { snap[x.t][id] = j; }); } });
      const gone = Object.keys(snap[x.t]).filter(id => !seen[id]);
      if (up.length) ops.push(sb.from(x.t).upsert(up, { onConflict: x.key }));
      if (gone.length) { ops.push(sb.from(x.t).delete().in(x.key, gone)); done.push(() => gone.forEach(id => { delete snap[x.t][id]; })); }
    });
    KV.forEach(x => { if (!can(x.area, 2)) return; const v = x.get(S); if (v === undefined) return; const j = J(v); if (snap.kv[x.k] !== j) { ops.push(sb.from('kv').upsert({ key: x.k, area: x.area, doc: v }, { onConflict: 'key' })); done.push(() => { snap.kv[x.k] = j; }); } });
    (S.gov && S.gov.users || []).forEach(u => {
      const j = J([u.role, u.st]);
      if (snap.users[u.id] === undefined) { if (!/^[0-9a-f-]{36}$/.test(u.id)) { notify('Invites are sent from Supabase in this phase. ' + u.n + ' was not added.'); S.gov.users = S.gov.users.filter(x => x !== u); } return; }
      if (snap.users[u.id] !== j) { ops.push(sb.from('users').update({ role: u.role, status: u.st }).eq('id', u.id)); done.push(() => { snap.users[u.id] = j; }); }
    });
    if (S.gov && S.gov.roles && J(S.gov.roles.rows) !== snap.roles && can('access', 2)) {
      const rows = [];
      Object.entries(S.gov.roles.rows).forEach(([role, lv]) => { if (role !== 'Project manager') lv.forEach((l, i) => rows.push({ role, area: AREAS[i], level: l })); });
      ops.push(sb.from('role_permissions').upsert(rows, { onConflict: 'role,area' })); done.push(() => { snap.roles = J(S.gov.roles.rows); });
    }
    // readable lines the screens added to the audit log
    if (S.gov && S.gov.audit && S.gov.audit.length > auditSeen) { const fresh = S.gov.audit.slice(0, S.gov.audit.length - auditSeen).reverse(); auditSeen = S.gov.audit.length; fresh.forEach(a => ops.push(sb.rpc('log', { p_message: a.m }))); }
    const res = await Promise.all(ops);
    const bad = res.find(r => r && r.error);
    if (bad) throw new Error(bad.error.message.includes('row-level security') ? 'your role cannot change this' : bad.error.message);
    done.forEach(f => f());
  }

  /* ---------------- live changes from other people ---------------- */
  let pend = null;
  async function subscribe() {
    // the live channel must carry the two-factor (aal2) token, or row level security hides every change
    const { data: ss } = await sb.auth.getSession();
    if (ss.session) await sb.realtime.setAuth(ss.session.access_token);
    sb.channel('crew-live').on('postgres_changes', { event: '*', schema: 'crew' }, () => {
      clearTimeout(pend);
      pend = setTimeout(async () => { if (saving) { pend = setTimeout(() => subscribeReload(), 600); return; } subscribeReload(); }, 400);
    }).subscribe();
  }
  async function subscribeReload() {
    try {
      const before = J(S);
      await load();
      if (J(S) !== before) listeners.forEach(f => f(S));
    } catch (e) { /* keep the current screen; next change retries */ }
  }

  /* ---------------- helpers for the shell ---------------- */
  const can = (area, lv) => (perms[area] || 0) >= lv;
  function canSee(k) { const a = NAVAREA[k]; return !a || a.some(x => can(x, 1)); }
  function canEdit(k) { const a = NAVAREA[k]; return !a || a.some(x => can(x, 2)); }
  let notifyFn = m => console.warn(m);
  const notify = m => notifyFn(m);
  async function signOut() { try { await sb.auth.signOut(); } catch (e) { } location.reload(); }

  function start() {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.108.1/dist/umd/supabase.min.js';
    s.onload = async () => {
      sb = window.supabase.createClient(cfg.url, cfg.anon, { db: { schema: 'crew' }, auth: { persistSession: true, detectSessionInUrl: true, flowType: 'implicit' } });
      const h = location.hash;
      const { data } = await sb.auth.getSession();
      if (/type=(invite|recovery)/.test(h) && data.session) return setPasswordScreen();
      if (data.session) { try { await afterPassword(); } catch (e) { signInScreen(); } } else signInScreen();
    };
    s.onerror = () => screen('Cannot reach the sign-in service', '<p>Check the connection and reload the page.</p>', async () => location.reload());
    document.head.appendChild(s);
  }
  screen('Loading', '<p>Connecting to NCONS Crew…</p>', async () => { });
  start();

  return {
    live: true,
    ready: f => { if (booted) f(); else readyFns.push(f); },
    state: () => S,
    save,
    onChange: f => listeners.push(f),
    onError: f => { notifyFn = f; },
    can, canSee, canEdit, signOut,
    me: () => me,
    mfaOff: () => mfaOff
  };
})();
