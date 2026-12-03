/* NCONS Crew · Phase 4 · Service delivery: Scheduling, Dispatch (Freshservice jobs, job gates, work report review),
   Escalations and Inventory & spares. Built from wireframes D-06 to D-12 and the Dispatch / Job detail visual design.
   Demo data only: every ticket, site code, serial and person is fictional. Freshservice is simulated in the demo.
   The shell calls window.CrewDelivery(api) after the sites module and gets { views, seed, counts, search, profileExtra, kpi }. */
window.CrewDelivery = function (api) {
  'use strict';
  const { $, esc, icons, toast, save, go, openDrawer, closeDrawer, refreshNav } = api;
  const S = () => api.state();
  const H = api.wf || {};
  const DAY = 864e5, MIN = 6e4;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const dayOff = n => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
  const addWd = n => { const d = new Date(); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (![0, 6].includes(d.getDay())) k++; } return ymd(d); };
  const today = () => ymd(new Date());
  const tm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const stamp = ms => { const d = new Date(ms); return ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const dayDiff = s => Math.round((new Date(s.slice(0, 10) + 'T12:00') - new Date(today() + 'T12:00')) / DAY);
  const fmtD = s => s ? new Date(s.slice(0, 10) + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : '—';
  const fmtW = s => { if (!s) return 'Not scheduled'; const d = dayDiff(s); return (d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : fmtD(s)) + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); };
  const hm = ms => { if (ms <= 0) return 'overdue'; const m = Math.floor(ms / MIN); return m >= 60 ? Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm' : pad(m) + ':' + pad(Math.floor(ms / 1000) % 60); };
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const avc = n => 'c' + (1 + [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 6);
  const short = n => { const [a, b] = n.split(' '); return a + (b ? ' ' + b[0] + '.' : ''); };
  const sel = (name, opts, val, attrs = '') => `<select class="inp" name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const people = () => S().people || [];
  const person = id => people().find(p => p.id === id);
  const sites = () => S().sites || [];
  const site = c => sites().find(s => s.code === c);
  const D = () => S().dl;
  const job = id => D().jobs.find(j => j.id === String(id));
  const TYPE = { permanent: 'Permanent', parttime: 'Part-time', fixedterm: 'Fixed-term', retainer: 'Retainer', contractor: 'Contractor', agency: 'Via agency', adhoc: 'Ad-hoc' };
  const CLUSTERS = [['12', 'Cologne', 'Köln'], ['10', 'Hamburg', 'Hamburg'], ['11', 'Berlin', 'Berlin'], ['13', 'Frankfurt', 'Frankfurt'], ['14', 'Munich', 'München'], ['CH02', 'Nuremberg', 'Nürnberg']];
  const cc = c => /^\d/.test(c) ? 'C' + c : c;
  const clName = c => (CLUSTERS.find(x => x[0] === c) || [c, ''])[1];
  const whName = c => (CLUSTERS.find(x => x[0] === c) || [c, '', c])[2];
  const GEO = { Cologne: [50.94, 6.96], 'Düsseldorf': [51.23, 6.78], Bonn: [50.74, 7.10], Essen: [51.46, 7.01], Dortmund: [51.51, 7.47], Hamburg: [53.55, 10.0], Kiel: [54.32, 10.13], Bremen: [53.08, 8.80], 'Lübeck': [53.87, 10.69], Berlin: [52.52, 13.40], Potsdam: [52.40, 13.07], Leipzig: [51.34, 12.37], 'Frankfurt am Main': [50.11, 8.68], Frankfurt: [50.11, 8.68], Mainz: [50.0, 8.27], Wiesbaden: [50.08, 8.24], Darmstadt: [49.87, 8.65], Mannheim: [49.49, 8.47], Munich: [48.14, 11.58], Augsburg: [48.37, 10.9], Ingolstadt: [48.77, 11.42], Nuremberg: [49.45, 11.08] };
  const km = (a, b) => { if (!a || !b) return 400; const R = 6371, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const drive = (p, s, spare) => { let m = Math.round(km(GEO[p.city], GEO[s.city]) * 1.3 / 75 * 60) + 12; if (spare) m += Math.round((s.whKm || 10) * 1.3 / 40 * 60) + 6; return m; };
  const SKU = { 'C9300-48P': 'Cisco C9300-48P switch', 'C9200-24P': 'Cisco C9200-24P switch', 'SFP-10G-SR': 'SFP-10G-SR optic', 'MR46': 'Meraki MR46 access point', 'LC-LC-3M': 'Corning LC-LC 3 m lead', 'PSU-715W': '715 W power supply' };
  const KIND = { breakfix: ['Break-fix', 'r'], pm: ['Preventive maintenance', 'g'], rollout: ['Rollout', 'b'], install: ['Install', 'b'], hypercare: ['Hypercare', 'g'], survey: ['Site survey', 'b'] };
  const ST = { new: ['bad', 'New'], offered: ['warn', 'Offered'], assigned: ['info', 'Assigned'], enroute: ['info', 'En route'], onsite: ['info', 'On site'], review: ['warn', 'Report to review'], closed: ['ok', 'Closed'] };
  const PRI = { P1: 'solid', P2: 'warn', P3: 'neu', Planned: 'info' };
  const GATES = [['acc', 'Accepted', 'check', 'Job pack acknowledged'], ['brief', 'Briefing call', 'phone-call', 'Service desk briefing'], ['ready', 'Ready to go', 'backpack', 'PPE, toolkit and materials ticked · kit photo'], ['wh', 'Warehouse', 'warehouse', 'Spare booked out by serial'], ['in', 'Checked in', 'map-pin-check', 'Arrival and PPE photo · GPS'], ['work', 'Work steps', 'list-checks', 'Method of procedure'], ['close', 'Close-out', 'file-check', 'Report, sign-off and declarations']];
  const CAT = {
    access: { l: 'No access', ic: 'door-closed', route: [['Dispatcher', 5], ['PM', 30], ['Client manager', 0]] },
    technical: { l: 'Technical', ic: 'cpu', route: [['NOC', 5], ['Tech lead', 30], ['PM', 0]] },
    scope: { l: 'Out of scope', ic: 'file-question', route: [['PM', 5], ['Client manager', 30], ['Account director', 0]] },
    parts: { l: 'Parts', ic: 'package-x', route: [['Dispatcher', 5], ['Warehouse lead', 30], ['PM', 0]] },
    notready: { l: 'Site not ready', ic: 'construction', route: [['Dispatcher', 5], ['PM', 30], ['Client manager', 0]] },
    overrun: { l: 'Running over', ic: 'hourglass', route: [['Dispatcher', 5], ['PM', 30], ['Client manager', 0]] },
    safety: { l: 'Safety', ic: 'triangle-alert', route: [['112 first, then PM and H&S lead', 2], ['Head of operations', 15], ['Managing director', 0]] }
  };
  const RMA = ['Faulty · at warehouse', 'Shipped to vendor', 'Replacement received', 'Closed'];
  const QLINK = { e1: 'q1', '48207': 'q3', FOC2207A: 'q7' };
  const dropQueue = k => { const q = QLINK[k]; if (!q || !S().queue) return; const i = S().queue.findIndex(x => x.id === q); if (i >= 0) S().queue.splice(i, 1); };

  /* ---------- seed ---------- */
  function seed() {
    const id = n => (people().find(p => p.name === n) || {}).id;
    const L = id('Lena Hoffmann'), F = id('Felix Schneider'), T = id('Tobias Becker'), So = id('Sophie Wagner'), K = id('Katharina Braun');
    const now = Date.now(), at = m => now - m * MIN;
    const X = {
      '48213': { pri: 'P1', kind: 'breakfix', sla: 4, opened: at(118), skills: ['Cisco R&S'], spare: 'C9300-48P', st: 'onsite', gates: { acc: tm(at(100)), brief: tm(at(97)), ready: tm(at(80)), wh: tm(at(55)), in: tm(at(16)) }, desc: 'Core link down on floor 3. Switch 3F-IDF-01 does not respond.' },
      '48220': { pri: 'P2', kind: 'breakfix', sla: 8, opened: at(300), skills: ['Cisco R&S'], spare: 'C9200-24P', gates: { acc: 'Yesterday 16:40', brief: 'Yesterday 16:00' }, desc: 'Access switch fan failure. Swap for a spare and move the uplinks.' },
      '48207': { pri: 'P2', kind: 'breakfix', sla: 8, opened: at(60 * 27), skills: ['Meraki'], st: 'review', gates: { acc: '11:02', brief: '11:10', ready: '11:40', wh: 'Not needed', in: '13:04', work: '14:20', close: '18:42' }, desc: 'Access point AP-3F-07 offline.',
        report: { q: 92, sum: 'Found AP-3F-07 offline, PoE port err-disabled after a loop. Replaced patch lead, re-enabled port Gi1/0/14. AP joined the controller and broadcasts all SSIDs.', dev: 'No hardware swap · 1× Corning LC-LC 3 m used', tests: ['Link up', 'Ping', 'NOC confirmed'], out: 'Resolved', cause: 'Patching error (client change). No follow-up.', sign: 'Site contact P. Lange · 18:40' } },
      '48199': { pri: 'P3', kind: 'breakfix', skills: ['Structured cabling'], desc: 'Patch 12 new desks on the 2nd floor.' },
      '48260': { pri: 'Planned', kind: 'rollout', skills: ['Structured cabling', 'Fibre'], desc: 'Re-patch riser to Corning cabling under the new site rule.' },
      '48271': { pri: 'Planned', kind: 'pm', skills: ['Cisco R&S'], recur: 'Quarterly', desc: 'Quarterly preventive maintenance: clean, firmware check, UPS test.' },
      '48244': { pri: 'Planned', kind: 'install', skills: ['Rack & stack', 'Data centre'], desc: 'Install and cable two server racks in DC hall B.' },
      '48252': { pri: 'P3', kind: 'breakfix', skills: ['Hardware swap'], spare: 'PSU-715W', desc: 'Replace failed power supply in the comms room switch.' }
    };
    const base = (o) => Object.assign({ pri: 'P3', kind: 'breakfix', sla: 0, opened: at(60 * 20), skills: [], spare: null, st: 'assigned', eng: null, when: null, gates: {}, offers: [], log: [], paused: 0, pausedAt: null, desc: '', report: null }, o);
    const jobs = [];
    sites().forEach(s => s.visits.forEach(v => { const n = v.job.replace('#', ''); jobs.push(base(Object.assign({ id: n, title: v.title, site: s.code, eng: v.eng, when: v.when }, X[n] || {}))); }));
    const addOnsite = (n, title, code, eng, pri, skills, minsAgo, desc) => {
      const s = site(code); if (!s) return;
      const when = stamp(at(minsAgo + 40));
      s.visits.push({ id: 'v' + n, job: '#' + n, title, when, eng, brief: { st: 'done', when: stamp(at(minsAgo + 120)) } });
      jobs.push(base({ id: n, title, site: code, eng, when, pri, skills, st: 'onsite', sla: pri === 'P2' ? 8 : 0, opened: at(minsAgo + 200), desc, gates: { acc: tm(at(minsAgo + 150)), brief: tm(at(minsAgo + 120)), ready: tm(at(minsAgo + 80)), wh: 'Not needed', in: tm(at(minsAgo)) } }));
    };
    addOnsite('48266', 'Uplink degraded', 'DEMO-BER-011', So, 'P2', ['Cisco R&S', 'Fibre'], 50, 'CRC errors on the uplink to the core. Optic swapped, errors persist.');
    addOnsite('48248', 'Desk moves', 'DEMO-FRA-002', K, 'P3', ['Structured cabling'], 30, 'Move and re-patch 8 desks on floor 1.');
    // contract cases for the Action centre (fictional): sign-off pending, late client cancellation, hypercare
    jobs.push(base({ id: '48188', title: 'Switch stack replaced', site: 'DEMO-HAM-021', eng: L, when: stamp(at(60 * 30)), pri: 'P2', sla: 8, opened: at(60 * 34), skills: ['Cisco R&S'], st: 'closed', desc: 'Replace failed stack member and re-cable uplinks.', gates: { acc: 'Mon 07:10', brief: 'Mon 07:20', ready: 'Mon 07:40', wh: 'Mon 08:05', in: '08:52', work: '09:10', close: '12:30' }, report: { q: 95, sum: 'Stack member 2 replaced, stack re-formed, uplinks moved and tested.', dev: '1× C9300-48P swapped', tests: ['Link up', 'Ping', 'NOC confirmed'], out: 'Resolved', cause: 'Hardware failure', sign: 'Site contact J. Krause · 12:28' } }));
    jobs.push(base({ id: '48192', title: 'Physical site survey', site: 'DEMO-FRA-002', eng: So, when: stamp(at(-60 * 5)), pri: 'Planned', kind: 'survey', opened: at(60 * 72), skills: ['Data centre'], st: 'closed', desc: 'Survey comms rooms, racks and patch panels for the new build.', cancel: { by: 'client', at: at(60 * 2), billed: false } }));
    jobs.push(base({ id: '48176', title: 'Hypercare after cutover', site: 'DEMO-BER-011', eng: So, when: stamp(at(60 * 3)), pri: 'Planned', kind: 'hypercare', opened: at(60 * 48), skills: ['Wi-Fi survey'], st: 'onsite', desc: 'Floor walks after the network cutover. Log every user issue in the tracker.', gates: { in: tm(at(60 * 3 - 5)) }, hyper: { open: 2, closed: 5 } }));
    jobs.push(base({ id: '48284', title: 'Link flapping', site: 'DEMO-KOE-022', pri: 'P1', sla: 4, opened: at(9), skills: ['Cisco R&S'], spare: 'SFP-10G-SR', st: 'new', desc: 'Uplink Te1/1/1 flapping every few minutes. Users report drops.' }));
    jobs.push(base({ id: '48281', title: 'Access point offline', site: 'DEMO-BER-011', pri: 'P2', sla: 8, opened: at(42), skills: ['Meraki'], st: 'new', desc: 'AP-2F-03 offline since 07:10.' }));
    jobs.push(base({ id: '48286', title: 'Rack power check', site: 'DEMO-MUC-003', pri: 'P2', sla: 8, opened: at(75), skills: ['Data centre'], st: 'new', desc: 'PDU alarm on rack A4. Check feed and load.' }));
    jobs.push(base({ id: '48279', title: 'Patch panel relabel', site: 'DEMO-HAM-021', pri: 'P3', opened: at(200), skills: ['Structured cabling'], st: 'new', desc: 'Relabel patch panel PP-2 after the move.' }));
    jobs.forEach(j => j.log.push({ t: j.opened, m: 'Ticket #' + j.id + ' synced from Freshservice' }));
    const escs = [
      { id: 'e1', job: '48213', cat: 'access', raised: at(2), levelAt: at(2), level: 0, ack: null, holder: null, note: 'Security says escort booked for 10:00, not 08:30.', photo: true, paused: false, pausedAt: null, resolved: null, log: [{ t: at(2), m: 'Raised by Lena H. from site' }] },
      { id: 'e2', job: '48266', cat: 'technical', raised: at(14), levelAt: at(14), level: 0, ack: at(12), holder: 'NOC · A. Weber', note: 'Uplink errors keep climbing after the optic swap. Need NOC on the bridge.', photo: false, paused: false, pausedAt: null, resolved: null, log: [{ t: at(14), m: 'Raised by Sophie W. from site' }, { t: at(12), m: 'Acknowledged by NOC · A. Weber' }] },
      { id: 'e3', job: '48248', cat: 'scope', raised: at(6), levelAt: at(6), level: 0, ack: at(4), holder: 'PM', note: 'Client asks for 6 extra desk moves that are not on the work order.', photo: true, paused: false, pausedAt: null, resolved: null, log: [{ t: at(6), m: 'Raised by Katharina B. from site' }, { t: at(4), m: 'Acknowledged by PM' }] }
    ];
    const stock = a => Object.fromEntries(Object.entries(a).map(([k, [on, min]]) => [k, { on, min, ordered: 0 }]));
    const inv = {
      wh: {
        '12': stock({ 'C9300-48P': [2, 3], 'C9200-24P': [3, 2], 'SFP-10G-SR': [24, 10], 'MR46': [6, 4], 'LC-LC-3M': [40, 20], 'PSU-715W': [3, 2] }),
        '10': stock({ 'C9300-48P': [3, 2], 'C9200-24P': [2, 2], 'SFP-10G-SR': [8, 10], 'MR46': [5, 4], 'LC-LC-3M': [30, 20], 'PSU-715W': [2, 2] }),
        '11': stock({ 'C9300-48P': [2, 2], 'C9200-24P': [3, 2], 'SFP-10G-SR': [16, 10], 'MR46': [4, 3], 'LC-LC-3M': [28, 20], 'PSU-715W': [2, 1] }),
        '13': stock({ 'C9300-48P': [4, 2], 'C9200-24P': [2, 2], 'SFP-10G-SR': [20, 10], 'MR46': [3, 3], 'LC-LC-3M': [35, 20], 'PSU-715W': [3, 2] }),
        '14': stock({ 'C9300-48P': [2, 2], 'C9200-24P': [2, 2], 'SFP-10G-SR': [12, 10], 'MR46': [1, 3], 'LC-LC-3M': [22, 20], 'PSU-715W': [2, 1] }),
        'CH02': stock({ 'C9300-48P': [1, 1], 'C9200-24P': [1, 1], 'SFP-10G-SR': [6, 4], 'MR46': [2, 2], 'LC-LC-3M': [15, 10], 'PSU-715W': [2, 1] })
      },
      out: [
        { serial: 'FOC2391X', sku: 'C9300-48P', wh: '12', pid: L, job: '48213', out: today(), due: addWd(2), st: 'fitted' },
        { serial: 'FOC2207A', sku: 'C9300-48P', wh: '12', pid: F, job: '48102', out: dayOff(-5), due: dayOff(-2), st: 'out' },
        { serial: 'FOC2440K', sku: 'C9200-24P', wh: '12', pid: L, job: '48220', out: today(), due: addWd(2), st: 'out' },
        { serial: 'Q2KD-7H1M', sku: 'MR46', wh: '10', pid: T, job: '48199', out: dayOff(-4), due: dayOff(-1), st: 'out' }
      ],
      rma: [{ serial: 'FOC1988C', sku: 'C9300-48P', wh: '12', pid: L, job: '48213', stage: 0, d: today(), weee: false }]
    };
    return { jobs, esc: escs, inv, sync: now - 12e3, seq: 48294, pool: 0 };
  }

  /* ---------- shared logic ---------- */
  const slaLeft = j => { if (!j.sla) return null; const paused = j.paused + (j.pausedAt ? Date.now() - j.pausedAt : 0); return j.opened + j.sla * 3600e3 + paused - Date.now(); };
  const slaPill = j => { const l = slaLeft(j); if (l == null) return `<span class="timer">${j.pri === 'Planned' ? fmtW(j.when).split(' ')[0] : 'NBD'}</span>`; if (j.pausedAt) return `<span class="timer a">SLA paused</span>`; return `<span class="timer ${l < 3600e3 ? 'r' : l < 3 * 3600e3 ? 'a' : ''}" data-cd="${j.opened + j.sla * 3600e3 + j.paused}">${hm(l)}</span>`; };
  const visitOf = j => { const s = site(j.site); return s ? s.visits.find(v => v.job === '#' + j.id) : null; };
  function syncVisit(j) {
    const s = site(j.site); if (!s) return;
    let v = visitOf(j);
    if (!j.eng || !j.when) { if (v) s.visits.splice(s.visits.indexOf(v), 1); return; }
    if (!v) { v = { id: 'v' + j.id, job: '#' + j.id, title: j.title, when: j.when, eng: j.eng, brief: { st: 'none' } }; s.visits.push(v); }
    v.when = j.when; v.eng = j.eng; v.title = j.title;
  }
  const openEsc = () => D().esc.filter(e => !e.resolved);
  const escDue = e => { const r = CAT[e.cat].route; return e.ack ? e.ack + 30 * MIN : e.levelAt + (r[e.level][1] || 30) * MIN; };
  function checkEsc() {
    let changed = false;
    openEsc().forEach(e => { const r = CAT[e.cat].route; while (!e.ack && e.level < r.length - 1 && Date.now() > escDue(e)) { const t = escDue(e); e.level++; e.levelAt = t; e.log.push({ t, m: 'Not acknowledged in time · escalated to ' + r[e.level][0] }); changed = true; } });
    if (changed) save();
    return changed;
  }
  const overdueOut = () => D().inv.out.filter(o => o.st === 'out' && o.due < today());
  const belowMin = () => Object.entries(D().inv.wh).flatMap(([w, items]) => Object.entries(items).filter(([, x]) => x.on < x.min).map(([k, x]) => ({ w, k, x })));

  function candidates(j) {
    const s = site(j.site); if (!s) return [];
    return people().filter(p => p.stage === 'active' && p.eng).map(p => {
      const comp = H.compliance ? H.compliance(p) : { st: 'ok', l: 'Valid', why: '' };
      const t = H.tier ? H.tier(p.eng) : 'Silver';
      const sk = j.skills.filter(x => p.skills.includes(x)).length;
      const c = s.cleared[p.id]; const clr = !c ? 'no' : !c.ind ? 'ind' : c.ver !== s.ver ? 'ver' : 'ok';
      const dm = drive(p, s, !!j.spare);
      const busy = D().jobs.filter(x => x.eng === p.id && ['enroute', 'onsite'].includes(x.st)).length;
      let block = null, fix = null;
      if (p.eng.paused) block = 'Paused';
      else if (comp.st === 'bad') block = comp.why;
      else if (dm > 240) block = 'Too far · ' + Math.round(dm / 60) + ' h drive';
      else if (clr === 'no') block = 'Not cleared for this site';
      else if (clr === 'ind') block = 'Site induction due';
      else if (clr === 'ver') { block = 'Must acknowledge site v' + s.ver; fix = 'ack'; }
      const wave = ['permanent', 'retainer'].includes(p.type) ? 1 : t === 'Gold' ? 2 : p.type === 'adhoc' ? 4 : 3;
      const rank = dm + (j.skills.length - sk) * 45 + busy * 40 - (t === 'Gold' ? 10 : t === 'Silver' ? 5 : 0);
      return { p, comp, t, sk, clr, dm, busy, block, fix, wave, rank };
    }).sort((a, b) => a.rank - b.rank);
  }
  function shortlist(j) { const all = candidates(j); return all.filter(c => !c.block).slice(0, 5).concat(all.filter(c => c.block && c.dm <= 150).slice(0, 3)); }

  function assign(j, pid, how) {
    const prev = JSON.parse(JSON.stringify(j));
    j.eng = pid; j.st = 'assigned'; j.offers = [];
    if (!j.when) { const s = site(j.site), p = person(pid); j.when = j.pri === 'P1' || j.pri === 'P2' ? stamp(Date.now() + (drive(p, s, !!j.spare) + 15) * MIN) : addWd(1) + 'T09:00'; }
    j.gates.acc = how === 'offer' ? tm(Date.now()) : null;
    j.log.push({ t: Date.now(), m: (how === 'offer' ? 'Offer accepted by ' : 'Assigned directly to ') + person(pid).name + ' · written back to Freshservice' });
    syncVisit(j); save(); refreshNav();
    return prev;
  }
  function restore(j, prev) { Object.assign(j, prev); syncVisit(j); save(); refreshNav(); api.rerender(); }

  /* ---------- CSS ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .salc{font-family:var(--mono);font-weight:500;letter-spacing:.02em}
  .dsp{display:grid;grid-template-columns:320px minmax(0,1fr);gap:18px;align-items:start}
  @media (max-width:1000px){.dsp{grid-template-columns:minmax(0,1fr)}}
  .inbox{display:flex;flex-direction:column;gap:8px}
  .inbox .sl{margin-top:6px}
  .tk{display:flex;flex-direction:column;gap:5px;text-align:left;font:inherit;color:inherit;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:11px 13px;cursor:pointer;width:100%}
  .tk:hover{box-shadow:var(--sh-2)}
  .tk.on{box-shadow:0 0 0 2px var(--blue),var(--sh-2)}
  .tk .sub{font-family:var(--mono);font-size:11.5px}
  #dmap{height:220px;border-radius:var(--r-md);overflow:hidden;background:var(--surface-2);z-index:1}
  .gates{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.gates i{height:6px;border-radius:3px;background:var(--neutral)}.gates i.d{background:var(--green)}.gates i.a{background:var(--blue)}
  .ev{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
  .ev div{aspect-ratio:4/3;border-radius:10px;background:var(--surface-2);border:1px dashed var(--line-2);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font-size:12px;color:var(--ink-3);text-align:center;padding:4px}
  .ev div svg{width:18px;height:18px}
  .ev div.ok{border-style:solid;border-color:transparent;background:var(--green-bg);color:var(--green-ink)}
  .tl{display:flex;flex-direction:column}
  .tl .li2{padding:10px 0;border-bottom:1px solid var(--line);flex-wrap:nowrap!important}.tl .li2>.grow{min-width:0!important}.tl .li2:last-child{border-bottom:0}
  .tl .ic{width:32px;height:32px;border-radius:10px}.tl .ic svg{width:16px;height:16px}
  .cal{width:100%;border-collapse:separate;border-spacing:4px;min-width:780px;table-layout:fixed}
  .cal th{font-size:12px;color:var(--ink-3);text-align:left;font-weight:600;padding:4px 6px}
  .cal th.today{color:var(--accent-text)}
  .cal td{vertical-align:top;background:var(--surface-2);border-radius:10px;padding:4px;height:58px}
  .cal td.who{background:transparent;width:160px;padding:6px 4px}
  .cal td.today{box-shadow:inset 0 0 0 1.5px var(--blue-100)}
  .cal td.past{opacity:.55}
  .cal td.over{box-shadow:inset 0 0 0 2px var(--blue);background:var(--blue-50)}
  .cal tr.un td:not(.who){background:var(--amber-bg)}
  .jb{display:block;border-radius:8px;padding:5px 7px;font-size:11.5px;line-height:1.3;margin-bottom:4px;cursor:pointer;border-left:3px solid;background:var(--surface);color:var(--ink);text-align:left;width:100%;font-family:inherit;border-top:0;border-right:0;border-bottom:0}
  .jb b{display:block;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .jb span{color:var(--ink-3);font-family:var(--mono);font-size:10.5px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .jb em{display:block;font-style:normal;color:var(--red-ink);font-weight:600;font-size:10.5px}
  .jb.r{border-color:var(--red)}.jb.g{border-color:var(--green)}.jb.b{border-color:var(--blue)}.jb.a{border-color:var(--amber);background:var(--amber-bg);cursor:default}
  .jb.sb{border-color:var(--line-2);background:transparent;color:var(--ink-3);cursor:default;border-left-style:dashed}
  .jb[draggable=true]{cursor:grab}
  .legend{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink-2);align-items:center}
  .legend i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}
  .capbar{height:8px;border-radius:4px;background:var(--neutral);overflow:hidden;width:140px}.capbar i{display:block;height:100%;background:var(--blue)}
  .rep dt{font-size:12px;color:var(--ink-3);font-weight:600;text-transform:uppercase;letter-spacing:.04em;margin-top:10px}.rep dd{margin:3px 0 0}
  .route{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px}
  .route .badge{font-size:11.5px}
  .route .on{box-shadow:0 0 0 2px var(--blue)}
  .stepper{display:flex;gap:4px;flex-wrap:wrap}
  .stepper span{font-size:11px;padding:3px 8px;border-radius:var(--r-pill);background:var(--neutral);color:var(--ink-3);font-weight:600}
  .stepper span.d{background:var(--green-bg);color:var(--green-ink)}.stepper span.a{background:var(--info-bg);color:var(--info-ink)}
  @media (max-width:560px){.ev{grid-template-columns:repeat(2,minmax(0,1fr))}}
  `;
  document.head.appendChild(css);

  /* ---------- live timers ---------- */
  let tick = null;
  function startTick() {
    if (tick) return;
    tick = setInterval(() => {
      const els = document.querySelectorAll('[data-cd]');
      els.forEach(el => { const ms = +el.dataset.cd - Date.now(); el.textContent = hm(ms); if (ms <= 0) el.classList.add('r'); });
      if (D() && checkEsc()) { refreshNav(); if (/^#\/escalations/.test(location.hash)) api.rerender(); }
      if (!els.length && !/^#\/(escalations|dispatch)/.test(location.hash)) { clearInterval(tick); tick = null; }
    }, 1000);
  }

  /* ================= SCHEDULING (D-06) ================= */
  let wk = 0, scl = '12';
  const weekDays = () => { const d = new Date(); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow + wk * 7); return Array.from({ length: 5 }, (_, i) => { const x = new Date(d); x.setDate(d.getDate() + i); return ymd(x); }); };
  const isoWeek = s => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() + 3 - (d.getDay() + 6) % 7); const w1 = new Date(d.getFullYear(), 0, 4); return 1 + Math.round(((d - w1) / DAY - 3 + (w1.getDay() + 6) % 7) / 7); };
  function chip(j, drag) {
    const k = KIND[j.kind] || KIND.breakfix; const v = visitOf(j); const gap = v && v.brief.st === 'none' && dayDiff(j.when) >= 0 && dayDiff(j.when) <= 3;
    return `<button class="jb ${k[1]}" data-job="${j.id}" ${drag ? 'draggable="true"' : ''} title="${esc(j.title)} · ${esc(j.site)}"><b>${j.pri === 'Planned' ? k[0] : j.pri} · ${esc(j.title)}</b><span>${j.when ? j.when.slice(11, 16) + ' · ' : ''}${esc(j.site)}</span>${gap ? '<em>Briefing not booked</em>' : ''}</button>`;
  }
  function viewScheduling() {
    const days = weekDays(), t = today();
    const inCl = j => site(j.site)?.cluster === scl && j.st !== 'closed';
    const engs = people().filter(p => p.stage === 'active' && p.cluster === scl);
    const wj = D().jobs.filter(j => inCl(j) && j.when && days.includes(j.when.slice(0, 10)));
    const un = D().jobs.filter(j => inCl(j) && !j.eng);
    const briefs = sites().filter(s => s.cluster === scl).flatMap(s => s.visits.filter(v => v.brief.st === 'booked' && v.brief.when && days.includes(v.brief.when.slice(0, 10))).map(v => ({ s, v })));
    const booked = wj.filter(j => j.eng).length, slots = Math.max(1, engs.filter(p => !p.eng.paused).length * 5 * 2);
    const cap = Math.round(100 * booked / slots);
    const free = d => engs.filter(p => !p.eng.paused && !wj.some(j => j.eng === p.id && j.when.slice(0, 10) === d)).length;
    const noSb = days.filter(d => d >= t && free(d) === 0);
    const gaps = wj.filter(j => { const v = visitOf(j); return v && v.brief.st === 'none' && dayDiff(j.when) >= 0 && dayDiff(j.when) <= 3; });
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Service delivery</div><h1 class="h1">Scheduling</h1></div><button class="btn pri" data-a="plan"><i data-lucide="calendar-plus"></i>Plan work</button></div>
    ${noSb.map(d => `<div class="alert bad"><i data-lucide="shield-alert"></i><div><b>No break-fix standby on ${fmtD(d)}</b> · every ${cc(scl)} engineer has planned work. Move a planned job so a P1 can still be covered.</div></div>`).join('')}
    ${gaps.length ? `<div class="alert warn"><i data-lucide="phone-call"></i><div><b>${gaps.length} visit${gaps.length === 1 ? '' : 's'} without a booked briefing call</b> · ${gaps.map(j => '#' + j.id).join(', ')}. Book the call on the site page 2–3 days before the visit.</div></div>` : ''}
    <div class="toolbar" style="align-items:center">
      ${sel('cl', CLUSTERS.map(([c, n]) => [c, cc(c) + ' ' + n]), scl, 'data-f="cl" aria-label="Cluster"')}
      <div class="seg" role="group" aria-label="Week"><button data-wk="-1" aria-label="Previous week"><i data-lucide="chevron-left" style="width:14px;height:14px"></i></button><button data-wk="0" class="${wk === 0 ? 'on' : ''}">This week</button><button data-wk="1" aria-label="Next week"><i data-lucide="chevron-right" style="width:14px;height:14px"></i></button></div>
      <b style="font-size:14px">Week ${isoWeek(days[0])} · ${fmtD(days[0]).replace(/^\w+ /, '')} – ${fmtD(days[4]).replace(/^\w+ /, '')}</b>
      <div class="grow"></div>
      <div class="row" style="gap:8px" title="Planned and break-fix jobs against half-day slots"><span class="sub">Capacity</span><div class="capbar"><i style="width:${Math.min(100, cap)}%;background:${cap > 85 ? 'var(--red)' : cap > 65 ? 'var(--amber)' : 'var(--blue)'}"></i></div><b>${cap}%</b></div>
    </div>
    <div class="card" style="padding:8px;overflow-x:auto">
      <table class="cal"><thead><tr><th></th>${days.map(d => `<th class="${d === t ? 'today' : ''}">${fmtD(d)}</th>`).join('')}</tr></thead><tbody>
      ${engs.map(p => `<tr><td class="who"><a href="#/engineers/${p.id}" class="row" style="gap:8px;color:inherit;text-decoration:none"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div><b style="font-size:13px">${esc(short(p.name))}</b><div class="sub" style="font-size:11.5px">${p.eng.paused ? 'Paused' : TYPE[p.type]}</div></div></a></td>
        ${days.map(d => `<td class="${d === t ? 'today' : d < t ? 'past' : ''}" data-drop="${p.id}|${d}">${wj.filter(j => j.eng === p.id && j.when.slice(0, 10) === d).sort((a, b) => a.when.localeCompare(b.when)).map(j => chip(j, true)).join('')}${briefs.filter(x => x.v.eng === p.id && x.v.brief.when.slice(0, 10) === d).map(x => `<div class="jb a"><b>Briefing ${x.v.brief.when.slice(11, 16)}</b><span>${esc(x.v.job)} · ${esc(x.s.code)}</span></div>`).join('')}</td>`).join('')}</tr>`).join('')}
      <tr><td class="who"><div class="row" style="gap:8px"><span class="ic b" style="width:28px;height:28px;border-radius:8px"><i data-lucide="siren" style="width:14px;height:14px"></i></span><div><b style="font-size:13px">Break-fix standby</b><div class="sub" style="font-size:11.5px">free for a P1</div></div></div></td>
        ${days.map(d => `<td class="${d === t ? 'today' : ''}"><div class="jb sb"><b>${free(d)} free</b><span>${free(d) ? 'P1 cover kept' : 'no cover'}</span></div></td>`).join('')}</tr>
      <tr class="un"><td class="who"><div class="row" style="gap:8px"><span class="ic a" style="width:28px;height:28px;border-radius:8px"><i data-lucide="inbox" style="width:14px;height:14px"></i></span><div><b style="font-size:13px">Unassigned</b><div class="sub" style="font-size:11.5px">drag onto an engineer</div></div></div></td>
        ${days.map((d, i) => `<td class="${d === t ? 'today' : ''}">${un.filter(j => (j.when && j.when.slice(0, 10) === d) || (!j.when && i === Math.max(0, days.indexOf(t)))).map(j => chip(j, true)).join('')}</td>`).join('')}</tr>
      </tbody></table>
      ${engs.length ? '' : `<div class="empty"><b>No active engineers in ${cc(scl)}</b><div class="sub">Recruit or move engineers in Workforce.</div></div>`}
    </div>
    <div class="legend"><span><i style="background:var(--green)"></i>Preventive maintenance</span><span><i style="background:var(--red)"></i>Break-fix</span><span><i style="background:var(--blue)"></i>Rollout and install</span><span><i style="background:var(--amber)"></i>Briefing call</span><span class="sub">Capacity counts half-day slots, so planned work never takes all the break-fix standby. Recurring maintenance creates its jobs automatically.</span></div>`;
    const v = $('view');
    v.oninput = null;
    v.onchange = e => { if (e.target.dataset.f === 'cl') { scl = e.target.value; viewScheduling(); } };
    v.onclick = e => {
      const w = e.target.closest('[data-wk]'); if (w) { wk = w.dataset.wk === '0' ? 0 : wk + (+w.dataset.wk); viewScheduling(); return; }
      const jb = e.target.closest('[data-job]'); if (jb) { go('#/dispatch/' + jb.dataset.job); return; }
      if (e.target.closest('[data-a=plan]')) openPlan();
    };
    v.ondragstart = e => { const jb = e.target.closest('[data-job]'); if (jb) { e.dataTransfer.setData('text/plain', jb.dataset.job); e.dataTransfer.effectAllowed = 'move'; } };
    v.ondragover = e => { const td = e.target.closest('[data-drop]'); if (td && !td.classList.contains('past')) { e.preventDefault(); v.querySelectorAll('.over').forEach(x => x !== td && x.classList.remove('over')); td.classList.add('over'); } };
    v.ondragleave = e => { const td = e.target.closest('[data-drop]'); if (td && !td.contains(e.relatedTarget)) td.classList.remove('over'); };
    v.ondrop = e => {
      const td = e.target.closest('[data-drop]'); if (!td) return; e.preventDefault();
      const j = job(e.dataTransfer.getData('text/plain')); if (!j) return;
      const [pid, d] = td.dataset.drop.split('|'); const p = person(pid);
      if (d < today()) { toast('That day has passed. Drop the job on today or later.'); viewScheduling(); return; }
      const c = candidates(j).find(x => x.p.id === pid);
      if (c && c.block && !c.fix) { toast(short(p.name) + ' cannot take #' + j.id + ': ' + c.block + '.'); viewScheduling(); return; }
      const prev = JSON.parse(JSON.stringify(j));
      j.when = d + 'T' + (j.when ? j.when.slice(11, 16) : '09:00'); j.eng = pid; if (j.st === 'new' || j.st === 'offered') j.st = 'assigned';
      j.log.push({ t: Date.now(), m: 'Scheduled for ' + p.name + ' on ' + fmtD(d) + ' · written back to Freshservice' });
      syncVisit(j); save(); refreshNav(); viewScheduling();
      toast('#' + j.id + ' moved to ' + short(p.name) + ', ' + fmtD(d) + '.' + (c && c.fix ? ' Site rules must be acknowledged before the visit.' : ''), () => restore(j, prev));
    };
    icons();
  }
  function openPlan() {
    const cs = sites().filter(s => s.cluster === scl);
    const f = { title: '', site: (cs[0] || sites()[0]).code, kind: 'pm', date: addWd(2), time: '09:00', eng: '', rep: '' };
    const draw = () => openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Scheduling</div><div class="h1" style="color:#fff;font-size:24px">Plan work</div><div class="sub" style="color:var(--slate-text)">Creates the job here and the ticket in Freshservice.</div></div>
      <div class="dbody">
        <label class="field"><span>What</span><input class="inp" data-k="title" value="${esc(f.title)}" placeholder="e.g. Quarterly preventive maintenance"></label>
        <div class="fgrid">
          <label class="field"><span>Site</span>${sel('site', sites().map(s => [s.code, s.code + ' · ' + s.city]), f.site, 'data-k="site"')}</label>
          <label class="field"><span>Type</span>${sel('kind', [['pm', 'Preventive maintenance'], ['rollout', 'Rollout'], ['install', 'Install']], f.kind, 'data-k="kind"')}</label>
          <label class="field"><span>Date</span><input class="inp" type="date" data-k="date" value="${f.date}"></label>
          <label class="field"><span>Start</span><input class="inp" type="time" data-k="time" value="${f.time}"></label>
          <label class="field"><span>Engineer</span>${sel('eng', [['', 'Leave unassigned'], ...people().filter(p => p.stage === 'active' && p.cluster === site(f.site).cluster).map(p => [p.id, p.name])], f.eng, 'data-k="eng"')}</label>
          <label class="field"><span>Repeat</span>${sel('rep', [['', 'Once'], ['Monthly', 'Monthly · next 3'], ['Quarterly', 'Quarterly · next 3']], f.rep, 'data-k="rep"')}</label>
        </div>
        <div class="alert info"><i data-lucide="phone-call"></i><div>A briefing call is due 2–3 days before each visit. It shows on the site page and in this calendar once booked.</div></div>
      </div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="pGo"><i data-lucide="calendar-plus"></i>Create</button></div>`, dr => {
      dr.oninput = e => { const k = e.target.dataset.k; if (k) f[k] = e.target.value; };
      dr.onchange = e => { const k = e.target.dataset.k; if (k) { f[k] = e.target.value; if (k === 'site') { f.eng = ''; draw(); } } };
      dr.onclick = e => {
        if (!e.target.closest('#pGo')) return;
        if (!f.title.trim()) { toast('Add what the work is.'); dr.querySelector('[data-k=title]').focus(); return; }
        const n = f.rep ? 3 : 1, step = f.rep === 'Monthly' ? 1 : 3, ids = [];
        for (let i = 0; i < n; i++) {
          const d = new Date(f.date + 'T12:00'); d.setMonth(d.getMonth() + i * step); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1);
          const id = String(D().seq++);
          const j = { id, title: f.title.trim(), site: f.site, pri: 'Planned', kind: f.kind, sla: 0, opened: Date.now(), skills: [], spare: null, st: f.eng ? 'assigned' : 'new', eng: f.eng || null, when: ymd(d) + 'T' + f.time, gates: {}, offers: [], log: [{ t: Date.now(), m: 'Planned in Crew · ticket #' + id + ' created in Freshservice' }], paused: 0, pausedAt: null, desc: f.rep ? f.rep + ' visit ' + (i + 1) + ' of 3' : '', report: null, recur: f.rep || null };
          D().jobs.push(j); syncVisit(j); ids.push('#' + id);
        }
        save(); closeDrawer(); refreshNav(); viewScheduling();
        toast(ids.join(', ') + ' planned' + (f.eng ? '' : ' and waiting in Unassigned') + '.');
      };
    });
    draw();
  }

  /* ================= DISPATCH (D-07, D-08, D-12) ================= */
  let dsel = null, dmap = null, dtab = 'open';
  const INBOX = { open: ['Needs dispatch', j => j.st === 'new' || j.st === 'offered'], live: ['Live today', j => ['assigned', 'enroute', 'onsite'].includes(j.st) && j.when && dayDiff(j.when) <= 0], review: ['Reports to review', j => j.st === 'review'], later: ['Upcoming', j => j.st === 'assigned' && j.when && dayDiff(j.when) > 0] };
  const priOrder = j => ({ P1: 0, P2: 1, P3: 2, Planned: 3 })[j.pri];
  function viewDispatch(arg) {
    const jobs = D().jobs;
    if (arg) dsel = decodeURIComponent(arg).replace('#', '');
    let j = dsel && job(dsel);
    const list = jobs.filter(INBOX[dtab][1]).sort((a, b) => priOrder(a) - priOrder(b) || (slaLeft(a) ?? 9e12) - (slaLeft(b) ?? 9e12) || String(a.when).localeCompare(String(b.when)));
    if (!j) { j = list[0] || jobs.find(INBOX.open[1]); if (j) dsel = j.id; }
    const ago = Math.max(1, Math.round((Date.now() - D().sync) / 1000));
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Service delivery</div><h1 class="h1">Dispatch</h1></div><div class="row" style="gap:8px;flex-wrap:wrap"><span class="badge ok"><i data-lucide="refresh-cw"></i>Freshservice synced ${ago < 60 ? ago + ' s' : Math.round(ago / 60) + ' min'} ago</span><button class="btn sec sm" data-a="sync"><i data-lucide="refresh-cw"></i>Sync now</button></div></div>
    <div class="dsp">
      <aside class="inbox" aria-label="Jobs inbox">
        <div class="chips" role="group" aria-label="Inbox filter">${Object.entries(INBOX).map(([k, [l, f]]) => `<button class="chipf ${dtab === k ? 'on' : ''}" data-tab="${k}">${l} ${jobs.filter(f).length}</button>`).join('')}</div>
        ${list.length ? list.map(x => `<button class="tk ${x.id === dsel ? 'on' : ''}" data-sel="${x.id}"><div class="row between"><span class="badge ${PRI[x.pri]}">${x.pri}</span>${x.st === 'new' || x.st === 'offered' ? slaPill(x) : `<span class="badge ${ST[x.st][0]}">${ST[x.st][1]}</span>`}</div><b>${esc(x.title)}</b><div class="sub">#${x.id} · ${esc(x.site)} · ${cc(site(x.site)?.cluster || '')}${x.eng ? ' · ' + esc(short(person(x.eng).name)) : ''}</div></button>`).join('') : `<div class="empty card"><div class="ic g"><i data-lucide="check-check"></i></div><b>Nothing here</b><div class="sub">${dtab === 'open' ? 'Every ticket has an engineer.' : 'Try another filter.'}</div></div>`}
      </aside>
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0" id="dpanel">${j ? (j.st === 'new' || j.st === 'offered' ? panelMatch(j) : panelJob(j)) : '<div class="card empty"><b>No job selected</b></div>'}</div>
    </div>`;
    const v = $('view');
    v.oninput = null; v.onchange = null;
    v.onclick = e => {
      const t = e.target.closest('[data-tab]'); if (t) { dtab = t.dataset.tab; dsel = null; api.replace('#/dispatch'); viewDispatch(); return; }
      const s = e.target.closest('[data-sel]'); if (s) { dsel = s.dataset.sel; api.replace('#/dispatch/' + dsel); viewDispatch(); if (innerWidth < 1000) $('dpanel').scrollIntoView({ behavior: 'smooth' }); return; }
      if (e.target.closest('[data-a=sync]')) { syncNow(); return; }
      if (j) panelClick(e, j);
    };
    if (j && (j.st === 'new' || j.st === 'offered')) drawMap(j);
    icons(); startTick();
  }
  function syncNow() {
    const pool = [{ title: 'Printer VLAN down', site: 'DEMO-NUE-005', pri: 'P2', sla: 8, skills: ['Cisco R&S'], spare: null, desc: 'Printers on floor 2 lost their VLAN after a change.' },
      { title: 'Fibre break in riser', site: 'DEMO-KOE-014', pri: 'P1', sla: 4, skills: ['Fibre'], spare: 'LC-LC-3M', desc: 'Riser fibre between B1-COM and 3F-IDF shows no light.' },
      { title: 'New AP mounting', site: 'DEMO-BON-007', pri: 'P3', sla: 0, skills: ['Meraki'], spare: 'MR46', desc: 'Mount and connect two new access points in the canteen.' }];
    const x = pool[D().pool % pool.length]; D().pool++;
    const id = String(D().seq++);
    D().jobs.push({ id, st: 'new', kind: 'breakfix', opened: Date.now(), eng: null, when: null, gates: {}, offers: [], log: [{ t: Date.now(), m: 'Ticket #' + id + ' synced from Freshservice' }], paused: 0, pausedAt: null, report: null, ...JSON.parse(JSON.stringify(x)) });
    D().sync = Date.now(); dtab = 'open'; dsel = id; save(); refreshNav();
    api.replace('#/dispatch/' + id); viewDispatch();
    toast('1 new ticket from Freshservice: #' + id + ' · ' + x.title + '.');
  }
  function siteBadges(s, j) {
    const RB = { escort: ['bad', 'user-round-check', 'Escort only'], material: ['warn', 'cable', 'Materials rule'], photo: ['bad', 'camera-off', 'Photo consent'], ppe: ['neu', 'hard-hat', 'PPE'], other: ['neu', 'info', 'Site rule'] };
    return (s.rules || []).map(r => `<span class="badge ${RB[r.k][0]}" title="${esc(r.t)}"><i data-lucide="${RB[r.k][1]}"></i>${RB[r.k][2]}</span>`).join('') + (j.spare ? `<span class="badge info"><i data-lucide="package"></i>Spare ${esc(j.spare)}</span>` : '') + j.skills.map(x => `<span class="badge neu">${esc(x)}</span>`).join('');
  }
  function panelMatch(j) {
    const s = site(j.site); const list = shortlist(j); const ok = list.filter(c => !c.block);
    const waterfall = ok.slice().sort((a, b) => a.wave - b.wave || a.rank - b.rank).slice(0, 3);
    const offered = j.st === 'offered';
    return `
      <div class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="row between" style="flex-wrap:wrap;gap:10px;align-items:flex-start"><div><div class="sub salc">#${j.id} · ${j.pri}${j.sla ? ' · ' + j.sla + ' h SLA' : ' · next business day'} · ${esc(s.code)} · ${cc(s.cluster)} ${esc(clName(s.cluster))}</div><h2 class="h1" style="font-size:24px">${esc(j.title)}</h2><div class="sub">${esc(j.desc)}</div></div><div class="col" style="align-items:flex-end;gap:6px"><span class="sub">SLA remaining</span>${slaPill(j)}</div></div>
        <div class="mini">${siteBadges(s, j)}</div>
        <div id="dmap" role="img" aria-label="Map of the site and suggested engineers"></div>
      </div>
      ${!ok.length ? `<div class="alert bad"><i data-lucide="user-x"></i><div><b>No engineer can take this job right now</b> · nobody active in reach is free, skilled and cleared for ${esc(s.code)}. Lift a block below, borrow from a neighbouring cluster, or send it to an agency partner.</div></div>` : ''}
      ${offered ? `<div class="alert info"><i data-lucide="send"></i><div class="grow"><b>Offered to ${j.offers.length} engineer${j.offers.length === 1 ? '' : 's'}</b> · ${j.offers.map(o => esc(short(person(o).name))).join(', ')}. The first to accept in the app gets the job; the offer expires in <span class="cd" data-cd="${j.offerExp}">${hm(j.offerExp - Date.now())}</span>.</div><button class="btn sec sm" data-a="withdraw">Withdraw</button></div>` : ''}
      <div class="card" style="padding:8px 14px;overflow-x:auto">
        <div class="row between" style="padding:6px 0 4px;flex-wrap:wrap;gap:8px"><h2 class="h3">Suggested engineers</h2><span class="sub">Ranked by drive time${j.spare ? ' via warehouse ' + esc(whName(s.cluster)) : ''}, skills, site clearance and tier</span></div>
        ${list.length ? `<table class="tbl"><thead><tr><th>Engineer</th><th>Tier</th><th>Drive</th><th>Skills</th><th>Site cleared</th><th>Compliance</th><th></th></tr></thead><tbody>
        ${list.map(c => `<tr style="${c.block ? 'opacity:.62' : ''}"><td><div class="row" style="gap:8px"><span class="av s ${avc(c.p.name)}">${initials(c.p.name)}</span><div><a href="#/engineers/${c.p.id}"><b>${esc(c.p.name)}</b></a><div class="sub">${TYPE[c.p.type]}${c.busy ? ' · on another job' : ''}</div></div></div></td>
          <td><span class="badge ${(H.TIERB || {})[c.t] || 'neu'}">${c.t}</span></td><td style="white-space:nowrap">${c.dm} min</td><td><span class="badge ${c.sk === j.skills.length ? 'ok' : c.sk ? 'warn' : 'bad'}">${c.sk} / ${j.skills.length}</span></td>
          <td>${c.clr === 'ok' ? '<span class="badge ok">Yes</span>' : c.clr === 'ver' ? `<span class="badge warn">Re-ack v${s.ver}</span>` : c.clr === 'ind' ? '<span class="badge bad">Induction</span>' : '<span class="badge bad">No</span>'}</td>
          <td><span class="badge ${c.comp.st}">${esc(c.comp.l)}</span></td>
          <td style="white-space:nowrap;text-align:right">${c.block ? (c.fix ? `<button class="btn sec sm" data-ack="${c.p.id}" title="${esc(c.block)}">Send v${s.ver} to sign</button>` : `<span class="sub" title="${esc(c.block)}">Blocked · ${esc(c.block)}</span>`) : offered ? '' : `<button class="btn ${c === ok[0] ? 'pri' : 'sec'} sm" data-assign="${c.p.id}">Assign</button>`}</td></tr>`).join('')}</tbody></table>` : `<div class="empty"><b>No engineer can take this job</b><div class="sub">Nobody active is close enough, skilled and cleared. Widen the search or use an agency partner.</div></div>`}
      </div>
      ${offered ? '' : `<div class="row" style="justify-content:flex-end;gap:8px;flex-wrap:wrap"><span class="sub" style="margin-right:auto">Waterfall: permanent and retainer first, then Gold contractors, then others.</span><button class="btn sec" data-a="direct" ${ok.length ? '' : 'disabled'}>Assign directly</button><button class="btn pri" data-a="offer" ${waterfall.length ? '' : 'disabled'}><i data-lucide="send"></i>Offer to top ${waterfall.length || 3}</button></div>`}`;
  }
  function drawMap(j) {
    if (dmap) { try { dmap.remove(); } catch (e) { } dmap = null; }
    const el = $('dmap'); if (!el) return;
    const s = site(j.site), sp = GEO[s.city];
    if (!window.L || !sp) { el.innerHTML = '<div class="empty"><b>Map unavailable offline</b><div class="sub">Drive times are in the table below.</div></div>'; return; }
    dmap = L.map(el, { zoomControl: true, scrollWheelZoom: false }).setView(sp, 9);
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, attribution: 'Tiles © Esri' }).addTo(dmap);
    const pts = [sp];
    L.circleMarker(sp, { radius: 10, color: '#fff', weight: 3, fillColor: '#C61A1C', fillOpacity: 1 }).addTo(dmap).bindTooltip(s.code, { permanent: true, direction: 'top', offset: [0, -8] });
    shortlist(j).filter(c => !c.block).slice(0, 4).forEach((c, i) => { const g = GEO[c.p.city]; if (!g) return; const jit = [g[0] + (i % 2 ? .02 : -.02), g[1] + (i > 1 ? .03 : -.03)]; pts.push(jit); L.circleMarker(jit, { radius: 8, color: '#fff', weight: 2, fillColor: '#5E68AA', fillOpacity: .95 }).addTo(dmap).bindTooltip(initials(c.p.name) + ' · ' + c.dm + ' min'); });
    if (pts.length > 1) dmap.fitBounds(pts, { padding: [30, 30], maxZoom: 11 });
  }
  function panelClick(e, j) {
    const s = site(j.site);
    const as = e.target.closest('[data-assign]'); if (as) { const prev = assign(j, as.dataset.assign, 'direct'); viewDispatch(); toast('#' + j.id + ' assigned to ' + person(as.dataset.assign).name + '. Freshservice updated.', () => restore(j, prev)); return; }
    const ak = e.target.closest('[data-ack]'); if (ak) { const pid = ak.dataset.ack; ak.disabled = true; ak.textContent = 'Sent'; toast('Site rules v' + s.ver + ' sent to ' + short(person(pid).name) + ' in the app.'); setTimeout(() => { if (s.cleared[pid]) { s.cleared[pid].ver = s.ver; save(); } if (/^#\/dispatch/.test(location.hash)) viewDispatch(); toast(short(person(pid).name) + ' acknowledged ' + s.code + ' v' + s.ver + ' (demo).'); }, 2500); return; }
    const a = e.target.closest('[data-a]'); if (!a) { gateClick(e, j); return; }
    const k = a.dataset.a;
    if (k === 'direct') { const c = shortlist(j).find(x => !x.block); if (!c) return; const prev = assign(j, c.p.id, 'direct'); viewDispatch(); toast('#' + j.id + ' assigned to ' + c.p.name + '. Freshservice updated.', () => restore(j, prev)); return; }
    if (k === 'offer') {
      const ok = shortlist(j).filter(c => !c.block).sort((a, b) => a.wave - b.wave || a.rank - b.rank).slice(0, 3);
      j.st = 'offered'; j.offers = ok.map(c => c.p.id); j.offerExp = Date.now() + 10 * MIN; j.log.push({ t: Date.now(), m: 'Offered to ' + ok.map(c => c.p.name).join(', ') });
      save(); refreshNav(); viewDispatch(); toast('Offer sent to ' + ok.length + ' engineers in the app.');
      const id = j.id, appAs = (() => { try { return JSON.parse(localStorage.getItem('ncons.crew.app.as')); } catch (e) { return null; } })();
      if (appAs && j.offers.includes(appAs)) { setTimeout(() => toast('Waiting for ' + short(person(appAs).name) + ' to accept in the engineer app.'), 1500); return; }
      setTimeout(() => { const x = job(id); if (!x || x.st !== 'offered') return; const pid = x.offers[0]; assign(x, pid, 'offer'); if (/^#\/dispatch/.test(location.hash)) viewDispatch(); toast(person(pid).name + ' accepted #' + id + ' (demo). Freshservice updated.'); }, 5000);
      return;
    }
    if (k === 'withdraw') { j.st = 'new'; j.offers = []; j.log.push({ t: Date.now(), m: 'Offer withdrawn' }); save(); refreshNav(); viewDispatch(); toast('Offer withdrawn.'); return; }
    gateClick(e, j);
  }

  function panelJob(j) {
    const s = site(j.site), p = person(j.eng);
    const gates = GATES.filter(g => g[0] !== 'wh' || j.spare || j.gates.wh);
    const nextG = gates.find(g => !j.gates[g[0]]);
    const es = D().esc.filter(e => e.job === j.id);
    const ev = [['Site front', 'in', 'building-2'], ['PPE', 'in', 'hard-hat'], ['Toolkit', 'ready', 'backpack'], ['Serial', 'wh', 'scan-barcode'], ['Before', 'work', 'image'], ['After', 'close', 'image']].filter(x => x[1] !== 'wh' || j.spare);
    const photoRule = (s.rules || []).find(r => r.k === 'photo');
    const v = visitOf(j);
    return `
      <div class="card" style="display:flex;flex-direction:column;gap:14px">
        <div class="row between" style="flex-wrap:wrap;gap:12px;align-items:flex-start">
          <div class="row" style="gap:14px">${p ? `<span class="av l ${avc(p.name)}">${initials(p.name)}</span>` : ''}<div><div class="sub salc">#${j.id} · ${esc(s.code)} · ${j.pri}</div><h2 class="h1" style="font-size:24px">${esc(j.title)}</h2><div class="sub">${p ? `<a href="#/engineers/${p.id}">${esc(p.name)}</a> · ${H.tier ? H.tier(p.eng) : ''} · ${TYPE[p.type]}` : 'Unassigned'} · ${fmtW(j.when)}</div></div></div>
          <div class="col" style="align-items:flex-end;gap:6px"><span class="badge ${ST[j.st][0]}">${ST[j.st][1]}</span>${j.sla && j.st !== 'closed' ? `<span class="sub">SLA remaining ${slaPill(j)}</span>` : ''}</div>
        </div>
        <div class="gates" aria-label="Job gates">${gates.map(g => `<i class="${j.gates[g[0]] ? 'd' : g === nextG && j.st !== 'closed' ? 'a' : ''}" title="${g[1]}"></i>`).join('')}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec sm" data-a="call"><i data-lucide="phone"></i>Call engineer</button><button class="btn sec sm" data-a="fs"><i data-lucide="external-link"></i>Open in Freshservice</button><a class="btn sec sm" href="#/sites/${encodeURIComponent(s.code)}"><i data-lucide="map-pin"></i>Site ${esc(s.code)}</a>${['assigned'].includes(j.st) ? '<button class="btn ter sm" data-a="unassign"><i data-lucide="user-x"></i>Unassign</button>' : ''}</div>
      </div>
      ${(s.rules || []).length ? `<div class="alert bad"><i data-lucide="octagon-alert"></i><div><b>Site rules</b> · ${s.rules.map(r => esc(r.t)).join(' · ')}</div></div>` : ''}
      ${v && v.brief.st === 'none' && j.st === 'assigned' ? `<div class="alert warn"><i data-lucide="phone-call"></i><div class="grow"><b>Briefing call not booked</b> · ${j.pri === 'P1' ? 'P1 jobs get a short-form call before the engineer leaves.' : 'book it 2–3 days before the visit.'}</div><a class="btn sec sm" href="#/sites/${encodeURIComponent(s.code)}">Book on site page</a></div>` : ''}
      ${j.st === 'review' && j.report ? reportCard(j) : ''}
      <div class="grid2">
        <section class="card" style="padding:6px 16px"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">Gates</h2>${nextG && !['review', 'closed'].includes(j.st) ? `<button class="btn sec sm" data-a="gate" title="In production the engineer app records this">Record: ${nextG[1]}</button>` : ''}</div>
          <div class="tl">${gates.map(g => { const t = j.gates[g[0]]; const e2 = g[0] === 'in' ? es : []; return `<div class="li2"><div class="ic ${t ? 'g' : g === nextG ? 'b' : ''}" style="${t || g === nextG ? '' : 'background:var(--neutral);color:var(--ink-3)'}"><i data-lucide="${g[2]}"></i></div><div class="grow"><b>${g[0] === 'wh' ? 'Warehouse ' + esc(whName(s.cluster)) : g[1]}</b><div class="sub">${g[0] === 'wh' && t && j.spare ? esc(j.spare) + ' booked out' : g[0] === 'brief' && j.pri === 'P1' ? 'Short-form call for P1' : g[3]}</div></div><span class="sub salc">${t ? esc(t) : g === nextG && j.st !== 'closed' ? 'next' : '—'}</span></div>${e2.map(x => `<div class="li2"><div class="ic r"><i data-lucide="${CAT[x.cat].ic}"></i></div><div class="grow"><a href="#/escalations/${x.id}"><b>Escalation · ${CAT[x.cat].l}</b></a><div class="sub">${x.resolved ? 'Resolved ' + tm(x.resolved) : 'Open · ' + (x.holder || CAT[x.cat].route[x.level][0])}${x.pausedMin ? ' · SLA paused ' + x.pausedMin + ' min' : ''}</div></div><span class="sub salc">${tm(x.raised)}</span></div>`).join('')}`; }).join('')}</div>
        </section>
        <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
          <section class="card"><h2 class="h3" style="margin-bottom:10px">Evidence</h2><div class="ev">${ev.map(x => `<div class="${j.gates[x[1]] ? 'ok' : ''}"><i data-lucide="${j.gates[x[1]] ? 'check' : x[2]}"></i>${x[0]}</div>`).join('')}</div>
            <div class="sub" style="margin-top:10px">Each photo carries time, GPS, job and SALCODE, and is hash-checked. Photos are taken in the app only.</div>
            ${photoRule ? `<div class="sub" style="margin-top:6px"><b>Photo consent:</b> ${j.gates.in ? 'site contact agreed at check-in' : 'ask the site contact at check-in'}</div>` : ''}</section>
          <section class="card"><h2 class="h3" style="margin-bottom:8px">Activity</h2>${j.log.slice().reverse().slice(0, 6).map(l => `<div class="sub" style="padding:3px 0"><span class="salc">${fmtW(stamp(l.t)).replace('Today ', '')}</span> · ${esc(l.m)}</div>`).join('')}</section>
        </div>
      </div>`;
  }
  function reportCard(j) {
    const r = j.report;
    return `<section class="card" style="display:flex;flex-direction:column;gap:6px;box-shadow:0 0 0 2px var(--amber),var(--sh-1)">
      <div class="row between" style="flex-wrap:wrap;gap:8px"><h2 class="h3">Work report · #${j.id}</h2><span class="badge ${r.q >= 85 ? 'ok' : 'warn'}">Quality ${r.q}</span></div>
      <dl class="rep" style="margin:0"><dt>Summary</dt><dd>${esc(r.sum)}</dd><dt>Devices</dt><dd>${esc(r.dev)}</dd><dt>Tests</dt><dd>${r.tests.map(t => `<span class="badge ok" style="margin-right:4px"><i data-lucide="check"></i>${esc(t)}</span>`).join('')}</dd><dt>Outcome</dt><dd><b>${esc(r.out)}</b> · ${esc(r.cause)}</dd><dt>Sign-off</dt><dd>${esc(r.sign)}</dd></dl>
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:8px;flex-wrap:wrap"><span class="sub" style="margin-right:auto">Approval closes the Freshservice ticket and releases invoicing.</span><button class="btn sec" data-a="return"><i data-lucide="undo-2"></i>Return to engineer</button><button class="btn ok" data-a="approve"><i data-lucide="check"></i>Approve report</button></div>
    </section>`;
  }
  function gateClick(e, j) {
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a, s = site(j.site);
    if (k === 'call') { toast('Calling ' + (person(j.eng)?.name || 'the engineer') + ' … (demo, no call is made)'); return; }
    if (k === 'fs') { toast('In production this opens ticket #' + j.id + ' in Freshservice.'); return; }
    if (k === 'unassign') { const prev = JSON.parse(JSON.stringify(j)); j.eng = null; j.st = 'new'; j.gates = {}; j.log.push({ t: Date.now(), m: 'Unassigned · back to the dispatch inbox' }); syncVisit(j); save(); refreshNav(); dtab = 'open'; viewDispatch(); toast('#' + j.id + ' is back in Needs dispatch.', () => restore(j, prev)); return; }
    if (k === 'gate') {
      const gates = GATES.filter(g => g[0] !== 'wh' || j.spare || j.gates.wh); const g = gates.find(x => !j.gates[x[0]]); if (!g) return;
      if (['work', 'close'].includes(g[0]) && D().esc.some(x => x.job === j.id && !x.resolved)) { toast('Resolve the open escalation on #' + j.id + ' first.'); return; }
      j.gates[g[0]] = tm(Date.now());
      if (g[0] === 'brief') { const v = visitOf(j); if (v) { v.brief = { st: 'done', when: stamp(Date.now()) }; } }
      if (g[0] === 'wh' && j.spare) { const w = D().inv.wh[s.cluster]; const it = w && w[j.spare]; if (it && it.on > 0) { it.on--; const serial = 'FOC' + (2500 + Math.floor(Math.random() * 400)) + 'Z'; D().inv.out.push({ serial, sku: j.spare, wh: s.cluster, pid: j.eng, job: j.id, out: today(), due: addWd(2), st: 'out' }); j.gates.wh = tm(Date.now()) + ' · ' + serial; } }
      if (g[0] === 'ready') j.st = 'enroute';
      if (g[0] === 'in') j.st = 'onsite';
      if (g[0] === 'close') { j.st = 'review'; j.report = j.report || { q: 88, sum: (j.desc || j.title) + ' Work completed to the method of procedure.', dev: j.spare ? '1× ' + j.spare + ' fitted' : 'No hardware swap', tests: ['Link up', 'Ping', 'Client confirmed'], out: 'Resolved', cause: 'No follow-up.', sign: (s.contacts[0]?.n || 'Site contact') + ' · ' + tm(Date.now()) }; }
      j.log.push({ t: Date.now(), m: g[1] + ' recorded by the engineer app (demo)' });
      save(); refreshNav(); viewDispatch(); toast(g[1] + ' recorded for #' + j.id + '.'); return;
    }
    if (k === 'approve') { j.st = 'closed'; j.log.push({ t: Date.now(), m: 'Report approved · Freshservice ticket closed · invoicing released' }); dropQueue(j.id); save(); refreshNav(); dtab = 'review'; api.replace('#/dispatch/' + j.id); viewDispatch(); toast('Report approved. Ticket #' + j.id + ' closed in Freshservice and invoicing released.'); return; }
    if (k === 'return') {
      openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Work report · #${j.id}</div><div class="h1" style="color:#fff;font-size:24px">Return to engineer</div></div>
        <div class="dbody"><label class="field"><span>What needs fixing</span><textarea class="inp" id="rWhy" rows="4" placeholder="e.g. Add the after photo of rack A3 and the serial of the fitted switch."></textarea></label></div>
        <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="rGo">Return report</button></div>`, dr => {
        dr.onclick = ev => { if (!ev.target.closest('#rGo')) return; const why = dr.querySelector('#rWhy').value.trim(); if (!why) { toast('Say what needs fixing.'); return; } j.st = 'onsite'; delete j.gates.close; j.log.push({ t: Date.now(), m: 'Report returned: ' + why }); save(); closeDrawer(); refreshNav(); viewDispatch(); toast('Report returned to ' + short(person(j.eng).name) + ' in the app.'); };
      });
    }
  }

  /* ================= ESCALATIONS (D-09) ================= */
  let showResolved = false;
  function viewEscalations(arg) {
    checkEsc();
    const all = D().esc, open = openEsc();
    const ackOver = open.filter(e => !e.ack && Date.now() > escDue(e)).length;
    const list = (showResolved ? all : open).slice().sort((a, b) => !!a.resolved - !!b.resolved || escDue(a) - escDue(b));
    const pausedToday = all.reduce((a, e) => a + (e.pausedMin || 0), 0);
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Service delivery</div><h1 class="h1">Escalations</h1></div><button class="btn sec" data-a="sim" title="In production engineers raise these from the app"><i data-lucide="plus"></i>Simulate engineer escalation</button></div>
    <div class="kpis">
      <div class="kpi"><small>Open</small><b style="color:${open.length ? 'var(--red-ink)' : 'inherit'}">${open.length}</b></div>
      <div class="kpi"><small>Waiting for acknowledgement</small><b>${open.filter(e => !e.ack).length}</b></div>
      <div class="kpi"><small>Escalated a level</small><b>${open.filter(e => e.level > 0).length}</b></div>
      <div class="kpi"><small>SLA paused (client cause)</small><b>${pausedToday} <span class="sub">min</span></b></div>
      <div class="kpi"><small>Resolved</small><b>${all.filter(e => e.resolved).length}</b></div>
    </div>
    <div class="toolbar"><label class="row" style="gap:6px;font-size:13px"><input type="checkbox" data-f="res" ${showResolved ? 'checked' : ''}>Show resolved</label><div class="grow"></div><span class="sub">Acknowledge in 5 minutes and have a resolution plan in 30. Missed timers escalate to the next level automatically.</span></div>
    <div class="card" style="padding:6px 14px;overflow-x:auto">${list.length ? `<table class="tbl"><thead><tr><th>Timer</th><th>Category</th><th>Job and site</th><th>Engineer</th><th>Holder</th><th>Next level</th><th></th></tr></thead><tbody>
      ${list.map(e => { const j = job(e.job), s = site(j.site), r = CAT[e.cat].route; const due = escDue(e); return `<tr class="click" data-esc="${e.id}" style="${e.resolved ? 'opacity:.6' : ''}">
        <td style="white-space:nowrap">${e.resolved ? '<span class="badge ok">Resolved</span>' : `<span class="timer ${Date.now() > due ? 'r' : 'a'}" data-cd="${due}">${hm(due - Date.now())}</span><div class="sub" style="font-size:11px">${e.ack ? 'plan due' : 'acknowledge'}</div>`}</td>
        <td><span class="badge ${e.cat === 'safety' || e.cat === 'access' ? 'bad' : 'warn'}"><i data-lucide="${CAT[e.cat].ic}"></i>${CAT[e.cat].l}</span></td>
        <td><b class="salc">#${j.id}</b> · ${esc(j.title)}<div class="sub salc">${esc(s.code)}</div></td>
        <td>${esc(short(person(j.eng)?.name || '—'))}</td>
        <td>${e.holder ? esc(e.holder) : `<span class="badge bad">${esc(r[e.level][0])} · not taken</span>`}</td>
        <td class="sub">${e.resolved ? '—' : r[e.level + 1] ? esc(r[e.level + 1][0]) + (e.ack ? ' if no plan' : ' when timer ends') : 'Top of matrix'}</td>
        <td style="text-align:right;white-space:nowrap">${e.resolved ? '' : e.ack ? '<button class="btn sec sm" data-open="' + e.id + '">Open</button>' : '<button class="btn pri sm" data-take="' + e.id + '">Take</button>'}</td></tr>`; }).join('')}
      </tbody></table>` : `<div class="empty"><div class="ic g"><i data-lucide="check-check"></i></div><b>No open escalations</b><div class="sub">Engineers raise issues from the app; they appear here with timers.</div></div>`}</div>
    <section class="card"><h2 class="h3" style="margin-bottom:10px">Escalation matrix · demo client</h2>
      <div style="display:flex;flex-direction:column;gap:8px">${Object.values(CAT).map(c => `<div class="route"><span class="badge neu" style="min-width:110px"><i data-lucide="${c.ic}"></i>${c.l}</span>${c.route.map((x, i) => `${i ? '<i data-lucide="arrow-right" style="width:14px;height:14px;color:var(--ink-3)"></i>' : ''}<span>${esc(x[0])}${x[1] ? ' <span class="sub">(' + x[1] + ' min)</span>' : ''}</span>`).join('')}</div>`).join('')}</div>
      <div class="sub" style="margin-top:10px">Set per client and site in Clients and SLAs (Phase 6).</div></section>`;
    const v = $('view');
    v.oninput = null;
    v.onchange = e => { if (e.target.dataset.f === 'res') { showResolved = e.target.checked; viewEscalations(); } };
    v.onclick = e => {
      const tk = e.target.closest('[data-take]'); if (tk) { e.stopPropagation(); take(tk.dataset.take); viewEscalations(); openEsc1(tk.dataset.take); return; }
      const r = e.target.closest('[data-esc]'); if (r) { openEsc1(r.dataset.esc); return; }
      if (e.target.closest('[data-a=sim]')) simulate();
    };
    icons(); startTick();
    if (arg) { api.replace('#/escalations'); setTimeout(() => openEsc1(arg), 0); }
  }
  function take(id) { const e = D().esc.find(x => x.id === id); if (!e || e.ack) return; e.ack = Date.now(); e.holder = CAT[e.cat].route[e.level][0] + ' · you'; e.log.push({ t: e.ack, m: 'Taken by Demo user' }); dropQueue(e.id); save(); refreshNav(); toast('You own this escalation. Engineer notified; a resolution plan is due in 30 minutes.'); }
  function simulate() {
    const used = new Set(openEsc().map(e => e.job));
    const j = D().jobs.find(x => ['onsite', 'enroute'].includes(x.st) && !used.has(x.id));
    if (!j) { toast('No engineer is on site without an open escalation.'); return; }
    const cats = ['notready', 'parts', 'overrun']; const cat = cats[D().esc.length % cats.length];
    const notes = { notready: 'Comms room locked and the site contact is not answering.', parts: 'Spare is the wrong model. Need a C9300-48P, not -24P.', overrun: 'Work will run 90 minutes over; the change window ends at 17:00.' };
    const now = Date.now();
    D().esc.push({ id: 'e' + (D().esc.length + 1) + '_' + (now % 1e4), job: j.id, cat, raised: now, levelAt: now, level: 0, ack: null, holder: null, note: notes[cat], photo: cat !== 'overrun', paused: false, pausedAt: null, resolved: null, log: [{ t: now, m: 'Raised by ' + short(person(j.eng).name) + ' from site' }] });
    j.log.push({ t: now, m: 'Escalation raised · ' + CAT[cat].l });
    save(); refreshNav(); viewEscalations(); toast(short(person(j.eng).name) + ' raised ' + CAT[cat].l + ' at ' + j.site + '.');
  }
  function openEsc1(id) {
    const e = D().esc.find(x => x.id === id); if (!e) return;
    const j = job(e.job), s = site(j.site), p = person(j.eng), r = CAT[e.cat].route;
    const contact = s.contacts[0];
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)"><span class="salc">#${j.id} · ${esc(s.code)}</span></div><div class="h1" style="color:#fff;font-size:24px">${CAT[e.cat].l}</div><div class="sub" style="color:var(--slate-text)">${esc(p?.name || '')} · raised ${tm(e.raised)}${e.resolved ? ' · resolved ' + tm(e.resolved) : ''}</div></div>
      <div class="dbody">
        <div class="route">${r.map((x, i) => `${i ? '<i data-lucide="arrow-right" style="width:14px;height:14px;color:var(--ink-3)"></i>' : ''}<span class="badge ${i < e.level ? 'neu' : i === e.level ? 'info on' : 'neu'}">${esc(x[0])}</span>`).join('')}</div>
        ${e.resolved ? '' : `<div class="row" style="gap:8px"><span class="sub">${e.ack ? 'Resolution plan due' : 'Acknowledge within'}</span><span class="timer ${Date.now() > escDue(e) ? 'r' : 'a'}" data-cd="${escDue(e)}">${hm(escDue(e) - Date.now())}</span></div>`}
        <div class="sl">From the engineer</div>
        <div class="card" style="padding:12px 14px;display:flex;gap:12px;align-items:flex-start">${e.photo ? '<div class="ic b" style="width:64px;height:64px;border-radius:12px"><i data-lucide="image"></i></div>' : ''}<div><div class="sub"><i data-lucide="mic" style="width:13px;height:13px;vertical-align:-2px"></i> Voice note → text</div><div style="margin-top:4px">“${esc(e.note)}”</div></div></div>
        <div class="sl">History</div>
        ${e.log.map(l => `<div class="sub"><span class="salc">${tm(l.t)}</span> · ${esc(l.m)}</div>`).join('')}
        ${e.resolved ? '' : `<label class="field" style="margin-top:6px"><span>Resolution note</span><textarea class="inp" id="eNote" rows="3" placeholder="e.g. Escort arrived 08:49, engineer in the comms room."></textarea></label>`}
      </div>
      ${e.resolved ? '' : `<div class="dfoot" style="flex-wrap:wrap">${e.ack ? '' : '<button class="btn pri" data-x="take">Take</button>'}<button class="btn sec" data-x="call"><i data-lucide="phone"></i>Call ${contact ? esc(contact.n) : 'site'}</button>${e.cat !== 'technical' ? `<button class="btn sec" data-x="pause"><i data-lucide="${e.paused ? 'play' : 'pause'}"></i>${e.paused ? 'Resume SLA' : 'Pause SLA (client cause)'}</button>` : ''}${r[e.level + 1] ? `<button class="btn ter" data-x="up"><i data-lucide="arrow-up"></i>Escalate</button>` : ''}<div class="grow"></div><button class="btn ok" data-x="resolve"><i data-lucide="check"></i>Resolve</button></div>`}`, dr => {
      dr.onclick = ev => {
        const b = ev.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, now = Date.now();
        if (x === 'take') { take(e.id); }
        if (x === 'call') { toast('Calling ' + (contact ? contact.n : 'the site') + ' … (demo, no call is made)'); return; }
        if (x === 'pause') {
          if (!e.paused) { e.paused = true; e.pausedAt = now; j.pausedAt = now; e.log.push({ t: now, m: 'SLA paused · client cause' }); toast('SLA paused for #' + j.id + '. The reason is recorded for the client report.'); }
          else { const m = Math.round((now - e.pausedAt) / MIN); e.pausedMin = (e.pausedMin || 0) + m; j.paused += now - e.pausedAt; j.pausedAt = null; e.paused = false; e.pausedAt = null; e.log.push({ t: now, m: 'SLA resumed after ' + m + ' min' }); toast('SLA resumed.'); }
        }
        if (x === 'up') { e.level++; e.levelAt = now; e.ack = null; e.holder = null; e.log.push({ t: now, m: 'Escalated to ' + r[e.level][0] }); toast('Escalated to ' + r[e.level][0] + '. They are notified now.'); }
        if (x === 'resolve') {
          const note = dr.querySelector('#eNote').value.trim(); if (!note) { toast('Add a short resolution note.'); dr.querySelector('#eNote').focus(); return; }
          if (e.paused) { const m = Math.round((now - e.pausedAt) / MIN); e.pausedMin = (e.pausedMin || 0) + m; j.paused += now - e.pausedAt; j.pausedAt = null; e.paused = false; }
          e.resolved = now; if (!e.ack) e.ack = now; e.log.push({ t: now, m: 'Resolved: ' + note }); j.log.push({ t: now, m: 'Escalation resolved · ' + CAT[e.cat].l }); dropQueue(e.id);
          save(); closeDrawer(); refreshNav(); api.rerender(); toast(CAT[e.cat].l + ' at ' + s.code + ' resolved. Engineer notified.'); return;
        }
        save(); refreshNav(); api.rerender(); openEsc1(e.id);
      };
    });
    startTick();
  }

  /* ================= INVENTORY (D-11) ================= */
  let iwh = '12';
  function viewInventory() {
    const inv = D().inv, w = inv.wh[iwh], t = today();
    const outW = inv.out.filter(o => o.wh === iwh && o.st === 'out');
    const fittedW = inv.out.filter(o => o.wh === iwh && o.st === 'fitted');
    const over = overdueOut(), low = belowMin();
    const rmaOpen = inv.rma.filter(x => x.stage < RMA.length - 1);
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Service delivery</div><h1 class="h1">Inventory and spares</h1></div><button class="btn pri" data-a="out"><i data-lucide="scan-line"></i>Book out a spare</button></div>
    ${over.map(o => `<div class="alert bad"><i data-lucide="package-x"></i><div class="grow"><b>Spare not returned</b> · ${esc(SKU[o.sku])} <span class="salc">${esc(o.serial)}</span> · ${esc(person(o.pid)?.name || '')} · job #${esc(o.job)} · ${-dayDiff(o.due)} day${-dayDiff(o.due) === 1 ? '' : 's'} overdue · warehouse ${esc(whName(o.wh))}</div><button class="btn sec sm" data-chase="${esc(o.serial)}">Chase</button></div>`).join('')}
    <div class="chips" role="group" aria-label="Warehouse">${CLUSTERS.map(([c, , w2]) => { const n = Object.values(inv.wh[c]).filter(x => x.on < x.min).length; return `<button class="chipf ${iwh === c ? 'on' : ''}" data-wh="${c}">${w2} · ${cc(c)}${n ? ' <span class="badge bad" style="padding:0 6px;margin-left:4px">' + n + '</span>' : ''}</button>`; }).join('')}</div>
    <div class="kpis">
      <div class="kpi"><small>In stock · ${esc(whName(iwh))}</small><b>${Object.values(w).reduce((a, x) => a + x.on, 0)}</b></div>
      <div class="kpi"><small>Out with engineers</small><b>${outW.length}</b></div>
      <div class="kpi"><small>Returns overdue (all)</small><b style="color:${over.length ? 'var(--red-ink)' : 'inherit'}">${over.length}</b></div>
      <div class="kpi"><small>Below minimum (all)</small><b style="color:${low.length ? 'var(--amber-ink)' : 'inherit'}">${low.length}</b></div>
      <div class="kpi"><small>Open RMAs</small><b>${rmaOpen.length}</b></div>
    </div>
    <div class="grid2">
      <section class="card" style="padding:6px 14px;overflow-x:auto"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">Stock · warehouse ${esc(whName(iwh))}</h2><span class="sub">Minimum per warehouse triggers reorder</span></div>
        <table class="tbl"><thead><tr><th>Item</th><th class="num">On hand</th><th class="num">Min</th><th>Status</th><th></th></tr></thead><tbody>
        ${Object.entries(w).map(([k, x]) => `<tr><td><b>${esc(SKU[k])}</b><div class="sub salc">${esc(k)}</div></td><td class="num"><b>${x.on}</b></td><td class="num">${x.min}</td><td>${x.ordered ? `<span class="badge info">${x.ordered} on order</span>` : x.on < x.min ? '<span class="badge bad">Reorder</span>' : '<span class="badge ok">OK</span>'}</td><td style="text-align:right;white-space:nowrap">${x.ordered ? `<button class="btn ter sm" data-recv="${k}">Receive</button>` : x.on < x.min ? `<button class="btn sec sm" data-order="${k}">Reorder ${x.min * 2 - x.on}</button>` : ''}</td></tr>`).join('')}
        </tbody></table></section>
      <div style="display:flex;flex-direction:column;gap:16px;min-width:0">
        <section class="card" style="padding:6px 14px;overflow-x:auto"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">Out with engineers</h2><span class="sub">Owned until fitted or returned</span></div>
          ${outW.length + fittedW.length ? `<table class="tbl"><thead><tr><th>Serial</th><th>Engineer</th><th>Job</th><th>Due back</th><th></th></tr></thead><tbody>
          ${outW.concat(fittedW).map(o => `<tr><td><b class="salc">${esc(o.serial)}</b><div class="sub">${esc(o.sku)}</div></td><td>${esc(short(person(o.pid)?.name || '—'))}</td><td>${job(o.job) ? `<a href="#/dispatch/${esc(o.job)}" class="salc">#${esc(o.job)}</a>` : '<span class="salc">#' + esc(o.job) + '</span>'}</td><td>${o.st === 'fitted' ? '<span class="badge ok"><i data-lucide="check"></i>Fitted</span>' : o.due < t ? `<span class="badge bad">${-dayDiff(o.due)} d over</span>` : fmtD(o.due)}</td>
            <td style="text-align:right;white-space:nowrap">${o.st === 'out' ? `<button class="btn ter sm" data-fit="${esc(o.serial)}">Fitted</button><button class="btn ter sm" data-ret="${esc(o.serial)}">Returned</button><button class="btn ter sm" data-faulty="${esc(o.serial)}" title="Part was faulty">Faulty</button>` : ''}</td></tr>`).join('')}
          </tbody></table>` : '<div class="empty"><b>Nothing out</b></div>'}</section>
        <section class="card" style="padding:6px 14px"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">RMA chain of custody</h2></div>
          ${inv.rma.length ? inv.rma.map(x => `<div class="li2"><div class="ic ${x.stage === RMA.length - 1 ? 'g' : 'a'}"><i data-lucide="${x.weee ? 'recycle' : 'package-open'}"></i></div><div class="grow"><b class="salc">${esc(x.serial)}</b> · ${esc(x.sku)}<div class="sub">${esc(short(person(x.pid)?.name || ''))} · #${esc(x.job)} · ${esc(whName(x.wh))}</div><div class="stepper" style="margin-top:6px">${RMA.map((st, i) => `<span class="${i < x.stage ? 'd' : i === x.stage ? 'a' : ''}">${x.weee && i === RMA.length - 1 ? 'WEEE disposal' : st}</span>`).join('')}</div></div>${x.stage < RMA.length - 1 ? `<div class="col" style="gap:4px"><button class="btn sec sm" data-rma="${esc(x.serial)}">Next step</button>${x.stage === 0 ? `<button class="btn ter sm" data-weee="${esc(x.serial)}">WEEE</button>` : ''}</div>` : ''}</div>`).join('') : '<div class="empty"><b>No RMAs</b></div>'}</section>
      </div>
    </div>
    <div class="sub">Flow: warehouse check-in (GPS) → scan serial → booked out → fitted or returned → RMA. Overdue returns alert the dispatcher after 2 working days.</div>`;
    const v = $('view');
    v.oninput = null; v.onchange = null;
    v.onclick = e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset; const inv2 = D().inv;
      const o = s => inv2.out.find(x => x.serial === s);
      if (d.wh) { iwh = d.wh; viewInventory(); return; }
      if (d.a === 'out') { openBookOut(); return; }
      if (d.chase) { dropQueue(d.chase); save(); refreshNav(); toast('Return reminder sent to ' + short(person(o(d.chase).pid).name) + ' in the app.'); return; }
      if (d.order) { const it = inv2.wh[iwh][d.order]; it.ordered = it.min * 2 - it.on; save(); refreshNav(); viewInventory(); toast('Purchase request for ' + it.ordered + '× ' + d.order + ' sent to the supplier portal.'); return; }
      if (d.recv) { const it = inv2.wh[iwh][d.recv]; it.on += it.ordered; it.ordered = 0; save(); refreshNav(); viewInventory(); toast('Stock received into ' + whName(iwh) + '.'); return; }
      if (d.fit) { const x = o(d.fit); x.st = 'fitted'; dropQueue(x.serial); save(); refreshNav(); viewInventory(); toast(x.serial + ' marked fitted on #' + x.job + '.'); return; }
      if (d.ret) { const x = o(d.ret); x.st = 'returned'; inv2.wh[x.wh][x.sku].on++; dropQueue(x.serial); save(); refreshNav(); viewInventory(); toast(x.serial + ' returned to ' + whName(x.wh) + ' stock.'); return; }
      if (d.faulty) { const x = o(d.faulty); x.st = 'rma'; inv2.rma.unshift({ serial: x.serial, sku: x.sku, wh: x.wh, pid: x.pid, job: x.job, stage: 0, d: today(), weee: false }); dropQueue(x.serial); save(); refreshNav(); viewInventory(); toast(x.serial + ' logged as faulty. RMA started.'); return; }
      if (d.rma) { const x = inv2.rma.find(r => r.serial === d.rma); x.stage++; save(); viewInventory(); toast(x.serial + ': ' + RMA[x.stage] + '.'); return; }
      if (d.weee) { const x = inv2.rma.find(r => r.serial === d.weee); x.weee = true; x.stage = RMA.length - 1; save(); viewInventory(); toast(x.serial + ' sent for WEEE disposal. Certificate filed.'); return; }
    };
    icons();
  }
  function openBookOut() {
    const f = { wh: iwh, sku: Object.keys(SKU)[0], serial: '', pid: '', job: '' };
    const draw = () => openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Inventory and spares</div><div class="h1" style="color:#fff;font-size:24px">Book out a spare</div><div class="sub" style="color:var(--slate-text)">Engineers do this in the app after a GPS check-in at the warehouse.</div></div>
      <div class="dbody"><div class="fgrid">
        <label class="field"><span>Warehouse</span>${sel('wh', CLUSTERS.map(([c, , w]) => [c, w + ' · ' + cc(c)]), f.wh, 'data-k="wh"')}</label>
        <label class="field"><span>Item</span>${sel('sku', Object.entries(SKU).map(([k, l]) => [k, l + ' (' + D().inv.wh[f.wh][k].on + ')']), f.sku, 'data-k="sku"')}</label>
        <label class="field"><span>Serial</span><input class="inp" data-k="serial" value="${esc(f.serial)}" placeholder="Scan or type"></label>
        <label class="field"><span>Engineer</span>${sel('pid', [['', 'Choose'], ...people().filter(p => p.stage === 'active').map(p => [p.id, p.name])], f.pid, 'data-k="pid"')}</label>
        <label class="field" style="grid-column:1/-1"><span>Job</span>${sel('job', [['', 'Choose'], ...D().jobs.filter(j => j.st !== 'closed' && j.eng).map(j => [j.id, '#' + j.id + ' · ' + j.title + ' · ' + j.site])], f.job, 'data-k="job"')}</label>
      </div></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><div class="grow"></div><button class="btn pri" id="bGo"><i data-lucide="scan-line"></i>Book out</button></div>`, dr => {
      dr.oninput = e => { const k = e.target.dataset.k; if (k) f[k] = e.target.value; };
      dr.onchange = e => { const k = e.target.dataset.k; if (!k) return; f[k] = e.target.value; if (k === 'wh') draw(); if (k === 'job' && f.job && !f.pid) { f.pid = job(f.job).eng; draw(); } };
      dr.onclick = e => {
        if (!e.target.closest('#bGo')) return;
        const it = D().inv.wh[f.wh][f.sku];
        if (!f.serial.trim() || !f.pid || !f.job) { toast('Serial, engineer and job are all needed.'); return; }
        if (it.on < 1) { toast('None in stock at ' + whName(f.wh) + '.'); return; }
        it.on--; D().inv.out.push({ serial: f.serial.trim().toUpperCase(), sku: f.sku, wh: f.wh, pid: f.pid, job: f.job, out: today(), due: addWd(2), st: 'out' });
        const j = job(f.job); if (j) j.log.push({ t: Date.now(), m: f.sku + ' ' + f.serial.trim().toUpperCase() + ' booked out at ' + whName(f.wh) });
        iwh = f.wh; save(); closeDrawer(); refreshNav(); viewInventory(); toast(f.serial.trim().toUpperCase() + ' booked out to ' + short(person(f.pid).name) + '. Due back in 2 working days if unused.');
      };
    });
    draw();
  }

  /* ---------- Action centre items worked out from jobs and stock ---------- */
  // Contract rules behind these items: engineer details 5 days before a visit, replacement within
  // 2 business hours of a no-show, late client cancellations are billable, out-of-hours work needs the
  // client PM's approval, and nothing is invoiced before the client signs it off.
  const HOUR = 60 * MIN, DAYMS = 24 * HOUR;
  function addBizHours(from, h) { // 08:00–17:00, Monday to Friday
    let t = from, left = h * HOUR;
    for (let i = 0; i < 500 && left > 0; i++) {
      const d = new Date(t), wd = d.getDay(), hr = d.getHours() + d.getMinutes() / 60;
      if (wd === 0 || wd === 6 || hr >= 17) { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); t = +d; continue; }
      if (hr < 8) { d.setHours(8, 0, 0, 0); t = +d; continue; }
      const end = new Date(t); end.setHours(17, 0, 0, 0);
      const step = Math.min(left, +end - t); t += step; left -= step;
    }
    return t;
  }
  function actions() {
    if (!D()) return [];
    const now = Date.now(), out = [];
    const nm = id => { const p = person(id); return p ? short(p.name) : 'no engineer'; };
    const live = j => !['closed', 'review'].includes(j.st);
    D().jobs.forEach(j => {
      const w = j.when ? Date.parse(j.when) : NaN, d = new Date(w), wd = d.getDay(), hr = d.getHours();
      const base = { job: j.id, go: '#/dispatch/' + j.id };
      if (['assigned', 'offered', 'enroute'].includes(j.st) && j.eng && w < now - 15 * MIN && w > now - DAYMS && !(j.gates && j.gates.in))
        out.push(Object.assign({ id: 'ns-' + j.id, sev: 'r', ic: 'user-x', contract: true, tag: 'urgent', t: 'Engineer not on site · replace within 2 business hours', s: `#${j.id} · ${j.site} · ${nm(j.eng)} was due ${tm(w)} · half-day penalty if no one reports`, due: addBizHours(w, 2), acts: ['call', 'swap'] }, base));
      if (['assigned', 'offered'].includes(j.st) && j.eng && w > now && w - now < 5 * DAYMS && !j.confirmed)
        out.push(Object.assign({ id: 'cf-' + j.id, sev: 'a', ic: 'mail-check', contract: true, tag: 'today', t: 'Send engineer details to the client', s: `#${j.id} · ${j.site} · ${nm(j.eng)} · visit ${fmtW(j.when)} · the contract asks for 5 days' notice`, due: w - 5 * DAYMS, acts: ['confirm'] }, base));
      if (live(j) && j.st !== 'onsite' && w > now && (hr < 8 || hr >= 17 || wd === 0 || wd === 6) && !j.ooh) {
        const we = wd === 0 || wd === 6;
        out.push(Object.assign({ id: 'oh-' + j.id, sev: 'a', ic: 'moon', contract: true, tag: 'today', t: (we ? 'Weekend' : 'Out-of-hours') + ' visit needs the client PM\'s approval', s: `#${j.id} · ${j.site} · ${fmtW(j.when)} · billed at ${we ? '2×' : '1.5×'} the day rate`, acts: ['ooh'] }, base));
      }
      if (j.cancel && j.cancel.by === 'client' && !j.cancel.billed && w - j.cancel.at < DAYMS)
        out.push(Object.assign({ id: 'lc-' + j.id, sev: 'a', ic: 'calendar-x', contract: true, tag: 'week', t: 'Client cancelled less than 24 hours ahead · day rate billable', s: `#${j.id} · ${j.title} · ${j.site} · cancelled ${Math.max(1, Math.round((w - j.cancel.at) / HOUR))} h before the visit`, acts: ['bill'] }, base));
      if (j.st === 'closed' && !j.cancel && !j.signoff)
        out.push(Object.assign({ id: 'so-' + j.id, sev: 'b', ic: 'file-signature', contract: true, tag: 'week', t: 'Client sign-off needed before invoicing', s: `#${j.id} · ${j.title} · ${j.site}`, acts: ['signoff'] }, base));
      if (j.st === 'review')
        out.push(Object.assign({ id: 'rv-' + j.id, sev: 'a', ic: 'file-check', tag: 'today', t: 'Work report to review', s: `#${j.id} · ${j.title} · ${j.site}${j.gates && j.gates.close ? ' · closed ' + j.gates.close : ''}`, acts: ['review'] }, base));
      if (live(j) && j.spare && !(j.gates && j.gates.wh)) {
        const s = site(j.site), it = s && D().inv.wh[s.cluster] && D().inv.wh[s.cluster][j.spare];
        if (it && it.on < 1) out.push(Object.assign({ id: 'sp-' + j.id, sev: w - now < 2 * DAYMS ? 'r' : 'a', ic: 'package-x', tag: 'today', t: 'Spare out of stock for a job', s: `#${j.id} · ${j.spare} · none in warehouse ${whName(s.cluster)}`, acts: ['reorder'] }, base, { go: '#/inventory' }));
      }
      if (j.hyper && j.hyper.open > 0)
        out.push(Object.assign({ id: 'hc-' + j.id, sev: 'b', ic: 'life-buoy', contract: true, tag: 'today', t: `Hypercare · ${j.hyper.open} open user issue${j.hyper.open === 1 ? '' : 's'}`, s: `#${j.id} · ${j.site} · keep the issue tracker up to date for the client PM`, acts: ['hyper'] }, base));
    });
    return out;
  }
  // Runs an Action centre button on a job. Returns the message and an undo, or null.
  function act(id, a) {
    const j = job(id.slice(id.indexOf('-') + 1)); if (!j) return null;
    const log = m => j.log.push({ t: Date.now(), m });
    const set = (k, v, m, msg) => { const old = j[k]; j[k] = v; log(m); save(); return { msg, undo: () => { j[k] = old; j.log.pop(); save(); } }; };
    if (a === 'confirm') return set('confirmed', Date.now(), 'Engineer details sent to the client', 'Engineer details for #' + j.id + ' marked as sent to the client.');
    if (a === 'ooh') return set('ooh', 'approved', 'Out-of-hours visit approved by the client PM', 'Out-of-hours visit #' + j.id + ' marked as approved by the client PM.');
    if (a === 'signoff') return set('signoff', Date.now(), 'Client signed off the work', '#' + j.id + ' signed off by the client. It can now be invoiced.');
    if (a === 'bill') { const old = j.cancel; return set('cancel', Object.assign({}, j.cancel, { billed: true }), 'Late cancellation added to billing', 'Day rate for #' + j.id + ' added to billing.') || old; }
    return null;
  }

  /* ---------- shell hooks ---------- */
  function counts() {
    if (!D()) return {};
    checkEsc();
    return { dispatch: D().jobs.filter(j => j.st === 'new').length, escalations: openEsc().length, inventory: overdueOut().length };
  }
  function kpi() {
    if (!D()) return null;
    const risk = D().jobs.filter(j => !['closed', 'review'].includes(j.st) && j.sla && slaLeft(j) < 3600e3).length;
    return { esc: openEsc().length, risk };
  }
  function search() {
    if (!D()) return [];
    return D().jobs.filter(j => j.st !== 'closed').map(j => ({ g: 'Jobs', ic: 'ticket', t: '#' + j.id + ' · ' + j.title + ' · ' + j.site, h: j.pri + ' · ' + ST[j.st][1], go: () => go('#/dispatch/' + j.id) }));
  }
  function profileExtra(p) {
    if (!D() || !p.eng) return '';
    const js = D().jobs.filter(j => j.eng === p.id && j.st !== 'closed').sort((a, b) => String(a.when).localeCompare(String(b.when)));
    const sp = D().inv.out.filter(o => o.pid === p.id && o.st === 'out');
    if (!js.length && !sp.length) return '';
    return `<section class="card" style="padding:6px 16px"><div class="row between" style="padding:10px 0 4px"><h2 class="h3">Jobs and spares</h2><a class="btn ter sm" href="#/scheduling">Scheduling</a></div>
      ${js.map(j => `<a class="li2" href="#/dispatch/${j.id}" style="color:inherit;text-decoration:none"><div class="ic ${KIND[j.kind][1] === 'r' ? 'r' : KIND[j.kind][1] === 'g' ? 'g' : 'b'}"><i data-lucide="${j.kind === 'breakfix' ? 'wrench' : j.kind === 'pm' ? 'repeat' : 'boxes'}"></i></div><div class="grow"><b>#${j.id} · ${esc(j.title)}</b><div class="sub">${esc(j.site)} · ${fmtW(j.when)}</div></div><span class="badge ${ST[j.st][0]}">${ST[j.st][1]}</span></a>`).join('')}
      ${sp.map(o => `<div class="li2"><div class="ic ${o.due < today() ? 'r' : 'a'}"><i data-lucide="package"></i></div><div class="grow"><b class="salc">${esc(o.serial)}</b> · ${esc(o.sku)}<div class="sub">Spare out for #${esc(o.job)}</div></div><span class="badge ${o.due < today() ? 'bad' : 'neu'}">${o.due < today() ? -dayDiff(o.due) + ' d overdue' : 'Due ' + fmtD(o.due)}</span></div>`).join('')}
    </section>`;
  }

  return { views: { scheduling: viewScheduling, dispatch: viewDispatch, escalations: viewEscalations, inventory: viewInventory }, seed, counts, kpi, search, profileExtra, actions, act };
};
