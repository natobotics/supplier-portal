/* NCONS Crew · Phase 6 · Governance: Quality assurance, Compliance, Contracts & SLAs, Commercials,
   Reports & analytics, User access and the Client portal. Built from wireframes D-13 to D-15 and C-01 and the
   client portal visual design. Demo data only: every client, contract, person, rate and figure is fictional.
   The shell calls window.CrewGovernance(api) after the delivery module and gets { views, seed, counts, search }. */
window.CrewGovernance = function (api) {
  'use strict';
  const { $, esc, icons, toast, save, go, openDrawer, closeDrawer, refreshNav } = api;
  const S = () => api.state();
  const H = api.wf || {};
  const DAY = 864e5, MIN = 6e4;
  const pad = n => String(n).padStart(2, '0');
  const iso = (n = 0) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  const daysTo = d => Math.round((new Date(d + 'T12:00:00') - Date.now()) / DAY);
  const fmtD = d => d ? new Date(d.slice(0, 10) + 'T12:00').toLocaleDateString('en-GB', Math.abs(daysTo(d.slice(0, 10))) > 200 ? { day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short' }) : '—';
  const tm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const when = ms => { const d = Math.floor((Date.now() - ms) / DAY); return d <= 0 && new Date(ms).getDate() === new Date().getDate() ? 'Today ' + tm(ms) : d <= 1 ? 'Yesterday ' + tm(ms) : fmtD(new Date(ms).toISOString()) + ' ' + tm(ms); };
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const avc = n => 'c' + (1 + [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 6);
  const short = n => { const [a, b] = String(n).split(' '); return a + (b ? ' ' + b[0] + '.' : ''); };
  const sel = (name, opts, val, attrs = '') => `<select class="inp" name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const eur = n => '€ ' + Math.round(n).toLocaleString('en-GB');
  const eurk = n => '€ ' + (n / 1000).toFixed(1) + 'k';
  const people = () => S().people || [];
  const person = id => people().find(p => p.id === id);
  const active = () => people().filter(p => p.stage === 'active' && p.eng);
  const sites = () => S().sites || [];
  const site = c => sites().find(s => s.code === c);
  const D = () => S().dl;
  const G = () => S().gov;
  const job = id => D() && D().jobs.find(j => j.id === String(id));
  const TYPE = { permanent: 'Permanent', parttime: 'Part-time', fixedterm: 'Fixed-term', retainer: 'Retainer', contractor: 'Contractor', agency: 'Via agency', adhoc: 'Ad-hoc' };
  const tierOf = p => H.tier ? H.tier(p.eng) : 'Silver';
  const TIERB = H.TIERB || { Gold: 'gold', Silver: 'neu', Bronze: 'warn', Watch: 'bad', New: 'info' };
  const head = (sl, title, sub, right = '') => `<div class="ptitle"><div><div class="sub">${sl}</div><h1 class="h1">${title}</h1>${sub ? `<div class="sub" style="max-width:760px">${sub}</div>` : ''}</div><div class="row" style="flex-wrap:wrap;gap:8px">${right}</div></div>`;
  const tabs = (id, list, on) => `<div class="seg gtabs" id="${id}" role="tablist">${list.map(([k, l, n]) => `<button role="tab" aria-selected="${k === on}" data-t="${k}" class="${k === on ? 'on' : ''}">${l}${n ? ` <span class="pill-n">${n}</span>` : ''}</button>`).join('')}</div>`;
  const audit = m => { G().audit.unshift({ t: Date.now(), who: 'Demo user', m }); if (G().audit.length > 300) G().audit.length = 300; };
  const csv = (name, rows) => {
    const body = rows.map(r => r.map(c => '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"').join(',')).join('\r\n');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + body], { type: 'text/csv;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Downloaded ' + name + ' (demo data).');
  };
  const bars = (vals, labels, o = {}) => {
    const max = o.max || Math.max(...vals, 1), fmt = o.fmt || (v => v);
    return `<div class="vbars" role="img" aria-label="${esc(o.label || 'Bar chart')}">${vals.map((v, i) => `<div class="vb${o.hi === i ? ' hi' : ''}"><span class="vv">${fmt(v)}</span><i style="height:${Math.max(3, v / max * 100)}%"></i><span class="vl">${esc(labels[i])}</span></div>`).join('')}</div>`;
  };
  const hbars = (rows, o = {}) => {
    const max = o.max || Math.max(...rows.map(r => r[1]), 1), fmt = o.fmt || (v => v);
    return `<div class="hbars">${rows.map(([l, v, c]) => `<div class="hb"><span class="hl">${esc(l)}</span><span class="ht"><i style="width:${Math.max(1.5, v / max * 100)}%;${c ? 'background:' + c : ''}"></i></span><b>${fmt(v)}</b></div>`).join('')}</div>`;
  };

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .gtabs{flex-wrap:wrap;max-width:100%}
  .kpis.k4{grid-template-columns:repeat(4,minmax(0,1fr))}
  .dsp.gside{grid-template-columns:290px minmax(0,1fr)}
  .qg{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:16px}
  .gtabs .pill-n{background:var(--red);color:#fff;border-radius:var(--r-pill);font-size:10.5px;padding:0 6px;margin-left:3px}
  .g5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
  .g3b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
  .area{display:flex;flex-direction:column;gap:6px;padding:14px;text-align:left;font:inherit;color:inherit;cursor:pointer;border:0}
  .area:hover{box-shadow:var(--sh-2)}
  .area .ic{width:34px;height:34px;border-radius:10px}
  .gscore{display:flex;align-items:center;gap:14px}
  .ring{--v:90;width:64px;height:64px;border-radius:50%;background:conic-gradient(var(--green) calc(var(--v)*1%),var(--neutral) 0);display:grid;place-items:center;flex:none}
  .ring b{width:50px;height:50px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font-size:15px}
  .vbars{display:flex;align-items:flex-end;gap:6px;height:170px;padding-top:18px}
  .vb{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;min-width:0}
  .vb i{display:block;width:100%;max-width:34px;background:var(--blue-100);border-radius:6px 6px 2px 2px}
  .vb.hi i{background:var(--blue)}
  .vb .vv{font-size:11px;color:var(--ink-2);font-family:var(--mono);margin-bottom:3px;white-space:nowrap}
  .vb .vl{font-size:11px;color:var(--ink-3);margin-top:5px;white-space:nowrap}
  .hbars{display:flex;flex-direction:column;gap:8px}
  .hb{display:grid;grid-template-columns:130px minmax(0,1fr) 54px;gap:10px;align-items:center;font-size:13px}
  .hb .hl{color:var(--ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .hb .ht{height:10px;background:var(--neutral);border-radius:5px;overflow:hidden}
  .hb .ht i{display:block;height:100%;background:var(--blue);border-radius:5px}
  .hb b{text-align:right;font-family:var(--mono);font-weight:500;font-size:12.5px}
  .mx td,.mx th{text-align:center}
  .mx td:first-child,.mx th:first-child{text-align:left}
  .mx button{border:0;border-radius:var(--r-pill);font:inherit;font-size:12px;font-weight:600;padding:3px 10px;cursor:pointer;min-width:52px}
  .mx .l2{background:var(--green-bg);color:var(--green-ink)}.mx .l1{background:var(--info-bg);color:var(--info-ink)}.mx .l0{background:var(--neutral);color:var(--ink-3)}
  .tblw{overflow-x:auto}
  .tbl input.inp{width:90px;padding:6px 8px}
  .evl{display:flex;flex-direction:column;gap:6px}
  .evl label{display:flex;gap:10px;align-items:center;padding:8px 10px;border:1px solid var(--line);border-radius:var(--r-md);cursor:pointer}
  .evl input{accent-color:var(--green);width:17px;height:17px}
  .evl label.miss{background:var(--amber-bg);border-color:transparent}
  .chain{display:flex;gap:4px;align-items:center;flex-wrap:wrap}
  .chain span{font-size:11px;font-weight:600;border-radius:var(--r-pill);padding:2px 8px;background:var(--neutral);color:var(--ink-3)}
  .chain span.d{background:var(--green-bg);color:var(--green-ink)}.chain span.a{background:var(--info-bg);color:var(--info-ink)}
  .app.portal{grid-template-columns:1fr}
  .app.portal .nav,.app.portal .topb,.app.portal .menu-btn{display:none}
  .ptop{background:var(--slate);color:#fff;border-radius:var(--r-lg) var(--r-lg) 0 0;padding:12px 18px;display:flex;align-items:center;gap:12px;flex-wrap:wrap}
  .ptop img{width:30px;height:30px}
  .ptop nav{display:flex;gap:4px;margin-left:12px;flex-wrap:wrap}
  .ptop nav button{background:transparent;border:0;color:var(--slate-text);font:inherit;font-weight:600;padding:6px 12px;border-radius:var(--r-pill);cursor:pointer}
  .ptop nav button.on{background:rgba(255,255,255,.14);color:#fff}
  .ptop select{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2)}
  .ptop select option{color:#111}
  .pbody{background:var(--surface-2);border-radius:0 0 var(--r-lg) var(--r-lg);padding:18px;display:flex;flex-direction:column;gap:16px}
  .pgrid{display:grid;grid-template-columns:1.15fr 1fr;gap:16px;align-items:start}
  .pgrid>div{display:flex;flex-direction:column;gap:12px;min-width:0}
  .rep2{border:1px solid var(--line);border-radius:var(--r-md);overflow:hidden}
  .rep2 .rh{background:var(--slate);color:#fff;padding:14px 16px;display:flex;align-items:center;gap:10px}
  .rep2 .rh img{width:28px;height:28px}
  .rep2 .rb{padding:4px 16px 14px}
  @media (max-width:1000px){.dsp.gside,.qg{grid-template-columns:minmax(0,1fr)}}
  @media (max-width:1180px){.g5{grid-template-columns:repeat(3,minmax(0,1fr))}.pgrid{grid-template-columns:minmax(0,1fr)}}
  @media (max-width:860px){.g5,.g3b{grid-template-columns:repeat(2,minmax(0,1fr))}.hb{grid-template-columns:96px minmax(0,1fr) 48px}.ptop nav{margin-left:0;order:3;width:100%}}
  @media (max-width:520px){.g5,.g3b{grid-template-columns:minmax(0,1fr)}.kpis.k4{grid-template-columns:repeat(2,minmax(0,1fr))}.vb:not(.hi) .vv{visibility:hidden}.vb .vl{font-size:9.5px}.vbars{gap:3px}}
  @media print{.nav,.topb,.demo,.bar4,.ptop nav,.ptop select,.noprint{display:none!important}.app{display:block}.content{padding:0}}
  `;
  document.head.appendChild(css);

  /* ---------- seed (fictional) ---------- */
  function seed() {
    const id = n => (people().find(p => p.name === n) || {}).id;
    const now = Date.now(), h = 3600e3;
    const status = {};
    people().filter(p => ['contractor', 'adhoc'].includes(p.type) && p.stage === 'active').forEach((p, i) => { status[p.id] = i % 3 === 2 ? { det: 'Not assessed', d: null } : { det: 'Outside', d: iso(-60 - i * 20) }; });
    return {
      contracts: [
        { id: 'c1', client: 'Demo Client AG', ref: 'SOW-DEMO-001', country: 'Germany', start: iso(-240), end: iso(490), manager: 'A. Meyer',
          scope: 'Network smart hands, break-fix and planned maintenance for offices, data centres and logistics sites.',
          sites: ['DEMO-KOE-014', 'DEMO-BON-007', 'DEMO-HAM-021', 'DEMO-MUC-003', 'DEMO-FRA-002'],
          sla: { P1: [1, 4], P2: [2, 8], P3: [8, 72], Planned: [0, 0] }, price: { P1: 420, P2: 340, P3: 260, Planned: 300 },
          month: { sla: 97.8, slaD: 1.2, ftf: 88, ftfD: 3, resp: '2h 41m', jobs: 186 }, weeks: [95.1, 96.4, 97.0, 96.2, 97.5, 98.1, 96.9, 97.4, 98.6, 97.9, 98.3, 97.8],
          issue: 'DEMO-KOE-014 had 3 access delays from escort booking. A standing escort for P1 jobs would remove them.' },
        { id: 'c2', client: 'Demo Retail GmbH', ref: 'SOW-DEMO-002', country: 'Germany', start: iso(-90), end: iso(275), manager: 'R. Lindner',
          scope: 'Head office and store IT field support: Wi-Fi, cabling and hardware swaps.',
          sites: ['DEMO-BER-011', 'DEMO-KOE-022', 'DEMO-NUE-005'],
          sla: { P1: [2, 6], P2: [4, 12], P3: [24, 96], Planned: [0, 0] }, price: { P1: 380, P2: 300, P3: 230, Planned: 280 },
          month: { sla: 95.4, slaD: -0.6, ftf: 84, ftfD: 2, resp: '3h 12m', jobs: 74 }, weeks: [93.2, 94.8, 96.1, 95.0, 94.4, 96.3, 95.7, 96.8, 95.1, 94.9, 96.0, 95.4],
          issue: 'DEMO-BER-011 had 2 repeat uplink faults. A cabling survey of the riser would stop the repeat visits.' }
      ],
      countries: [['Germany', 'live'], ['United Kingdom', 'planned'], ['Netherlands', 'planned'], ['Poland', 'planned']],
      pay: { permanent: { job: 186, ooh: 50, km: 0.30 }, parttime: { job: 190, ooh: 50, km: 0.30 }, fixedterm: { job: 188, ooh: 50, km: 0.30 }, retainer: { job: 165, ooh: 40, km: 0.30, day: 320 }, contractor: { job: 170, ooh: 35, km: 0.35, day: 350 }, agency: { job: 196, ooh: 35, km: 0.35, day: 380 }, adhoc: { job: 158, ooh: 25, km: 0.35, day: 300 } },
      vol: { permanent: 96, retainer: 40, contractor: 180, agency: 60, adhoc: 36 }, avg: 239,
      inv: [
        { id: 'i1', who: id('Lena Hoffmann'), jobs: 18, st: 'L2', d: iso(-3) },
        { id: 'i2', who: null, name: 'Partner GmbH (demo agency)', type: 'agency', jobs: 44, st: 'approved', d: iso(-6) },
        { id: 'i3', who: id('Marta Wiśniewska'), jobs: 9, st: 'awaiting', d: iso(-1) },
        { id: 'i4', who: id('Tobias Becker'), jobs: 12, st: 'ready', d: iso(-1) },
        { id: 'i5', who: id('Sophie Wagner'), jobs: 15, st: 'L1', d: iso(-2) },
        { id: 'i6', who: id('David Okafor'), jobs: 4, st: 'paid', d: iso(-12) }
      ],
      escMonth: { access: 7, technical: 5, parts: 3, scope: 2, notready: 2, overrun: 1, safety: 0 },
      ops: { weeks: [89, 90, 92, 91, 93, 92, 94, 93, 92, 94, 93, 91], ftf: 87, sla: 97.1, esc: 20, jobs: 412 },
      scored: [
        { id: '48102', pid: id('Felix Schneider'), site: 'DEMO-KOE-014', title: 'Switch swap', qa: 94, rating: 5, note: '', d: iso(-5) },
        { id: '48190', pid: id('Tobias Becker'), site: 'DEMO-HAM-021', title: 'Switch swap', qa: 72, rating: 3, note: 'Late 22 min · arrival photo missing', d: iso(-4) },
        { id: '48166', pid: id('Lena Hoffmann'), site: 'DEMO-KOE-014', title: 'Patch lead replaced', qa: 90, rating: 4, note: 'Late 6 min', d: iso(-6) },
        { id: '48150', pid: id('Tobias Becker'), site: 'DEMO-HAM-021', title: 'Access point swap', qa: 84, rating: 4, note: '', d: iso(-7) },
        { id: '48144', pid: id('Sophie Wagner'), site: 'DEMO-BER-011', title: 'Wi-Fi survey', qa: 88, rating: 5, note: '', d: iso(-8) },
        { id: '48121', pid: id('Tobias Becker'), site: 'DEMO-HAM-021', title: 'Optic swap', qa: 70, rating: 3, note: 'No PPE photo', d: iso(-9) },
        { id: '48131', pid: id('Marta Wiśniewska'), site: 'DEMO-BON-007', title: 'Fibre test', qa: 93, rating: 5, note: '', d: iso(-10) }
      ],
      incidents: [
        { id: 'h1', kind: 'Near miss', site: 'DEMO-HAM-021', d: iso(-6), t: 'Loose floor tile next to the comms room rack.', capa: 'Site contact to fix the tile; warning added to the site pack.', owner: 'H&S lead', due: iso(4), st: 'open' },
        { id: 'h2', kind: 'Incident', site: 'DEMO-MUC-003', d: iso(-20), t: 'Minor cut from a rack rail during an install.', capa: 'Cut-resistant gloves added to the data centre kit list.', owner: 'PM', due: iso(-10), st: 'closed' }
      ],
      wt: [{ id: 'w1', pid: id('Felix Schneider'), t: 'Rest period under 11 hours', d: iso(-1), note: 'Finished a P1 at 23:10 and started 08:00 the next day.', st: 'open' }],
      status, req: {},
      audits: [['ISO 45001', 'Internal audit · health and safety', iso(30), 'PM'], ['ISO 27001', 'Recertification audit', iso(64), 'Compliance lead'], ['ISO 9001', 'Surveillance audit', iso(70), 'Compliance lead']],
      dp: [
        ['DPIA for the Crew app and engineer app', 'Reviewed ' + fmtD(iso(-40)), 'ok'],
        ['Record of processing activities', 'Up to date', 'ok'],
        ['Approved tools only (Crew app, NCONS email)', 'No personal messaging apps for client data', 'ok'],
        ['Site photos kept 90 days, then deleted', 'Automatic in production', 'ok'],
        ['Location only during jobs', 'GPS off outside job gates', 'ok'],
        ['Data subject requests', '1 open · due ' + fmtD(iso(12)), 'warn']
      ],
      roles: {
        cols: ['Action centre', 'Workforce', 'Service delivery', 'Quality and compliance', 'Commercials and client prices', 'Reports', 'User access'],
        rows: { 'Project manager': [2, 2, 2, 2, 2, 2, 2], Dispatcher: [2, 1, 2, 1, 0, 1, 0], Recruiter: [1, 2, 0, 0, 0, 1, 0], Onboarding: [1, 2, 0, 1, 0, 1, 0], Finance: [1, 1, 1, 1, 2, 2, 0], 'Compliance lead': [1, 1, 1, 2, 0, 2, 0] }
      },
      users: [
        { id: 'u1', n: 'Demo user', e: 'demo.pm@example.com', role: 'Project manager', mfa: true, last: now - 4 * MIN, st: 'active' },
        { id: 'u2', n: 'Anna Keller', e: 'anna.keller@example.com', role: 'Dispatcher', mfa: true, last: now - 22 * MIN, st: 'active' },
        { id: 'u3', n: 'Ben Hartmann', e: 'ben.hartmann@example.com', role: 'Recruiter', mfa: true, last: now - 3 * h, st: 'active' },
        { id: 'u4', n: 'Carla Mendes', e: 'carla.mendes@example.com', role: 'Onboarding', mfa: false, last: now - 26 * h, st: 'active' },
        { id: 'u5', n: 'Dirk Vogt', e: 'dirk.vogt@example.com', role: 'Finance', mfa: true, last: now - 5 * h, st: 'active' },
        { id: 'u6', n: 'Elif Arslan', e: 'elif.arslan@example.com', role: 'Compliance lead', mfa: true, last: now - 50 * h, st: 'active' },
        { id: 'u7', n: 'A. Meyer', e: 'a.meyer@example.com', role: 'Client', client: 'c1', mfa: true, last: now - 2 * h, st: 'active' },
        { id: 'u8', n: 'R. Lindner', e: 'r.lindner@example.com', role: 'Client', client: 'c2', mfa: false, last: null, st: 'invited' }
      ],
      audit: [
        { t: now - 4 * MIN, who: 'Demo user', m: 'Signed in with two-factor' },
        { t: now - 40 * MIN, who: 'Anna Keller', m: 'Offered #48220 to Lena H.' },
        { t: now - 3 * h, who: 'Dirk Vogt', m: 'Approved level 1 for Sophie W. invoice (15 jobs)' },
        { t: now - 5 * h, who: 'Elif Arslan', m: 'Uploaded liability insurance for Lena H. (expires ' + fmtD(iso(110)) + ')' },
        { t: now - 26 * h, who: 'Ben Hartmann', m: 'Moved Daniel F. to shortlist' },
        { t: now - 30 * h, who: 'Demo user', m: 'Changed P2 fix target for Demo Retail GmbH from 10 h to 12 h' }
      ]
    };
  }
  const ensure = () => { if (S().people && !G()) { S().gov = seed(); save(); } return !!G(); };

  /* ================= QUALITY ASSURANCE ================= */
  const EV = [['arr', 'Arrival photo with GPS'], ['ppe', 'PPE photo'], ['kit', 'Toolkit photo'], ['before', 'Before photo'], ['after', 'After photo'], ['serial', 'Serials match the job'], ['sign', 'Site sign-off']];
  const evDefault = j => { const g = j.gates || {}; return { arr: !!g.in, ppe: !!g.in, kit: !!g.ready, before: !!g.work, after: !!g.close, serial: !j.spare || !!g.wh, sign: !!(j.report && j.report.sign) }; };
  const qaScore = (j, ev) => Math.max(40, (j.report ? j.report.q : 85) - 6 * EV.filter(([k]) => !ev[k]).length);
  let qtab = 'review', qsel = null, qev = {};
  function viewQuality(arg) {
    if (!ensure()) return;
    const rv = D() ? D().jobs.filter(j => j.st === 'review') : [];
    if (arg && job(arg)) { qsel = arg; qtab = 'review'; }
    if (!rv.find(j => j.id === qsel)) qsel = rv[0] ? rv[0].id : null;
    const sc = scoredList();
    const avg = sc.length ? Math.round(sc.reduce((a, x) => a + x.qa, 0) / sc.length) : 0;
    const rat = sc.length ? (sc.reduce((a, x) => a + x.rating, 0) / sc.length).toFixed(1) : '—';
    const ret = D() ? D().jobs.filter(j => j.log.some(l => /^Report returned/.test(l.m))).length : 0;
    $('view').innerHTML = head('Governance', 'Quality assurance', 'Every work report is reviewed against its evidence before the ticket closes. QA score and client rating feed engineer tiers.') + `
      <div class="kpis"><div class="kpi"><small>Reports to review</small><b>${rv.length}</b></div><div class="kpi"><small>Average QA score</small><b>${avg}</b></div><div class="kpi"><small>Average client rating</small><b>${rat}</b> <span class="sub">/ 5</span></div><div class="kpi"><small>Returned to engineer</small><b>${ret}</b> <span class="sub">this month</span></div><div class="kpi"><small>Jobs scored</small><b>${sc.length}</b> <span class="sub">last 14 days</span></div></div>
      ${tabs('qTabs', [['review', 'To review', rv.length], ['scored', 'Scored jobs'], ['eng', 'By engineer']], qtab)}
      <div id="qBody"></div>`;
    const b = $('qBody');
    if (qtab === 'review') b.innerHTML = rv.length ? `<div class="dsp gside"><div class="inbox">${rv.map(j => { const p = person(j.eng); return `<button class="tk${j.id === qsel ? ' on' : ''}" data-q="${j.id}"><div class="row between"><b>${esc(j.title)}</b><span class="badge ${j.report && j.report.q >= 85 ? 'ok' : 'warn'}">${j.report ? j.report.q : '—'}</span></div><span class="sub">#${j.id} · ${esc(j.site)}</span><span class="sub">${p ? esc(short(p.name)) : '—'} · closed ${esc(j.gates.close || '')}</span></button>`; }).join('')}</div><div id="qPane"></div></div>`
      : `<div class="card empty"><div class="ic g"><i data-lucide="check-check"></i></div><b>No reports waiting</b><div class="sub">Reports arrive here when an engineer signs off a job in the app.</div></div>`;
    if (qtab === 'scored') b.innerHTML = `<div class="card tblw"><table class="tbl"><thead><tr><th>Job</th><th>Engineer</th><th>Site</th><th>Date</th><th>QA score</th><th>Client rating</th><th>Findings</th></tr></thead><tbody>${sc.map(x => { const p = person(x.pid); return `<tr><td><b>#${esc(x.id)}</b> · ${esc(x.title)}</td><td>${p ? `<a href="#/engineers/${p.id}">${esc(short(p.name))}</a>` : '—'}</td><td class="salc">${esc(x.site)}</td><td>${fmtD(x.d)}</td><td><span class="badge ${x.qa >= 85 ? 'ok' : x.qa >= 75 ? 'warn' : 'bad'}">${x.qa}</span></td><td>${'★'.repeat(x.rating)}<span class="mut">${'★'.repeat(5 - x.rating)}</span></td><td class="sub">${esc(x.note || 'None')}</td></tr>`; }).join('')}</tbody></table></div>`;
    if (qtab === 'eng') b.innerHTML = `<div class="card tblw"><table class="tbl"><thead><tr><th>Engineer</th><th>Tier</th><th>Report quality</th><th>Client rating</th><th>PPE compliance</th><th>Scored jobs</th><th>Lowest QA</th><th></th></tr></thead><tbody>${active().map(p => { const mine = sc.filter(x => x.pid === p.id); const lo = mine.length ? Math.min(...mine.map(x => x.qa)) : null; const t = tierOf(p); return `<tr><td><div class="row"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><a href="#/engineers/${p.id}">${esc(p.name)}</a></div></td><td><span class="badge ${TIERB[t]}">${t}</span></td><td>${p.eng.report}</td><td>${p.eng.rating}</td><td>${p.eng.ppe}%</td><td>${mine.length}</td><td>${lo == null ? '—' : `<span class="badge ${lo >= 85 ? 'ok' : lo >= 75 ? 'warn' : 'bad'}">${lo}</span>`}</td><td>${lo != null && lo < 75 ? `<button class="btn sec sm" data-coach="${p.id}">Plan coaching</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>
      <div class="sub">Five measures make the rolling score: punctuality, first-time fix, client rating, PPE compliance and report quality.</div>`;
    if (qtab === 'review' && qsel) paneQA(job(qsel));
    $('view').onclick = e => {
      const t = e.target.closest('#qTabs [data-t]'); if (t) { qtab = t.dataset.t; viewQuality(); return; }
      const q = e.target.closest('[data-q]'); if (q) { qsel = q.dataset.q; api.replace('#/quality/' + qsel); viewQuality(); return; }
      const c = e.target.closest('[data-coach]'); if (c) { const p = person(c.dataset.coach); p.eng.review = 'Coaching: evidence photos and arrival times'; audit('Planned coaching for ' + short(p.name)); save(); toast('Coaching plan added to ' + short(p.name) + '’s quarterly review.'); return; }
      const a = e.target.closest('[data-qa]'); if (a) qaAction(a.dataset.qa, job(qsel));
    };
    $('view').onchange = e => { const c = e.target.closest('[data-ev]'); if (!c || !qsel) return; qev[qsel][c.dataset.ev] = c.checked; paneQA(job(qsel)); };
    icons();
  }
  function scoredList() {
    const live = D() ? D().jobs.filter(j => j.qa).map(j => ({ id: j.id, pid: j.eng, site: j.site, title: j.title, qa: j.qa.score, rating: j.qa.rating || 5, note: j.qa.note || '', d: new Date(j.qa.t).toISOString() })) : [];
    return live.concat(G().scored).sort((a, b) => String(b.d).localeCompare(String(a.d)));
  }
  function paneQA(j) {
    if (!j) return;
    const r = j.report || {}, p = person(j.eng);
    if (!qev[j.id]) qev[j.id] = evDefault(j);
    const ev = qev[j.id], score = qaScore(j, ev), miss = EV.filter(([k]) => !ev[k]);
    $('qPane').innerHTML = `<section class="card" style="display:flex;flex-direction:column;gap:12px">
      <div class="row between" style="flex-wrap:wrap;gap:8px"><div><div class="sub">#${j.id} · <span class="salc">${esc(j.site)}</span> · ${p ? `<a href="#/engineers/${p.id}">${esc(p.name)}</a>` : '—'}</div><h2 class="h3">${esc(j.title)}</h2></div><div class="row"><a class="btn ter sm" href="#/dispatch/${j.id}">Job timeline</a><span class="badge ${score >= 85 ? 'ok' : score >= 75 ? 'warn' : 'bad'}" style="font-size:14px">QA ${score}</span></div></div>
      <div class="qg">
        <dl class="rep" style="margin:0"><dt>Summary</dt><dd>${esc(r.sum || '—')}</dd><dt>Devices</dt><dd>${esc(r.dev || '—')}</dd><dt>Tests</dt><dd>${(r.tests || []).map(t => `<span class="badge ok" style="margin:0 4px 4px 0"><i data-lucide="check"></i>${esc(t)}</span>`).join('') || '—'}</dd><dt>Outcome</dt><dd><b>${esc(r.out || '—')}</b> · ${esc(r.cause || '')}</dd><dt>Sign-off</dt><dd>${esc(r.sign || '—')}</dd></dl>
        <div style="display:flex;flex-direction:column;gap:8px"><div class="sl">Evidence check</div><div class="evl">${EV.map(([k, l]) => `<label class="${ev[k] ? '' : 'miss'}"><input type="checkbox" data-ev="${k}" ${ev[k] ? 'checked' : ''}>${l}</label>`).join('')}</div>
        <div class="sub">${miss.length ? miss.length + ' item' + (miss.length > 1 ? 's' : '') + ' missing · 6 points off each.' : 'All evidence present.'}</div></div>
      </div>
      <div class="row" style="justify-content:flex-end;gap:8px;flex-wrap:wrap"><span class="sub" style="margin-right:auto">Approval closes the Freshservice ticket and releases invoicing.</span><button class="btn sec" data-qa="return"><i data-lucide="undo-2"></i>Return to engineer</button><button class="btn ok" data-qa="approve"><i data-lucide="check"></i>Approve with score ${score}</button></div>
    </section>`;
    icons();
  }
  function qaAction(k, j) {
    if (!j) return;
    const ev = qev[j.id] || evDefault(j), score = qaScore(j, ev), miss = EV.filter(([x]) => !ev[x]).map(x => x[1].toLowerCase());
    const p = person(j.eng);
    if (k === 'approve') {
      j.st = 'closed'; j.qa = { score, t: Date.now(), rating: 5, note: miss.length ? 'Missing: ' + miss.join(', ') : '' };
      j.log.push({ t: Date.now(), m: 'QA approved with score ' + score + ' · Freshservice ticket closed · invoicing released' });
      if (j.id === '48207') { const i = S().queue.findIndex(q => q.id === 'q3'); if (i >= 0) S().queue.splice(i, 1); }
      if (p && ['contractor', 'agency', 'adhoc'].includes(p.type)) { const iv = (G().inv || []).find(x => x.who === p.id && ['awaiting', 'ready'].includes(x.st)); if (iv) { iv.jobs++; if (iv.st === 'awaiting') iv.st = 'ready'; } }
      audit('Approved work report #' + j.id + ' with QA score ' + score);
      save(); refreshNav(); qsel = null; api.replace('#/quality'); viewQuality(); toast('#' + j.id + ' approved with QA ' + score + '. Ticket closed in Freshservice.'); return;
    }
    if (k === 'return') {
      openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Work report · #${j.id}</div><div class="h1" style="color:#fff;font-size:24px">Return to engineer</div></div>
        <div class="dbody"><label class="field"><span>What needs fixing</span><textarea class="inp" id="rWhy" rows="4">${miss.length ? esc('Please add: ' + miss.join(', ') + '.') : ''}</textarea></label></div>
        <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="rGo">Return report</button></div>`, dr => {
        dr.onclick = ev2 => { if (!ev2.target.closest('#rGo')) return; const why = dr.querySelector('#rWhy').value.trim(); if (!why) { toast('Say what needs fixing.'); return; } j.st = 'onsite'; delete j.gates.close; j.log.push({ t: Date.now(), m: 'Report returned: ' + why }); audit('Returned work report #' + j.id + ' to ' + (p ? short(p.name) : 'engineer')); save(); closeDrawer(); refreshNav(); qsel = null; viewQuality(); toast('Report returned to ' + (p ? short(p.name) : 'the engineer') + ' in the app.'); };
      });
    }
  }

  /* ================= COMPLIANCE (D-14) ================= */
  let ctab = 'overview';
  function items() {
    const out = [];
    active().forEach(p => p.eng.certs.forEach(c => { const d = daysTo(c.exp); if (d <= 45) out.push({ k: 'cert', p, c, d, eff: d < 0 ? ['bad', 'Dispatch blocked'] : d <= 30 ? ['warn', 'Will block'] : ['neu', 'Plan'] }); }));
    (G().wt || []).filter(w => w.st === 'open').forEach(w => out.push({ k: 'wt', p: person(w.pid), w, d: daysTo(w.d), eff: ['bad', 'Breach'] }));
    return out.sort((a, b) => a.d - b.d);
  }
  function areas() {
    const act = active(), it = items();
    const certDue = it.filter(x => x.k === 'cert').length;
    const valid = act.filter(p => H.compliance ? H.compliance(p).st === 'ok' : true).length;
    const hsDue = act.reduce((a, p) => a + p.eng.certs.filter(c => /safety|height/i.test(c.n) && daysTo(c.exp) <= 30).length, 0) + G().incidents.filter(i => i.st === 'open').length;
    const dpOk = G().dp.filter(x => x[2] === 'ok').length;
    const supp = act.filter(p => ['contractor', 'adhoc'].includes(p.type)).filter(p => { const c = p.eng.certs.find(x => /insurance/i.test(x.n)); return !c || daysTo(c.exp) <= 30; }).length;
    const next = G().audits.slice().sort((a, b) => a[2].localeCompare(b[2]))[0];
    return [
      { k: 'people', l: 'People', ic: 'id-card', s: Math.round(valid / Math.max(1, act.length) * 100), t: certDue ? certDue + ' due in 45 days' : 'All valid', st: it.some(x => x.eff[0] === 'bad' && x.k === 'cert') ? 'r' : certDue ? 'a' : 'g', tab: 'certs' },
      { k: 'hs', l: 'Health and safety', ic: 'hard-hat', s: Math.max(60, 100 - hsDue * 6), t: hsDue ? hsDue + ' open item' + (hsDue > 1 ? 's' : '') : 'No open items', st: hsDue ? 'a' : 'g', tab: 'hs' },
      { k: 'dp', l: 'Data and security', ic: 'lock', s: Math.round(dpOk / G().dp.length * 100), t: 'DPIA current', st: dpOk === G().dp.length ? 'g' : 'a', tab: 'dp' },
      { k: 'sup', l: 'Suppliers', ic: 'handshake', s: Math.max(60, 100 - supp * 10), t: supp ? supp + ' insurance missing or expiring' : 'All insured', st: supp ? 'a' : 'g', tab: 'wt' },
      { k: 'aud', l: 'Audits', ic: 'clipboard-check', s: 100, t: next[0] + ' in ' + daysTo(next[2]) + ' days', st: 'b', tab: 'audits' }
    ];
  }
  function viewCompliance() {
    if (!ensure()) return;
    const ar = areas(), score = Math.round(ar.reduce((a, x) => a + x.s, 0) / ar.length), it = items();
    const blocked = it.filter(x => x.eff[0] === 'bad').length;
    $('view').innerHTML = head('Governance', 'Compliance', 'People, health and safety, data protection, suppliers and audits in one place. Expired mandatory items block dispatch automatically.',
      `<span class="badge info"><i data-lucide="globe"></i>Germany</span><button class="btn sec sm" id="cPack"><i data-lucide="download"></i>Export audit pack</button>`) + `
      <div class="g5">${ar.map(a => `<button class="card area" data-tab="${a.tab}"><div class="row between"><div class="ic ${a.st}"><i data-lucide="${a.ic}"></i></div><b style="font-size:18px">${a.s}%</b></div><b>${a.l}</b><span class="sub">${esc(a.t)}</span></button>`).join('')}</div>
      ${tabs('cTabs', [['overview', 'Expiring and blocked', blocked], ['certs', 'Certificates'], ['hs', 'Health and safety'], ['dp', 'Data protection'], ['wt', 'Working time and status'], ['audits', 'Audits']], ctab)}
      <div id="cBody"></div>
      <div class="sub">Overall compliance score <b>${score}%</b> · the audit pack covers ISO 9001, ISO 27001 and ISO 45001 evidence for any period.</div>`;
    const b = $('cBody'), req = G().req;
    if (ctab === 'overview') b.innerHTML = it.length ? `<div class="card tblw"><table class="tbl"><thead><tr><th>Item</th><th>Who</th><th>Due</th><th>Effect</th><th></th></tr></thead><tbody>${it.map(x => x.k === 'cert' ? `<tr><td><b>${esc(x.c.n)}</b></td><td><a href="#/engineers/${x.p.id}">${esc(short(x.p.name))}</a> <span class="sub">· ${TYPE[x.p.type]}</span></td><td>${x.d < 0 ? 'Expired ' + -x.d + ' d ago' : 'In ' + x.d + ' days'}</td><td><span class="badge ${x.eff[0]}">${x.eff[1]}</span></td><td class="row" style="justify-content:flex-end;gap:6px">${req[x.p.id + '|' + x.c.n] ? '<span class="badge info">Requested</span>' : `<button class="btn sec sm" data-req="${x.p.id}|${esc(x.c.n)}">Request</button>`}<button class="btn pri sm" data-renew="${x.p.id}|${esc(x.c.n)}">Record renewal</button></td></tr>`
      : `<tr><td><b>Working time · ${esc(x.w.t)}</b><div class="sub">${esc(x.w.note)}</div></td><td><a href="#/engineers/${x.p.id}">${esc(short(x.p.name))}</a></td><td>${fmtD(x.w.d)}</td><td><span class="badge bad">Breach</span></td><td style="text-align:right"><button class="btn sec sm" data-wt="${x.w.id}">Resolve</button></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="card empty"><div class="ic g"><i data-lucide="shield-check"></i></div><b>Nothing expiring</b><div class="sub">No certificates are due in the next 45 days.</div></div>`;
    if (ctab === 'certs') b.innerHTML = `<div class="card tblw"><table class="tbl"><thead><tr><th>Engineer</th><th>Type</th><th>Certificates and expiry</th><th>Status</th></tr></thead><tbody>${active().map(p => { const c = H.compliance ? H.compliance(p) : { st: 'ok', l: 'Valid' }; return `<tr><td><a href="#/engineers/${p.id}">${esc(p.name)}</a></td><td>${TYPE[p.type]}</td><td>${p.eng.certs.map(x => { const d = daysTo(x.exp); return `<span class="badge ${d < 0 ? 'bad' : d <= 30 ? 'warn' : 'neu'}" style="margin:0 4px 4px 0">${esc(x.n)} · ${d < 0 ? 'expired' : fmtD(x.exp)}</span>`; }).join('')}</td><td><span class="badge ${c.st}">${c.l}</span></td></tr>`; }).join('')}</tbody></table></div>`;
    if (ctab === 'hs') b.innerHTML = `<div class="row between" style="flex-wrap:wrap;gap:8px"><div class="h3">Incidents, near misses and actions (CAPA)</div><button class="btn pri sm" id="hsAdd"><i data-lucide="plus"></i>Report incident</button></div>
      <div class="card tblw"><table class="tbl"><thead><tr><th>Date</th><th>Type</th><th>Site</th><th>What happened</th><th>Corrective action</th><th>Owner · due</th><th></th></tr></thead><tbody>${G().incidents.map(i => `<tr><td>${fmtD(i.d)}</td><td><span class="badge ${i.kind === 'Incident' ? 'bad' : 'warn'}">${esc(i.kind)}</span></td><td class="salc">${esc(i.site)}</td><td>${esc(i.t)}</td><td>${esc(i.capa)}</td><td>${esc(i.owner)} · ${fmtD(i.due)}</td><td>${i.st === 'open' ? `<button class="btn sec sm" data-hs="${i.id}">Close action</button>` : '<span class="badge ok">Closed</span>'}</td></tr>`).join('')}</tbody></table></div>
      <div class="sub">Safety escalations from the engineer app arrive here too. Emergencies always go to 112 first.</div>`;
    if (ctab === 'dp') b.innerHTML = `<div class="card" style="padding:6px 16px">${G().dp.map(([t, s, st]) => `<div class="li2"><div class="ic ${st === 'ok' ? 'g' : 'a'}"><i data-lucide="${st === 'ok' ? 'check' : 'clock'}"></i></div><div class="grow"><b>${esc(t)}</b><div class="sub">${esc(s)}</div></div><span class="badge ${st === 'ok' ? 'ok' : 'warn'}">${st === 'ok' ? 'In place' : 'Action due'}</span></div>`).join('')}</div>
      <div class="sub">Training “Data protection and approved tools” lives in the <a href="#/knowledge">Knowledge base</a> and is assigned to every engineer.</div>`;
    if (ctab === 'wt') {
      const ct = active().filter(p => ['contractor', 'adhoc'].includes(p.type)), ag = active().filter(p => p.type === 'agency');
      b.innerHTML = `<div class="card tblw"><div class="row between" style="padding:4px 0 8px;flex-wrap:wrap;gap:8px"><div class="h3">Contractor status checks</div><span class="sub">UK: IR35 status determination · Germany: status check against false self-employment</span></div><table class="tbl"><thead><tr><th>Contractor</th><th>Type</th><th>Determination</th><th>Recorded</th><th>Insurance</th><th></th></tr></thead><tbody>${ct.map(p => { const s = G().status[p.id] || { det: 'Not assessed' }; const ins = p.eng.certs.find(c => /insurance/i.test(c.n)); return `<tr><td><a href="#/engineers/${p.id}">${esc(p.name)}</a></td><td>${TYPE[p.type]}</td><td><span class="badge ${s.det === 'Outside' ? 'ok' : s.det === 'Inside' ? 'info' : 'warn'}">${esc(s.det)}</span></td><td>${s.d ? fmtD(s.d) : '—'}</td><td>${ins ? `<span class="badge ${daysTo(ins.exp) <= 30 ? 'warn' : 'neu'}">${fmtD(ins.exp)}</span>` : '<span class="badge bad">Missing</span>'}</td><td style="text-align:right"><button class="btn sec sm" data-det="${p.id}">Record check</button></td></tr>`; }).join('')}</tbody></table></div>
      <div class="card tblw"><div class="h3" style="padding:4px 0 8px">Agency deployments</div><table class="tbl"><thead><tr><th>Engineer</th><th>Since</th><th>Months deployed</th><th>Limit (18 months)</th></tr></thead><tbody>${ag.map(p => { const m = Math.floor(-daysTo(p.eng.since) / 30.4), left = 548 + daysTo(p.eng.since); return `<tr><td><a href="#/engineers/${p.id}">${esc(p.name)}</a></td><td>${fmtD(p.eng.since)}</td><td>${m}</td><td><span class="badge ${left <= 60 ? 'warn' : 'neu'}">${left} days left</span></td></tr>`; }).join('') || '<tr><td colspan="4" class="sub">No agency engineers.</td></tr>'}</tbody></table></div>
      <div class="card tblw"><div class="h3" style="padding:4px 0 8px">Working time</div><table class="tbl"><thead><tr><th>Date</th><th>Engineer</th><th>Rule</th><th>Detail</th><th></th></tr></thead><tbody>${G().wt.map(w => `<tr><td>${fmtD(w.d)}</td><td>${esc(short(person(w.pid).name))}</td><td>${esc(w.t)}</td><td class="sub">${esc(w.note)}</td><td>${w.st === 'open' ? `<button class="btn sec sm" data-wt="${w.id}">Resolve</button>` : '<span class="badge ok">Resolved</span>'}</td></tr>`).join('')}</tbody></table><div class="sub" style="padding-top:8px">Breaches are found from job timestamps: 11 hours rest, 10 hours a day, 48 hours a week on average.</div></div>`;
    }
    if (ctab === 'audits') b.innerHTML = `<div class="card" style="padding:6px 16px">${G().audits.slice().sort((x, y) => x[2].localeCompare(y[2])).map(([s, t, d, o]) => `<div class="li2"><div class="ic b"><i data-lucide="clipboard-check"></i></div><div class="grow"><b>${esc(s)}</b> · ${esc(t)}<div class="sub">Owner: ${esc(o)}</div></div><span class="badge ${daysTo(d) <= 30 ? 'warn' : 'neu'}">${fmtD(d)} · in ${daysTo(d)} days</span><button class="btn sec sm" data-pack="${esc(s)}"><i data-lucide="download"></i>Evidence</button></div>`).join('')}</div>`;
    $('view').onclick = e => {
      const t = e.target.closest('#cTabs [data-t]') || e.target.closest('[data-tab]'); if (t) { ctab = t.dataset.t || t.dataset.tab; viewCompliance(); return; }
      if (e.target.closest('#cPack') || e.target.closest('[data-pack]')) { auditPack(); return; }
      const rq = e.target.closest('[data-req]'); if (rq) { const [pid, n] = rq.dataset.req.split('|'); G().req[rq.dataset.req] = Date.now(); audit('Requested ' + n + ' renewal from ' + short(person(pid).name)); save(); viewCompliance(); toast('Renewal request sent to ' + short(person(pid).name) + ' in the engineer app.'); return; }
      const rn = e.target.closest('[data-renew]'); if (rn) { renew(rn.dataset.renew); return; }
      const w = e.target.closest('[data-wt]'); if (w) { const x = G().wt.find(y => y.id === w.dataset.wt); x.st = 'closed'; audit('Resolved working time breach for ' + short(person(x.pid).name)); save(); refreshNav(); viewCompliance(); toast('Breach resolved. Rest period rule added to tomorrow’s planning.'); return; }
      const hs = e.target.closest('[data-hs]'); if (hs) { const x = G().incidents.find(y => y.id === hs.dataset.hs); x.st = 'closed'; audit('Closed corrective action for ' + x.kind.toLowerCase() + ' at ' + x.site); save(); viewCompliance(); toast('Corrective action closed.'); return; }
      if (e.target.closest('#hsAdd')) { addIncident(); return; }
      const dt = e.target.closest('[data-det]'); if (dt) { statusCheck(dt.dataset.det); }
    };
    icons();
  }
  function renew(key) {
    const [pid, n] = key.split('|'), p = person(pid), c = p.eng.certs.find(x => x.n === n);
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Compliance · ${esc(p.name)}</div><div class="h1" style="color:#fff;font-size:24px">Record renewal</div><div class="sub" style="color:var(--slate-text)">${esc(n)} · current expiry ${fmtD(c.exp)}</div></div>
      <div class="dbody"><div class="fgrid"><label class="field"><span>New expiry date</span><input class="inp" type="date" id="nExp" value="${iso(365)}"></label><label class="field"><span>Document</span><input class="inp" value="${esc(n.toLowerCase().replace(/\s+/g, '-'))}-2027.pdf (demo)" disabled></label></div><div class="sub" style="margin-top:10px">In production the engineer uploads the document in the app and you check it here.</div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="nGo">Save renewal</button></div>`, dr => {
      dr.onclick = e => { if (!e.target.closest('#nGo')) return; const v = dr.querySelector('#nExp').value; if (!v || daysTo(v) <= 0) { toast('Pick a date in the future.'); return; } const was = daysTo(c.exp) < 0; c.exp = v; delete G().req[key]; audit('Recorded ' + n + ' renewal for ' + short(p.name) + ' (expires ' + fmtD(v) + ')'); save(); closeDrawer(); refreshNav(); viewCompliance(); toast(n + ' renewed for ' + p.name + '.' + (was ? ' Dispatch unblocked.' : '')); };
    });
  }
  function addIncident() {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Health and safety</div><div class="h1" style="color:#fff;font-size:24px">Report incident</div></div>
      <div class="dbody"><div class="fgrid"><label class="field"><span>Type</span>${sel('kind', [['Near miss', 'Near miss'], ['Incident', 'Incident']], 'Near miss', 'id="iKind"')}</label><label class="field"><span>Site</span>${sel('site', sites().map(s => [s.code, s.code + ' · ' + s.city]), sites()[0] && sites()[0].code, 'id="iSite"')}</label>
      <label class="field" style="grid-column:1/-1"><span>What happened</span><textarea class="inp" id="iT" rows="3"></textarea></label><label class="field" style="grid-column:1/-1"><span>Corrective action</span><textarea class="inp" id="iC" rows="2"></textarea></label>
      <label class="field"><span>Owner</span>${sel('own', [['PM', 'PM'], ['H&S lead', 'H&S lead'], ['Dispatcher', 'Dispatcher']], 'H&S lead', 'id="iO"')}</label><label class="field"><span>Due</span><input class="inp" type="date" id="iD" value="${iso(7)}"></label></div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="iGo">Save</button></div>`, dr => {
      dr.onclick = e => { if (!e.target.closest('#iGo')) return; const q = s => dr.querySelector(s).value.trim(), kind = q('#iKind'); if (!q('#iT') || !q('#iC')) { toast('Describe what happened and the corrective action.'); return; } G().incidents.unshift({ id: 'h' + Date.now(), kind: q('#iKind'), site: q('#iSite'), d: iso(0), t: q('#iT'), capa: q('#iC'), owner: q('#iO'), due: q('#iD'), st: 'open' }); audit('Reported ' + q('#iKind').toLowerCase() + ' at ' + q('#iSite')); save(); closeDrawer(); viewCompliance(); toast(kind + ' recorded. Corrective action assigned.'); };
    });
  }
  function statusCheck(pid) {
    const p = person(pid);
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Contractor status · ${esc(p.name)}</div><div class="h1" style="color:#fff;font-size:24px">Record status check</div></div>
      <div class="dbody"><label class="field"><span>Determination</span>${sel('det', [['Outside', 'Outside: genuinely self-employed'], ['Inside', 'Inside: employment status, move to agency or payroll']], 'Outside', 'id="dDet"')}</label><div class="sub" style="margin-top:10px">Checks: own tools and insurance, several clients, no control over how the work is done, right to send a substitute.</div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="dGo">Save</button></div>`, dr => {
      dr.onclick = e => { if (!e.target.closest('#dGo')) return; const v = dr.querySelector('#dDet').value; G().status[pid] = { det: v, d: iso(0) }; audit('Recorded contractor status "' + v + '" for ' + short(p.name)); save(); closeDrawer(); viewCompliance(); toast('Status check recorded for ' + p.name + '.'); };
    });
  }
  function auditPack() {
    const rows = [['Section', 'Item', 'Who / where', 'Date', 'Status']];
    active().forEach(p => p.eng.certs.forEach(c => rows.push(['People', c.n, p.name, c.exp, daysTo(c.exp) < 0 ? 'Expired' : 'Valid'])));
    G().incidents.forEach(i => rows.push(['Health and safety', i.kind + ': ' + i.t, i.site, i.d, i.st]));
    G().dp.forEach(d => rows.push(['Data protection', d[0], '', '', d[1]]));
    G().wt.forEach(w => rows.push(['Working time', w.t, person(w.pid).name, w.d, w.st]));
    G().audits.forEach(a => rows.push(['Audits', a[0] + ' ' + a[1], a[3], a[2], 'Planned']));
    audit('Exported the audit pack');
    save(); csv('ncons-crew-audit-pack-' + iso(0) + '.csv', rows);
  }

  /* ================= CONTRACTS & SLAs ================= */
  let csel = 'c1';
  const PRIS = [['P1', 'P1 · critical'], ['P2', 'P2 · high'], ['P3', 'P3 · normal'], ['Planned', 'Planned']];
  const hrs = h => !h ? 'Booked window' : h >= 24 ? (h / 24) + ' working day' + (h > 24 ? 's' : '') : h + ' h';
  function viewContracts(arg) {
    if (!ensure()) return;
    if (arg && G().contracts.find(c => c.id === arg)) csel = arg;
    const c = G().contracts.find(x => x.id === csel);
    const js = D() ? D().jobs.filter(j => c.sites.includes(j.site)) : [];
    $('view').innerHTML = head('Governance', 'Contracts & SLAs', 'Clients, statements of work and SLA targets. Targets set the timers on new tickets and the figures in client reports.',
      `${G().countries.map(([n, s]) => `<span class="badge ${s === 'live' ? 'ok' : 'neu'}">${esc(n)} · ${s}</span>`).join('')}`) + `
      <div class="dsp gside">
        <div class="inbox">${G().contracts.map(x => `<button class="tk${x.id === csel ? ' on' : ''}" data-c="${x.id}"><b>${esc(x.client)}</b><span class="sub">${esc(x.ref)} · ${x.sites.length} sites</span><span class="sub">Until ${fmtD(x.end)}</span></button>`).join('')}
          <div class="sub" style="padding:6px 2px">Client names and SOW details in the demo are fictional. Real contracts stay in the production system.</div></div>
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
          <section class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row between" style="flex-wrap:wrap;gap:8px"><div><div class="sub">${esc(c.ref)} · ${esc(c.country)}</div><h2 class="h3">${esc(c.client)}</h2></div><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec sm" id="cSla"><i data-lucide="timer"></i>Edit SLA targets</button><a class="btn pri sm" href="#/portal/${c.id}"><i data-lucide="monitor-smartphone"></i>Open client portal</a></div></div>
            <div>${esc(c.scope)}</div>
            <div class="row" style="gap:16px;flex-wrap:wrap" ><span class="sub">Term <b>${fmtD(c.start)} – ${fmtD(c.end)}</b></span><span class="sub">Client manager <b>${esc(c.manager)}</b></span><span class="sub">Open jobs <b>${js.filter(j => j.st !== 'closed').length}</b></span></div></section>
          <section class="card tblw"><div class="h3" style="padding-bottom:8px">SLA targets and client prices</div><table class="tbl"><thead><tr><th>Priority</th><th>Response</th><th>Fix</th><th>Client price per job</th></tr></thead><tbody>${PRIS.map(([k, l]) => `<tr><td><b>${l}</b></td><td>${k === 'Planned' ? 'Booked window' : hrs(c.sla[k][0])}</td><td>${k === 'Planned' ? 'Booked window' : hrs(c.sla[k][1])}</td><td>${eur(c.price[k])}</td></tr>`).join('')}</tbody></table><div class="sub" style="padding-top:8px">Client prices are visible to finance and admin only. Out of hours adds 50%; parts are charged at cost plus 8%.</div></section>
          <section class="card" style="padding:6px 16px"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">Sites on this contract</h2><span class="sub">${c.sites.length} SALCODEs</span></div>${c.sites.map(code => { const s = site(code); const n = js.filter(j => j.site === code && j.st !== 'closed').length; return `<a class="li2" href="#/sites/${encodeURIComponent(code)}" style="color:inherit;text-decoration:none"><div class="ic b"><i data-lucide="map-pin"></i></div><div class="grow"><b class="salc">${esc(code)}</b> · ${esc(s ? s.name : '')}<div class="sub">${esc(s ? s.city : '')}</div></div>${n ? `<span class="badge info">${n} open</span>` : ''}</a>`; }).join('')}</section>
        </div></div>`;
    $('view').onclick = e => {
      const t = e.target.closest('[data-c]'); if (t) { csel = t.dataset.c; api.replace('#/contracts/' + csel); viewContracts(); return; }
      if (e.target.closest('#cSla')) editSla(c);
    };
    icons();
  }
  function editSla(c) {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">${esc(c.client)} · ${esc(c.ref)}</div><div class="h1" style="color:#fff;font-size:24px">SLA targets and prices</div></div>
      <div class="dbody"><table class="tbl"><thead><tr><th>Priority</th><th>Response (h)</th><th>Fix (h)</th><th>Price (€)</th></tr></thead><tbody>${PRIS.map(([k, l]) => `<tr><td><b>${l}</b></td><td>${k === 'Planned' ? '—' : `<input class="inp" type="number" min="1" data-s="${k}.0" value="${c.sla[k][0]}">`}</td><td>${k === 'Planned' ? '—' : `<input class="inp" type="number" min="1" data-s="${k}.1" value="${c.sla[k][1]}">`}</td><td><input class="inp" type="number" min="0" data-s="${k}.p" value="${c.price[k]}"></td></tr>`).join('')}</tbody></table>
      <div class="sub" style="margin-top:10px">New targets apply to tickets synced from Freshservice after you save. Open jobs keep the target they started with.</div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="sGo">Save targets</button></div>`, dr => {
      dr.onclick = e => {
        if (!e.target.closest('#sGo')) return;
        const ch = [];
        dr.querySelectorAll('[data-s]').forEach(i => { const [k, f] = i.dataset.s.split('.'), v = Math.max(0, Number(i.value) || 0); if (f === 'p') { if (c.price[k] !== v) { ch.push(k + ' price ' + c.price[k] + '→' + v); c.price[k] = v; } } else { const n = Math.max(1, v); if (c.sla[k][f] !== n) { ch.push(k + (f === '0' ? ' response ' : ' fix ') + c.sla[k][f] + '→' + n + ' h'); c.sla[k][f] = n; } } });
        if (ch.length) audit('Changed ' + c.client + ': ' + ch.join(', '));
        save(); closeDrawer(); viewContracts(); toast(ch.length ? 'Saved ' + ch.length + ' change' + (ch.length > 1 ? 's' : '') + ' for ' + c.client + '.' : 'No changes.');
      };
    });
  }

  /* ================= COMMERCIALS (D-15) ================= */
  let mtab = 'margin';
  const INV = { awaiting: ['neu', 'Awaiting reports'], ready: ['info', 'Ready to send'], L1: ['warn', 'Level 1 approval'], L2: ['warn', 'Level 2 approval'], L3: ['warn', 'Level 3 approval'], L4: ['warn', 'Level 4 approval'], approved: ['ok', 'Approved'], paid: ['ok', 'Paid'] };
  const CHAIN = ['L1', 'L2', 'L3', 'L4', 'approved', 'paid'];
  const typeOf = iv => iv.type || (person(iv.who) || {}).type || 'contractor';
  const invAmt = iv => iv.jobs * (G().pay[typeOf(iv)] || G().pay.contractor).job;
  const priceOf = j => { const c = G().contracts.find(x => x.sites.includes(j.site)); return c ? c.price[j.pri] || c.price.P3 : 0; };
  const costOf = j => { const p = person(j.eng); return p ? (G().pay[p.type] || G().pay.contractor).job : null; };
  function month() {
    const v = G().vol, by = Object.keys(v).map(k => { const rev = v[k] * G().avg, cost = v[k] * G().pay[k].job; return { k, n: v[k], rev, cost, m: (rev - cost) / rev * 100 }; });
    const rev = by.reduce((a, x) => a + x.rev, 0), cost = by.reduce((a, x) => a + x.cost, 0);
    return { by, jobs: by.reduce((a, x) => a + x.n, 0), rev, cost, m: (rev - cost) / rev * 100 };
  }
  function viewCommercials() {
    if (!ensure()) return;
    const M = month(), mname = new Date().toLocaleDateString('en-GB', { month: 'long' });
    $('view').innerHTML = head('Governance', 'Commercials', 'Cost per job against client price, by engineer type, client and job. Visible to finance and admin only.',
      `<span class="badge warn"><i data-lucide="eye-off"></i>Finance and admin only</span>`) + `
      <div class="kpis"><div class="kpi"><small>Jobs · ${mname}</small><b>${M.jobs}</b></div><div class="kpi"><small>Revenue</small><b>${eurk(M.rev)}</b></div><div class="kpi"><small>Cost</small><b>${eurk(M.cost)}</b></div><div class="kpi"><small>Margin</small><b>${M.m.toFixed(1)}%</b></div><div class="kpi"><small>Invoices in approval</small><b>${(G().inv || []).filter(i => /^L/.test(i.st)).length}</b></div></div>
      ${tabs('mTabs', [['margin', 'Margin'], ['jobs', 'Per job'], ['rates', 'Rate cards'], ['inv', 'Invoices', (G().inv || []).filter(i => i.st === 'ready').length]], mtab)}
      <div id="mBody"></div>`;
    const b = $('mBody');
    if (mtab === 'margin') b.innerHTML = `<div class="grid2"><section class="card"><div class="h3" style="padding-bottom:10px">Margin by engineer type</div>${hbars(M.by.map(x => [TYPE[x.k], x.m]), { max: 40, fmt: v => v.toFixed(0) + '%' })}<div class="sub" style="padding-top:10px">Average client price ${eur(G().avg)} per job. Costs come from the rate cards.</div></section>
      <section class="card"><div class="h3" style="padding-bottom:10px">Jobs by engineer type</div>${hbars(M.by.map(x => [TYPE[x.k], x.n]), { fmt: v => v })}<div class="sub" style="padding-top:10px">${M.jobs} jobs this month across all clients.</div></section></div>`;
    if (mtab === 'jobs') { const js = D() ? D().jobs.filter(j => j.eng) : []; b.innerHTML = `<div class="card tblw"><table class="tbl"><thead><tr><th>Job</th><th>Client</th><th>Engineer</th><th>Price</th><th>Cost</th><th>Margin</th></tr></thead><tbody>${js.map(j => { const pr = priceOf(j), co = costOf(j), p = person(j.eng), c = G().contracts.find(x => x.sites.includes(j.site)); const m = pr ? (pr - co) / pr * 100 : 0; return `<tr><td><a href="#/dispatch/${j.id}"><b>#${j.id}</b></a> · ${esc(j.title)} <span class="badge neu">${j.pri}</span></td><td>${esc(c ? c.client : '—')}</td><td>${esc(short(p.name))} <span class="sub">· ${TYPE[p.type]}</span></td><td>${eur(pr)}</td><td>${eur(co)}</td><td><span class="badge ${m >= 25 ? 'ok' : m >= 15 ? 'warn' : 'bad'}">${m.toFixed(0)}%</span></td></tr>`; }).join('')}</tbody></table></div>`; }
    if (mtab === 'rates') b.innerHTML = `<div class="card tblw"><div class="h3" style="padding-bottom:8px">Pay rate cards</div><table class="tbl"><thead><tr><th>Employment type</th><th>Cost per job (€)</th><th>Out of hours uplift (%)</th><th>Mileage (€/km)</th><th>Max day rate (€)</th></tr></thead><tbody>${Object.entries(G().pay).map(([k, r]) => `<tr><td><b>${TYPE[k]}</b></td><td><input class="inp" type="number" min="0" data-pay="${k}.job" value="${r.job}"></td><td><input class="inp" type="number" min="0" data-pay="${k}.ooh" value="${r.ooh}"></td><td><input class="inp" type="number" min="0" step="0.05" data-pay="${k}.km" value="${r.km}"></td><td>${['permanent', 'parttime', 'fixedterm'].includes(k) ? '<span class="sub">Salaried</span>' : `<input class="inp" type="number" min="0" step="10" data-pay="${k}.day" value="${r.day ?? ({ contractor: 350, agency: 380, adhoc: 300, retainer: 320 })[k] ?? ''}" aria-label="${TYPE[k]} max day rate">`}</td></tr>`).join('')}</tbody></table><div class="sub" style="padding-top:8px">Changes update margin straight away. Recruitment checks candidates’ day rates against the max day rate. Client prices are set per contract in <a href="#/contracts">Contracts & SLAs</a>.</div></div>`;
    if (mtab === 'inv') b.innerHTML = `<div class="card tblw"><table class="tbl"><thead><tr><th>Supplier</th><th>Type</th><th>Jobs</th><th>Amount</th><th>Approval chain</th><th>Status</th><th></th></tr></thead><tbody>${(G().inv || []).map(iv => { const p = person(iv.who), ix = CHAIN.indexOf(iv.st); return `<tr><td><b>${esc(p ? p.name : iv.name)}</b></td><td>${TYPE[typeOf(iv)]}</td><td>${iv.jobs}</td><td>${eur(invAmt(iv))}</td><td><div class="chain">${['L1', 'L2', 'L3', 'L4'].map((l, i) => `<span class="${ix > i ? 'd' : ix === i ? 'a' : ''}">${l}</span>`).join('')}</div></td><td><span class="badge ${INV[iv.st][0]}">${INV[iv.st][1]}</span></td><td style="text-align:right">${iv.st === 'ready' ? `<button class="btn pri sm" data-inv="send" data-id="${iv.id}"><i data-lucide="send"></i>Send to supplier portal</button>` : /^L/.test(iv.st) ? `<button class="btn sec sm" data-inv="next" data-id="${iv.id}">Simulate approver</button>` : iv.st === 'approved' ? `<button class="btn sec sm" data-inv="paid" data-id="${iv.id}">Mark paid</button>` : ''}</td></tr>`; }).join('')}</tbody></table>
      <div class="sub" style="padding-top:8px">Approved jobs become contractor and agency invoices in the supplier portal. Every invoice passes all four approval levels; none is approved automatically. “Simulate approver” stands in for the approver in the demo.</div></div>`;
    $('view').onclick = e => {
      const t = e.target.closest('#mTabs [data-t]'); if (t) { mtab = t.dataset.t; viewCommercials(); return; }
      const a = e.target.closest('[data-inv]'); if (!a) return;
      const iv = (G().inv || []).find(x => x.id === a.dataset.id), nm = (person(iv.who) || {}).name || iv.name;
      if (a.dataset.inv === 'send') { iv.st = 'L1'; audit('Sent ' + short(nm) + ' invoice (' + iv.jobs + ' jobs) to the supplier portal'); toast('Invoice for ' + short(nm) + ' sent to the supplier portal. Level 1 approver notified.'); }
      else if (a.dataset.inv === 'next') { const n = CHAIN[CHAIN.indexOf(iv.st) + 1]; audit(INV[iv.st][1].replace(' approval', '') + ' approved for ' + short(nm) + ' invoice (demo approver)'); iv.st = n; toast(n === 'approved' ? 'All four levels approved. Ready for payment.' : 'Approved. Now at ' + INV[n][1].toLowerCase() + '.'); }
      else { iv.st = 'paid'; audit('Marked ' + short(nm) + ' invoice paid'); toast('Marked paid.'); }
      save(); viewCommercials();
    };
    $('view').onchange = e => { const i = e.target.closest('[data-pay]'); if (!i) return; const [k, f] = i.dataset.pay.split('.'), v = Math.max(0, Number(i.value) || 0), old = G().pay[k][f]; G().pay[k][f] = v; audit('Rate card ' + TYPE[k] + ' ' + f + ' ' + old + '→' + v); save(); viewCommercials(); toast(TYPE[k] + ' rate card updated.'); };
    icons();
  }

  /* ================= REPORTS & ANALYTICS ================= */
  let rtab = 'ops';
  const wkLabels = n => Array.from({ length: n }, (_, i) => { const d = new Date(Date.now() - (n - 1 - i) * 7 * DAY); return 'W' + pad(Math.ceil(((d - new Date(d.getFullYear(), 0, 1)) / DAY + new Date(d.getFullYear(), 0, 1).getDay() + 1) / 7)); });
  function viewReports() {
    if (!ensure()) return;
    const act = active(), o = G().ops;
    const ont = act.length ? Math.round(act.reduce((a, p) => a + p.eng.ontime, 0) / act.length) : 0;
    const CATL = { access: 'No access', technical: 'Technical', parts: 'Parts', scope: 'Out of scope', notready: 'Site not ready', overrun: 'Running over', safety: 'Safety' };
    const escN = Object.assign({}, G().escMonth); if (D()) D().esc.forEach(e => { escN[e.cat] = (escN[e.cat] || 0) + 1; });
    $('view').innerHTML = head('Governance', 'Reports & analytics', 'Operational and workforce reports for the last 12 weeks, with exports and the monthly client pack.') + `
      ${tabs('rTabs', [['ops', 'Operations'], ['wf', 'Workforce'], ['exp', 'Exports']], rtab)}<div id="rBody"></div>`;
    const b = $('rBody');
    if (rtab === 'ops') b.innerHTML = `<div class="kpis"><div class="kpi"><small>On-time arrival</small><b>${ont}%</b></div><div class="kpi"><small>First-time fix</small><b>${o.ftf}%</b></div><div class="kpi"><small>SLA met</small><b>${o.sla}%</b></div><div class="kpi"><small>Escalations this month</small><b>${Object.values(escN).reduce((a, x) => a + x, 0)}</b></div><div class="kpi"><small>Jobs this month</small><b>${o.jobs}</b></div></div>
      <div class="grid2"><section class="card"><div class="h3">On-time arrival by week</div><div class="sub">Share of jobs where the engineer arrived inside the booked window</div>${bars(o.weeks.slice(0, 11).concat([ont]), wkLabels(12), { max: 100, fmt: v => v + '%', hi: 11, label: 'On-time arrival by week, last 12 weeks' })}</section>
      <section class="card"><div class="h3" style="padding-bottom:10px">Escalations by category · this month</div>${hbars(Object.entries(escN).map(([k, v]) => [CATL[k] || k, v]).sort((a, b2) => b2[1] - a[1]))}<div class="sub" style="padding-top:10px">No access is the top cause. Most come from escort booking at two sites.</div></section></div>`;
    if (rtab === 'wf') {
      const CL = [['12', 'Cologne'], ['10', 'Hamburg'], ['11', 'Berlin'], ['13', 'Frankfurt'], ['14', 'Munich'], ['CH02', 'Nuremberg']];
      const tiers = ['Gold', 'Silver', 'Bronze', 'Watch', 'New'].map(t => [t, act.filter(p => tierOf(p) === t).length]);
      const comp = [['Valid', 'ok'], ['Renewal due', 'warn'], ['Briefing due', 'warn'], ['Blocked', 'bad']].map(([l]) => [l, act.filter(p => H.compliance && H.compliance(p).l === l).length]);
      const STG = [['cv', 'CV'], ['screened', 'Screened'], ['interview', 'Interview'], ['shortlist', 'Shortlist'], ['onboarding', 'Onboarding'], ['active', 'Active']];
      b.innerHTML = `<div class="grid2"><section class="card"><div class="h3" style="padding-bottom:10px">Engineers and sites by cluster</div><table class="tbl"><thead><tr><th>Cluster</th><th>Active engineers</th><th>Sites</th><th>Sites per engineer</th></tr></thead><tbody>${CL.map(([c, n]) => { const e = act.filter(p => p.cluster === c).length, s = sites().filter(x => x.cluster === c).length; return `<tr><td>${/^\d/.test(c) ? 'C' + c : c} · ${n}</td><td>${e}</td><td>${s}</td><td>${e ? `<span class="badge ${s / e > 3 ? 'warn' : 'ok'}">${(s / e).toFixed(1)}</span>` : s ? '<span class="badge bad">Gap</span>' : '—'}</td></tr>`; }).join('')}</tbody></table></section>
      <section class="card"><div class="h3" style="padding-bottom:10px">Tiers</div>${hbars(tiers)}<div class="h3" style="padding:16px 0 10px">Compliance status</div>${hbars(comp.map(([l, v]) => [l, v, l === 'Blocked' ? 'var(--red)' : l === 'Valid' ? 'var(--green)' : 'var(--amber)']))}</section></div>
      <section class="card"><div class="h3" style="padding-bottom:10px">Recruitment pipeline</div>${hbars(STG.map(([k, l]) => [l, people().filter(p => p.stage === k).length]))}</section>`;
    }
    if (rtab === 'exp') b.innerHTML = `<div class="g3b">${[['jobs', 'ticket', 'Jobs', 'Every job with site, priority, status and engineer.'], ['eng', 'id-card', 'Engineers', 'Tier, scores, type and compliance status.'], ['esc', 'siren', 'Escalations', 'Category, timings and who handled them.'], ['margin', 'euro', 'Margin', 'Price, cost and margin per job. Finance only.'], ['audit', 'history', 'Audit log', 'Who changed what and when.'], ['pack', 'file-text', 'Monthly client pack', 'Opens the client portal report, ready to print as PDF.']].map(([k, ic, t, d]) => `<div class="card" style="display:flex;flex-direction:column;gap:8px"><div class="row"><div class="ic b"><i data-lucide="${ic}"></i></div><b>${t}</b></div><div class="sub">${d}</div><div><button class="btn sec sm" data-x="${k}"><i data-lucide="${k === 'pack' ? 'external-link' : 'download'}"></i>${k === 'pack' ? 'Open' : 'Download CSV'}</button></div></div>`).join('')}</div>`;
    $('view').onclick = e => {
      const t = e.target.closest('#rTabs [data-t]'); if (t) { rtab = t.dataset.t; viewReports(); return; }
      const x = e.target.closest('[data-x]'); if (x) exportX(x.dataset.x);
    };
    icons();
  }
  function exportX(k) {
    const d = iso(0);
    if (k === 'pack') { go('#/portal/c1/reports'); return; }
    if (k === 'jobs') csv('ncons-crew-jobs-' + d + '.csv', [['Job', 'Title', 'Site', 'Priority', 'Kind', 'Status', 'Engineer', 'When']].concat((D() ? D().jobs : []).map(j => [j.id, j.title, j.site, j.pri, j.kind, j.st, j.eng ? person(j.eng).name : '', j.when || ''])));
    if (k === 'eng') csv('ncons-crew-engineers-' + d + '.csv', [['Name', 'Type', 'Cluster', 'Tier', 'On time %', 'First-time fix %', 'Rating', 'PPE %', 'Report', 'Compliance']].concat(active().map(p => [p.name, TYPE[p.type], p.cluster, tierOf(p), p.eng.ontime, p.eng.ftf, p.eng.rating, p.eng.ppe, p.eng.report, H.compliance ? H.compliance(p).l : ''])));
    if (k === 'esc') csv('ncons-crew-escalations-' + d + '.csv', [['ID', 'Job', 'Category', 'Raised', 'Acknowledged', 'Holder', 'Resolved']].concat((D() ? D().esc : []).map(e => [e.id, e.job, e.cat, new Date(e.raised).toISOString(), e.ack ? new Date(e.ack).toISOString() : '', e.holder || '', e.resolved ? new Date(e.resolved).toISOString() : ''])));
    if (k === 'margin') csv('ncons-crew-margin-' + d + '.csv', [['Job', 'Priority', 'Engineer type', 'Price EUR', 'Cost EUR']].concat((D() ? D().jobs.filter(j => j.eng) : []).map(j => [j.id, j.pri, TYPE[person(j.eng).type], priceOf(j), costOf(j)])));
    if (k === 'audit') csv('ncons-crew-audit-log-' + d + '.csv', [['Time', 'Who', 'What']].concat(G().audit.map(a => [new Date(a.t).toISOString(), a.who, a.m])));
  }

  /* ================= USER ACCESS ================= */
  let utab = 'users', ufil = 'all';
  const ROLES = ['Project manager', 'Dispatcher', 'Recruiter', 'Onboarding', 'Finance', 'Compliance lead', 'Client'];
  const LV = ['—', 'View', 'Edit'];
  function allUsers() {
    const eng = active().map(p => ({ id: 'e-' + p.id, n: p.name, e: p.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z ]/g, '').replace(' ', '.') + '@example.com', role: 'Engineer', mfa: true, last: Date.now() - (p.eng.paused ? 72 : 2) * 3600e3, st: p.eng.paused ? 'paused' : 'active', pid: p.id }));
    return G().users.concat(eng);
  }
  function viewUsers() {
    if (!ensure()) return;
    const us = allUsers(), list = us.filter(u => ufil === 'all' || (ufil === 'desk' ? !['Engineer', 'Client'].includes(u.role) : u.role === ufil));
    const noMfa = us.filter(u => !u.mfa && u.st === 'active').length;
    $('view').innerHTML = head('Administration', 'User access', 'Individual logins with two-factor sign-in, roles that decide what each person sees, and a log of every change.',
      `<button class="btn pri sm" id="uAdd"><i data-lucide="user-plus"></i>Invite user</button>`) + `
      <div class="kpis"><div class="kpi"><small>Desk users</small><b>${us.filter(u => !['Engineer', 'Client'].includes(u.role)).length}</b></div><div class="kpi"><small>Engineers (app)</small><b>${us.filter(u => u.role === 'Engineer').length}</b></div><div class="kpi"><small>Client users</small><b>${us.filter(u => u.role === 'Client').length}</b></div><div class="kpi"><small>Without two-factor</small><b style="color:${noMfa ? 'var(--red-ink)' : 'inherit'}">${noMfa}</b></div><div class="kpi"><small>Changes logged</small><b>${G().audit.length}</b></div></div>
      ${tabs('uTabs', [['users', 'Users'], ['roles', 'Roles and permissions'], ['log', 'Audit log']], utab)}<div id="uBody"></div>`;
    const b = $('uBody');
    if (utab === 'users') b.innerHTML = `<div class="chips" id="uFil">${[['all', 'All'], ['desk', 'Desk'], ['Engineer', 'Engineers'], ['Client', 'Clients']].map(([k, l]) => `<button class="chipf ${ufil === k ? 'on' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="card tblw"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Two-factor</th><th>Last sign-in</th><th>Status</th><th></th></tr></thead><tbody>${list.map(u => `<tr><td><div class="row"><span class="av s ${avc(u.n)}">${initials(u.n)}</span><div><b>${u.pid ? `<a href="#/engineers/${u.pid}">${esc(u.n)}</a>` : esc(u.n)}</b><div class="sub">${esc(u.e)}</div></div></div></td><td>${u.role === 'Engineer' ? 'Engineer · app' : u.id === 'u1' ? esc(u.role) + ' <span class="badge info">You</span>' : sel('role', ROLES.map(r => [r, r]), u.role, `data-role="${u.id}" aria-label="Role for ${esc(u.n)}" style="padding:6px 8px"`)}${u.client ? `<div class="sub">${esc(G().contracts.find(c => c.id === u.client).client)}</div>` : ''}</td><td>${u.mfa ? '<span class="badge ok"><i data-lucide="shield-check"></i>On</span>' : '<span class="badge bad">Off</span>'}</td><td>${u.last ? when(u.last) : '—'}</td><td><span class="badge ${u.st === 'active' ? 'ok' : u.st === 'invited' ? 'info' : 'neu'}">${u.st[0].toUpperCase() + u.st.slice(1)}</span></td><td style="text-align:right;white-space:nowrap">${u.role === 'Engineer' || u.id === 'u1' ? '' : `${!u.mfa ? `<button class="btn sec sm" data-u="mfa" data-id="${u.id}">Require two-factor</button> ` : ''}${u.st === 'invited' ? `<button class="btn sec sm" data-u="resend" data-id="${u.id}">Resend invite</button> ` : ''}<button class="btn ter sm" data-u="${u.st === 'disabled' ? 'enable' : 'disable'}" data-id="${u.id}">${u.st === 'disabled' ? 'Enable' : 'Disable'}</button>`}</td></tr>`).join('')}</tbody></table></div>
      <div class="sub">Engineers sign in to the engineer app with their own login. Pause or offboard an engineer in the <a href="#/engineers">Engineer directory</a>.</div>`;
    if (utab === 'roles') { const R = G().roles; b.innerHTML = `<div class="card tblw"><table class="tbl mx"><thead><tr><th>Role</th>${R.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${Object.entries(R.rows).map(([r, v]) => `<tr><td><b>${esc(r)}</b></td>${v.map((x, i) => `<td><button class="l${x}" data-mx="${esc(r)}|${i}" ${r === 'Project manager' ? 'disabled' : ''} aria-label="${esc(r)} · ${esc(R.cols[i])}: ${LV[x]}">${LV[x]}</button></td>`).join('')}</tr>`).join('')}
      <tr><td><b>Engineer</b></td><td colspan="${R.cols.length}" class="sub" style="text-align:left">Engineer app only: own jobs, sites they are cleared for, training, profile and earnings.</td></tr>
      <tr><td><b>Client</b></td><td colspan="${R.cols.length}" class="sub" style="text-align:left">Client portal only: own tickets, evidence packs and monthly reports. Never sees rates, costs or other clients.</td></tr></tbody></table>
      <div class="sub" style="padding-top:8px">Select a cell to change it. Client prices never show to recruiters, dispatchers or engineers. Project manager keeps full access.</div></div>`; }
    if (utab === 'log') b.innerHTML = `<div class="card" style="padding:6px 16px">${G().audit.slice(0, 60).map(a => `<div class="li2"><span class="av s ${avc(a.who)}">${initials(a.who)}</span><div class="grow"><b>${esc(a.who)}</b> · ${esc(a.m)}</div><span class="sub" style="white-space:nowrap">${when(a.t)}</span></div>`).join('')}</div>`;
    $('view').onclick = e => {
      const t = e.target.closest('#uTabs [data-t]'); if (t) { utab = t.dataset.t; viewUsers(); return; }
      const f = e.target.closest('#uFil [data-f]'); if (f) { ufil = f.dataset.f; viewUsers(); return; }
      if (e.target.closest('#uAdd')) { invite(); return; }
      const mx = e.target.closest('[data-mx]'); if (mx && !mx.disabled) { const [r, i] = mx.dataset.mx.split('|'), row = G().roles.rows[r]; row[i] = (row[i] + 1) % 3; audit('Set ' + r + ' · ' + G().roles.cols[i] + ' to ' + LV[row[i]]); save(); viewUsers(); return; }
      const a = e.target.closest('[data-u]'); if (!a) return;
      const u = G().users.find(x => x.id === a.dataset.id); const k = a.dataset.u;
      if (k === 'mfa') { u.mfa = true; audit('Required two-factor for ' + u.n); toast(u.n + ' must set up two-factor at next sign-in.'); }
      if (k === 'resend') { audit('Resent invite to ' + u.n); toast('Invite resent to ' + u.n + ' (demo, no email is sent).'); }
      if (k === 'disable') { u.st = 'disabled'; audit('Disabled ' + u.n); toast(u.n + ' can no longer sign in.'); }
      if (k === 'enable') { u.st = 'active'; audit('Enabled ' + u.n); toast(u.n + ' can sign in again.'); }
      save(); viewUsers();
    };
    $('view').onchange = e => { const r = e.target.closest('[data-role]'); if (!r) return; const u = G().users.find(x => x.id === r.dataset.role); const old = u.role; u.role = r.value; if (u.role === 'Client' && !u.client) u.client = 'c1'; if (u.role !== 'Client') delete u.client; audit('Changed ' + u.n + ' from ' + old + ' to ' + u.role); save(); viewUsers(); toast(u.n + ' is now ' + u.role + '.'); };
    icons();
  }
  function invite() {
    const f = { n: '', e: '', role: 'Dispatcher', client: 'c1' };
    const draw = () => openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">User access</div><div class="h1" style="color:#fff;font-size:24px">Invite user</div></div>
      <div class="dbody"><div class="fgrid"><label class="field"><span>Name</span><input class="inp" data-k="n" value="${esc(f.n)}"></label><label class="field"><span>Work email</span><input class="inp" type="email" data-k="e" value="${esc(f.e)}" placeholder="name@example.com"></label>
      <label class="field"><span>Role</span>${sel('role', ROLES.map(r => [r, r]), f.role, 'data-k="role"')}</label>${f.role === 'Client' ? `<label class="field"><span>Client</span>${sel('client', G().contracts.map(c => [c.id, c.client]), f.client, 'data-k="client"')}</label>` : ''}</div>
      <div class="sub" style="margin-top:10px">They get an email link to set a password and two-factor sign-in. In the demo no email is sent.</div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="uGo">Send invite</button></div>`, dr => {
      dr.oninput = e => { const k = e.target.dataset.k; if (k) f[k] = e.target.value; };
      dr.onchange = e => { const k = e.target.dataset.k; if (!k) return; f[k] = e.target.value; if (k === 'role') draw(); };
      dr.onclick = e => { if (!e.target.closest('#uGo')) return; if (!f.n.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.e.trim())) { toast('Add a name and a valid email.'); return; } const u = { id: 'u' + Date.now(), n: f.n.trim(), e: f.e.trim(), role: f.role, mfa: false, last: null, st: 'invited' }; if (f.role === 'Client') u.client = f.client; G().users.push(u); audit('Invited ' + u.n + ' as ' + u.role); save(); closeDrawer(); utab = 'users'; ufil = 'all'; viewUsers(); toast('Invite ready for ' + u.n + ' (demo, no email is sent).'); };
    });
    draw();
  }

  /* ================= CLIENT PORTAL (C-01) ================= */
  const GATEK = ['acc', 'brief', 'ready', 'wh', 'in', 'work', 'close'];
  function liveLine(j) {
    const g = j.gates || {};
    if (['new', 'offered'].includes(j.st)) return ['warn', 'Finding an engineer', 'Ticket received ' + tm(j.opened)];
    if (j.st === 'assigned') return ['neu', 'Scheduled', j.when ? 'Visit ' + fmtD(j.when) + ' ' + j.when.slice(11, 16) : 'Visit being booked'];
    if (j.st === 'enroute') return ['warn', 'En route', 'Left at ' + (g.ready || '—')];
    if (j.st === 'onsite') { let s = 'Arrived ' + String(g.in || '—').split(' ')[0]; if (j.sla) { const left = j.opened + j.sla * 3600e3 + (j.paused || 0) - Date.now(); s += left > 0 ? ' · ' + Math.floor(left / 3600e3) + 'h ' + pad(Math.floor(left / 6e4) % 60) + 'm left in SLA' : ' · SLA missed'; } return ['info', 'On site', s]; }
    if (j.st === 'review') return ['info', 'Work done', 'Report in quality check'];
    return ['ok', 'Closed', ''];
  }
  function viewPortal(arg) {
    if (!ensure()) return;
    const [cid, tb] = (arg || '').split('/');
    const c = G().contracts.find(x => x.id === cid) || G().contracts[0], tab = ['live', 'history', 'reports', 'sites'].includes(tb) ? tb : 'live';
    const js = D() ? D().jobs.filter(j => c.sites.includes(j.site)) : [];
    const live = js.filter(j => j.st !== 'closed').sort((a, b) => ['onsite', 'enroute', 'review', 'assigned', 'offered', 'new'].indexOf(a.st) - ['onsite', 'enroute', 'review', 'assigned', 'offered', 'new'].indexOf(b.st));
    const closed = js.filter(j => j.st === 'closed').map(j => ({ id: j.id, title: j.title, site: j.site, d: j.qa ? new Date(j.qa.t).toISOString() : iso(0), j })).concat(G().scored.filter(x => c.sites.includes(x.site)).map(x => ({ id: x.id, title: x.title, site: x.site, d: x.d, x }))).sort((a, b) => String(b.d).localeCompare(String(a.d)));
    const logo = window.CREW_LOGO || (document.querySelector('.nav .lg img') || {}).src || '';
    const u = G().users.find(x => x.client === c.id) || { n: c.manager };
    let body = '';
    if (tab === 'live') body = `<div class="pgrid"><div><div class="h3">Live now · ${live.length}</div>${live.map(j => { const p = person(j.eng), L = liveLine(j), g = j.gates || {}, nx = GATEK.findIndex(k => !g[k]); return `<div class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row between" style="gap:8px;flex-wrap:wrap"><div><b>${esc(j.title)}</b> <span class="sub mono">#${j.id}</span><div class="sub"><span class="salc">${esc(j.site)}</span> · ${j.pri}</div></div><span class="badge ${L[0]}">${L[1]}</span></div>${p ? `<div class="row"><span class="av ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><b>${esc(short(p.name))}</b> <span class="badge ${TIERB[tierOf(p)]}">${tierOf(p)}</span> <span class="sub">★ ${p.eng.rating}</span><div class="sub">${esc(L[2])}</div></div></div>` : `<div class="sub">${esc(L[2])}</div>`}${p ? `<div class="gates" aria-label="Progress ${Math.max(0, nx < 0 ? 7 : nx)} of 7">${GATEK.map((k, i) => `<i class="${g[k] ? 'd' : i === nx ? 'a' : ''}"></i>`).join('')}</div>` : ''}</div>`; }).join('') || '<div class="card empty"><b>No live jobs</b><div class="sub">New tickets appear here as soon as they are raised.</div></div>'}</div>
      <div><div class="h3">Recently closed</div>${closed.slice(0, 4).map(r => `<div class="card row" style="gap:10px;flex-wrap:wrap"><div class="ic g"><i data-lucide="check"></i></div><div class="grow"><b>${esc(r.title)}</b> <span class="sub mono">#${r.id}</span><div class="sub">Closed ${fmtD(r.d)}</div></div><button class="btn sec sm" data-rep="${r.id}"><i data-lucide="file-text"></i>Report</button><button class="btn sec sm" data-evd="${r.id}">Evidence</button></div>`).join('') || '<div class="sub">Nothing closed yet.</div>'}
      <div class="alert info"><i data-lucide="lightbulb"></i><div><b>Top issue</b> · ${esc(c.issue)}</div></div></div></div>`;
    if (tab === 'history') body = `<div class="card tblw"><table class="tbl"><thead><tr><th>Job</th><th>Site</th><th>Closed</th><th></th></tr></thead><tbody>${closed.map(r => `<tr><td><b>#${r.id}</b> · ${esc(r.title)}</td><td class="salc">${esc(r.site)}</td><td>${fmtD(r.d)}</td><td style="text-align:right;white-space:nowrap"><button class="btn sec sm" data-rep="${r.id}"><i data-lucide="file-text"></i>Report</button> <button class="btn sec sm" data-evd="${r.id}">Evidence</button></td></tr>`).join('')}</tbody></table></div>`;
    if (tab === 'reports') { const m = c.month, mn = new Date(Date.now() - 20 * DAY).toLocaleDateString('en-GB', { month: 'long' }); body = `<div class="row between" style="flex-wrap:wrap;gap:8px"><div class="h3">${mn} summary</div><div class="row noprint" style="gap:8px"><button class="btn sec sm" id="pPdf"><i data-lucide="download"></i>PDF</button><button class="btn sec sm" id="pXls"><i data-lucide="sheet"></i>Export Excel</button></div></div>
      <div class="kpis k4"><div class="kpi"><small>SLA met</small><b>${m.sla}%</b> <span class="d ${m.slaD >= 0 ? 'up' : ''}">${m.slaD >= 0 ? '▲' : '▼'} ${Math.abs(m.slaD)}</span></div><div class="kpi"><small>First-time fix</small><b>${m.ftf}%</b> <span class="d up">▲ ${m.ftfD}</span></div><div class="kpi"><small>Average response</small><b>${m.resp}</b></div><div class="kpi"><small>Jobs completed</small><b>${m.jobs}</b></div></div>
      <div class="grid2"><section class="card"><div class="h3">SLA met by week</div>${bars(c.weeks, wkLabels(12), { max: 100, fmt: v => v.toFixed(0) + '%', hi: 11, label: 'SLA met by week' })}</section>
      <section class="card" style="display:flex;flex-direction:column;gap:10px"><div class="h3">Findings</div><div class="alert info"><i data-lucide="lightbulb"></i><div><b>Top issue</b> · ${esc(c.issue)}</div></div><div class="sub">SLA is measured from ticket creation to fix, with pauses only where the delay was on the client side and backed by evidence.</div></section></div>`; }
    if (tab === 'sites') body = `<div class="g3b">${c.sites.map(code => { const s = site(code); const n = live.filter(j => j.site === code).length; return `<div class="card" style="display:flex;flex-direction:column;gap:6px"><div class="row between"><b class="salc">${esc(code)}</b>${n ? `<span class="badge info">${n} live</span>` : ''}</div><b>${esc(s ? s.name : '')}</b><div class="sub">${esc(s ? s.addr : '')}</div><div class="sub">${s ? s.rules.length + ' site rule' + (s.rules.length === 1 ? '' : 's') + ' · version ' + s.ver : ''}</div></div>`; }).join('')}</div>`;
    $('view').innerHTML = `<div class="ptop"><img src="${logo}" alt="NCONS logo"><b style="letter-spacing:.08em">NCONS</b><span style="color:var(--slate-text)">Crew for clients</span>
      <nav>${[['live', 'Live jobs'], ['history', 'History'], ['reports', 'Reports'], ['sites', 'Sites']].map(([k, l]) => `<button data-pt="${k}" class="${k === tab ? 'on' : ''}">${l}</button>`).join('')}</nav><div class="grow"></div>
      <select class="inp" id="pAs" aria-label="Client (demo)" style="width:auto;padding:6px 10px">${G().contracts.map(x => `<option value="${x.id}" ${x.id === c.id ? 'selected' : ''}>${esc(x.client)}</option>`).join('')}</select>
      <span class="av" style="background:rgba(255,255,255,.16)" title="${esc(u.n)}">${initials(u.n)}</span><a class="btn sec sm noprint" href="#/contracts/${c.id}"><i data-lucide="arrow-left"></i>Back to desk</a></div>
      <div class="bar4" style="height:3px"><i></i><i></i><i></i><i></i></div>
      <div class="pbody"><div class="sub">${esc(c.client)} · ${c.sites.length} sites · signed in as ${esc(u.n)} (demo)</div>${body}</div>`;
    $('view').onclick = e => {
      const t = e.target.closest('[data-pt]'); if (t) { api.replace('#/portal/' + c.id + '/' + t.dataset.pt); viewPortal(c.id + '/' + t.dataset.pt); return; }
      if (e.target.closest('#pPdf')) { window.print(); return; }
      if (e.target.closest('#pXls')) { csv('ncons-' + c.id + '-monthly-summary.csv', [['Measure', 'Value'], ['SLA met %', c.month.sla], ['First-time fix %', c.month.ftf], ['Average response', c.month.resp], ['Jobs completed', c.month.jobs]].concat(c.weeks.map((v, i) => ['SLA met ' + wkLabels(12)[i], v])).concat(closed.map(r => ['Closed #' + r.id, r.title + ' · ' + r.site]))); return; }
      const r = e.target.closest('[data-rep]'); if (r) { portalReport(closed.find(x => x.id === r.dataset.rep), logo); return; }
      const v = e.target.closest('[data-evd]'); if (v) { portalEvidence(closed.find(x => x.id === v.dataset.evd)); }
    };
    $('view').onchange = e => { if (e.target.id === 'pAs') { api.replace('#/portal/' + e.target.value + '/' + tab); viewPortal(e.target.value + '/' + tab); } };
    icons();
  }
  function portalReport(r, logo) {
    const rep = r.j ? r.j.report || {} : { sum: r.x.title + ' completed to the method of procedure.', dev: '—', tests: ['Link up', 'Client confirmed'], out: 'Resolved', cause: r.x.note || 'No follow-up.', sign: 'Site contact' };
    const p = person(r.j ? r.j.eng : r.x.pid);
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Work report · #${r.id}</div><div class="h1" style="color:#fff;font-size:24px">${esc(r.title)}</div><div class="sub" style="color:var(--slate-text)">${esc(r.site)} · closed ${fmtD(r.d)}</div></div>
      <div class="dbody"><div class="rep2"><div class="rh"><img src="${logo}" alt="NCONS logo"><b style="letter-spacing:.08em">NCONS</b><span style="color:var(--slate-text)">Work report</span></div><div class="bar4" style="height:3px"><i></i><i></i><i></i><i></i></div>
      <div class="rb"><dl class="rep" style="margin:0"><dt>Engineer</dt><dd>${p ? esc(short(p.name)) + ' · ' + tierOf(p) : '—'}</dd><dt>Summary</dt><dd>${esc(rep.sum)}</dd><dt>Devices</dt><dd>${esc(rep.dev)}</dd><dt>Tests</dt><dd>${(rep.tests || []).map(t => `<span class="badge ok" style="margin:0 4px 4px 0"><i data-lucide="check"></i>${esc(t)}</span>`).join('')}</dd><dt>Outcome</dt><dd><b>${esc(rep.out)}</b> · ${esc(rep.cause)}</dd><dt>Sign-off</dt><dd>${esc(rep.sign)}</dd></dl></div></div></div>
      <div class="dfoot"><div class="grow"></div><button class="btn sec" data-close>Close</button><button class="btn pri" id="rPrint"><i data-lucide="download"></i>Download PDF</button></div>`, dr => { dr.onclick = e => { if (e.target.closest('#rPrint')) toast('In production this downloads the branded PDF.'); }; });
  }
  function portalEvidence(r) {
    const g = r.j ? r.j.gates || {} : { acc: '✓', brief: '✓', ready: '✓', in: '✓', work: '✓', close: '✓' };
    const L = [['acc', 'Job accepted'], ['brief', 'Briefing call'], ['ready', 'Ready check · PPE and toolkit photo'], ['wh', 'Spare booked out by serial'], ['in', 'Arrival photo with GPS'], ['work', 'Before and after photos'], ['close', 'Report and site sign-off']];
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Evidence pack · #${r.id}</div><div class="h1" style="color:#fff;font-size:24px">${esc(r.title)}</div></div>
      <div class="dbody"><div class="tl">${L.filter(([k]) => g[k]).map(([k, l]) => `<div class="li2"><div class="ic g"><i data-lucide="check"></i></div><div class="grow"><b>${l}</b></div><span class="sub mono">${esc(String(g[k]).replace('✓', ''))}</span></div>`).join('')}</div>
      <div class="ev" style="margin-top:12px"><div class="ok"><i data-lucide="image"></i>Arrival</div><div class="ok"><i data-lucide="image"></i>Before</div><div class="ok"><i data-lucide="image"></i>After</div></div><div class="sub" style="margin-top:10px">Photos are taken only with site contact consent and kept for 90 days.</div></div>
      <div class="dfoot"><div class="grow"></div><button class="btn sec" data-close>Close</button></div>`);
  }

  /* ---------- shell hooks ---------- */
  function counts() {
    if (!G()) return {};
    return { quality: D() ? D().jobs.filter(j => j.st === 'review').length : 0, compliance: items().filter(x => x.eff[0] === 'bad').length, commercials: (G().inv || []).filter(i => i.st === 'ready').length };
  }
  function search() {
    if (!G()) return [];
    return G().contracts.map(c => ({ g: 'Contracts', ic: 'building-2', t: c.client + ' · ' + c.ref, h: c.sites.length + ' sites', go: () => go('#/contracts/' + c.id) }))
      .concat(G().users.map(u => ({ g: 'Users', ic: 'user-cog', t: u.n + ' · ' + u.role, h: u.st, go: () => { utab = 'users'; ufil = 'all'; go('#/users'); } })));
  }

  return { views: { quality: viewQuality, compliance: viewCompliance, contracts: viewContracts, commercials: viewCommercials, reports: viewReports, users: viewUsers, portal: viewPortal }, seed, counts, search };
};
