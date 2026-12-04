/* NCONS Crew · Phase 3 · Site directory (by SALCODE) and Knowledge base (documents, SOPs, training, receipts).
   Demo data only: every site code, address and person is fictional. Built from wireframes D10 and M02.
   The shell calls window.CrewSites(api) after the workforce module and gets { views, seed, counts, search, profileExtra }. */
window.CrewSites = function (api) {
  'use strict';
  const { $, esc, icons, toast, save, go, openDrawer, closeDrawer, refreshNav } = api;
  const S = () => api.state();
  const DAY = 864e5;
  const iso = (n = 0) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  const workday = n => { const d = new Date(Date.now() + n * DAY); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
  const fmtD = d => d ? new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '—';
  const fmtDT = d => d ? new Date(d).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
  const daysTo = d => Math.round((new Date(d.slice(0, 10) + 'T12:00:00') - Date.now()) / DAY);
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const avc = n => 'c' + (1 + [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 6);
  const CLUSTERS = [['10', 'Hamburg'], ['11', 'Berlin'], ['12', 'Cologne'], ['13', 'Frankfurt'], ['14', 'Munich'], ['CH02', 'Nuremberg']];
  const CL = Object.fromEntries(CLUSTERS);
  const cc = c => /^\d/.test(c) ? 'C' + c : c;
  const clLabel = c => c ? cc(c) + ' ' + (CL[c] || '') : '—';
  const sel = (name, opts, val, attrs = '') => `<select class="inp" name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const people = () => S().people || [];
  const person = id => people().find(p => p.id === id);
  const active = () => people().filter(p => p.stage === 'active');
  const RULE_KINDS = [['escort', 'user-round-check', 'Escort'], ['material', 'cable', 'Materials'], ['photo', 'camera-off', 'Photos'], ['ppe', 'hard-hat', 'PPE'], ['other', 'info', 'Other']];
  const RK = Object.fromEntries(RULE_KINDS.map(([k, ic, l]) => [k, { ic, l }]));
  const KINDS = [['sop', 'SOP', 'list-checks'], ['training', 'Training', 'graduation-cap'], ['sitepack', 'Site pack', 'map-pin'], ['briefing', 'Change briefing', 'megaphone'], ['template', 'Template', 'file-text'], ['policy', 'Policy', 'shield-check']];
  const KIND = Object.fromEntries(KINDS.map(([k, l, ic]) => [k, { l, ic }]));

  /* ---------- seed ---------- */
  function seed() {
    const id = n => (people().find(p => p.name === n) || {}).id;
    const L = id('Lena Hoffmann'), F = id('Felix Schneider'), M = id('Marta Wiśniewska'), So = id('Sophie Wagner'), T = id('Tobias Becker'),
      K = id('Katharina Braun'), Lu = id('Lukas Wolf'), D = id('David Okafor'), A = id('Aylin Kaya');
    const clr = (...xs) => Object.fromEntries(xs.filter(x => x[0]).map(([p, ind, ver]) => [p, { ind, ver }]));
    const sites = [
      { code: 'DEMO-KOE-014', name: 'Office campus', type: 'Office', addr: 'Musterstraße 12, 50667 Köln', city: 'Cologne', cluster: '12', wh: 'Köln', whKm: 9, ver: 7, updated: iso(-2),
        rules: [{ k: 'escort', t: 'No access without escort' }, { k: 'material', t: 'Corning cabling only (from 1 Dec)' }, { k: 'photo', t: 'Photos only with site contact consent' }],
        access: { badge: 'Badge from reception', notice: '24 h notice', id: 'Photo ID required', hours: '07:00–19:00' },
        hs: { ppe: ['Safety boots', 'Hi-vis'], hazards: 'Raised floor in B1', induction: '12 min video and quiz' },
        rooms: [{ n: 'B1-COM', f: 'Basement', racks: 'A1–A6' }, { n: '3F-IDF', f: '3rd floor', racks: 'R1–R2' }],
        contacts: [{ r: 'Site contact', n: 'M. Braun', ph: '+49 221 000 0101' }, { r: 'Security desk', n: '24 h', ph: '+49 221 000 0100' }],
        cleared: clr([L, true, 6], [F, true, 7], [M, true, 6], [So, true, 7]),
        visits: [{ id: 'v1', job: '#48213', title: 'Link down', when: iso(0) + 'T08:30', eng: L, brief: { st: 'done', when: iso(0) + 'T07:05' } }, { id: 'v2', job: '#48260', title: 'Corning re-patch', when: workday(4) + 'T09:00', eng: F, brief: { st: 'booked', when: workday(2) + 'T15:00' } }] },
      { code: 'DEMO-KOE-022', name: 'Branch office', type: 'Office', addr: 'Beispielweg 4, 50823 Köln', city: 'Cologne', cluster: '12', wh: 'Köln', whKm: 6, ver: 2, updated: iso(-60),
        rules: [], access: { badge: 'Key safe at entrance', notice: 'Same day', id: 'NCONS ID card', hours: '08:00–18:00' },
        hs: { ppe: ['Safety boots'], hazards: 'None noted', induction: 'Not required' }, rooms: [{ n: 'EG-COM', f: 'Ground floor', racks: 'A1' }],
        contacts: [{ r: 'Site contact', n: 'J. Albers', ph: '+49 221 000 0202' }], cleared: clr([L, true, 2], [F, true, 2], [M, true, 2], [A, true, 1]),
        visits: [{ id: 'v3', job: '#48220', title: 'Switch swap', when: iso(0) + 'T10:00', eng: L, brief: { st: 'done', when: iso(-1) + 'T16:00' } }] },
      { code: 'DEMO-BON-007', name: 'Regional office', type: 'Office', addr: 'Probeallee 8, 53111 Bonn', city: 'Bonn', cluster: '12', wh: 'Köln', whKm: 31, ver: 3, updated: iso(-20),
        rules: [{ k: 'ppe', t: 'Hard hat on level 0 while building work runs' }], access: { badge: 'Visitor pass from reception', notice: '48 h notice', id: 'Photo ID required', hours: '07:30–17:00' },
        hs: { ppe: ['Safety boots', 'Hi-vis', 'Hard hat'], hazards: 'Building work on level 0', induction: '8 min video' }, rooms: [{ n: 'UG-SR1', f: 'Lower ground', racks: 'S1–S4' }],
        contacts: [{ r: 'Site contact', n: 'P. Schmitz', ph: '+49 228 000 0301' }], cleared: clr([F, true, 3], [M, true, 3]),
        visits: [{ id: 'v4', job: '#48271', title: 'Preventive maintenance', when: workday(2) + 'T09:00', eng: F, brief: { st: 'none' } }] },
      { code: 'DEMO-HAM-021', name: 'Logistics hub', type: 'Warehouse', addr: 'Testkai 21, 20457 Hamburg', city: 'Hamburg', cluster: '10', wh: 'Hamburg', whKm: 12, ver: 4, updated: iso(-35),
        rules: [{ k: 'ppe', t: 'S3 boots and hi-vis everywhere on site' }, { k: 'other', t: 'Forklift zones: walk on marked paths only' }], access: { badge: 'Gate 3 with job number', notice: '24 h notice', id: 'Photo ID required', hours: '24/7' },
        hs: { ppe: ['S3 boots', 'Hi-vis', 'Gloves'], hazards: 'Forklift traffic', induction: '15 min video and quiz' }, rooms: [{ n: 'HALL2-MDF', f: 'Hall 2 mezzanine', racks: 'M1–M3' }],
        contacts: [{ r: 'Site contact', n: 'K. Petersen', ph: '+49 40 000 0401' }], cleared: clr([T, true, 4], [L, true, 3]),
        visits: [{ id: 'v5', job: '#48207', title: 'Access point offline', when: iso(-1) + 'T13:00', eng: T, brief: { st: 'done', when: iso(-2) + 'T16:30' } }] },
      { code: 'DEMO-MUC-003', name: 'Data centre', type: 'Data centre', addr: 'Musterring 3, 80331 München', city: 'Munich', cluster: '14', wh: 'München', whKm: 15, ver: 3, updated: iso(-14),
        rules: [{ k: 'escort', t: 'Escort inside the data hall at all times' }, { k: 'photo', t: 'No photos in the data hall' }, { k: 'other', t: 'ESD wrist strap at every rack' }], access: { badge: 'Biometric enrolment on first visit', notice: '72 h notice', id: 'Passport or ID card', hours: '24/7' },
        hs: { ppe: ['Safety boots', 'ESD strap'], hazards: 'Hot aisle, raised floor', induction: '20 min video and quiz' }, rooms: [{ n: 'DH1', f: 'Data hall 1', racks: 'Rows A–F' }, { n: 'MMR-1', f: 'Meet-me room', racks: 'MMR racks 1–4' }],
        contacts: [{ r: 'Site contact', n: 'S. Huber', ph: '+49 89 000 0501' }, { r: 'Control room', n: '24 h', ph: '+49 89 000 0500' }], cleared: clr([Lu, true, 3], [T, false, 0]),
        visits: [{ id: 'v6', job: '#48199', title: 'Patching request', when: workday(1) + 'T08:00', eng: T, brief: { st: 'none' } }] },
      { code: 'DEMO-FRA-002', name: 'Data centre', type: 'Data centre', addr: 'Beispielstraße 2, 60311 Frankfurt am Main', city: 'Frankfurt am Main', cluster: '13', wh: 'Frankfurt', whKm: 11, ver: 5, updated: iso(-9),
        rules: [{ k: 'escort', t: 'Escort for the first three visits' }, { k: 'material', t: 'Only labelled patch leads from the NCONS kit' }], access: { badge: 'Badge after site induction', notice: '48 h notice', id: 'Passport or ID card', hours: '24/7' },
        hs: { ppe: ['Safety boots', 'ESD strap'], hazards: 'Raised floor, FM-200 fire suppression', induction: '12 min video and quiz' }, rooms: [{ n: 'DH2', f: 'Data hall 2', racks: 'Rows C–H' }],
        contacts: [{ r: 'Site contact', n: 'A. Roth', ph: '+49 69 000 0601' }], cleared: clr([K, true, 5]),
        visits: [{ id: 'v7', job: '#48244', title: 'Server rack install', when: workday(6) + 'T09:00', eng: K, brief: { st: 'none' } }] },
      { code: 'DEMO-BER-011', name: 'Retail head office', type: 'Office', addr: 'Probestraße 11, 10115 Berlin', city: 'Berlin', cluster: '11', wh: 'Berlin', whKm: 8, ver: 1, updated: iso(-90),
        rules: [], access: { badge: 'Reception sign-in', notice: 'Same day', id: 'NCONS ID card', hours: '07:00–20:00' },
        hs: { ppe: ['Safety boots'], hazards: 'None noted', induction: 'Not required' }, rooms: [{ n: '2F-COM', f: '2nd floor', racks: 'A1–A3' }],
        contacts: [{ r: 'Site contact', n: 'L. Becker', ph: '+49 30 000 0701' }], cleared: clr([So, true, 1]), visits: [] },
      { code: 'DEMO-NUE-005', name: 'Manufacturing plant', type: 'Plant', addr: 'Werkstraße 5, 90402 Nürnberg', city: 'Nuremberg', cluster: 'CH02', wh: 'Nürnberg', whKm: 18, ver: 2, updated: iso(-40),
        rules: [{ k: 'ppe', t: 'S3 boots, hearing protection and safety glasses in production' }, { k: 'escort', t: 'Escort in production areas' }], access: { badge: 'Gate 1 with job number', notice: '48 h notice', id: 'Photo ID required', hours: '06:00–22:00' },
        hs: { ppe: ['S3 boots', 'Hearing protection', 'Safety glasses'], hazards: 'Moving machinery, noise', induction: '15 min video and quiz' }, rooms: [{ n: 'P1-IDF', f: 'Production hall 1', racks: 'W1' }],
        contacts: [{ r: 'Site contact', n: 'R. Weiß', ph: '+49 911 000 0801' }], cleared: clr([D, false, 0]),
        visits: [{ id: 'v8', job: '#48252', title: 'Hardware swap', when: workday(5) + 'T07:00', eng: D, brief: { st: 'booked', when: workday(3) + 'T14:00' } }] }
    ];
    const allActive = active().map(p => p.id);
    const rec = (ids, f) => Object.fromEntries(ids.filter(Boolean).map((p, i) => [p, f(i)]));
    const docs = [
      { id: 'd1', kind: 'sop', title: 'Switch replacement MOP (Cisco C9300)', ver: 3, updated: iso(-30), mins: 6, aud: 'all', tags: ['Cisco R&S'],
        body: ['Call the NOC from the rack before touching anything.', 'Photo of the rack and port labels before work (with consent).', 'Swap the switch, keep every port label in place.', 'Scan the new serial; NOC pushes the configuration.', 'Confirm uplinks, ping and NOC sees the device; photo after.'] },
      { id: 'd2', kind: 'sop', title: 'Fibre patching and testing', ver: 2, updated: iso(-75), mins: 5, aud: 'all', tags: ['Fibre'], body: ['Inspect and clean every connector before mating.', 'Use the lead type the site rules require.', 'Light-level test both ends and record the values.', 'Label both ends to the site standard.'] },
      { id: 'd3', kind: 'sop', title: 'Escalation and conduct on site', ver: 4, updated: iso(-2), mins: 4, aud: 'all', body: ['Raise Get support in the app as soon as you are blocked.', 'Safety first: call 112 for injury or danger, then raise it in the app.', 'No WhatsApp or personal email for anything about the site.', 'Stay professional with site staff; the site contact signs off your work.'] },
      { id: 'd4', kind: 'sop', title: 'Spares check-out and return', ver: 1, updated: iso(-40), mins: 3, aud: 'all', body: ['Check in at the cluster warehouse in the app.', 'Book the spare out by serial number.', 'Return unused spares within 3 working days.', 'Return faulty parts with the RMA label.'] },
      { id: 'd5', kind: 'training', title: 'NCONS induction course', ver: 2, updated: iso(-120), mins: 45, quiz: true, aud: 'all', body: ['Who we are and how jobs work', 'The 7 job gates from offer to close-out', 'Evidence photos and consent', 'Work report standard', 'Quiz: 10 questions, pass mark 80%'] },
      { id: 'd6', kind: 'training', title: 'Annual safety instruction 2026', ver: 1, updated: iso(-200), mins: 30, quiz: true, aud: 'all', body: ['Electrical safety near live equipment', 'Raised floors and lifting', 'Fire and evacuation', 'Reporting incidents and near misses'] },
      { id: 'd7', kind: 'training', title: 'Data protection and approved tools', ver: 1, updated: iso(-50), mins: 15, quiz: true, aud: 'all', body: ['What counts as client data', 'Approved tools only: Crew app and NCONS email', 'Never: WhatsApp, personal email, personal cloud', 'What to do if data is exposed'] },
      { id: 'd8', kind: 'training', title: 'Working at height', ver: 1, updated: iso(-300), mins: 120, aud: 'cluster:12', body: ['Ladder and podium checks', 'Three points of contact', 'When to stop and escalate'] },
      { id: 'd9', kind: 'sitepack', title: 'Site induction · DEMO-KOE-014', ver: 7, updated: iso(-2), mins: 12, quiz: true, aud: 'site:DEMO-KOE-014', site: 'DEMO-KOE-014', body: ['Escort from reception, always', 'Corning cabling only from 1 Dec', 'Route to B1-COM and 3F-IDF', 'Photo consent from M. Braun'] },
      { id: 'd10', kind: 'sitepack', title: 'Site induction · DEMO-FRA-002', ver: 5, updated: iso(-9), mins: 12, quiz: true, aud: 'site:DEMO-FRA-002', site: 'DEMO-FRA-002', body: ['Badge after induction', 'Escort for the first three visits', 'Labelled patch leads only', 'FM-200 fire suppression: what the alarm means'] },
      { id: 'd11', kind: 'sitepack', title: 'Site induction · DEMO-MUC-003', ver: 3, updated: iso(-14), mins: 20, quiz: true, aud: 'site:DEMO-MUC-003', site: 'DEMO-MUC-003', body: ['Biometric enrolment', 'Escort in the data hall', 'No photos in the data hall', 'ESD strap at every rack'] },
      { id: 'd12', kind: 'briefing', title: 'New escalation process', ver: 1, updated: iso(-2), mins: 2, aud: 'all', body: ['Escalations now go to the dispatcher first, then the PM after 5 minutes.', 'Client-caused delays pause the SLA with evidence.'] },
      { id: 'd13', kind: 'template', title: 'Work report template', ver: 2, updated: iso(-25), mins: 3, aud: 'all', body: ['Found: what was wrong', 'Done: what you changed, with serials', 'Tests: link, ping, NOC sees device', 'Photos: before and after with consent', 'Declarations: approved tools only'] },
      { id: 'd14', kind: 'template', title: 'Contract templates · 7 employment types', ver: 1, updated: iso(-45), mins: 0, aud: 'desk', body: ['Permanent', 'Part-time', 'Fixed-term', 'Retainer', 'Freelance service agreement', 'Partner framework agreement', 'Ad-hoc framework agreement'] },
      { id: 'd15', kind: 'policy', title: 'PPE and dress code', ver: 2, updated: iso(-100), mins: 4, aud: 'all', body: ['NCONS shirt and ID badge on every visit', 'Safety boots as a minimum; site rules may add more', 'PPE photo at check-in'] }
    ];
    // receipts: who has completed which version
    const r = {};
    docs.forEach(d => { r[d.id] = {}; });
    const done = (doc, ids, ver) => ids.filter(Boolean).forEach(p => { r[doc][p] = { ver: ver ?? docs.find(x => x.id === doc).ver, d: iso(-((p.length * 7) % 40) - 1) }; });
    ['d1', 'd2', 'd4', 'd5', 'd6', 'd7', 'd13', 'd15'].forEach(d => done(d, allActive));
    done('d3', allActive.filter(p => ![T, A].includes(p)));
    done('d3', [T, A], 3);
    done('d12', allActive.filter(p => p !== L && p !== T));
    done('d8', [F, M]);
    done('d9', [F, So]); done('d9', [L, M], 6);
    done('d10', [K]); done('d11', [Lu]);
    // the induction of a fresh engineer is still open
    delete r.d6[D];
    return { sites, docs, receipts: r };
  }

  const K = () => S().kb;
  const sites = () => S().sites;
  const site = code => sites().find(s => s.code === code);

  /* ---------- clearance and audience ---------- */
  const clearSt = (s, pid) => { const c = s.cleared[pid]; if (!c) return null; if (!c.ind) return ['bad', 'Induction due']; if (c.ver !== s.ver) return ['warn', 'Re-acknowledge v' + s.ver]; return ['ok', 'Cleared']; };
  const audience = d => {
    if (d.aud === 'desk') return [];
    if (d.aud === 'all') return active();
    if (d.aud.startsWith('cluster:')) return active().filter(p => p.cluster === d.aud.slice(8));
    if (d.aud.startsWith('site:')) { const s = site(d.aud.slice(5)); return s ? active().filter(p => s.cleared[p.id]) : []; }
    return [];
  };
  const audLabel = d => d.aud === 'all' ? 'All engineers' : d.aud === 'desk' ? 'Desk staff only' : d.aud.startsWith('cluster:') ? clLabel(d.aud.slice(8)) + ' engineers' : 'Engineers cleared for ' + d.aud.slice(5);
  const receipt = (d, pid) => K().receipts[d.id]?.[pid];
  const isDone = (d, pid) => { const x = receipt(d, pid); return x && x.ver === d.ver; };
  const docStats = d => { const a = audience(d); const ok = a.filter(p => isDone(d, p.id)).length; return { total: a.length, ok, due: a.filter(p => !isDone(d, p.id)) }; };
  const briefingGap = v => v.brief.st === 'none' && daysTo(v.when) >= 0 && daysTo(v.when) <= 3;

  /* ---------- CSS ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .salc{font-family:var(--mono);font-weight:500;letter-spacing:.02em}
  @media (max-width:560px){.li2{flex-wrap:wrap}.li2>.grow{min-width:calc(100% - 60px)}.sitehd>.ic{display:none}.sitehd .grow{min-width:100%!important}}
  .rules{background:var(--red-bg);color:var(--red-ink);border-radius:var(--r-md);padding:12px 14px;display:flex;gap:10px;align-items:flex-start}
  .rules svg{width:18px;height:18px;flex:none;margin-top:2px}
  .rules ul{margin:4px 0 0;padding-left:18px}
  .floor{border-radius:var(--r-md);overflow:hidden;background:var(--surface-2);border:1px solid var(--line)}
  [data-theme="dark"] .floor svg{filter:invert(.88) hue-rotate(180deg) saturate(.8)}
  .kv{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;font-size:13.5px}.kv dt{color:var(--ink-3)}.kv dd{margin:0}
  .doccard{display:flex;flex-direction:column;gap:8px;text-align:left;cursor:pointer;font:inherit;color:inherit;width:100%}
  .doccard:hover{box-shadow:var(--sh-2)}
  .grid-docs{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:12px}
  .steps{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px}
  `;
  document.head.appendChild(css);

  /* ================= SITE DIRECTORY ================= */
  const sf = { q: '', cluster: '', rule: '' };
  function viewSites(arg) {
    if (arg) return viewSite(decodeURIComponent(arg));
    const all = sites();
    const f = s => (!sf.q || (s.code + ' ' + s.name + ' ' + s.city).toLowerCase().includes(sf.q.toLowerCase())) && (!sf.cluster || s.cluster === sf.cluster) && (!sf.rule || s.rules.some(r => r.k === sf.rule));
    const list = all.filter(f);
    const gaps = all.flatMap(s => s.visits.filter(briefingGap).map(v => ({ s, v })));
    const reack = all.reduce((a, s) => a + Object.keys(s.cleared).filter(p => person(p)?.stage === 'active' && clearSt(s, p)?.[0] === 'warn').length, 0);
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Service delivery</div><h1 class="h1">Site directory</h1></div><button class="btn pri" data-a="add"><i data-lucide="plus"></i>Add site</button></div>
    ${gaps.map(({ s, v }) => `<div class="alert bad"><i data-lucide="phone-call"></i><div class="grow"><b>Briefing call not booked</b> · <span class="salc">${esc(s.code)}</span> · ${esc(v.title)} ${daysTo(v.when) === 0 ? 'today' : 'in ' + daysTo(v.when) + ' day' + (daysTo(v.when) === 1 ? '' : 's')} · ${esc(person(v.eng)?.name || 'unassigned')}. Every visit needs a service desk briefing first.</div><button class="btn sec sm" data-book="${esc(s.code)}|${v.id}">Book</button></div>`).join('')}
    <div class="kpis">
      <div class="kpi"><small>Sites</small><b>${all.length}</b></div>
      <div class="kpi"><small>With escort rules</small><b>${all.filter(s => s.rules.some(r => r.k === 'escort')).length}</b></div>
      <div class="kpi"><small>Visits next 7 days</small><b>${all.reduce((a, s) => a + s.visits.filter(v => daysTo(v.when) >= 0 && daysTo(v.when) <= 7).length, 0)}</b></div>
      <div class="kpi"><small>Briefings missing</small><b style="color:${gaps.length ? 'var(--red-ink)' : 'inherit'}">${gaps.length}</b></div>
      <div class="kpi"><small>Need re-acknowledge</small><b>${reack}</b></div>
    </div>
    <div class="toolbar">
      <input class="inp" type="search" placeholder="Search SALCODE, name or city" value="${esc(sf.q)}" data-f="q" aria-label="Search sites" style="min-width:230px">
      ${sel('cluster', [['', 'All clusters'], ...CLUSTERS.map(([c, h]) => [c, cc(c) + ' ' + h])], sf.cluster, 'data-f="cluster" aria-label="Cluster"')}
      ${sel('rule', [['', 'Any site rules'], ...RULE_KINDS.map(([k, , l]) => [k, l + ' rules'])], sf.rule, 'data-f="rule" aria-label="Rule type"')}
    </div>
    <div class="card" style="padding:6px 14px;overflow-x:auto">${list.length ? `<table class="tbl"><thead><tr><th>SALCODE</th><th>Site</th><th>Cluster</th><th>Site rules</th><th class="num">Cleared</th><th>Next visit</th><th>Briefing</th></tr></thead><tbody>
      ${list.map(s => { const nv = s.visits.filter(v => daysTo(v.when) >= 0).sort((a, b) => a.when.localeCompare(b.when))[0]; const cl = Object.keys(s.cleared).filter(p => person(p)?.stage === 'active' && clearSt(s, p)[0] === 'ok').length;
        return `<tr class="click" data-site="${esc(s.code)}"><td><b class="salc">${esc(s.code)}</b></td><td>${esc(s.name)}<div class="sub">${esc(s.city)} · ${esc(s.type)}</div></td><td>${clLabel(s.cluster)}</td><td><div class="mini">${s.rules.length ? s.rules.map(r => `<span class="badge ${r.k === 'escort' || r.k === 'photo' ? 'bad' : r.k === 'material' ? 'warn' : 'neu'}" title="${esc(r.t)}"><i data-lucide="${RK[r.k].ic}"></i>${RK[r.k].l}</span>`).join('') : '<span class="sub">None</span>'}</div></td><td class="num">${cl}</td><td>${nv ? fmtD(nv.when) + '<div class="sub">' + esc(nv.title) + '</div>' : '<span class="sub">—</span>'}</td><td>${nv ? (nv.brief.st === 'none' ? `<span class="badge ${briefingGap(nv) ? 'bad' : 'warn'}">Not booked</span>` : nv.brief.st === 'booked' ? `<span class="badge info">${fmtDT(nv.brief.when)}</span>` : '<span class="badge ok">Done</span>') : ''}</td></tr>`; }).join('')}
    </tbody></table>` : '<div class="empty"><b>No sites match</b></div>'}</div>
    <div class="sub">Site codes, addresses and contacts in the demo are fictional. Real client SALCODEs stay in the production system only.</div>`;
    const v = $('view');
    v.oninput = e => { const t = e.target.closest('[data-f]'); if (!t) return; sf[t.dataset.f] = t.value; if (t.dataset.f === 'q') { clearTimeout(v._t); v._t = setTimeout(() => { viewSites(); const i = v.querySelector('[data-f=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); } else viewSites(); };
    v.onclick = e => {
      const b = e.target.closest('[data-book]'); if (b) { e.stopPropagation(); const [c, id] = b.dataset.book.split('|'); openBrief(site(c), site(c).visits.find(x => x.id === id)); return; }
      const r = e.target.closest('[data-site]'); if (r) { go('#/sites/' + encodeURIComponent(r.dataset.site)); return; }
      if (e.target.closest('[data-a=add]')) openSiteEdit(null);
    };
    icons();
  }

  function floorSVG(s) {
    const rooms = s.rooms.slice(0, 3);
    const box = (x, y, w, h, l, hi) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${hi ? '#EEF0FA' : '#fff'}" stroke="${hi ? '#5E68AA' : '#D3D8E8'}" stroke-width="${hi ? 2 : 1}"/><text x="${x + 10}" y="${y + 20}" font-size="11" fill="${hi ? '#3C4485' : '#6B7189'}" font-family="Geist Mono, monospace" font-weight="${hi ? 600 : 400}">${esc(l)}</text>`;
    let g = box(14, 14, 150, 172, 'RECEPTION') + box(176, 14, 200, 76, 'OFFICE');
    rooms.forEach((r, i) => { g += box(176 + i * 104, 102, 96, 84, r.n, true) + `<rect x="${196 + i * 104}" y="${138}" width="16" height="30" rx="2" fill="#5E68AA"/>`; });
    g += box(388, 14, 98, 76, 'STAIRS');
    const tx = 196 + 8;
    return `<svg viewBox="0 0 500 200" style="width:100%;height:auto" role="img" aria-label="Floor plan of ${esc(s.code)} with comms rooms ${esc(s.rooms.map(r => r.n).join(', '))}"><rect width="500" height="200" fill="#F3F4FA"/>${g}<path d="M70 170 C 120 150, 150 130, ${tx} 150" stroke="#5E68AA" stroke-width="3" fill="none" stroke-dasharray="2 7" stroke-linecap="round"/><circle cx="70" cy="170" r="7" fill="#2F3A56"/><text x="84" y="174" font-size="11" fill="#2F3A56" font-family="Bai Jamjuree, sans-serif" font-weight="600">Entrance</text></svg>`;
  }

  function viewSite(code) {
    const s = site(code);
    if (!s) { $('view').innerHTML = `<div class="card empty"><b>Site not found</b><div class="sub"><a href="#/sites">Back to the Site directory</a></div></div>`; return; }
    const clearedIds = Object.keys(s.cleared).filter(p => person(p) && person(p).stage === 'active');
    const pack = K().docs.find(d => d.site === s.code);
    $('view').innerHTML = `
    <div class="row"><a class="btn ter sm" href="#/sites"><i data-lucide="arrow-left"></i>Site directory</a></div>
    <div class="card row sitehd" style="gap:16px;flex-wrap:wrap"><div class="ic b" style="width:52px;height:52px;border-radius:16px"><i data-lucide="building-2"></i></div>
      <div class="grow" style="min-width:200px"><div class="h1 salc" style="font-size:24px;white-space:nowrap">${esc(s.code)}</div><div class="sub">${esc(s.name)} · ${esc(s.city)} · ${esc(s.addr)} · ${clLabel(s.cluster)} · warehouse ${esc(s.wh)} ${s.whKm} km</div></div>
      <span class="badge neu">v${s.ver} · updated ${fmtD(s.updated)}</span><button class="btn sec sm" data-a="edit"><i data-lucide="pencil"></i>Edit site and rules</button></div>
    ${s.rules.length ? `<div class="rules" role="note"><i data-lucide="octagon-alert"></i><div><b>Site rules</b> · shown in the job pack and at check-in<ul>${s.rules.map(r => `<li>${esc(r.t)}</li>`).join('')}</ul></div></div>` : ''}
    <div class="grid2">
      <section class="card" style="display:flex;flex-direction:column;gap:10px"><div class="row between"><h2 class="h3">Site map and comms rooms</h2><span class="sub">Route from entrance</span></div>
        <div class="floor">${floorSVG(s)}</div>
        <table class="tbl"><thead><tr><th>Room</th><th>Where</th><th>Racks</th></tr></thead><tbody>${s.rooms.map(r => `<tr><td><b class="salc">${esc(r.n)}</b></td><td>${esc(r.f)}</td><td>${esc(r.racks)}</td></tr>`).join('')}</tbody></table></section>
      <div style="display:flex;flex-direction:column;gap:18px">
        <section class="card"><h2 class="h3" style="margin-bottom:10px">Access</h2><dl class="kv"><dt>Entry</dt><dd>${esc(s.access.badge)}</dd><dt>Notice</dt><dd>${esc(s.access.notice)}</dd><dt>ID</dt><dd>${esc(s.access.id)}</dd><dt>Hours</dt><dd>${esc(s.access.hours)}</dd></dl></section>
        <section class="card"><h2 class="h3" style="margin-bottom:10px">Health and safety</h2><dl class="kv"><dt>PPE</dt><dd>${s.hs.ppe.map(esc).join(', ')}</dd><dt>Hazards</dt><dd>${esc(s.hs.hazards)}</dd><dt>Induction</dt><dd>${esc(s.hs.induction)}${pack ? ` · <a href="#/knowledge/${pack.id}">open</a>` : ''}</dd></dl></section>
        <section class="card"><h2 class="h3" style="margin-bottom:6px">Contacts</h2>${s.contacts.map(c => `<div class="li2"><div class="grow"><b>${esc(c.n)}</b><div class="sub">${esc(c.r)}</div></div><span class="mono sub">${esc(c.ph)}</span></div>`).join('')}</section>
      </div>
    </div>
    <div class="grid2">
      <section class="card" style="padding:8px 16px"><div class="row between" style="padding:8px 0 2px"><h2 class="h3">Cleared engineers</h2><button class="btn sec sm" data-a="clear"><i data-lucide="user-plus"></i>Add engineer</button></div>
        <div class="sub" style="padding-bottom:4px">Only cleared engineers (induction done and v${s.ver} acknowledged) can be dispatched here.</div>
        ${clearedIds.length ? clearedIds.map(pid => { const p = person(pid); const [b, l] = clearSt(s, pid); return `<div class="li2"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><a href="#/engineers/${p.id}"><b>${esc(p.name)}</b></a><div class="sub">${clLabel(p.cluster)}</div></div><span class="badge ${b}">${l}</span>${b !== 'ok' ? `<button class="btn sec sm" data-fix="${pid}">${b === 'bad' ? 'Mark induction done' : 'Mark acknowledged'}</button>` : ''}<button class="btn ter sm" data-rm="${pid}" aria-label="Remove ${esc(p.name)}"><i data-lucide="x"></i></button></div>`; }).join('') : '<div class="sub" style="padding:8px 0">Nobody cleared yet.</div>'}</section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Visits and briefing calls</h2>
        <div class="sub" style="padding-bottom:4px">The service desk briefs the engineer a few days before every visit (short-form on the day for P1).</div>
        ${s.visits.length ? s.visits.slice().sort((a, b) => a.when.localeCompare(b.when)).map(v => { const p = person(v.eng); const past = daysTo(v.when) < 0; return `<div class="li2"><div class="ic ${v.brief.st === 'done' ? 'g' : v.brief.st === 'booked' ? 'b' : briefingGap(v) ? 'r' : 'a'}" style="width:34px;height:34px"><i data-lucide="${v.brief.st === 'done' ? 'check' : 'phone-call'}"></i></div><div class="grow"><b>${esc(v.title)}</b> <span class="mono sub">${esc(v.job)}</span><div class="sub">${fmtDT(v.when)} · ${esc(p?.name || 'unassigned')} · briefing ${v.brief.st === 'none' ? 'not booked' : v.brief.st === 'booked' ? fmtDT(v.brief.when) : 'done'}</div></div>${!past && v.brief.st === 'none' ? `<button class="btn pri sm" data-brief="${v.id}">Book</button>` : !past && v.brief.st === 'booked' ? `<button class="btn sec sm" data-bdone="${v.id}">Mark held</button>` : ''}</div>`; }).join('') : '<div class="sub" style="padding:8px 0">No visits planned. Scheduling arrives in phase 4.</div>'}</section>
    </div>`;
    const v = $('view');
    v.oninput = null;
    v.onclick = e => {
      const a = e.target.closest('[data-a]'), fx = e.target.closest('[data-fix]'), rm = e.target.closest('[data-rm]'), br = e.target.closest('[data-brief]'), bd = e.target.closest('[data-bdone]');
      if (fx) { const c = s.cleared[fx.dataset.fix]; if (!c.ind) c.ind = true; c.ver = s.ver; if (pack) { K().receipts[pack.id][fx.dataset.fix] = { ver: pack.ver, d: iso(0) }; } save(); viewSite(code); refreshNav(); toast(person(fx.dataset.fix).name + ' is cleared for ' + s.code + '.'); return; }
      if (rm) { const pid = rm.dataset.rm, old = s.cleared[pid]; delete s.cleared[pid]; save(); viewSite(code); toast(person(pid).name + ' removed from ' + s.code + '.', () => { s.cleared[pid] = old; save(); viewSite(code); }); return; }
      if (br) { openBrief(s, s.visits.find(x => x.id === br.dataset.brief)); return; }
      if (bd) { const x = s.visits.find(y => y.id === bd.dataset.bdone); x.brief.st = 'done'; save(); viewSite(code); refreshNav(); toast('Briefing call recorded as held.'); return; }
      if (!a) return;
      if (a.dataset.a === 'edit') openSiteEdit(s);
      if (a.dataset.a === 'clear') openAddClear(s);
    };
    icons();
  }

  function openBrief(s, v) {
    const p = person(v.eng);
    const def = (() => { const d = new Date(v.when); d.setDate(d.getDate() - 2); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() - 1); if (d < new Date()) return iso(0) + 'T16:00'; return d.toISOString().slice(0, 10) + 'T15:00'; })();
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)"><span class="salc">${esc(s.code)}</span> · ${esc(v.job)}</div><div class="h1" style="color:#fff;font-size:24px">Book briefing call</div><div class="sub">${esc(v.title)} · visit ${fmtDT(v.when)} · ${esc(p?.name || 'unassigned')}</div></div>
      <div class="dbody"><label class="field"><span>Call date and time</span><input class="inp" type="datetime-local" id="bW" value="${def}"></label>
      <div class="sl">The call covers</div>
      <div class="card" style="padding:10px 14px"><ol class="steps"><li>Scope and method of procedure</li><li>Site rules: ${s.rules.length ? s.rules.map(r => esc(r.t)).join('; ') : 'none'}</li><li>Access: ${esc(s.access.badge)}, ${esc(s.access.notice)}</li><li>Spares to collect from warehouse ${esc(s.wh)}</li><li>PPE: ${s.hs.ppe.map(esc).join(', ')}</li><li>Who to call when blocked</li></ol></div>
      <div class="alert info"><i data-lucide="info"></i><div>In production this sends a Teams invite to the engineer and the service desk. In the demo it records the booking.</div></div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="bGo"><i data-lucide="calendar-check"></i>Book call</button></div>`, d => {
      d.querySelector('#bGo').onclick = () => { v.brief = { st: 'booked', when: d.querySelector('#bW').value }; save(); closeDrawer(); refreshNav(); api.rerender(); toast('Briefing call booked for ' + fmtDT(v.brief.when) + '.'); };
    });
  }

  function openAddClear(s) {
    const opts = active().filter(p => !s.cleared[p.id]).sort((a, b) => (b.cluster === s.cluster) - (a.cluster === s.cluster) || a.name.localeCompare(b.name));
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl salc" style="color:var(--slate-text)">${esc(s.code)}</div><div class="h1" style="color:#fff;font-size:24px">Add engineer to site</div><div class="sub">They get the site induction to complete before the first dispatch here.</div></div>
      <div class="dbody">${opts.length ? opts.map(p => `<div class="crow"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><b>${esc(p.name)}</b><div class="sub">${clLabel(p.cluster)}${p.cluster === s.cluster ? ' · same cluster' : ''}</div></div><button class="btn sec sm" data-add="${p.id}">Add</button></div>`).join('') : '<div class="empty"><b>Every active engineer is already on this site</b></div>'}</div>`, d => {
      d.onclick = e => { const b = e.target.closest('[data-add]'); if (!b) return; s.cleared[b.dataset.add] = { ind: false, ver: 0 }; save(); closeDrawer(); api.rerender(); toast(person(b.dataset.add).name + ' added. Site induction assigned in Training.'); };
    });
  }

  function openSiteEdit(s) {
    const isNew = !s;
    const x = s ? JSON.parse(JSON.stringify(s)) : { code: 'DEMO-', name: '', type: 'Office', addr: '', city: '', cluster: '12', wh: 'Köln', whKm: 10, ver: 1, updated: iso(0), rules: [], access: { badge: 'Reception sign-in', notice: '24 h notice', id: 'Photo ID required', hours: '08:00–18:00' }, hs: { ppe: ['Safety boots'], hazards: 'None noted', induction: 'Not required' }, rooms: [{ n: 'COM-1', f: 'Ground floor', racks: 'A1' }], contacts: [], cleared: {}, visits: [] };
    const draw = () => openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Site directory</div><div class="h1" style="color:#fff;font-size:24px">${isNew ? 'Add site' : 'Edit ' + esc(x.code)}</div>${isNew ? '' : `<div class="sub">Changing rules publishes v${x.ver + 1}. Cleared engineers must acknowledge it before their next visit.</div>`}</div>
      <div class="dbody">
        <div class="fgrid">
          <label class="field"><span>SALCODE</span><input class="inp salc" data-k="code" value="${esc(x.code)}" ${isNew ? '' : 'readonly'}></label>
          <label class="field"><span>Site name</span><input class="inp" data-k="name" value="${esc(x.name)}" placeholder="e.g. Office campus"></label>
          <label class="field"><span>City</span><input class="inp" data-k="city" value="${esc(x.city)}"></label>
          <label class="field"><span>Cluster</span>${sel('cluster', CLUSTERS.map(([c, h]) => [c, cc(c) + ' ' + h]), x.cluster, 'data-k="cluster"')}</label>
          <label class="field" style="grid-column:1/-1"><span>Address</span><input class="inp" data-k="addr" value="${esc(x.addr)}"></label>
        </div>
        <div class="sl">Site rules</div>
        ${x.rules.map((r, i) => `<div class="crow"><span class="badge neu"><i data-lucide="${RK[r.k].ic}"></i>${RK[r.k].l}</span><span class="grow">${esc(r.t)}</span><button class="btn ter sm" data-rr="${i}" aria-label="Remove rule"><i data-lucide="trash-2"></i></button></div>`).join('') || '<div class="sub">No site rules.</div>'}
        <div class="row" style="flex-wrap:wrap">${sel('rk', RULE_KINDS.map(([k, , l]) => [k, l]), 'other', 'id="rK" aria-label="Rule type" style="max-width:150px"')}<input class="inp grow" id="rT" placeholder="e.g. Corning cabling only" aria-label="Rule text"><button class="btn sec sm" id="rAdd">Add rule</button></div>
      </div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="sGo">${isNew ? 'Add site' : 'Publish v' + (x.ver + 1)}</button></div>`, d => {
      d.oninput = e => { const k = e.target.closest('[data-k]'); if (k) x[k.dataset.k] = k.value; };
      d.onchange = d.oninput;
      d.onclick = e => {
        const rr = e.target.closest('[data-rr]'); if (rr) { x.rules.splice(+rr.dataset.rr, 1); draw(); return; }
        if (e.target.closest('#rAdd')) { const t = d.querySelector('#rT').value.trim(); if (!t) { d.querySelector('#rT').focus(); return; } x.rules.push({ k: d.querySelector('#rK').value, t }); draw(); return; }
        if (e.target.closest('#sGo')) {
          x.code = x.code.trim().toUpperCase();
          if (isNew) {
            if (!/^[A-Z0-9-]{4,}$/.test(x.code) || x.code === 'DEMO-') { toast('Enter a SALCODE, e.g. DEMO-KOE-030.'); return; }
            if (site(x.code)) { toast(x.code + ' already exists.'); return; }
            if (!x.name.trim()) { toast('Enter the site name.'); return; }
            sites().push(x); save(); closeDrawer(); go('#/sites/' + encodeURIComponent(x.code)); toast(x.code + ' added.'); return;
          }
          const changed = JSON.stringify(x.rules) !== JSON.stringify(s.rules);
          Object.assign(s, { name: x.name, city: x.city, cluster: x.cluster, addr: x.addr, rules: x.rules });
          if (changed) { s.ver += 1; s.updated = iso(0); const pk = K().docs.find(dd => dd.site === s.code); if (pk) { pk.ver = s.ver; pk.updated = iso(0); } }
          save(); closeDrawer(); refreshNav(); api.rerender();
          toast(changed ? s.code + ' v' + s.ver + ' published. ' + Object.keys(s.cleared).length + ' engineers must re-acknowledge.' : 'Site saved.');
        }
      };
    });
    draw();
  }

  /* ================= KNOWLEDGE BASE ================= */
  const kf = { q: '', kind: '' };
  function viewKnowledge(arg) {
    const docs = K().docs;
    const f = d => (!kf.q || (d.title + ' ' + (d.tags || []).join(' ') + ' ' + d.body.join(' ')).toLowerCase().includes(kf.q.toLowerCase())) && (!kf.kind || d.kind === kf.kind);
    const list = docs.filter(f);
    const overdue = docs.reduce((a, d) => a + docStats(d).due.length, 0);
    const trainingDocs = docs.filter(d => d.kind === 'training' || d.kind === 'sitepack');
    const trainPct = (() => { let t = 0, o = 0; trainingDocs.forEach(d => { const s = docStats(d); t += s.total; o += s.ok; }); return t ? Math.round(100 * o / t) : 100; })();
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Administration</div><h1 class="h1">Knowledge base</h1></div><button class="btn pri" data-a="new"><i data-lucide="file-plus"></i>Add document</button></div>
    <div class="alert info"><i data-lucide="library"></i><div>The one library for every SOP, training course, site pack, change briefing, template and policy. Engineers open it in the app: training in the <b>Training</b> tab, site packs in each job pack. New versions must be read again.</div></div>
    <div class="kpis">
      <div class="kpi"><small>Documents</small><b>${docs.length}</b></div>
      <div class="kpi"><small>Training courses</small><b>${docs.filter(d => d.kind === 'training').length}</b></div>
      <div class="kpi"><small>Site packs</small><b>${docs.filter(d => d.kind === 'sitepack').length}</b></div>
      <div class="kpi"><small>Training complete</small><b>${trainPct}%</b></div>
      <div class="kpi"><small>Overdue reads</small><b style="color:${overdue ? 'var(--red-ink)' : 'inherit'}">${overdue}</b></div>
    </div>
    <div class="toolbar">
      <input class="inp" type="search" placeholder="Search titles and content" value="${esc(kf.q)}" data-f="q" aria-label="Search documents" style="min-width:240px">
      <div class="chips" role="group" aria-label="Document type">${[['', 'All'], ...KINDS.map(([k, l]) => [k, l])].map(([k, l]) => `<button class="chipf ${kf.kind === k ? 'on' : ''}" data-kind="${k}">${l}</button>`).join('')}</div>
    </div>
    <div class="grid-docs">${list.map(d => { const st = docStats(d); return `<button class="card doccard" data-doc="${d.id}"><div class="row"><div class="ic b"><i data-lucide="${KIND[d.kind].ic}"></i></div><div class="grow"><b>${esc(d.title)}</b><div class="sub">${KIND[d.kind].l} · v${d.ver} · ${d.mins ? d.mins + ' min' : 'reference'}${d.quiz ? ' · quiz' : ''}</div></div></div>
      <div class="sub">${esc(audLabel(d))}</div>
      ${st.total ? `<div class="row"><div class="prog ${st.ok === st.total ? 'g' : ''} grow"><i style="width:${100 * st.ok / st.total}%"></i></div><span class="sub">${st.ok}/${st.total}</span></div>${st.due.length ? `<span class="badge warn">${st.due.length} to ${d.kind === 'training' || d.kind === 'sitepack' ? 'complete' : 'read'}</span>` : '<span class="badge ok">Everyone up to date</span>'}` : '<span class="badge neu">Reference for desk staff</span>'}</button>`; }).join('') || '<div class="card empty"><b>No documents match</b></div>'}</div>`;
    const v = $('view');
    v.oninput = e => { const t = e.target.closest('[data-f]'); if (!t) return; kf.q = t.value; clearTimeout(v._t); v._t = setTimeout(() => { viewKnowledge(); const i = v.querySelector('[data-f=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); };
    v.onclick = e => {
      const k = e.target.closest('[data-kind]'); if (k) { kf.kind = k.dataset.kind; viewKnowledge(); return; }
      const d = e.target.closest('[data-doc]'); if (d) { openDoc(d.dataset.doc); return; }
      if (e.target.closest('[data-a=new]')) openNewDoc();
    };
    icons();
    if (arg) setTimeout(() => openDoc(arg), 0);
  }

  function openDoc(id) {
    const d = K().docs.find(x => x.id === id); if (!d) return;
    const st = docStats(d);
    const verb = d.kind === 'training' || d.kind === 'sitepack' ? 'completed' : 'read';
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">${KIND[d.kind].l} · v${d.ver} · updated ${fmtD(d.updated)}</div><div class="h1" style="color:#fff;font-size:22px">${esc(d.title)}</div><div class="sub">${esc(audLabel(d))}${d.mins ? ' · ' + d.mins + ' min' : ''}${d.quiz ? ' · quiz, pass mark 80%' : ''}</div></div>
      <div class="dbody">
        <div class="sl">${d.kind === 'training' || d.kind === 'sitepack' ? 'Modules' : 'Content'}</div>
        <div class="card" style="padding:12px 16px"><ol class="steps">${d.body.map(b => `<li>${esc(b)}</li>`).join('')}</ol></div>
        ${d.site ? `<a class="btn sec sm" href="#/sites/${encodeURIComponent(d.site)}" style="align-self:flex-start"><i data-lucide="map-pin"></i>Open site ${esc(d.site)}</a>` : ''}
        ${st.total ? `<div class="sl">Read receipts · ${st.ok} of ${st.total} ${verb} v${d.ver}</div>
        <div class="prog ${st.ok === st.total ? 'g' : ''}"><i style="width:${100 * st.ok / st.total}%"></i></div>
        ${audience(d).map(p => { const r = receipt(d, p.id); const ok = r && r.ver === d.ver; return `<div class="crow"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><b>${esc(p.name)}</b><div class="sub">${ok ? verb[0].toUpperCase() + verb.slice(1) + ' ' + fmtD(r.d) : r ? 'Has v' + r.ver + ' · v' + d.ver + ' due' : 'Not started'}</div></div>${ok ? '<span class="badge ok">Done</span>' : `<button class="btn sec sm" data-mark="${p.id}">Mark ${verb}</button>`}</div>`; }).join('')}` : ''}
      </div>
      <div class="dfoot">${st.due.length ? `<button class="btn sec" data-a="remind"><i data-lucide="bell-ring"></i>Remind ${st.due.length}</button>` : ''}<div class="grow"></div><button class="btn pri" data-a="ver"><i data-lucide="upload"></i>Publish v${d.ver + 1}</button></div>`, dr => {
      dr.onclick = e => {
        const m = e.target.closest('[data-mark]'); if (m) { K().receipts[d.id][m.dataset.mark] = { ver: d.ver, d: iso(0) }; syncSite(d, m.dataset.mark); save(); openDoc(id); api.rerender(); refreshNav(); return; }
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'remind') toast('Reminder sent to ' + st.due.length + ' engineer' + (st.due.length === 1 ? '' : 's') + ' in the app.');
        if (a.dataset.a === 'ver') { d.ver += 1; d.updated = iso(0); if (d.site) { const s = site(d.site); if (s) { s.ver = d.ver; s.updated = iso(0); } } save(); openDoc(id); api.rerender(); refreshNav(); toast('v' + d.ver + ' published. ' + audience(d).length + ' engineer' + (audience(d).length === 1 ? '' : 's') + ' must ' + (verb === 'read' ? 'read' : 'complete') + ' it again.'); }
      };
    });
  }
  // completing a site pack also clears the engineer for that site
  function syncSite(d, pid) { if (!d.site) return; const s = site(d.site); if (s && s.cleared[pid]) { s.cleared[pid].ind = true; s.cleared[pid].ver = s.ver; } }

  function openNewDoc() {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Knowledge base</div><div class="h1" style="color:#fff;font-size:24px">Add document</div><div class="sub">File upload arrives with the production backend. In the demo, write the outline.</div></div>
      <div class="dbody">
        <label class="field"><span>Title</span><input class="inp" id="nT" placeholder="e.g. Meraki access point swap"></label>
        <div class="fgrid"><label class="field"><span>Type</span>${sel('k', KINDS.map(([k, l]) => [k, l]), 'sop', 'id="nK"')}</label>
        <label class="field"><span>Required for</span>${sel('a', [['all', 'All engineers'], ...CLUSTERS.map(([c, h]) => ['cluster:' + c, cc(c) + ' ' + h + ' engineers']), ...sites().map(s => ['site:' + s.code, 'Cleared for ' + s.code]), ['desk', 'Desk staff only']], 'all', 'id="nA"')}</label>
        <label class="field"><span>Minutes to read or complete</span><input class="inp" type="number" min="0" id="nM" value="5"></label></div>
        <label class="field"><span>Steps or modules, one per line</span><textarea class="inp" id="nB" placeholder="Step 1&#10;Step 2"></textarea></label>
      </div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="nGo">Publish</button></div>`, d => {
      d.querySelector('#nGo').onclick = () => {
        const t = d.querySelector('#nT').value.trim(); if (!t) { d.querySelector('#nT').focus(); toast('Add a title first.'); return; }
        const body = d.querySelector('#nB').value.split(/\n+/).map(s => s.trim()).filter(Boolean);
        const aud = d.querySelector('#nA').value; const doc = { id: 'd' + Date.now().toString(36), kind: d.querySelector('#nK').value, title: t, ver: 1, updated: iso(0), mins: +d.querySelector('#nM').value || 0, aud, body: body.length ? body : ['Outline to follow'] };
        if (aud.startsWith('site:')) doc.site = aud.slice(5);
        K().docs.unshift(doc); K().receipts[doc.id] = {}; save(); closeDrawer(); api.rerender(); refreshNav();
        toast('Published. ' + audience(doc).length + ' engineer' + (audience(doc).length === 1 ? '' : 's') + ' notified.');
      };
      setTimeout(() => d.querySelector('#nT').focus(), 50);
    });
  }

  /* ---------- engineer profile: sites and training ---------- */
  function profileExtra(p) {
    if (!S().sites) return '';
    const mySites = sites().filter(s => s.cleared[p.id]);
    const due = K().docs.filter(d => audience(d).some(x => x.id === p.id) && !isDone(d, p.id));
    return `<div class="grid2">
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Site clearances</h2>${mySites.length ? mySites.map(s => { const [b, l] = clearSt(s, p.id); return `<div class="li2"><a class="salc" href="#/sites/${encodeURIComponent(s.code)}">${esc(s.code)}</a><span class="sub grow">${esc(s.name)} · ${esc(s.city)}</span><span class="badge ${b}">${l}</span></div>`; }).join('') : '<div class="sub" style="padding:8px 0">Not cleared for any site yet.</div>'}</section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Training and reading due</h2>${due.length ? due.map(d => `<div class="li2"><div class="ic a" style="width:32px;height:32px"><i data-lucide="${KIND[d.kind].ic}"></i></div><div class="grow"><a href="#/knowledge/${d.id}"><b>${esc(d.title)}</b></a><div class="sub">${KIND[d.kind].l} · v${d.ver} · ${d.mins} min</div></div></div>`).join('') : '<div class="li2"><div class="ic g" style="width:32px;height:32px"><i data-lucide="check"></i></div><span>All training and documents up to date</span></div>'}</section>
    </div>`;
  }

  function counts() {
    if (!S().sites) return {};
    return { sites: sites().reduce((a, s) => a + s.visits.filter(briefingGap).length, 0) };
  }
  function search() {
    if (!S().sites) return [];
    return [
      ...sites().map(s => ({ g: 'Sites', ic: 'map-pin', t: s.code + ' · ' + s.name + ', ' + s.city, go: () => go('#/sites/' + encodeURIComponent(s.code)) })),
      ...K().docs.map(d => ({ g: 'Knowledge base', ic: KIND[d.kind].ic, t: d.title, h: KIND[d.kind].l, go: () => go('#/knowledge/' + d.id) }))
    ];
  }

  return { views: { sites: viewSites, knowledge: viewKnowledge }, seed, counts, search, profileExtra };
};
