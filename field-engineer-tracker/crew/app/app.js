/* NCONS Crew · Phase 5 · Engineer app (mobile). Built from wireframes M-01 to M-14 and the mobile visual design.
   Shares the demo data with the desk app (localStorage ncons.crew.demo.v1) and syncs live between tabs.
   Demo data only: people, sites, tickets and serials are fictional. Camera, GPS and calls are simulated. */
(function () {
  'use strict';
  const STORE = 'ncons.crew.demo.v1', AS = 'ncons.crew.app.as', TKEY = 'ncons.crew.theme';
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
  let S = ls.get(STORE, null);
  if (!S || !S.queue || !S.people || !S.sites || !S.kb || !S.dl) { location.replace('../?seedfor=app'); return; }
  const save = () => ls.set(STORE, S);
  const DAY = 864e5, MIN = 6e4;
  const pad = n => String(n).padStart(2, '0');
  const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => ymd(new Date());
  const tm = ms => { const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const stamp = ms => { const d = new Date(ms); return ymd(d) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
  const addWd = n => { const d = new Date(); let k = 0; while (k < n) { d.setDate(d.getDate() + 1); if (![0, 6].includes(d.getDay())) k++; } return ymd(d); };
  const dayDiff = s => Math.round((new Date(s.slice(0, 10) + 'T12:00') - new Date(today() + 'T12:00')) / DAY);
  const fmtD = s => { if (!s) return '—'; const d = new Date(s.slice(0, 10) + 'T12:00'); return Math.abs(d - Date.now()) > 200 * DAY ? d.toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  const fmtW = s => { if (!s) return 'Not scheduled'; const d = dayDiff(s); return (d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : fmtD(s)) + (s.length > 10 ? ' ' + s.slice(11, 16) : ''); };
  const hm = ms => { if (ms <= 0) return '00:00'; const m = Math.floor(ms / MIN); return m >= 60 ? Math.floor(m / 60) + 'h ' + pad(m % 60) + 'm' : pad(m) + ':' + pad(Math.floor(ms / 1000) % 60); };
  const daysTo = d => Math.round((new Date(d.slice(0, 10) + 'T12:00') - Date.now()) / DAY);
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const short = n => { const [a, b] = n.split(' '); return a + (b ? ' ' + b[0] + '.' : ''); };
  const eur = n => '€ ' + Math.round(n).toLocaleString('en-GB');
  const people = () => S.people;
  const person = id => people().find(p => p.id === id);
  const site = c => S.sites.find(s => s.code === c);
  const job = id => S.dl.jobs.find(j => j.id === String(id));
  const engineers = () => people().filter(p => p.stage === 'active' && p.eng);
  let meId = ls.get(AS, null);
  if (!person(meId) || !person(meId).eng) { meId = (people().find(p => p.name === 'Lena Hoffmann') || engineers()[0]).id; ls.set(AS, meId); }
  const me = () => person(meId);
  const TYPE = { permanent: 'Permanent', parttime: 'Part-time', fixedterm: 'Fixed-term', retainer: 'Retainer', contractor: 'Contractor', agency: 'Via agency', adhoc: 'Ad-hoc' };
  const CL = { '10': 'Hamburg', '11': 'Berlin', '12': 'Cologne', '13': 'Frankfurt', '14': 'Munich', 'CH02': 'Nuremberg' };
  const WH = { '10': 'Hamburg', '11': 'Berlin', '12': 'Köln', '13': 'Frankfurt', '14': 'München', 'CH02': 'Nürnberg' };
  const cc = c => /^\d/.test(c) ? 'C' + c : c;
  const GEO = { Cologne: [50.94, 6.96], 'Düsseldorf': [51.23, 6.78], Bonn: [50.74, 7.10], Essen: [51.46, 7.01], Dortmund: [51.51, 7.47], Hamburg: [53.55, 10.0], Kiel: [54.32, 10.13], Bremen: [53.08, 8.80], 'Lübeck': [53.87, 10.69], Berlin: [52.52, 13.40], Potsdam: [52.40, 13.07], Leipzig: [51.34, 12.37], 'Frankfurt am Main': [50.11, 8.68], Frankfurt: [50.11, 8.68], Mainz: [50.0, 8.27], Wiesbaden: [50.08, 8.24], Darmstadt: [49.87, 8.65], Mannheim: [49.49, 8.47], Munich: [48.14, 11.58], Augsburg: [48.37, 10.9], Ingolstadt: [48.77, 11.42], Nuremberg: [49.45, 11.08] };
  const km = (a, b) => { if (!a || !b) return 400; const R = 6371, r = x => x * Math.PI / 180, dl = r(b[0] - a[0]), dn = r(b[1] - a[1]); const h = Math.sin(dl / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const drive = (p, s, spare) => { let m = Math.round(km(GEO[p.city], GEO[s.city]) * 1.3 / 75 * 60) + 12; if (spare) m += Math.round((s.whKm || 10) * 1.3 / 40 * 60) + 6; return m; };
  const score = e => Math.round(.25 * e.ontime + .25 * e.ftf + .2 * (e.rating / 5 * 100) + .15 * e.ppe + .15 * e.report);
  const tier = e => e.jobs < 5 ? 'New' : (s => s >= 88 ? 'Gold' : s >= 80 ? 'Silver' : s >= 70 ? 'Bronze' : 'Watch')(score(e));
  const SKU = { 'C9300-48P': 'Cisco C9300-48P switch', 'C9200-24P': 'Cisco C9200-24P switch', 'SFP-10G-SR': 'SFP-10G-SR optic', 'MR46': 'Meraki MR46 access point', 'LC-LC-3M': 'Corning LC-LC 3 m lead', 'PSU-715W': '715 W power supply' };
  const CAT = { access: ['No access', 'door-closed', 'Dispatcher'], technical: ['Technical', 'cpu', 'NOC'], parts: ['Parts', 'package-x', 'Dispatcher'], notready: ['Site not ready', 'construction', 'Dispatcher'], scope: ['Out of scope', 'file-question', 'PM'], overrun: ['Running over', 'hourglass', 'Dispatcher'] };
  const NEXT = { access: 'PM in 5 min', technical: 'Tech lead in 5 min', parts: 'Warehouse lead in 5 min', notready: 'PM in 5 min', scope: 'Client manager in 5 min', overrun: 'PM in 5 min' };
  const icons = () => { if (window.lucide) lucide.createIcons({ attrs: { 'stroke-width': 1.75 } }); };

  /* ---------- sync with the desk app in other tabs ---------- */
  window.addEventListener('storage', e => {
    if (e.key === STORE && e.newValue) { try { S = JSON.parse(e.newValue); render(true); } catch (x) { } }
    if (e.key === TKEY) applyTheme();
  });
  function applyTheme() { const raw = (() => { try { return localStorage.getItem(TKEY) || 'auto'; } catch (e) { return 'auto'; } })(); const d = raw === 'dark' || (raw === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); document.documentElement.setAttribute('data-theme', d ? 'dark' : 'light'); }

  /* ---------- toast ---------- */
  let tt = null;
  function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, 3400); }

  /* ---------- my data ---------- */
  const myJobs = () => S.dl.jobs.filter(j => j.eng === meId && j.st !== 'closed').sort((a, b) => String(a.when).localeCompare(String(b.when)));
  const myOffers = () => S.dl.jobs.filter(j => j.st === 'offered' && (j.offers || []).includes(meId));
  const activeJob = () => { const j = myJobs(); return j.find(x => x.st === 'onsite') || j.find(x => x.st === 'enroute') || j.find(x => x.st === 'assigned' && x.when && dayDiff(x.when) <= 0) || j.find(x => x.st === 'assigned'); };
  const openEscFor = j => S.dl.esc.filter(e => e.job === j.id && !e.resolved);
  const visitOf = j => { const s = site(j.site); return s ? s.visits.find(v => v.job === '#' + j.id) : null; };
  function syncVisit(j) {
    const s = site(j.site); if (!s) return;
    let v = visitOf(j);
    if (!j.eng || !j.when) { if (v) s.visits.splice(s.visits.indexOf(v), 1); return; }
    if (!v) { v = { id: 'v' + j.id, job: '#' + j.id, title: j.title, when: j.when, eng: j.eng, brief: { st: 'none' } }; s.visits.push(v); }
    v.when = j.when; v.eng = j.eng; v.title = j.title;
  }
  const log = (j, m) => j.log.push({ t: Date.now(), m });
  const audience = d => {
    if (d.aud === 'desk') return false;
    if (d.aud === 'all') return true;
    if (d.aud.startsWith('cluster:')) return me().cluster === d.aud.slice(8);
    if (d.aud.startsWith('site:')) { const s = site(d.aud.slice(5)); return !!(s && s.cleared[meId]); }
    return false;
  };
  const isDone = d => { const r = (S.kb.receipts[d.id] || {})[meId]; return r && r.ver === d.ver; };
  const myDocs = () => S.kb.docs.filter(audience);
  const dueDocs = () => myDocs().filter(d => !isDone(d) && d.kind !== 'template' && d.kind !== 'sop');
  const clearSt = (s, pid) => { const c = s.cleared[pid]; if (!c) return null; if (!c.ind) return ['bad', 'Induction due']; if (c.ver !== s.ver) return ['warn', 'Re-acknowledge v' + s.ver]; return ['ok', 'Cleared']; };
  const mySites = () => S.sites.filter(s => s.cleared[meId] || myJobs().some(j => j.site === s.code));
  const outSpares = () => S.dl.inv.out.filter(o => o.pid === meId && o.st === 'out');
  const expiring = () => (me().eng.certs || []).filter(c => c.exp && daysTo(c.exp) <= 30);
  function nextStep(j) {
    const s = site(j.site);
    if (j.st === 'offered') return { k: 'offer', l: 'New job offer', btn: 'View offer' };
    if (j.st === 'review') return { k: 'done', l: 'Report sent · waiting for approval' };
    if (!j.gates.acc) return { k: 'pack', l: 'Read and acknowledge the job pack', btn: 'Open job pack' };
    if (!j.gates.brief) { const v = visitOf(j); return { k: 'brief', l: v && v.brief.st === 'booked' ? 'Briefing call ' + fmtW(v.brief.when) : 'Service desk briefing call', btn: 'Briefing details' }; }
    if (!j.gates.ready) return { k: 'ready', l: 'Leave by ' + leaveBy(j), btn: 'Slide to start ready check', slide: true };
    if (j.spare && !j.gates.wh) return { k: 'wh', l: 'Collect ' + j.spare + ' at warehouse ' + WH[s.cluster], btn: 'Warehouse check-in' };
    if (!j.gates.in) return { k: 'checkin', l: 'Check in at ' + s.code, btn: 'Start check-in' };
    if (!j.gates.work) return { k: 'work', l: 'Work steps', btn: 'Continue work steps' };
    return { k: 'report', l: 'Work report and sign-off', btn: 'Write work report' };
  }
  const GATES = ['acc', 'brief', 'ready', 'wh', 'in', 'work', 'close'];
  const gateBar = j => `<div class="gates">${GATES.filter(g => g !== 'wh' || j.spare || j.gates.wh).map(g => `<i class="${j.gates[g] ? 'd' : ''}"></i>`).join('')}</div>`;
  function leaveBy(j) { if (!j.when || j.when.length < 16) return 'the morning'; const s = site(j.site); const t = new Date(j.when).getTime() - (drive(me(), s, !!(j.spare && !j.gates.wh)) + 10) * MIN; return dayDiff(j.when) === 0 ? tm(t) : fmtD(j.when) + ' ' + tm(t); }
  function mop(j) {
    if (j.kind === 'pm') return [['Visual inspection of the comms room'], ['Clean filters and check fans'], ['Firmware check against the baseline'], ['UPS self-test'], ['Photo of the rack after', 'photo']];
    if (j.kind === 'rollout' || j.kind === 'install') return [['Check materials against the list'], ['Photo of the area before', 'photo'], ['Install and label to the drawing'], ['Test every link'], ['Photo after', 'photo']];
    if (j.spare) return [['Call NOC on arrival at the rack'], ['Photo of the rack before', 'photo'], ['Remove the faulty part · scan old serial', 'old'], ['Fit the spare · scan new serial', 'new'], ['NOC confirms service'], ['Photo of the rack after', 'photo']];
    return [['Call NOC on arrival'], ['Photo before', 'photo'], ['Diagnose and fix'], ['Test with NOC'], ['Photo after', 'photo']];
  }

  const VIEWS = {};
  /* ---------- router ---------- */
  const route = () => { const p = (location.hash.replace(/^#\/?/, '') || 'today').split('/'); return { k: p[0], a: decodeURIComponent(p.slice(1).join('/')) }; };
  const go = h => { if (location.hash === h) render(); else location.hash = h; };
  window.addEventListener('hashchange', () => render());
  const TABS = [['today', 'Today', 'sun'], ['sites', 'Sites', 'map-pin'], ['training', 'Training', 'graduation-cap'], ['me', 'Profile', 'user-round']];
  let ui = {};   // transient per-screen state
  let lastKey = '';

  function render(fromSync) {
    const r = route(); const key = r.k + '/' + r.a;
    if (key !== lastKey) { ui = {}; lastKey = key; }
    const V = VIEWS[r.k] || VIEWS.today;
    const out = V(r.a);
    const tab = out.tab || (TABS.find(t => t[0] === r.k) ? r.k : null);
    const scr = $('scr');
    const bd = scr.querySelector('.bd'); const keep = fromSync && bd ? bd.scrollTop : 0;
    scr.innerHTML = `<div class="sb" aria-hidden="true"><span id="clock">${tm(Date.now())}</span><span class="isl"></span><span class="ind"><i data-lucide="signal"></i><i data-lucide="wifi"></i><i data-lucide="battery-full"></i></span></div>
      <div class="hd ${out.hdc || ''}">${out.back ? `<button class="bk" data-go="${out.back}" aria-label="Back"><i data-lucide="chevron-left"></i></button>` : `<div class="mb"><img src="${window.NCONS_LOGO}" alt="NCONS logo"><b>NCONS</b> Crew<span class="grow"></span><button class="bell" data-go="#/feed" aria-label="Activity"><i data-lucide="bell"></i>${pinned().length ? '<span class="dot"></span>' : ''}</button></div>`}${out.hd}</div>
      <div class="bd ${out.bdc || ''}">${out.bd}</div>
      ${out.foot ? `<div class="foot">${out.foot}</div>` : ''}
      ${out.noTabs ? '' : `<nav class="tabs" aria-label="App">${TABS.map(([k, l, ic]) => `<a href="#/${k}" class="${tab === k ? 'on' : ''}" ${tab === k ? 'aria-current="page"' : ''}><i data-lucide="${ic}"></i>${l}</a>`).join('')}</nav>`}
      ${ui.sheet ? `<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"><div class="grab"></div>${ui.sheet}</div>` : ''}`;
    if (keep) scr.querySelector('.bd').scrollTop = keep;
    document.title = (out.title || 'NCONS Crew') + ' · NCONS Crew';
    icons(); if (out.after) out.after(scr); renderSide();
  }

  /* ================= TODAY (M-01) ================= */
  function pinned() {
    const a = [];
    myOffers().forEach(j => a.push({ ic: 'bell-ring', c: 'b', t: 'New job offer · #' + j.id, s: j.title + ' · ' + j.site, go: '#/offer/' + j.id }));
    outSpares().forEach(o => a.push({ ic: 'package', c: o.due < today() ? 'r' : 'a', t: (o.due < today() ? 'Return overdue · ' : 'Return or fit by ' + fmtD(o.due) + ' · ') + o.sku, s: 'SN ' + o.serial + ' · job #' + o.job, go: '#/spares' }));
    dueDocs().forEach(d => a.push({ ic: 'graduation-cap', c: 'a', t: (d.kind === 'briefing' ? 'Acknowledge · ' : d.kind === 'sitepack' ? 'Site pack · ' : 'Training · ') + d.title, s: d.mins + ' min · v' + d.ver, go: '#/doc/' + d.id }));
    expiring().forEach(c => a.push({ ic: 'shield-alert', c: daysTo(c.exp) < 0 ? 'r' : 'a', t: c.n + (daysTo(c.exp) < 0 ? ' expired' : ' expires in ' + daysTo(c.exp) + ' d'), s: 'Upload the renewal to keep getting jobs', go: '#/me' }));
    return a;
  }
  VIEWS.today = () => {
    const p = me(), j = activeJob(), offers = myOffers(), js = myJobs();
    const todayJobs = js.filter(x => x.when && dayDiff(x.when) === 0);
    const briefs = S.sites.flatMap(s => s.visits.filter(v => v.eng === meId && v.brief.st === 'booked' && v.brief.when && dayDiff(v.brief.when) >= 0));
    const h = new Date().getHours();
    const ns = j && nextStep(j);
    const later = js.filter(x => x !== j).slice(0, 4);
    const leave = j && ns && ns.k === 'ready' && j.when && j.when.length > 15 ? new Date(j.when).getTime() - (drive(p, site(j.site), !!j.spare) + 10) * MIN : null;
    return {
      title: 'Today',
      hd: `<div class="sub">${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${esc(p.name.split(' ')[0])} · ${new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
        <div class="row" style="gap:6px;flex-wrap:wrap"><span class="chip">${todayJobs.length} job${todayJobs.length === 1 ? '' : 's'} today</span><span class="chip">${briefs.length} briefing${briefs.length === 1 ? '' : 's'}</span><span class="chip ${tier(p.eng) === 'Gold' ? 'gold' : ''}">${tier(p.eng)}</span></div>
        <div class="qa">${[['checkin', 'map-pin-check', 'Check in'], ['spares', 'package', 'Spares'], ['report', 'file-text', 'Report'], ['help', 'life-buoy', 'Help']].map(([k, ic, l]) => `<button data-qa="${k}"><span class="${k === 'help' ? 'r' : ''}"><i data-lucide="${ic}"></i></span>${l}</button>`).join('')}</div>`,
      bd: `${leave && leave - Date.now() < 60 * MIN && leave > Date.now() - 30 * MIN ? `<div class="notif"><img src="${window.NCONS_LOGO}" alt=""><div><b>Leave in ${Math.max(0, Math.round((leave - Date.now()) / MIN))} minutes</b><div class="sub">${j.spare ? 'Collect ' + esc(j.spare) + ' at warehouse ' + WH[site(j.site).cluster] + ' first. ' : ''}Site ${esc(j.site)}.</div></div></div>` : ''}
        ${offers.map(o => `<button class="mcard offer" data-go="#/offer/${o.id}"><div class="ic b"><i data-lucide="bell-ring"></i></div><div class="grow"><b>New job offer · ${esc(o.pri)}</b><div class="sub">${esc(o.title)} · ${esc(o.site)}</div></div><span class="timer" data-cd="${o.offerExp || Date.now()}">${hm((o.offerExp || 0) - Date.now())}</span></button>`).join('')}
        ${j ? `<div class="hero-card"><span class="l">Next step · #${j.id} · ${esc(j.pri)}</span><div class="big">${esc(ns.l)}</div><span class="l">${esc(j.title)} · ${esc(j.site)}${j.when ? ' · ' + fmtW(j.when) : ''}</span>${gateBar(j)}
          ${openEscFor(j).length ? `<span class="l" style="color:#fff"><i data-lucide="siren" style="width:13px;height:13px;vertical-align:-2px"></i> Escalation open · ${esc(openEscFor(j)[0].holder || 'waiting for the dispatcher')}</span>` : ''}
          ${ns.slide ? slider('Slide to start ready check', 'ready:' + j.id) : ns.btn ? `<button class="slider btnish" data-step="${j.id}"><span class="k"><i data-lucide="arrow-right"></i></span><span class="t">${esc(ns.btn)}</span></button>` : ''}</div>`
          : `<div class="card empty"><div class="ic g"><i data-lucide="coffee"></i></div><b>No job right now</b><div class="sub">Offers appear here with a timer. Keep notifications on.</div></div>`}
        ${later.length ? `<div class="sl">Later</div><div class="feed">${later.map(x => `<button class="li" data-go="#/job/${x.id}"><div class="ic ${x.kind === 'breakfix' ? 'r' : x.kind === 'pm' ? 'g' : 'b'}"><i data-lucide="${x.kind === 'breakfix' ? 'wrench' : x.kind === 'pm' ? 'repeat' : 'boxes'}"></i></div><div class="grow"><b>${esc(x.title)}</b><div class="sub">${fmtW(x.when)} · ${esc(x.pri)} · ${esc(x.site)}</div></div><i data-lucide="chevron-right" class="chev"></i></button>`).join('')}</div>` : ''}
        ${briefs.length ? `<div class="sl">Briefing calls</div><div class="feed">${briefs.map(v => `<div class="li"><div class="ic a"><i data-lucide="phone-call"></i></div><div class="grow"><b>Briefing call · ${fmtW(v.brief.when)}</b><div class="sub">${esc(v.job)} · ${esc(v.title)}</div></div></div>`).join('')}</div>` : ''}`
    };
  };
  function slider(label, act) { return `<div class="slider" data-slide="${act}" role="button" tabindex="0" aria-label="${esc(label)}"><span class="k"><i data-lucide="chevrons-right"></i></span><span class="t">${esc(label)}</span></div>`; }

  /* ================= JOB (router to the right gate) ================= */
  VIEWS.job = id => {
    const j = job(id); if (!j) return VIEWS.today();
    const s = site(j.site), ns = nextStep(j);
    return {
      title: '#' + j.id, back: '#/today', tab: 'today',
      hd: `<div class="sub">#${j.id} · ${esc(j.pri)} · ${esc(s.code)}</div><div class="t s">${esc(j.title)}</div><div class="sub">${fmtW(j.when)} · ${esc(s.city)}</div>${gateBar(j)}`,
      bd: `<div class="hero-card"><span class="l">Next step</span><div class="big">${esc(ns.l)}</div>${ns.btn ? `<button class="slider btnish" data-step="${j.id}"><span class="k"><i data-lucide="arrow-right"></i></span><span class="t">${esc(ns.btn)}</span></button>` : ''}</div>
        <button class="mcard" data-go="#/pack/${j.id}"><div class="ic b"><i data-lucide="book-open"></i></div><div class="grow"><b>Job pack</b><div class="sub">Site rules, scope, steps, contacts</div></div><i data-lucide="chevron-right" class="chev"></i></button>
        <button class="mcard" data-go="#/site/${encodeURIComponent(s.code)}"><div class="ic b"><i data-lucide="map-pin"></i></div><div class="grow"><b>${esc(s.code)}</b><div class="sub">${esc(s.addr)}</div></div><i data-lucide="chevron-right" class="chev"></i></button>
        <div class="sl">Timeline</div><div class="feed">${j.log.slice().reverse().slice(0, 8).map(l => `<div class="li"><div class="grow"><div class="sub">${fmtW(stamp(l.t))}</div>${esc(l.m)}</div></div>`).join('')}</div>`
    };
  };
  function goStep(j) {
    const ns = nextStep(j);
    const m = { offer: '#/offer/', pack: '#/pack/', brief: '#/brief/', ready: '#/ready/', wh: '#/wh/', checkin: '#/checkin/', work: '#/work/', report: '#/report/', done: '#/job/' };
    go(m[ns.k] + j.id);
  }

  /* ================= OFFER (M-02) ================= */
  VIEWS.offer = id => {
    const j = job(id);
    if (!j || j.st !== 'offered' || !(j.offers || []).includes(meId)) return { title: 'Offer', back: '#/today', hd: '<div class="t s">Offer no longer open</div>', bd: `<div class="card empty"><b>${j && j.eng === meId ? 'This job is yours' : 'Someone else took it or it was withdrawn'}</b><div class="sub">Check Today for your next step.</div></div>` };
    const s = site(j.site), p = me(), left = (j.offerExp || Date.now()) - Date.now(), frac = Math.max(0, Math.min(1, left / (10 * MIN)));
    const read = (j.packRead || []).includes(meId);
    const rules = s.rules || [];
    return {
      title: 'Job offer', noTabs: true, hdc: 'center',
      hd: `<span class="eyebrow">New job offer</span><div class="ring"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="48" fill="none" stroke="rgba(255,255,255,.16)" stroke-width="8"/><circle cx="55" cy="55" r="48" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-dasharray="301.6" stroke-dashoffset="${(301.6 * (1 - frac)).toFixed(1)}"/></svg><div><b data-cd="${j.offerExp}">${hm(left)}</b><span class="sub">to accept</span></div></div>
        <div class="t s">${esc(j.title)} · ${esc(j.pri)}</div><span class="sub">${esc(s.code)} · ${esc(s.city)} · ${drive(p, s, !!j.spare)} min drive</span>`,
      bd: `<div class="feed">
          ${j.spare ? `<div class="li"><div class="ic b"><i data-lucide="package"></i></div><div class="grow"><b>Collect ${esc(j.spare)}</b><div class="sub">Warehouse ${WH[s.cluster]}, on your way</div></div></div>` : ''}
          ${rules.map(r => `<div class="li"><div class="ic r"><i data-lucide="${r.k === 'escort' ? 'user-round-check' : r.k === 'photo' ? 'camera-off' : r.k === 'material' ? 'cable' : 'info'}"></i></div><div class="grow"><b>${esc(r.t)}</b><div class="sub">Site rule</div></div></div>`).join('')}
          <div class="li"><div class="ic a"><i data-lucide="hard-hat"></i></div><div class="grow"><b>${esc((s.hs.ppe || []).join(', ') || 'Standard PPE')}</b><div class="sub">PPE for this site</div></div></div>
          ${['contractor', 'agency', 'adhoc'].includes(p.type) ? `<div class="li"><div class="ic g"><i data-lucide="euro"></i></div><div class="grow"><b>Rate card ${esc(j.pri)}${j.pri === 'P1' ? ' · uplift applies' : ''}</b><div class="sub">Paid through the supplier portal</div></div></div>` : ''}
        </div>
        <button class="mbtn o" data-go="#/pack/${j.id}"><i data-lucide="${read ? 'check' : 'book-open'}"></i>${read ? 'Job pack read' : 'Read job pack first'}</button>`,
      foot: `<div class="row2"><button class="mbtn o" data-act="decline:${j.id}">Decline</button><button class="mbtn p" data-act="accept:${j.id}" ${read ? '' : 'disabled'}>Accept</button></div>`
    };
  };

  /* ================= JOB PACK (M-03) ================= */
  VIEWS.pack = id => {
    const j = job(id); if (!j) return VIEWS.today();
    const s = site(j.site), offered = j.st === 'offered';
    const read = offered ? (j.packRead || []).includes(meId) : !!j.gates.acc;
    return {
      title: 'Job pack', back: offered ? '#/offer/' + j.id : '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">#${j.id} · ${esc(j.pri)}</div><div class="t s">Job pack</div><div class="sub">${esc(s.code)} · ${esc(s.city)} · ${esc((s.rooms[0] || {}).n || '')}</div>`,
      bd: `${(s.rules || []).length ? `<div class="rules"><i data-lucide="octagon-alert"></i><div><b>Site rules</b><ul>${s.rules.map(r => `<li>${esc(r.t)}</li>`).join('')}</ul></div></div>` : ''}
        <div class="card"><div class="sl">Site map · route to ${esc((s.rooms[0] || {}).n || 'comms room')}</div>${floor(s)}</div>
        <div class="card"><div class="sl">Scope</div><div>${esc(j.desc || j.title)}</div>${j.spare ? `<div class="sub" style="margin-top:6px">Spare: ${esc(SKU[j.spare] || j.spare)}</div>` : ''}</div>
        <div class="card"><div class="sl">Steps (method of procedure)</div><ol class="steps">${mop(j).map(x => `<li>${esc(x[0])}</li>`).join('')}</ol></div>
        <div class="card"><div class="sl">Access</div><div class="sub">${esc(s.access.badge)} · ${esc(s.access.notice)} · ${esc(s.access.id)} · ${esc(s.access.hours)}</div><div class="sl" style="margin-top:10px">Health and safety</div><div class="sub">PPE: ${esc((s.hs.ppe || []).join(', '))} · ${esc(s.hs.hazards)}</div></div>
        <div class="card"><div class="sl">Contacts</div>${s.contacts.map(c => `<div class="row between" style="padding:4px 0"><div><b>${esc(c.n)}</b><div class="sub">${esc(c.r)}</div></div><button class="btn sm" data-act="call:${esc(c.n)}"><i data-lucide="phone"></i>Call</button></div>`).join('')}</div>`,
      foot: read ? `<div class="mbtn o" style="cursor:default"><i data-lucide="check"></i>Read and acknowledged</div>` : `<label class="chk ack"><input type="checkbox" id="packOk"><span class="bx"><i data-lucide="check"></i></span>I have read this job pack</label><button class="mbtn p" data-act="packAck:${j.id}">Confirm</button>`
    };
  };
  function floor(s) {
    const rooms = s.rooms.slice(0, 2);
    return `<svg viewBox="0 0 300 150" class="floor" role="img" aria-label="Floor plan"><rect x="6" y="6" width="90" height="138" rx="8" class="fr"/><text x="16" y="24" class="ft">RECEPTION</text><rect x="106" y="6" width="188" height="56" rx="8" class="fr"/><text x="116" y="24" class="ft">OFFICE</text>
      ${rooms.map((r, i) => `<rect x="${106 + i * 96}" y="72" width="88" height="72" rx="8" class="fh"/><text x="${114 + i * 96}" y="90" class="fth">${esc(r.n)}</text><rect x="${124 + i * 96}" y="104" width="12" height="28" rx="2" class="fk"/>`).join('')}
      <path d="M40 140 C 60 110, 90 120, 130 112" fill="none" stroke-dasharray="4 4" class="fp"/><circle cx="40" cy="140" r="5" class="fd"/></svg>`;
  }

  /* ================= BRIEFING ================= */
  VIEWS.brief = id => {
    const j = job(id); if (!j) return VIEWS.today(); const v = visitOf(j), s = site(j.site);
    return {
      title: 'Briefing call', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">#${j.id} · Gate 2 of 7</div><div class="t s">Briefing call</div>`,
      bd: `<div class="card"><div class="sl">Status</div><b>${v && v.brief.st === 'booked' ? 'Booked · ' + fmtW(v.brief.when) : j.pri === 'P1' ? 'Short-form call before you leave' : 'Not booked yet · the service desk will call you'}</b><div class="sub" style="margin-top:6px">The call covers scope, site rules, access, spares and who to call on site. ${esc(s.code)} has ${s.rules.length} site rule${s.rules.length === 1 ? '' : 's'}.</div></div>
        <div class="alert info"><i data-lucide="info"></i><div>In production the service desk records the call. In the demo you can mark it held.</div></div>`,
      foot: `<button class="mbtn p" data-act="briefDone:${j.id}"><i data-lucide="phone-call"></i>Call held (demo)</button>`
    };
  };

  /* ================= READY TO GO (M-05) ================= */
  VIEWS.ready = id => {
    const j = job(id); if (!j) return VIEWS.today(); const s = site(j.site);
    const items = [...(s.hs.ppe || ['Safety boots']).map(x => [x, 'site needs']), ['Toolkit (console, tester, crimper)', ''], ...(s.rules.some(r => r.k === 'material') ? [['2× Corning LC-LC 3 m', 'materials']] : []), ...(j.spare ? [[j.spare + ' · collect at warehouse', 'later']] : [])];
    ui.ck = ui.ck || {};
    const all = items.every((x, i) => ui.ck[i] || x[1] === 'later') && ui.kit;
    return {
      title: 'Ready to go', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">Gate 3 of 7</div><div class="t s">Ready to go</div><div class="sub">#${j.id} · leave by ${leaveBy(j)}</div>`,
      bd: `${items.map((x, i) => `<button class="chk ${ui.ck[i] ? '' : ''}" data-ck="${i}" ${x[1] === 'later' ? 'disabled' : ''}><span class="bx ${ui.ck[i] ? 'd' : ''}">${ui.ck[i] ? '<i data-lucide="check"></i>' : ''}</span>${esc(x[0])}<span class="r">${esc(x[1])}</span></button>`).join('')}
        <button class="tile2 ${ui.kit ? 'ok' : ''}" data-act="kitPhoto"><i data-lucide="${ui.kit ? 'check' : 'camera'}"></i>${ui.kit ? 'Kit photo taken · ' + ui.kit : 'Kit photo · lay tools out in frame'}</button>`,
      foot: all ? slider('Slide to set off', 'setoff:' + j.id) : `<div class="mbtn o" style="cursor:default;opacity:.7">Tick everything and take the kit photo</div>`
    };
  };

  /* ================= WAREHOUSE (M-06) ================= */
  VIEWS.wh = id => {
    const j = job(id); if (!j) return VIEWS.today(); const s = site(j.site), w = s.cluster;
    const it = (S.dl.inv.wh[w] || {})[j.spare] || { on: 0 };
    return {
      title: 'Warehouse', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">Gate 4 of 7</div><div class="t s">Warehouse ${WH[w]}</div><div class="sub">Collect spares</div>`,
      bd: `<button class="chk" data-act="whIn" ${ui.whIn ? 'disabled' : ''}><span class="bx ${ui.whIn ? 'd' : ''}">${ui.whIn ? '<i data-lucide="check"></i>' : ''}</span>${ui.whIn ? 'Checked in ' + ui.whIn + ' · 40 m from the door' : 'Check in at the warehouse (GPS)'}</button>
        <div class="card ${ui.whIn ? '' : 'dim'}"><div class="sl">Scan serial label</div><b>${esc(SKU[j.spare] || j.spare)}</b><div class="sub">${it.on} in stock</div>
          <div class="row" style="gap:8px;margin-top:10px"><input class="inp mono" id="serial" placeholder="Serial" value="${esc(ui.serial || '')}" ${ui.whIn ? '' : 'disabled'}><button class="btn" data-act="scan" ${ui.whIn ? '' : 'disabled'}><i data-lucide="scan-barcode"></i>Scan</button></div></div>
        <div class="alert warn"><i data-lucide="undo-2"></i><div>Return unused or faulty parts within 2 working days.</div></div>`,
      foot: `<button class="mbtn p" data-act="bookOut:${j.id}" ${ui.whIn && it.on > 0 ? '' : 'disabled'}><i data-lucide="navigation"></i>Book out · navigate to site</button>`
    };
  };

  /* ================= CHECK-IN (M-07) ================= */
  VIEWS.checkin = id => {
    const j = job(id); if (!j) return VIEWS.today(); const s = site(j.site);
    const step = ui.ci || 0, g = GEO[s.city] || [50, 7];
    const coord = (g[0] + .0012).toFixed(4) + ', ' + (g[1] + .0021).toFixed(4);
    const photoRule = s.rules.some(r => r.k === 'photo');
    if (step < 2) {
      const lab = step === 0 ? ['Photo in front of the site', 'Frame the site sign', [['ok', 'map-pin', '38 m from site']]] : ['Show your PPE and uniform', 'Photo stays in the app', [['ok', 'shirt', 'NCONS shirt'], ['ok', 'badge-check', 'ID badge'], ...(s.hs.ppe || []).map(x => ['ok', 'hard-hat', x])]];
      return {
        title: 'Check-in', back: '#/job/' + j.id, tab: 'today', noTabs: true, bdc: 'flush',
        hd: `<div class="sub">Check-in ${step + 1} of 3 · #${j.id}</div><div class="t s">${lab[0]}</div><div class="sub">${lab[1]}</div>`,
        bd: `<div class="cam"><div class="detect">${lab[2].map(x => `<span class="${x[0]}"><i data-lucide="${x[1]}"></i>${esc(x[2])}</span>`).join('')}</div><div class="frame"></div><div class="stamp">${tm(Date.now())} · ${coord} · #${j.id} · ${esc(s.code)}</div></div>
          <div class="sub" style="text-align:center;padding:0 20px">In-app camera only. Each photo is stamped with time, GPS, job and SALCODE, and hash-checked.</div>`,
        foot: `<button class="shutter" data-act="shot" aria-label="Take photo"><i></i></button>`
      };
    }
    return {
      title: 'Checked in', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">Check-in 3 of 3</div><div class="t s">Checked in${j.sla ? '' : ''}</div><div class="sub">Site front ✓ · PPE ✓ · uniform ✓</div>`,
      bd: `<div class="feed"><div class="li"><div class="ic g"><i data-lucide="map-pin-check"></i></div><div class="grow"><b>Arrived ${tm(Date.now())}</b><div class="sub">${esc(s.addr)} · location and time stamped</div></div></div><div class="li"><div class="ic g"><i data-lucide="camera"></i></div><div class="grow"><b>2 photos</b><div class="sub">Site front and PPE · stored in the job, not on your phone</div></div></div></div>
        ${s.rules.some(r => r.k === 'escort') ? `<div class="rules"><i data-lucide="user-round-check"></i><div><b>Wait for your escort at reception.</b> Do not enter alone.</div></div>` : ''}
        ${photoRule ? `<div class="card"><div class="sl">Photo consent from site contact</div><div class="sub">Ask ${esc((s.contacts[0] || {}).n || 'the site contact')} to tap for before and after photos.</div>
          <div class="row2" style="margin-top:10px"><button class="mbtn o ${j.consent === false ? 'sel' : ''}" data-act="consent:no">Not allowed</button><button class="mbtn ${j.consent ? 'g' : 'o'}" data-act="consent:yes">I agree · ${esc(short((s.contacts[0] || { n: 'Site contact' }).n))}</button></div></div>` : ''}`,
      foot: `<button class="mbtn p" data-act="checkedIn:${j.id}" ${photoRule && j.consent == null ? 'disabled' : ''}><i data-lucide="list-checks"></i>Start work steps</button>`
    };
  };

  /* ================= WORK STEPS (M-08) + GET SUPPORT (M-09) ================= */
  VIEWS.work = id => {
    const j = job(id); if (!j) return VIEWS.today(); const s = site(j.site);
    const steps = mop(j); j.steps = j.steps || {};
    const cur = steps.findIndex((x, i) => !j.steps[i]);
    const es = openEscFor(j);
    const mins = j.gates.in && /^\d\d:\d\d/.test(j.gates.in) ? Math.max(0, Math.round((Date.now() - new Date(today() + 'T' + j.gates.in.slice(0, 5)).getTime()) / MIN)) : 0;
    const sla = j.sla ? j.opened + j.sla * 3600e3 + (j.paused || 0) : null;
    return {
      title: 'Work steps', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">#${j.id} · on site ${mins} min</div><div class="row between"><div class="t s">Work steps</div>${sla ? `<span class="chip ${sla - Date.now() < 3600e3 ? 'warn' : ''}">SLA <span data-cd="${sla}">${hm(sla - Date.now())}</span></span>` : ''}</div>`,
      bd: `${es.map(e => `<div class="alert bad"><i data-lucide="${CAT[e.cat] ? CAT[e.cat][1] : 'siren'}"></i><div><b>${esc(CAT[e.cat] ? CAT[e.cat][0] : 'Escalation')} · ${e.ack ? 'taken by ' + esc(e.holder || 'desk') : 'waiting for ' + esc((CAT[e.cat] || [, , 'Dispatcher'])[2])}</b><div>“${esc(e.note)}”${e.paused ? ' · SLA paused' : ''}</div></div></div>`).join('')}
        ${steps.map((x, i) => { const d = j.steps[i]; const isCur = i === cur; const noPhoto = x[1] === 'photo' && j.consent === false;
          return `<div class="chk ${isCur ? 'cur' : ''}"><span class="bx ${d ? 'd' : ''}">${d ? '<i data-lucide="check"></i>' : ''}</span><div class="grow"><div>${i + 1}. ${esc(noPhoto ? x[0].replace(/^Photo( of)?/, 'Describe') : x[0])}</div>${d && d !== true ? `<div class="sub mono">${esc(d)}</div>` : ''}
            ${isCur ? `<div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${x[1] === 'old' || x[1] === 'new' ? `<input class="inp mono" id="stepSerial" placeholder="Serial" value="${x[1] === 'new' ? esc((S.dl.inv.out.find(o => o.job === j.id && o.pid === meId && o.st === 'out') || S.dl.inv.out.find(o => o.job === j.id && o.pid === meId) || {}).serial || '') : esc((S.dl.inv.rma.find(r => r.job === j.id) || {}).serial || 'FOC' + (1900 + (+j.id % 90)) + 'C')}" style="flex:1;min-width:110px"><button class="btn sm" data-act="step:${i}"><i data-lucide="scan-barcode"></i>Scan</button>` : x[1] === 'photo' && !noPhoto ? `<button class="btn sm" data-act="step:${i}"><i data-lucide="camera"></i>Photo</button>` : x[1] === 'photo' ? `<input class="inp" id="stepText" placeholder="What you see" style="flex:1"><button class="btn sm" data-act="step:${i}">Done</button>` : `<button class="btn sm" data-act="step:${i}"><i data-lucide="check"></i>Done</button>`}</div>` : ''}</div></div>`; }).join('')}`,
      foot: cur < 0 ? `<button class="mbtn p" data-act="workDone:${j.id}" ${es.length ? 'disabled' : ''}><i data-lucide="file-text"></i>${es.length ? 'Resolve the escalation first' : 'Write work report'}</button>` : `<button class="mbtn r" data-act="support"><i data-lucide="life-buoy"></i>Get support</button>`
    };
  };
  function supportSheet(j) {
    ui.sheet = `<div class="t2">What's blocking you?</div>
      <a class="mbtn r" href="tel:112"><i data-lucide="siren"></i>Safety or injury: call 112 first</a>
      <div class="grid2m">${Object.entries(CAT).map(([k, [l, ic]]) => `<button class="tile2 ${ui.cat === k ? 'ok' : ''}" data-act="cat:${k}"><i data-lucide="${ic}"></i>${l}</button>`).join('')}</div>
      ${ui.cat ? `<label class="field"><span>Hold to explain by voice · or type</span><textarea class="inp" id="escNote" rows="2" placeholder="e.g. Security says escort booked for 10:00"></textarea></label>
      <div class="sub">Goes to ${esc(CAT[ui.cat][2])} now · ${esc(NEXT[ui.cat])} if no answer</div>
      <button class="mbtn p" data-act="raise:${j.id}"><i data-lucide="send"></i>Send</button>` : ''}`;
  }

  /* ================= REPORT (M-10) + SIGN-OFF (M-11) ================= */
  VIEWS.report = id => {
    const j = job(id); if (!j) return VIEWS.today(); const s = site(j.site);
    if (!j.gates.work) return VIEWS.work(id);
    ui.r = ui.r || { text: '', cause: 'Hardware failure', tests: { 'Link up': true, 'Ping': true }, decl: false };
    const serials = S.dl.inv.out.filter(o => o.job === j.id && o.pid === meId).map(o => o.serial);
    if (ui.signStep) {
      ui.sg = ui.sg || { stars: 0, tools: null };
      return {
        title: 'Site sign-off', back: '#/report/' + j.id, tab: 'today', noTabs: true,
        hd: `<div class="sub">For the site contact</div><div class="t s">Confirm the work</div>`,
        bd: `<div class="card"><b>${esc(j.title)}</b><div class="sub">${esc(short(me().name))} · on site ${esc((j.gates.in || '').slice(0, 5))}–${tm(Date.now())}</div><div style="margin-top:8px">${esc(ui.r.text)}</div></div>
          <div class="card"><div class="sl">How was the engineer?</div><div class="stars">${[1, 2, 3, 4, 5].map(n => `<button data-act="star:${n}" aria-label="${n} star${n > 1 ? 's' : ''}" class="${ui.sg.stars >= n ? 'on' : ''}">★</button>`).join('')}</div></div>
          <div class="card"><div class="sl">Approved tools only?</div><div class="row2"><button class="mbtn ${ui.sg.tools === true ? 'g' : 'o'}" data-act="tools:yes">Yes</button><button class="mbtn ${ui.sg.tools === false ? 'r' : 'o'}" data-act="tools:no">No</button></div></div>
          <div class="card"><div class="sl">Sign here · ${esc((s.contacts[0] || { n: 'Site contact' }).n)}</div><canvas id="sig" class="sig" width="600" height="200" aria-label="Signature pad"></canvas><button class="btn sm" data-act="clearSig" style="margin-top:6px">Clear</button></div>`,
        foot: `<button class="mbtn g" data-act="sign:${j.id}"><i data-lucide="pen-line"></i>Confirm and sign</button>`,
        after: bindSig
      };
    }
    return {
      title: 'Work report', back: '#/job/' + j.id, tab: 'today',
      hd: `<div class="sub">#${j.id} · ${esc(s.code)}</div><div class="row between"><div class="t s">Work report</div><span class="chip ok">72% pre-filled</span></div>`,
      bd: `<div class="card"><div class="sl">Auto</div><div class="sub">Timeline · ${Object.keys(j.gates).filter(k => j.gates[k]).length} gates · photos · ${serials.length ? 'serials ' + serials.map(esc).join(', ') : 'no serials'}${j.sla ? ' · SLA ' + (j.opened + j.sla * 3600e3 + (j.paused || 0) > Date.now() ? 'met' : 'missed') : ''}</div></div>
        <label class="field"><span>What did you find and do?</span><textarea class="inp" id="rText" rows="4" placeholder="e.g. Uplink switch failed POST. Replaced, NOC pushed config, uplinks up.">${esc(ui.r.text)}</textarea></label>
        <div class="row" style="gap:6px"><button class="btn sm" data-act="dictate"><i data-lucide="mic"></i>Dictate</button><button class="btn sm" data-act="improve"><i data-lucide="sparkles"></i>Improve wording</button></div>
        <label class="field"><span>Root cause</span><select class="inp" id="rCause">${['Hardware failure', 'Configuration', 'Patching error', 'Power', 'Client change', 'No fault found'].map(c => `<option ${ui.r.cause === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <div class="sl">Tests</div><div class="row" style="gap:6px;flex-wrap:wrap">${['Link up', 'Ping', 'NOC sees device', 'Client confirmed'].map(t => `<button class="pill ${ui.r.tests[t] ? 'on' : ''}" data-act="test:${t}">${ui.r.tests[t] ? '✓ ' : ''}${t}</button>`).join('')}</div>
        <button class="chk" data-act="decl"><span class="bx ${ui.r.decl ? 'd' : ''}">${ui.r.decl ? '<i data-lucide="check"></i>' : ''}</span>No site data shared via personal messaging or email</button>`,
      foot: `<button class="mbtn p" data-act="handOver">Hand to site contact</button>`
    };
  };
  function bindSig(scr) {
    const c = scr.querySelector('#sig'); if (!c) return; const x = c.getContext('2d'); let down = false;
    const col = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1A2035';
    x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = col;
    const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * c.width / r.width, (e.clientY - r.top) * c.height / r.height]; };
    c.onpointerdown = e => { down = true; c.setPointerCapture(e.pointerId); const [a, b] = pt(e); x.beginPath(); x.moveTo(a, b); };
    c.onpointermove = e => { if (!down) return; const [a, b] = pt(e); x.lineTo(a, b); x.stroke(); ui.signed = (ui.signed || 0) + 1; };
    c.onpointerup = () => { down = false; };
  }

  /* ================= SPARES ================= */
  VIEWS.spares = () => {
    const out = S.dl.inv.out.filter(o => o.pid === meId && o.st === 'out'), rma = S.dl.inv.rma.filter(r => r.pid === meId && r.stage === 0);
    return {
      title: 'My spares', back: '#/today', tab: 'today',
      hd: `<div class="t s">My spares</div><div class="sub">In your custody until fitted or returned</div>`,
      bd: `${out.length ? `<div class="feed">${out.map(o => `<div class="li"><div class="ic ${o.due < today() ? 'r' : 'a'}"><i data-lucide="package"></i></div><div class="grow"><b>${esc(SKU[o.sku] || o.sku)}</b><div class="sub mono">SN ${esc(o.serial)} · #${esc(o.job)}</div><div class="sub">${o.due < today() ? 'Overdue since ' + fmtD(o.due) : 'Fit or return by ' + fmtD(o.due)}</div></div><button class="btn sm" data-act="return:${esc(o.serial)}">Returned</button></div>`).join('')}</div>` : `<div class="card empty"><div class="ic g"><i data-lucide="check"></i></div><b>No spares with you</b></div>`}
        ${rma.length ? `<div class="sl">Faulty parts to return</div><div class="feed">${rma.map(r => `<div class="li"><div class="ic r"><i data-lucide="package-x"></i></div><div class="grow"><b>RMA ${esc(r.serial)}</b><div class="sub">Drop at warehouse ${WH[r.wh]} · job #${esc(r.job)}</div></div></div>`).join('')}</div>` : ''}`
    };
  };

  /* ================= SITES ================= */
  VIEWS.sites = () => {
    const list = mySites();
    return {
      title: 'Sites',
      hd: `<div class="t">My sites</div><div class="sub">${list.length} site${list.length === 1 ? '' : 's'} you are cleared for or visiting</div>`,
      bd: list.length ? `<div class="feed">${list.map(s => { const c = clearSt(s, meId) || ['neu', 'Not cleared']; const nv = s.visits.filter(v => v.eng === meId && dayDiff(v.when) >= 0).sort((a, b) => a.when.localeCompare(b.when))[0];
        return `<button class="li" data-go="#/site/${encodeURIComponent(s.code)}"><div class="ic b"><i data-lucide="building-2"></i></div><div class="grow"><b class="mono">${esc(s.code)}</b><div class="sub">${esc(s.name)} · ${esc(s.city)}${nv ? ' · visit ' + fmtW(nv.when) : ''}</div></div><span class="badge ${c[0]}">${esc(c[1])}</span></button>`; }).join('')}</div>` : `<div class="card empty"><b>No sites yet</b></div>`
    };
  };
  VIEWS.site = code => {
    const s = site(code); if (!s) return VIEWS.sites(); const c = clearSt(s, meId);
    const pack = S.kb.docs.find(d => d.site === s.code);
    return {
      title: s.code, back: '#/sites', tab: 'sites',
      hd: `<div class="t s mono">${esc(s.code)}</div><div class="sub">${esc(s.name)} · ${esc(s.addr)}</div><div class="row" style="gap:6px"><span class="chip">v${s.ver}</span>${c ? `<span class="chip ${c[0] === 'ok' ? 'ok' : ''}">${esc(c[1])}</span>` : ''}</div>`,
      bd: `${s.rules.length ? `<div class="rules"><i data-lucide="octagon-alert"></i><div><b>Site rules</b><ul>${s.rules.map(r => `<li>${esc(r.t)}</li>`).join('')}</ul></div></div>` : ''}
        ${c && c[0] !== 'ok' && pack ? `<button class="mcard" data-go="#/doc/${pack.id}"><div class="ic a"><i data-lucide="graduation-cap"></i></div><div class="grow"><b>${c[0] === 'bad' ? 'Do the site induction' : 'Acknowledge rules v' + s.ver}</b><div class="sub">${pack.mins} min · needed before your next visit</div></div><i data-lucide="chevron-right" class="chev"></i></button>` : ''}
        <div class="card">${floor(s)}<div class="sub" style="margin-top:6px">${s.rooms.map(r => esc(r.n) + ' · ' + esc(r.f) + ' · racks ' + esc(r.racks)).join('<br>')}</div></div>
        <div class="card"><div class="sl">Access</div><div class="sub">${esc(s.access.badge)} · ${esc(s.access.notice)} · ${esc(s.access.id)} · ${esc(s.access.hours)}</div><div class="sl" style="margin-top:10px">Health and safety</div><div class="sub">PPE: ${esc((s.hs.ppe || []).join(', '))} · ${esc(s.hs.hazards)} · Induction: ${esc(s.hs.induction)}</div></div>
        <div class="card"><div class="sl">Contacts</div>${s.contacts.map(x => `<div class="row between" style="padding:4px 0"><div><b>${esc(x.n)}</b><div class="sub">${esc(x.r)}</div></div><button class="btn sm" data-act="call:${esc(x.n)}"><i data-lucide="phone"></i>Call</button></div>`).join('')}</div>`
    };
  };

  /* ================= TRAINING (M-04) ================= */
  VIEWS.training = () => {
    const due = dueDocs(), done = myDocs().filter(isDone), certs = me().eng.certs || [];
    const KI = { sop: 'list-checks', training: 'graduation-cap', sitepack: 'map-pin', briefing: 'megaphone', template: 'file-text', policy: 'shield-check' };
    const KL = { sop: 'SOP', training: 'Training', sitepack: 'Site pack', briefing: 'Briefing', template: 'Template', policy: 'Policy' };
    return {
      title: 'Training',
      hd: `<div class="t">Training</div><div class="row" style="gap:6px"><span class="chip ${due.length ? '' : 'ok'}">${due.length} due</span><span class="chip">${done.length} done</span></div>`,
      bd: `${due.length ? `<div class="sl">Due before your next job</div><div class="feed">${due.map(d => `<button class="li" data-go="#/doc/${d.id}"><div class="ic ${d.kind === 'sitepack' || d.kind === 'briefing' ? 'r' : 'a'}"><i data-lucide="${KI[d.kind]}"></i></div><div class="grow"><b>${esc(d.title)}</b><div class="sub">${KL[d.kind]} · ${d.mins} min · v${d.ver}${(S.kb.receipts[d.id] || {})[meId] ? ' · changed' : ''}</div></div><span class="badge warn">Required</span></button>`).join('')}</div>` : `<div class="card empty"><div class="ic g"><i data-lucide="check-check"></i></div><b>All up to date</b></div>`}
        <div class="sl">My certificates</div><div class="feed">${certs.map(c => { const d = c.exp ? daysTo(c.exp) : 999; return `<div class="li"><div class="ic ${d < 0 ? 'r' : d <= 30 ? 'a' : 'g'}"><i data-lucide="award"></i></div><div class="grow"><b>${esc(c.n)}</b><div class="sub">${c.exp ? (d < 0 ? 'Expired ' + fmtD(c.exp) : 'Valid to ' + fmtD(c.exp)) : 'No expiry'}</div></div>${d <= 30 ? `<button class="btn sm" data-act="renew:${esc(c.n)}">${d < 0 ? 'Upload' : 'Renew ' + d + ' d'}</button>` : '<span class="badge ok">Done</span>'}</div>`; }).join('')}</div>
        <div class="sl">Library</div><div class="feed">${myDocs().filter(d => isDone(d) || d.kind === 'sop' || d.kind === 'template').map(d => `<button class="li" data-go="#/doc/${d.id}"><div class="ic b"><i data-lucide="${KI[d.kind]}"></i></div><div class="grow"><b>${esc(d.title)}</b><div class="sub">${KL[d.kind]} · v${d.ver}</div></div>${isDone(d) ? '<span class="badge ok">✓</span>' : ''}</button>`).join('')}</div>`
    };
  };
  VIEWS.doc = id => {
    const d = S.kb.docs.find(x => x.id === id); if (!d) return VIEWS.training();
    const done = isDone(d), verb = d.kind === 'briefing' || d.kind === 'policy' || d.kind === 'sop' ? 'Acknowledge' : 'Complete';
    ui.mods = ui.mods || {};
    const allMods = d.body.every((b, i) => ui.mods[i]);
    return {
      title: d.title, back: '#/training', tab: 'training',
      hd: `<div class="sub">${esc(d.kind === 'sitepack' ? 'Site pack' : d.kind)} · v${d.ver} · ${d.mins} min</div><div class="t s">${esc(d.title)}</div>`,
      bd: `${d.body.map((b, i) => `<button class="chk" data-mod="${i}" ${done ? 'disabled' : ''}><span class="bx ${done || ui.mods[i] ? 'd' : ''}">${done || ui.mods[i] ? '<i data-lucide="check"></i>' : ''}</span>${esc(b)}</button>`).join('')}
        ${d.quiz && !done ? `<div class="card"><div class="sl">Quiz</div><b>Something on site is unsafe. Who do you call first?</b><div class="row2" style="margin-top:8px;grid-template-columns:repeat(3,1fr)">${['112', 'PM', 'Dispatcher'].map(a => `<button class="mbtn ${ui.quiz === a ? (a === '112' ? 'g' : 'r') : 'o'}" data-act="quiz:${a}">${a}</button>`).join('')}</div></div>` : ''}`,
      foot: done ? `<div class="mbtn o" style="cursor:default"><i data-lucide="check"></i>${verb === 'Complete' ? 'Completed' : 'Acknowledged'} v${d.ver}</div>` : `<button class="mbtn p" data-act="docDone:${d.id}" ${allMods && (!d.quiz || ui.quiz === '112') ? '' : 'disabled'}>${verb}</button>`
    };
  };

  /* ================= PROFILE (M-12) ================= */
  VIEWS.me = () => {
    const p = me(), e = p.eng, t = tier(e), sc = score(e);
    const contractor = ['contractor', 'agency', 'adhoc'].includes(p.type);
    const rate = +p.rate || 300;
    const closed = S.dl.jobs.filter(j => j.eng === meId && j.st === 'closed').length, rev = S.dl.jobs.filter(j => j.eng === meId && j.st === 'review').length;
    const exp = (S.expenses || []).filter(x => x.pid === meId);
    const target = t === 'Gold' ? 'Keep 95%+ on time for 30 days to stay Gold' : t === 'Silver' ? 'Reach a score of 88 for Gold (now ' + sc + ')' : t === 'New' ? 'Complete ' + (5 - e.jobs) + ' more jobs to get your first tier' : 'Reach a score of 80 for Silver (now ' + sc + ')';
    return {
      title: 'Profile', hdc: 'center',
      hd: `<span class="av xl">${initials(p.name)}</span><div class="t s">${esc(p.name)}</div><span class="sub">${t} · ${cc(p.cluster)} ${CL[p.cluster] || ''} · ${TYPE[p.type].toLowerCase()}</span>
        <div class="row" style="gap:6px;justify-content:center"><span class="chip">${e.ontime}% on time</span><span class="chip">${e.rating} rating</span><span class="chip">${e.jobs} jobs</span></div>`,
      bd: `<div class="card"><div class="row" style="gap:10px"><div class="ic ${t === 'Gold' ? 'a' : 'b'}"><i data-lucide="trophy"></i></div><div class="grow"><b>${t}</b><div class="sub">${esc(target)}</div></div></div></div>
        <div class="sl">Documents</div><div class="feed">${(e.certs || []).map(c => { const d = c.exp ? daysTo(c.exp) : 999; return `<div class="li"><div class="grow"><b>${esc(c.n)}</b><div class="sub">${c.exp ? (d < 0 ? 'Expired' : 'to ' + fmtD(c.exp)) : ''}</div></div>${d <= 60 ? `<button class="btn sm" data-act="renew:${esc(c.n)}">${d < 0 ? 'Upload' : 'Renew in ' + d + ' d'}</button>` : '<span class="badge ok">Valid</span>'}</div>`; }).join('')}</div>
        ${contractor ? `<div class="sl">Earnings · ${new Date().toLocaleDateString('en-GB', { month: 'long' })}</div><div class="feed">
          <div class="li"><div class="grow">Pending sign-off</div><span class="amt">${eur(rate * rev + exp.reduce((a, x) => a + x.amt, 0))}</span></div>
          <div class="li"><div class="grow">Approved</div><span class="amt g">${eur(rate * (8 + closed))}</span></div>
          <div class="li"><div class="grow">Invoiced · level 2</div><span class="amt">${eur(rate * 6)}</span></div>
          <div class="li"><div class="grow">Paid</div><span class="amt g">${eur(rate * 12)}</span></div>
          ${exp.map(x => `<div class="li"><div class="grow"><b>${esc(x.t)}</b><div class="sub">Expense · pending</div></div><span class="amt">${eur(x.amt)}</span></div>`).join('')}
        </div><button class="mbtn o" data-act="expense"><i data-lucide="receipt"></i>Add expense</button>` : ''}
        <div class="card"><div class="sub">What we record: location during jobs only, job photos, timestamps.</div><button class="btn sm" data-act="mydata" style="margin-top:8px"><i data-lucide="shield-check"></i>See my data</button></div>
        <div class="sl">Settings</div><div class="feed">
          <div class="li"><div class="grow">Appearance</div><div class="seg">${['light', 'auto', 'dark'].map(m => `<button data-theme-set="${m}" class="${(localStorage.getItem(TKEY) || 'auto') === m ? 'on' : ''}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div></div>
          <a class="li" href="../"><div class="grow">Open the desk app</div><i data-lucide="external-link" class="chev"></i></a>
        </div>`
    };
  };

  /* ================= ACTIVITY (M-13) ================= */
  VIEWS.feed = () => {
    const ev = [];
    S.dl.jobs.filter(j => j.eng === meId).forEach(j => j.log.forEach(l => ev.push({ t: l.t, ic: /approved/i.test(l.m) ? 'check' : /escalation/i.test(l.m) ? 'siren' : /booked out/i.test(l.m) ? 'package' : 'activity', c: /approved/i.test(l.m) ? 'g' : /escalation/i.test(l.m) ? 'r' : 'b', h: l.m, s: '#' + j.id + ' · ' + j.site, amt: /Report approved/i.test(l.m) && ['contractor', 'agency', 'adhoc'].includes(me().type) ? +me().rate || 300 : 0 })));
    ev.sort((a, b) => b.t - a.t);
    const pin = pinned();
    const week = ev.filter(x => Date.now() - x.t < 7 * DAY && x.amt).reduce((a, x) => a + x.amt, 0);
    return {
      title: 'Activity', back: '#/today', tab: 'today',
      hd: `<div class="t s">Activity</div><div class="sub">This week${week ? ` · <b style="color:#fff">+ ${eur(week)}</b> approved` : ''}</div>`,
      bd: `${ev.length ? `<div class="feed">${ev.slice(0, 25).map(x => `<div class="li"><div class="ic ${x.c}"><i data-lucide="${x.ic}"></i></div><div class="grow"><b>${esc(x.h)}</b><div class="sub">${esc(x.s)} · ${fmtW(stamp(x.t))}</div></div>${x.amt ? `<span class="amt g">+ ${eur(x.amt)}</span>` : ''}</div>`).join('')}</div>` : '<div class="card empty"><b>No activity yet</b></div>'}
        ${pin.length ? `<div class="sl">Action required</div><div class="feed">${pin.map(a => `<button class="li" data-go="${a.go}"><div class="ic ${a.c}"><i data-lucide="${a.ic}"></i></div><div class="grow"><b>${esc(a.t)}</b><div class="sub">${esc(a.s)}</div></div><i data-lucide="chevron-right" class="chev"></i></button>`).join('')}</div>` : ''}`
    };
  };

  /* ================= actions ================= */
  function accept(j) {
    const p = me(), s = site(j.site);
    j.eng = meId; j.st = 'assigned'; j.offers = [];
    if (!j.when) j.when = j.pri === 'P1' || j.pri === 'P2' ? stamp(Date.now() + (drive(p, s, !!j.spare) + 15) * MIN) : addWd(1) + 'T09:00';
    j.gates.acc = tm(Date.now()); log(j, 'Offer accepted by ' + p.name + ' in the app · written back to Freshservice');
    syncVisit(j); save();
  }
  const ACT = {
    closeSheet: () => { ui.sheet = null; ui.cat = null; render(); },
    accept: id => { const j = job(id); accept(j); toast('Job #' + j.id + ' is yours. The desk can see it now.'); go('#/job/' + j.id); },
    decline: id => { ui.sheet = `<div class="t2">Why decline?</div>${['Too far', 'Already booked', 'Missing skills', 'Not available'].map(r => `<button class="mbtn o" data-act="declineWhy:${id}|${r}">${r}</button>`).join('')}`; render(); },
    declineWhy: arg => { const [id, why] = arg.split('|'); const j = job(id); j.offers = (j.offers || []).filter(x => x !== meId); if (!j.offers.length) j.st = 'new'; log(j, me().name + ' declined: ' + why); ui.sheet = null; save(); toast('Declined. The offer moves to the next engineer.'); go('#/today'); },
    packAck: id => { const j = job(id); if (!$('packOk').checked) { toast('Tick that you have read the job pack.'); return; } if (j.st === 'offered') { j.packRead = (j.packRead || []).concat(meId); save(); go('#/offer/' + j.id); return; } j.gates.acc = tm(Date.now()); log(j, 'Job pack acknowledged in the app'); save(); toast('Job pack acknowledged.'); goStep(j); },
    briefDone: id => { const j = job(id); j.gates.brief = tm(Date.now()); const v = visitOf(j); if (v) v.brief = { st: 'done', when: stamp(Date.now()) }; log(j, 'Briefing call held'); save(); goStep(j); },
    kitPhoto: () => { ui.kit = tm(Date.now()); render(); },
    setoff: id => { const j = job(id); j.gates.ready = tm(Date.now()); j.st = 'enroute'; log(j, 'Ready to go · PPE, toolkit and kit photo · en route'); save(); toast('On your way. The desk sees you en route.'); goStep(j); },
    whIn: () => { ui.whIn = tm(Date.now()); render(); },
    scan: () => { ui.serial = 'FOC' + (2500 + Math.floor(Math.random() * 400)) + 'Z'; render(); },
    bookOut: id => {
      const j = job(id), w = site(j.site).cluster, it = S.dl.inv.wh[w][j.spare];
      const serial = (($('serial') || {}).value || ui.serial || '').trim().toUpperCase(); if (!serial) { toast('Scan the serial label first.'); return; }
      if (it.on < 1) { toast('None left in stock. Raise a Parts escalation.'); return; }
      it.on--; S.dl.inv.out.push({ serial, sku: j.spare, wh: w, pid: meId, job: j.id, out: today(), due: addWd(2), st: 'out' });
      j.gates.wh = tm(Date.now()) + ' · ' + serial; log(j, j.spare + ' ' + serial + ' booked out at warehouse ' + WH[w]); save(); toast(serial + ' booked to you. Navigate to site.'); goStep(j);
    },
    shot: () => { ui.ci = (ui.ci || 0) + 1; render(); },
    consent: v => { const j = job(route().a); j.consent = v === 'yes'; log(j, j.consent ? 'Photo consent given by the site contact' : 'Photo consent refused · written descriptions instead'); save(); render(); },
    checkedIn: id => { const j = job(id); j.gates.in = tm(Date.now()); j.st = 'onsite'; log(j, 'Checked in on site · site front and PPE photos'); save(); toast('Checked in. The desk can see you on site.'); go('#/work/' + j.id); },
    step: i => {
      const j = job(route().a), x = mop(j)[+i]; j.steps = j.steps || {};
      if (x[1] === 'old' || x[1] === 'new') {
        const sn = ($('stepSerial').value || '').trim().toUpperCase(); if (!sn) { toast('Scan the serial.'); return; } j.steps[i] = 'SN ' + sn;
        if (x[1] === 'old' && !S.dl.inv.rma.some(r => r.serial === sn)) { S.dl.inv.rma.unshift({ serial: sn, sku: j.spare, wh: site(j.site).cluster, pid: meId, job: j.id, stage: 0, d: today(), weee: false }); log(j, 'Faulty part ' + sn + ' removed · RMA started'); }
        if (x[1] === 'new') { const o = S.dl.inv.out.find(o2 => o2.serial === sn && o2.pid === meId); if (o) o.st = 'fitted'; log(j, 'Spare ' + sn + ' fitted'); }
      } else if (x[1] === 'photo' && j.consent === false) { const t = ($('stepText').value || '').trim(); if (!t) { toast('Describe what you see.'); return; } j.steps[i] = t; }
      else j.steps[i] = x[1] === 'photo' ? 'Photo ' + tm(Date.now()) : true;
      save(); render();
    },
    support: () => { const j = job(route().a); supportSheet(j); render(); },
    cat: k => { ui.cat = k; supportSheet(job(route().a)); render(); },
    raise: id => {
      const j = job(id), note = ($('escNote').value || '').trim() || CAT[ui.cat][0] + ' at ' + j.site, now = Date.now();
      S.dl.esc.push({ id: 'e' + now.toString(36), job: j.id, cat: ui.cat, raised: now, levelAt: now, level: 0, ack: null, holder: null, note, photo: false, paused: false, pausedAt: null, resolved: null, log: [{ t: now, m: 'Raised by ' + short(me().name) + ' from site' }] });
      log(j, 'Escalation raised · ' + CAT[ui.cat][0]); ui.sheet = null; const c = ui.cat; ui.cat = null; save(); toast('Sent to ' + CAT[c][2] + '. You will hear back within 5 minutes.'); render();
    },
    workDone: id => { const j = job(id); if (openEscFor(j).length) return; j.gates.work = tm(Date.now()); log(j, 'Work steps complete'); save(); go('#/report/' + j.id); },
    dictate: () => { ui.r.text = (ui.r.text ? ui.r.text + ' ' : '') + 'found the fault, fixed it and tested with noc. all links up'; render(); },
    improve: () => { const t = ui.r.text.trim(); if (!t) { toast('Write or dictate something first.'); return; } ui.r.text = t.replace(/\bnoc\b/gi, 'NOC').split(/(?<=[.!?])\s+|,\s*/).map(x => x.trim()).filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1).replace(/[.]$/, '')).join('. ') + '.'; toast('Wording improved. Check it before you send.'); render(); },
    test: t => { ui.r.tests[t] = !ui.r.tests[t]; render(); },
    decl: () => { ui.r.decl = !ui.r.decl; render(); },
    handOver: () => { if (!ui.r.text.trim()) { toast('Say what you found and did.'); return; } if (!ui.r.decl) { toast('Confirm the data declaration.'); return; } ui.signStep = true; render(); },
    star: n => { ui.sg.stars = +n; render(); },
    tools: v => { ui.sg.tools = v === 'yes'; render(); },
    clearSig: () => { ui.signed = 0; render(); },
    sign: id => {
      const j = job(id), s = site(j.site);
      if (!ui.sg.stars) { toast('Ask the site contact for a rating.'); return; } if (ui.sg.tools == null) { toast('Ask about approved tools.'); return; } if (!ui.signed || ui.signed < 5) { toast('Ask the site contact to sign.'); return; }
      const serials = S.dl.inv.out.filter(o => o.job === j.id && o.pid === meId).map(o => o.serial);
      j.report = { q: Math.min(98, 70 + ui.sg.stars * 4 + (Object.values(ui.r.tests).filter(Boolean).length * 2)), sum: ui.r.text.trim(), dev: serials.length ? serials.map(x => '1× ' + j.spare + ' · SN ' + x).join(', ') + ' fitted' : 'No hardware swap', tests: Object.keys(ui.r.tests).filter(k => ui.r.tests[k]), out: 'Resolved', cause: ui.r.cause + '.', sign: (s.contacts[0] || { n: 'Site contact' }).n + ' · ' + tm(Date.now()) + ' · ' + '★'.repeat(ui.sg.stars) };
      j.gates.close = tm(Date.now()); j.st = 'review'; log(j, 'Work report signed by the site contact and sent for review');
      if (ui.sg.tools === false) { S.queue = S.queue || []; S.queue.unshift({ id: 'qi' + Date.now(), sev: 'r', ic: 'shield-alert', t: 'Quality incident · non-approved tools', s: j.site + ' · #' + j.id + ' · reported by the site contact', acts: ['review'], tag: 'urgent' }); log(j, 'Quality incident raised: site contact reported non-approved tools'); }
      save(); toast('Report sent. The service desk reviews it next.'); go('#/job/' + j.id);
    },
    'return': sn => { const o = S.dl.inv.out.find(x => x.serial === sn && x.pid === meId); if (!o) return; o.st = 'returned'; S.dl.inv.wh[o.wh][o.sku].on++; save(); toast(sn + ' returned to warehouse ' + WH[o.wh] + '.'); render(); },
    renew: n => { const c = me().eng.certs.find(x => x.n === n); if (!c) return; const d = new Date(); d.setFullYear(d.getFullYear() + 1); c.exp = ymd(d); me().log && me().log.push({ d: today(), t: n + ' renewed in the app' }); save(); toast(n + ' uploaded. Valid to ' + fmtD(c.exp) + '.'); render(); },
    docDone: id => {
      const d = S.kb.docs.find(x => x.id === id); S.kb.receipts[d.id] = S.kb.receipts[d.id] || {}; S.kb.receipts[d.id][meId] = { ver: d.ver, d: today() };
      if (d.site) { const s = site(d.site); if (s) { s.cleared[meId] = Object.assign(s.cleared[meId] || {}, { ind: true, ver: s.ver }); } }
      (me().eng.briefs || []).forEach(b => { if (b.t === d.title) b.ack = true; });
      save(); toast((d.kind === 'briefing' || d.kind === 'sop' || d.kind === 'policy' ? 'Acknowledged: ' : 'Completed: ') + d.title + '.'); go('#/training');
    },
    quiz: a => { ui.quiz = a; if (a !== '112') toast('Not quite. Safety always starts with 112.'); render(); },
    call: n => toast('Calling ' + n + ' … (demo, no call is made)'),
    expense: () => { ui.sheet = `<div class="t2">Add expense</div><label class="field"><span>What</span><select class="inp" id="exT"><option>Parking</option><option>Mileage</option><option>Materials</option><option>Hotel</option></select></label><label class="field"><span>Amount (€)</span><input class="inp" id="exA" type="number" min="1" step="0.01" placeholder="0.00"></label><div class="sub">Add the receipt photo. It goes into your next invoice in the supplier portal.</div><button class="mbtn p" data-act="expSave">Add</button>`; render(); },
    expSave: () => { const a = +($('exA').value || 0); if (!(a > 0)) { toast('Enter an amount.'); return; } S.expenses = S.expenses || []; S.expenses.push({ pid: meId, t: $('exT').value, amt: a, d: today() }); ui.sheet = null; save(); toast('Expense added to pending sign-off.'); render(); },
    mydata: () => { const p = me(); ui.sheet = `<div class="t2">My data</div><div class="feed"><div class="li"><div class="grow">Name, contact, employment type</div></div><div class="li"><div class="grow">${(p.eng.certs || []).length} documents with expiry dates</div></div><div class="li"><div class="grow">${S.dl.jobs.filter(j => j.eng === meId).length} jobs with gate times and photos</div></div><div class="li"><div class="grow">Location: only between accept and close-out of a job</div></div></div><div class="sub">Not recorded: location outside jobs, personal phone data. Ask for a full export or deletion through your manager.</div><button class="mbtn o" data-act="closeSheet">Close</button>`; render(); }
  };

  /* ---------- events ---------- */
  document.addEventListener('click', e => {
    const scr = $('scr'); if (!scr.contains(e.target) && !e.target.closest('.side')) return;
    const g = e.target.closest('[data-go]'); if (g) { e.preventDefault(); go(g.dataset.go); return; }
    const st = e.target.closest('[data-step]'); if (st) { goStep(job(st.dataset.step)); return; }
    const qa = e.target.closest('[data-qa]'); if (qa) { const j = activeJob(); const k = qa.dataset.qa; if (k === 'spares') { go('#/spares'); return; } if (!j) { toast('No active job right now.'); return; } if (k === 'checkin') go(j.gates.in ? '#/work/' + j.id : '#/checkin/' + j.id); if (k === 'report') go('#/report/' + j.id); if (k === 'help') { if (!j.gates.in) { toast('Get support opens once you are on site. Call the dispatcher for anything before that.'); return; } ui = {}; lastKey = 'work/' + j.id; supportSheet(j); go('#/work/' + j.id); } return; }
    const ck = e.target.closest('[data-ck]'); if (ck) { ui.ck[ck.dataset.ck] = !ui.ck[ck.dataset.ck]; render(); return; }
    const md = e.target.closest('[data-mod]'); if (md) { ui.mods[md.dataset.mod] = !ui.mods[md.dataset.mod]; render(); return; }
    const th = e.target.closest('[data-theme-set]'); if (th) { try { localStorage.setItem(TKEY, th.dataset.themeSet); } catch (x) { } applyTheme(); render(); return; }
    const a = e.target.closest('[data-act]'); if (!a || a.disabled) return;
    const [k, ...rest] = a.dataset.act.split(':'); const arg = rest.join(':');
    if (k === 'report' || k === 'rText') return;
    if (route().k === 'report' && $('rText')) { ui.r.text = $('rText').value; ui.r.cause = $('rCause').value; }
    if (ACT[k]) ACT[k](arg);
  });
  document.addEventListener('input', e => { if (e.target.id === 'rText' && ui.r) ui.r.text = e.target.value; if (e.target.id === 'serial') ui.serial = e.target.value; });
  document.addEventListener('change', e => { if (e.target.id === 'rCause' && ui.r) ui.r.cause = e.target.value; if (e.target.id === 'asSel') { meId = e.target.value; ls.set(AS, meId); go('#/today'); render(); } });
  // slide to confirm
  let drag = null;
  document.addEventListener('pointerdown', e => { const sl = e.target.closest('[data-slide]'); if (!sl) return; const k = sl.querySelector('.k'); drag = { sl, k, x0: e.clientX, max: sl.clientWidth - k.offsetWidth - 10 }; sl.setPointerCapture(e.pointerId); });
  document.addEventListener('pointermove', e => { if (!drag) return; const dx = Math.max(0, Math.min(drag.max, e.clientX - drag.x0)); drag.k.style.transform = `translateX(${dx}px)`; drag.dx = dx; });
  document.addEventListener('pointerup', () => { if (!drag) return; const d = drag; drag = null; if ((d.dx || 0) > d.max * .7) fireSlide(d.sl); else { d.k.style.transition = 'transform .2s'; d.k.style.transform = ''; setTimeout(() => { d.k.style.transition = ''; }, 220); } });
  document.addEventListener('keydown', e => { const sl = e.target.closest && e.target.closest('[data-slide]'); if (sl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); fireSlide(sl); } });
  function fireSlide(sl) { const [k, id] = sl.dataset.slide.split(':'); if (k === 'ready') go('#/ready/' + id); if (k === 'setoff') ACT.setoff(id); }

  /* ---------- desktop side panel (demo controls) ---------- */
  function renderSide() {
    const side = $('side'); if (!side) return;
    const j = activeJob();
    side.innerHTML = `<div class="mb2"><img src="${window.NCONS_LOGO}" alt="NCONS logo"><b>NCONS</b> Crew</div><div class="bar4" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <h1>Engineer app</h1><p class="sub">Phase 5 demo. The phone shows what a field engineer sees. It shares data with the desk app, so open both side by side and watch them update.</p>
      <label class="field"><span>Viewing as</span><select class="inp" id="asSel">${engineers().map(p => `<option value="${p.id}" ${p.id === meId ? 'selected' : ''}>${esc(p.name)} · ${cc(p.cluster)} · ${TYPE[p.type]}</option>`).join('')}</select></label>
      <button class="btn" data-sidebtn="offer"><i data-lucide="bell-ring"></i>Send me a test job offer</button>
      ${j ? `<a class="btn" href="../#/dispatch/${j.id}" target="crewdesk"><i data-lucide="monitor"></i>See #${j.id} on the desk</a>` : ''}
      <a class="btn" href="../#/escalations" target="crewdesk"><i data-lucide="siren"></i>Desk escalations</a>
      <p class="sub small">Camera, GPS, calls and Freshservice are simulated. Names, sites and serials are fictional.</p>`;
    icons();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sidebtn]'); if (!b) return;
    let j = S.dl.jobs.find(x => x.st === 'new');
    if (!j) { const id = String(S.dl.seq++); j = { id, title: 'Access point offline', site: (mySites()[0] || S.sites[0]).code, pri: 'P2', kind: 'breakfix', sla: 8, opened: Date.now(), skills: ['Meraki'], spare: null, st: 'new', eng: null, when: null, gates: {}, offers: [], log: [{ t: Date.now(), m: 'Ticket #' + id + ' synced from Freshservice' }], paused: 0, pausedAt: null, desc: 'AP offline since this morning.', report: null }; S.dl.jobs.push(j); }
    j.st = 'offered'; j.offers = [meId]; j.offerExp = Date.now() + 10 * MIN; j.packRead = []; log(j, 'Offered to ' + me().name); save(); toast('Offer sent to ' + me().name + '.'); go('#/offer/' + j.id);
  });

  /* ---------- live timers and clock ---------- */
  setInterval(() => {
    document.querySelectorAll('[data-cd]').forEach(el => { el.textContent = hm(+el.dataset.cd - Date.now()); });
    const c = $('clock'); if (c) c.textContent = tm(Date.now());
    const r = route(); if (r.k === 'offer') { const j = job(r.a); if (j && j.st === 'offered' && j.offerExp && Date.now() > j.offerExp && (j.offers || []).includes(meId)) { j.offers = j.offers.filter(x => x !== meId); if (!j.offers.length) j.st = 'new'; log(j, 'Offer to ' + me().name + ' expired'); save(); toast('The offer expired and moved to the next engineer.'); go('#/today'); } }
  }, 1000);

  applyTheme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
  render();
})();
