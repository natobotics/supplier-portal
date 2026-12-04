/* NCONS Crew · Phase 2 · Workforce: Recruitment, Onboarding, Engineer directory, Offboarding.
   Demo data only (fictional people). Built from wireframes D03, D04, D05 and D13.
   The shell (index.html) calls window.CrewWorkforce(api) and gets back { views, seedPeople, counts }. */
window.CrewWorkforce = function (api) {
  'use strict';
  const { $, esc, icons, toast, save, go, openDrawer, closeDrawer, refreshNav } = api;
  const S = () => api.state();
  const DAY = 864e5;
  const iso = (n = 0) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);
  const fmtD = d => d ? new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const workday = n => { const d = new Date(Date.now() + n * DAY); while ([0, 6].includes(d.getDay())) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
  const daysTo = d => Math.round((new Date(d + 'T12:00:00') - Date.now()) / DAY);
  const initials = n => n.split(/\s+/).map(x => x[0]).slice(0, 2).join('').toUpperCase();
  const avc = n => 'c' + (1 + [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 6);

  /* ---------- reference lists ---------- */
  const TYPES = [
    ['permanent', 'Permanent'], ['parttime', 'Part-time'], ['fixedterm', 'Fixed-term'], ['retainer', 'Retainer'],
    ['contractor', 'Contractor (freelance)'], ['agency', 'Via agency / partner'], ['adhoc', 'Ad-hoc dispatch']
  ];
  const TYPE = Object.fromEntries(TYPES);
  const CLUSTERS = [['10', 'Hamburg'], ['11', 'Berlin'], ['12', 'Cologne'], ['13', 'Frankfurt'], ['14', 'Munich'], ['CH02', 'Nuremberg']];
  const CL = Object.fromEntries(CLUSTERS);
  const cn = c => /^C/.test(c) ? c : 'C' + c;
  const clLabel = c => c ? cn(c) + ' ' + (CL[c] || '') : 'No cluster';
  const NEEDS = { '10': ['Cisco R&S', 'Fibre', 'Wi-Fi survey', 'Ekahau certified'], '11': ['Rack & stack', 'Data centre', 'Cisco R&S'], '12': ['Cisco R&S', 'Fibre', 'Structured cabling', 'Meraki', 'Data centre'], '13': ['Data centre', 'Server build', 'Cisco R&S'], '14': ['Wi-Fi survey', 'Ekahau certified', 'Structured cabling', 'Fibre'], 'CH02': ['Structured cabling', 'Hardware swap'] };
  const SKILLS = ['Cisco R&S', 'Meraki', 'Fibre', 'Structured cabling', 'Rack & stack', 'Data centre', 'Wi-Fi survey', 'Ekahau certified', 'AP-on-a-stick survey', 'AP mounting and drilling', 'Server build', 'Hardware swap', 'Desktop / EUC'];
  const STAGES = [['lead', 'Lead'], ['cv', 'CV in'], ['screened', 'Screened'], ['interview', 'Interview'], ['shortlist', 'Shortlist'], ['client', 'Client interview'], ['selected', 'Selected']];
  const STAGE = Object.fromEntries(STAGES);
  // must-haves; the language rule is for the country the cluster is in (Germany for now)
  const LOCAL = { lang: 'German', min: 'B2', en: 'B1' };
  const CHECKS = [['skills', 'Core skills and certificates'], ['height', 'Working at height certificate'], ['hs', 'Site health and safety training'], ['licence', 'Driving licence and car'], ['language', LOCAL.lang + ' ' + LOCAL.min + '+ and English ' + LOCAL.en + '+'], ['rtw', 'Right to work']];
  const CHIP = { skills: 'Skills', height: 'Working at height', hs: 'Health and safety', licence: 'Licence', language: 'Language', rtw: 'Right to work' };
  const KIT = [['laptop', 'Own laptop with console cable'], ['printer', 'Label printer'], ['hotspot', 'Mobile hotspot'], ['ppe', 'PPE: boots, hi-vis, helmet, gloves'], ['tools', 'Toolkit']];
  const LANGS = ['German', 'English', 'Dutch', 'French', 'Polish', 'Spanish', 'Italian', 'Turkish', 'Arabic', 'Hindi', 'Other'];
  const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  const SOURCES = ['LinkedIn', 'Job board', 'Referral', 'Agency / partner', 'CV sent directly', 'Talent pool', 'Other'];
  // day-rate ceilings per employment type, used when the rate card has none (Commercials › Rate cards can override)
  const DAYCAP = { contractor: 350, agency: 380, adhoc: 300, retainer: 320 };
  const KEEP_M = 6; // months to keep a rejected or parked candidate's data without fresh consent
  const REJECT = ['Skills do not match', 'No driving licence', 'Language level too low', 'Rate too high', 'Missing kit', 'Not available', 'Failed interview', 'Failed client interview', 'Candidate withdrew'];
  const OFF_REASONS = ['Resigned', 'Contract ended', 'Performance', 'Moved away', 'Not enough work in cluster', 'Retired'];
  const SCORECARD = [['tech', 'Technical'], ['comms', 'Communication'], ['conduct', 'Customer conduct'], ['rel', 'Reliability']];

  /* ---------- onboarding checklist by employment type ---------- */
  const CATS = [['docs', 'Documents', '1–3 d'], ['bgv', 'Background check', '2–5 d'], ['contract', 'Contract', '1 d'], ['induction', 'Induction', '2 d'], ['kit', 'Kit and PPE', '3 d'], ['sites', 'Site clearance', '2 d']];
  function checklist(type) {
    const employee = ['permanent', 'parttime', 'fixedterm', 'retainer'].includes(type);
    const selfEmp = ['contractor', 'adhoc'].includes(type);
    const docs = [['id', 'ID or passport']];
    if (employee) docs.push(['rtw', 'Right to work'], ['tax', 'Tax ID and tax class'], ['si', 'Social insurance number'], ['health', 'Health insurance'], ['bank', 'Bank details']);
    if (selfEmp) docs.push(['rtw', 'Right to work'], ['biz', 'Business registration'], ['vat', 'VAT ID'], ['liab', 'Liability insurance'], ['bank', 'Bank details'], ['status', 'Self-employment status check']);
    if (type === 'agency') docs.push(['assign', 'Assignment confirmation from partner'], ['pins', 'Partner insurance certificate']);
    const contract = {
      permanent: [['c', 'Permanent employment contract']], parttime: [['c', 'Part-time contract (hours agreed)']],
      fixedterm: [['c', 'Fixed-term contract (end date set)']], retainer: [['c', 'Retainer agreement (availability and fee)']],
      contractor: [['c', 'Freelance service agreement'], ['dpa', 'Data processing agreement']],
      agency: [['c', 'Partner framework agreement'], ['dpa', 'Data processing agreement']],
      adhoc: [['c', 'Ad-hoc framework agreement'], ['dpa', 'Data processing agreement']]
    }[type];
    const kit = employee
      ? [['shirt', 'T-shirts (3) sent'], ['tools', 'Toolkit issued'], ['ppe', 'PPE issued: boots, hi-vis, gloves']]
      : [['shirt', 'T-shirts (2) sent'], ['tools', 'Own toolkit checked by photo'], ['ppe', 'PPE checked or issued']];
    return [
      ['docs', docs],
      ['bgv', [['crc', 'Criminal record certificate'], ['ref', 'Two references']]],
      ['contract', contract],
      ['induction', [['ind', 'NCONS induction course'], ['safety', 'Safety instruction'], ['esc', 'Escalation and conduct SOP'], ['app', 'Crew app set up']]],
      ['kit', kit],
      ['sites', [['site', 'First site induction']]]
    ].map(([k, items]) => ({ k, items: items.map(([id, l]) => ({ id: k + '.' + id, l })) }));
  }
  const allItems = t => checklist(t).flatMap(c => c.items);
  const obPct = p => { const a = allItems(p.type); return Math.round(100 * a.filter(i => p.ob.done[i.id]).length / a.length); };
  const obDay = p => Math.max(1, Math.round((Date.now() - new Date(p.ob.start + 'T08:00:00')) / DAY) + 1);

  /* ---------- engineer scoring ---------- */
  const score = e => Math.round(.25 * e.ontime + .25 * e.ftf + .2 * (e.rating / 5 * 100) + .15 * e.ppe + .15 * e.report);
  const tier = e => e.jobs < 5 ? 'New' : (s => s >= 88 ? 'Gold' : s >= 80 ? 'Silver' : s >= 70 ? 'Bronze' : 'Watch')(score(e));
  const TIERB = { Gold: 'gold', Silver: 'neu', Bronze: 'warn', Watch: 'bad', New: 'info' };
  function compliance(p) {
    const e = p.eng;
    const expired = e.certs.filter(c => c.exp && daysTo(c.exp) < 0);
    const soon = e.certs.filter(c => c.exp && daysTo(c.exp) >= 0 && daysTo(c.exp) <= 30);
    const briefs = e.briefs.filter(b => !b.ack);
    if (expired.length) return { st: 'bad', l: 'Blocked', why: expired.map(c => c.n + ' expired').join(', ') };
    if (briefs.length) return { st: 'warn', l: 'Briefing due', why: briefs.length + ' briefing' + (briefs.length > 1 ? 's' : '') + ' to acknowledge' };
    if (soon.length) return { st: 'warn', l: 'Renewal due', why: soon.map(c => c.n + ' in ' + daysTo(c.exp) + ' d').join(', ') };
    return { st: 'ok', l: 'Valid', why: 'All documents and training valid' };
  }
  function dispatchState(p) {
    if (p.eng.paused) return { st: 'neu', l: 'Paused' };
    if (compliance(p).st === 'bad') return { st: 'bad', l: 'Blocked' };
    return { st: 'ok', l: 'Ready' };
  }

  /* ---------- seed (fictional) ---------- */
  function seedPeople() {
    let n = 0;
    const P = (name, city, cluster, type, stage, o = {}) => Object.assign({
      id: 'p' + (++n), name, city, cluster, type, stage, skills: [], de: 'B2', en: 'B2', licence: 'B · own car', travel: 80, rate: '',
      src: 'LinkedIn', added: iso(-10), checks: {}, interview: null, notes: '', log: [{ d: iso(-10), t: 'Added from LinkedIn' }], ob: null, eng: null, off: null,
      gdpr: { consent: iso(-10), how: 'LinkedIn message' }, kit: ['onboarding', 'active', 'offboarding'].includes(stage) ? { laptop: true, printer: true, hotspot: true, ppe: true, tools: true } : {}
    }, o);
    const eng = (since, jobs, ontime, ftf, rating, ppe, report, x = {}) => Object.assign({
      since, jobs, ontime, ftf, rating, ppe, report, paused: false, review: '',
      trend: Array.from({ length: 12 }, (_, i) => Math.max(55, Math.min(99, Math.round(score({ ontime, ftf, rating, ppe, report }) - 9 + i * .8 + ((i * 7) % 5) - 2)))),
      certs: [{ n: 'Annual safety instruction', exp: iso(200) }, { n: 'Criminal record certificate', exp: iso(300) }],
      briefs: [{ t: 'New escalation process', d: iso(-2), ack: true }],
      recent: [{ id: '#48213', s: 5, n: '' }, { id: '#48166', s: 4, n: 'late 6 min' }, { id: '#48102', s: 5, n: '' }]
    }, x);
    const pass = { skills: 'pass', height: 'pass', hs: 'pass', licence: 'pass', language: 'pass', rtw: 'pass' };
    const people = [
      P('Jonas Richter', 'Hamburg', '10', 'contractor', 'lead', { skills: ['Fibre'] }),
      P('Ayşe Demir', 'Berlin', '11', 'parttime', 'lead', { skills: ['Rack & stack', 'Desktop / EUC'] }),
      P('Piotr Nowak', 'Leipzig', '11', 'contractor', 'lead', { skills: ['Structured cabling'], de: 'B1', langs: [{ l: 'Polish', lv: 'C2' }, { l: 'German', lv: 'B1' }, { l: 'English', lv: 'B2' }] }),
      P('Mia Schulz', 'Munich', '14', 'fixedterm', 'cv', { skills: ['Wi-Fi survey', 'Ekahau certified', 'Fibre'], src: 'Job board', gdpr: { consent: iso(-4), how: 'Online form' } }),
      P('Felix Bauer', 'Essen', '12', 'contractor', 'cv', { skills: ['Cisco R&S', 'Structured cabling'], src: 'CV sent directly', rate: '390', gdpr: { consent: iso(-6), how: 'Email' } }),
      P('Lars Engel', 'Hamburg', '10', 'agency', 'screened', { skills: ['Cisco R&S', 'Fibre'], src: 'Agency / partner', agency: 'Demo Staffing Partner', checks: { skills: 'pass', height: 'pass', hs: 'check', licence: 'pass', language: 'pass', rtw: 'check' }, kit: { laptop: true, hotspot: true, ppe: true, tools: true }, gdpr: { consent: iso(-9), how: 'Agency on the candidate’s behalf' } }),
      P('Omar Khan', 'Mainz', '13', 'contractor', 'screened', { skills: ['Data centre', 'Server build'], licence: '', de: 'B2', checks: { skills: 'pass', licence: 'check', language: 'pass', rtw: 'pass' } }),
      P('Sara Petrović', 'Darmstadt', '13', 'fixedterm', 'interview', { skills: ['Data centre', 'Cisco R&S'], checks: pass, interview: { when: workday(1) + 'T10:00', score: {} } }),
      P('Daniel Fischer', 'Augsburg', '14', 'contractor', 'shortlist', { skills: ['Wi-Fi survey', 'Ekahau certified', 'Structured cabling', 'Fibre'], checks: pass, kit: { laptop: true, hotspot: true, ppe: true, tools: true }, interview: { when: iso(-3) + 'T14:00', score: { tech: 5, comms: 4, conduct: 5, rel: 4 } }, rate: '310' }),
      P('Hannah Vogel', 'Bonn', '12', 'retainer', 'client', { skills: ['Cisco R&S', 'Meraki'], checks: pass, rate: '300', src: 'Referral', kit: { laptop: true, printer: true, hotspot: true, ppe: true, tools: true }, interview: { when: iso(-4) + 'T11:00', score: { tech: 4, comms: 5, conduct: 4, rel: 4 } }, client: { when: workday(1) + 'T15:00', who: 'Client network lead (demo)', out: 'pending', fb: '' } }),
      P('Nina Weber', 'Potsdam', '11', 'permanent', 'onboarding', { skills: ['Rack & stack', 'Data centre'], checks: pass, ob: { start: iso(-3), done: {} } }),
      P('Emre Aydın', 'Ingolstadt', '14', 'contractor', 'onboarding', { skills: ['Structured cabling', 'Hardware swap'], checks: pass, ob: { start: iso(-1), done: {} } }),
      P('Clara Neumann', 'Wiesbaden', '13', 'fixedterm', 'onboarding', { skills: ['Server build', 'Data centre'], checks: pass, ob: { start: iso(-8), done: {} } }),
      P('Lena Hoffmann', 'Cologne', '12', 'contractor', 'active', { skills: ['Cisco R&S', 'Meraki', 'Fibre', 'Structured cabling'], de: 'C2', en: 'C1', checks: pass, rate: '340',
        eng: eng(iso(-270), 64, 97, 89, 4.8, 100, 91, { certs: [{ n: 'CCNA', exp: iso(700) }, { n: 'Working at height', exp: iso(21) }, { n: 'Annual safety instruction', exp: iso(200) }, { n: 'Liability insurance', exp: iso(110) }], briefs: [{ t: 'New escalation process', d: iso(-2), ack: true }, { t: 'DEMO-KOE-014 site rules v7', d: iso(-1), ack: false }] }) }),
      P('Felix Schneider', 'Düsseldorf', '12', 'permanent', 'active', { skills: ['Data centre', 'Rack & stack', 'Fibre'], checks: pass, eng: eng(iso(-500), 141, 94, 86, 4.6, 98, 88) }),
      P('Sophie Wagner', 'Berlin', '11', 'contractor', 'active', { skills: ['Rack & stack', 'Cisco R&S', 'Fibre'], checks: pass, rate: '320', eng: eng(iso(-410), 97, 92, 84, 4.5, 96, 85) }),
      P('Tobias Becker', 'Kiel', '10', 'contractor', 'active', { skills: ['Hardware swap', 'Structured cabling'], checks: pass, rate: '290', eng: eng(iso(-200), 38, 81, 78, 4.1, 88, 74, { recent: [{ id: '#48190', s: 3, n: 'late 22 min' }, { id: '#48150', s: 4, n: '' }, { id: '#48121', s: 3, n: 'no PPE photo' }] }) }),
      P('Marta Wiśniewska', 'Bonn', '12', 'contractor', 'active', { skills: ['Cisco R&S', 'Fibre'], checks: pass, rate: '330', eng: eng(iso(-350), 77, 95, 90, 4.7, 100, 90, { certs: [{ n: 'Liability insurance', exp: iso(9) }, { n: 'Annual safety instruction', exp: iso(160) }] }) }),
      P('Katharina Braun', 'Frankfurt am Main', '13', 'permanent', 'active', { skills: ['Cisco R&S', 'Server build', 'Rack & stack'], checks: pass, eng: eng(iso(-120), 29, 90, 83, 4.4, 95, 82) }),
      P('Lukas Wolf', 'Munich', '14', 'retainer', 'active', { skills: ['Wi-Fi survey', 'Rack & stack'], checks: pass, eng: eng(iso(-90), 22, 88, 80, 4.3, 92, 80, { paused: true }) }),
      P('David Okafor', 'Nuremberg', 'CH02', 'adhoc', 'active', { skills: ['Hardware swap', 'Desktop / EUC'], checks: pass, rate: '260', eng: eng(iso(-60), 4, 100, 100, 5, 100, 86) }),
      P('Aylin Kaya', 'Dortmund', '12', 'agency', 'active', { skills: ['Structured cabling', 'Fibre'], checks: pass, eng: eng(iso(-150), 35, 76, 72, 3.9, 80, 70, { certs: [{ n: 'Criminal record certificate', exp: iso(-3) }, { n: 'Annual safety instruction', exp: iso(120) }] }) }),
      P('Jan Krüger', 'Bremen', '10', 'parttime', 'offboarding', { skills: ['Desktop / EUC'], checks: pass, eng: eng(iso(-700), 112, 89, 82, 4.4, 94, 83), off: { reason: 'Moved away', start: iso(-2), done: { 'acc.portal': true }, rehire: true } }),
      P('Mark Peters', 'Mannheim', '13', 'contractor', 'rejected', { skills: ['Hardware swap'], reject: 'Rate too high', gdpr: { consent: iso(-200), how: 'Email', keep: iso(-4) } }),
      P('Eva Lang', 'Lübeck', '10', 'adhoc', 'hold', { skills: ['Fibre'], notes: 'Available from February.', gdpr: { consent: iso(-40), how: 'Phone (noted)', keep: iso(140) } })
    ];
    // onboarding progress
    const fill = (p, upto) => { allItems(p.type).slice(0, upto).forEach(i => p.ob.done[i.id] = true); };
    fill(people.find(p => p.name === 'Nina Weber'), 11);
    fill(people.find(p => p.name === 'Emre Aydın'), 4);
    fill(people.find(p => p.name === 'Clara Neumann'), allItems('fixedterm').length - 1);
    people.forEach(p => {
      if (p.stage === 'active' || p.stage === 'offboarding') p.log.push({ d: p.eng.since, t: 'Ready for dispatch' });
      if (p.ob) p.log.push({ d: p.ob.start, t: 'Selected · onboarding started' });
    });
    return people;
  }

  const people = () => S().people;
  const byId = id => people().find(p => p.id === id);
  const log = (p, t) => { p.log.unshift({ d: iso(0), t }); };
  const sel = (name, opts, val, attrs = '') => `<select class="inp" name="${name}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
  const chk = s => s === 'pass' ? ['ok', 'circle-check', 'Passed'] : s === 'fail' ? ['bad', 'circle-x', 'Failed'] : s === 'check' ? ['warn', 'circle-help', 'To check'] : ['neu', 'circle', 'Not checked'];
  const match = p => {
    const need = NEEDS[p.cluster] || [];
    const sk = need.length ? need.filter(x => p.skills.includes(x)).length / need.length : .5;
    const c = CHECKS.reduce((a, [k]) => a + (p.checks[k] === 'pass' ? 1 : p.checks[k] === 'check' ? .5 : 0), 0) / CHECKS.length;
    return Math.round(100 * (.55 * sk + .3 * c + .15 * kitN(p) / KIT.length));
  };
  const mcls = m => m >= 75 ? 'ok' : m >= 50 ? 'warn' : 'bad';
  const kitN = p => KIT.filter(([k]) => p.kit && p.kit[k]).length;
  // languages: a list of { l, lv }; older records only have German (de) and English (en)
  const langs = p => p.langs || [p.de && { l: 'German', lv: p.de }, p.en && { l: 'English', lv: p.en }].filter(Boolean);
  const lvN = v => LEVELS.indexOf(v);
  const langOk = p => { const L = langs(p), lo = L.find(x => x.l === LOCAL.lang), en = L.find(x => x.l === 'English'); return !!(lo && en && lvN(lo.lv) >= lvN(LOCAL.min) && lvN(en.lv) >= lvN(LOCAL.en)); };
  const langTxt = p => langs(p).map(x => x.l + ' ' + x.lv).join(' · ');
  const setLangs = (p, L) => { p.langs = L; const g = L.find(x => x.l === 'German'), e = L.find(x => x.l === 'English'); p.de = g ? g.lv : ''; p.en = e ? e.lv : ''; };
  // rate check against the rate card (day-rate ceiling per employment type)
  const salaried = t => ['permanent', 'parttime', 'fixedterm'].includes(t);
  const rateCap = t => { const g = S().gov; return (g && g.pay && g.pay[t] && g.pay[t].day) || DAYCAP[t] || 0; };
  const rateNum = p => parseFloat(String(p.rate || '').replace(/[^\d.]/g, '')) || 0;
  const rateSt = p => { if (salaried(p.type)) return null; const cap = rateCap(p.type), n = rateNum(p); if (!cap || !n) return null; return n > cap ? ['bad', '€' + (n - cap) + ' above the rate card (€' + cap + ' a day for ' + TYPE[p.type] + ')'] : n > cap * .95 ? ['warn', 'Close to the rate card limit (€' + cap + ' a day)'] : ['ok', 'Within the rate card (€' + cap + ' a day for ' + TYPE[p.type] + ')']; };
  // GDPR: candidates' data is kept until a date, then deleted
  const addM = (d, m) => { const x = new Date(d + 'T12:00:00'); x.setMonth(x.getMonth() + m); return x.toISOString().slice(0, 10); };
  const CAND = ['lead', 'cv', 'screened', 'interview', 'shortlist', 'client', 'hold', 'rejected'];
  const keepTill = p => (p.gdpr && p.gdpr.keep) || (p.gdpr && p.gdpr.consent ? addM(p.gdpr.consent, 12) : (p.added ? addM(p.added, 12) : null));
  const gdprDue = p => CAND.includes(p.stage) && !!keepTill(p) && keepTill(p) <= iso(0);
  const norm = n => String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();

  /* ---------- shared CSS ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .btn:disabled{opacity:.5;cursor:not-allowed;box-shadow:none}
  .toolbar{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
  .inp{font:inherit;font-size:13.5px;border:1px solid var(--line-2);border-radius:var(--r-pill);padding:7px 12px;background:var(--surface);color:var(--ink);min-height:36px}
  textarea.inp{border-radius:var(--r-md);width:100%;min-height:96px;resize:vertical}
  .inp:focus{outline:none;border-color:var(--blue);box-shadow:0 0 0 4px rgba(94,104,170,.15)}
  .field{display:flex;flex-direction:column;gap:5px;font-size:13px}.field>span{font-weight:600}
  .fgrid{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .board{display:grid;grid-template-columns:repeat(7,minmax(160px,1fr));gap:10px;overflow-x:auto;padding-bottom:6px;align-items:start}
  .ccard .mt{margin-left:auto;font-size:10.5px;padding:2px 7px}
  .stabs,.fbtn{display:none}
  .scrollhint{display:none;text-align:right}
  @media (max-width:1400px) and (min-width:861px){.scrollhint{display:block}}
  @media (max-width:860px){
    .rtools .fbtn{display:inline-flex}.rtools .fsel{display:none}.rtools.open .fsel{display:block;flex:1 1 100%}.rtools.open .fsel .inp{width:100%}
    .stabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 4px;scrollbar-width:none}
    .stabs button{flex:none;border:1px solid var(--line-2);background:var(--surface);color:var(--ink-2);border-radius:var(--r-pill);padding:7px 12px;font:inherit;font-size:13px;font-weight:600;cursor:pointer;display:flex;gap:6px;align-items:center}
    .stabs button.on{background:var(--slate);border-color:var(--slate);color:#fff}.stabs button.on .pill-n{color:var(--slate-text)}
    .board{grid-template-columns:1fr;overflow:visible}.board .colm:not(.on){display:none}.board .colm h3{display:none}
  }
  .colm{background:var(--surface-2);border:1px solid var(--line);border-radius:var(--r-lg);padding:10px;display:flex;flex-direction:column;gap:8px;min-height:180px;transition:background .15s,border-color .15s}
  .colm.over{background:var(--blue-50);border-color:var(--accent-text)}
  .colm h3{font-size:13px;font-weight:600;margin:2px 4px 4px;display:flex;justify-content:space-between;align-items:center}
  .ccard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md);padding:10px 12px;box-shadow:var(--sh-1);cursor:pointer;display:flex;flex-direction:column;gap:6px;text-align:left;width:100%;font:inherit;color:inherit}
  .ccard:hover{box-shadow:var(--sh-2);border-color:var(--line-2)}
  .ccard[draggable=true]{cursor:grab}
  .ccard .nm{font-weight:600;display:flex;align-items:center;gap:8px}
  .mini{display:flex;gap:4px;flex-wrap:wrap}
  .mini .badge{font-size:10.5px;padding:2px 8px}
  .av.c1{background:#5E68AA}.av.c2{background:#0F766E}.av.c3{background:#B45309}.av.c4{background:#7C3AED}.av.c5{background:#BE185D}.av.c6{background:#475569}
  .av.s{width:26px;height:26px;font-size:10.5px}.av.l{width:56px;height:56px;font-size:19px}
  .badge.gold{background:linear-gradient(135deg,#F6EFC2,#E9DC86);color:#5E5810}
  .drawer-wrap{position:fixed;inset:0;z-index:80;display:flex;justify-content:flex-end}
  .drawer-wrap[hidden]{display:none}
  .drawer-wrap .dscrim{position:absolute;inset:0;background:rgba(17,21,31,.42)}
  .drawer{position:relative;width:min(560px,100%);height:100%;background:var(--canvas);box-shadow:var(--sh-3);display:flex;flex-direction:column;animation:din .2s ease}
  @keyframes din{from{transform:translateX(30px);opacity:.4}}
  .dhead{background:var(--slate);color:#fff;padding:18px 20px 16px;display:flex;flex-direction:column;gap:10px}
  .dhead .sub{color:var(--slate-text)}
  .dhead .x{position:absolute;right:14px;top:14px;background:rgba(255,255,255,.12);border:0;color:#fff;width:34px;height:34px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center}
  .dhead .x svg{width:18px;height:18px}
  .dtabs{display:flex;gap:4px;padding:10px 20px 0;background:var(--surface);border-bottom:1px solid var(--line);overflow-x:auto}
  .dtabs button{border:0;background:none;padding:9px 12px;font-weight:600;font-size:13.5px;color:var(--ink-3);border-bottom:2px solid transparent;cursor:pointer;white-space:nowrap}
  .dtabs button.on{color:var(--accent-text);border-bottom-color:var(--accent-text)}
  .dbody{flex:1;overflow-y:auto;padding:18px 20px;display:flex;flex-direction:column;gap:14px}
  .dfoot{padding:12px 20px;background:var(--surface);border-top:1px solid var(--line);display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap}
  .crow{display:flex;align-items:center;gap:10px;padding:10px 12px;background:var(--surface);border:1px solid var(--line);border-radius:var(--r-md)}
  .crow button.st{margin-left:auto;cursor:pointer;border:0}
  .crow .lbl{font-weight:500}
  .citem{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;cursor:pointer}
  .citem:hover{background:var(--surface-2)}
  .citem input{width:18px;height:18px;accent-color:var(--green);flex:none}
  .citem.done span{color:var(--ink-3);text-decoration:line-through}
  .sl{font-family:var(--mono);font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--ink-3);font-weight:500}
  .prog{height:6px;border-radius:3px;background:var(--line);overflow:hidden;min-width:60px}.prog i{display:block;height:100%;border-radius:3px;background:var(--blue)}
  .prog.g i{background:var(--green)}
  .cell{display:flex;flex-direction:column;gap:4px;min-width:88px}
  .cell small{font-size:11.5px;color:var(--ink-3)}
  .tbl tr.click{cursor:pointer}.tbl tr.click:hover td{background:var(--surface-2)}
  .stars{color:#C7BC30;letter-spacing:1px}
  .kp5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}
  .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;align-items:start}
  .li2{display:flex;align-items:center;gap:12px;padding:11px 0;border-bottom:1px solid var(--line)}.li2:last-child{border-bottom:0}
  .pill-n{font-family:var(--mono);font-size:11px;color:var(--ink-3)}
  .score-sel{display:flex;gap:4px}.score-sel button{width:32px;height:32px;border-radius:50%;border:1px solid var(--line-2);background:var(--surface);cursor:pointer;font-weight:600}
  .score-sel button.on{background:var(--blue);border-color:var(--blue);color:#fff}
  @media (max-width:1180px){.kp5{grid-template-columns:repeat(3,minmax(0,1fr))}.g3{grid-template-columns:1fr}}
  @media (max-width:860px){.fgrid{grid-template-columns:1fr}.kp5{grid-template-columns:repeat(2,minmax(0,1fr))}.drawer{width:100%}.hide-sm{display:none}}
  `;
  document.head.appendChild(css);

  /* ================= RECRUITMENT ================= */
  const rf = { q: '', cluster: '', type: '', skill: '', stage: 'lead', open: false };
  function viewRecruitment(arg) {
    const m0 = /cluster=([\w-]+)/.exec(arg || '');
    if (m0) { rf.cluster = CL[m0[1]] ? m0[1] : ''; api.replace('#/recruitment'); }
    const all = people();
    const rec = all.filter(p => STAGE[p.stage] || p.stage === 'onboarding');
    const f = p => (!rf.q || (p.name + ' ' + p.city).toLowerCase().includes(rf.q.toLowerCase())) && (!rf.cluster || p.cluster === rf.cluster) && (!rf.type || p.type === rf.type) && (!rf.skill || p.skills.includes(rf.skill));
    const col = st => rec.filter(p => (st === 'selected' ? p.stage === 'onboarding' && obPct(p) < 100 : p.stage === st) && f(p));
    const held = all.filter(p => p.stage === 'hold').length, rej = all.filter(p => p.stage === 'rejected').length, due = all.filter(gdprDue).length;
    const nf = ['cluster', 'type', 'skill'].filter(k => rf[k]).length;
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Workforce</div><h1 class="h1">Recruitment</h1></div>
      <div class="row" style="flex-wrap:wrap"><button class="btn sec sm" data-a="parked" data-ro-ok><i data-lucide="archive"></i>On hold ${held} · Rejected ${rej}</button><button class="btn pri" data-a="add"><i data-lucide="user-plus"></i>Add candidates</button></div></div>
    ${due ? `<div class="alert warn"><i data-lucide="shield-alert"></i><div><b>${due} candidate${due === 1 ? ' is' : 's are'} past the keep-until date.</b> Delete their personal data or record fresh consent. <a href="#" data-a="parked">Review</a></div></div>` : ''}
    ${rf.cluster ? `<div class="alert info"><i data-lucide="filter"></i><div>Showing ${clLabel(rf.cluster)} only. <a href="#" data-a="clearcl">Show all clusters</a></div></div>` : ''}
    <div class="toolbar rtools ${rf.open ? 'open' : ''}">
      <input class="inp" type="search" placeholder="Search name or city" value="${esc(rf.q)}" data-f="q" aria-label="Search candidates" style="min-width:200px;flex:1 1 200px">
      <button class="btn sec sm fbtn" data-a="filters" data-ro-ok aria-expanded="${rf.open}"><i data-lucide="sliders-horizontal"></i>Filters${nf ? ' · ' + nf : ''}</button>
      <span class="fsel">${sel('cluster', [['', 'All clusters'], ...CLUSTERS.map(([c, h]) => [c, cn(c) + ' ' + h])], rf.cluster, 'data-f="cluster" aria-label="Cluster"')}</span>
      <span class="fsel">${sel('type', [['', 'All employment types'], ...TYPES], rf.type, 'data-f="type" aria-label="Employment type"')}</span>
      <span class="fsel">${sel('skill', [['', 'All skills'], ...SKILLS.map(s => [s, s])], rf.skill, 'data-f="skill" aria-label="Skill"')}</span>
      <span class="sub hide-sm" style="margin-left:auto">Drag a card to move it, or open it to screen.</span>
    </div>
    <div class="stabs" role="tablist" aria-label="Stages">${STAGES.map(([k, l]) => `<button role="tab" data-stage="${k}" class="${rf.stage === k ? 'on' : ''}" aria-selected="${rf.stage === k}">${l} <span class="pill-n">${col(k).length}</span></button>`).join('')}</div>
    <div class="board">${STAGES.map(([k, l]) => {
      const list = col(k);
      return `<section class="colm ${rf.stage === k ? 'on' : ''}" data-col="${k}" aria-label="${l}"><h3>${l}<span class="pill-n">${list.length}</span></h3>${list.map(card).join('') || `<div class="sub" style="padding:8px 4px">${k === 'lead' ? 'Add candidates to start.' : 'None'}</div>`}</section>`;
    }).join('')}</div>
    <div class="sub scrollhint">Scroll sideways for more stages →</div>`;
    const v = $('view');
    v.oninput = e => { const t = e.target.closest('[data-f]'); if (!t) return; rf[t.dataset.f] = t.value; if (t.dataset.f === 'q') { clearTimeout(v._t); v._t = setTimeout(() => { viewRecruitment(); const i = v.querySelector('[data-f=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); } else viewRecruitment(); };
    v.onclick = e => {
      const st = e.target.closest('[data-stage]'); if (st) { rf.stage = st.dataset.stage; viewRecruitment(); return; }
      const c = e.target.closest('[data-p]'); if (c) { const p = byId(c.dataset.p); p.stage === 'onboarding' ? go('#/onboarding') : openCandidate(p.id); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      e.preventDefault();
      if (a.dataset.a === 'add') openAdd();
      if (a.dataset.a === 'parked') openParked();
      if (a.dataset.a === 'filters') { rf.open = !rf.open; viewRecruitment(); }
      if (a.dataset.a === 'clearcl') { rf.cluster = ''; viewRecruitment(); }
    };
    // drag and drop
    v.ondragstart = e => { const c = e.target.closest('[data-p]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.p); e.dataTransfer.effectAllowed = 'move'; } };
    v.ondragover = e => { const c = e.target.closest('[data-col]'); if (c) { e.preventDefault(); v.querySelectorAll('.colm.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); } };
    v.ondragleave = e => { const c = e.target.closest('[data-col]'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('over'); };
    v.ondrop = e => { const c = e.target.closest('[data-col]'); if (!c) return; e.preventDefault(); c.classList.remove('over'); const p = byId(e.dataTransfer.getData('text/plain')); if (p) moveStage(p, c.dataset.col); };
    icons();
  }
  function card(p) {
    const chips = CHECKS.filter(([k]) => p.checks[k] && p.checks[k] !== 'pass').map(([k]) => `<span class="badge ${chk(p.checks[k])[0]}">${CHIP[k]}: ${p.checks[k] === 'fail' ? 'failed' : 'to check'}</span>`).join('');
    const late = !['lead', 'cv', 'onboarding'].includes(p.stage);
    const kit = late && kitN(p) < KIT.length ? `<span class="badge warn">Kit ${kitN(p)} of ${KIT.length}</span>` : '';
    const r = rateSt(p), rate = r && r[0] === 'bad' ? '<span class="badge bad">Rate above card</span>' : '';
    const extra = p.stage === 'interview' && p.interview ? `<span class="badge info"><i data-lucide="calendar"></i>${new Date(p.interview.when).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>`
      : p.stage === 'shortlist' && p.interview ? `<span class="badge ok">Score ${ivScore(p).toFixed(1)}</span>`
      : p.stage === 'client' ? clientBadge(p)
      : p.stage === 'onboarding' ? `<span class="badge info"><i data-lucide="arrow-right"></i>Onboarding ${obPct(p)}%</span>` : '';
    const m = match(p);
    return `<button class="ccard" draggable="${p.stage !== 'onboarding'}" data-p="${p.id}" aria-label="Open ${esc(p.name)}, match ${m}%">
      <span class="nm"><span class="av s ${avc(p.name)}">${initials(p.name)}</span>${esc(p.name)}</span>
      <span class="sub">${esc(p.city)} · ${clLabel(p.cluster)}</span>
      <span class="mini">${p.stage !== 'onboarding' ? `<span class="badge ${mcls(m)}" title="Match for ${clLabel(p.cluster)}">Match ${m}%</span>` : ''}<span class="badge neu">${esc(TYPE[p.type].replace(' (freelance)', '').replace('Via agency / partner', 'Agency'))}</span>${p.skills.slice(0, 2).map(s => `<span class="badge info">${esc(s)}</span>`).join('')}${chips}${kit}${rate}${extra}</span></button>`;
  }
  const clientBadge = p => { const c = p.client || {}; return c.out === 'pass' ? '<span class="badge ok">Client: passed</span>' : c.out === 'fail' ? '<span class="badge bad">Client: not passed</span>' : c.when ? `<span class="badge info"><i data-lucide="calendar"></i>Client ${new Date(c.when).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>` : '<span class="badge warn">Client: to book</span>'; };
  const ivScore = p => { const v = Object.values(p.interview?.score || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

  function moveStage(p, st, quiet) {
    if (p.stage === st) return;
    if (st === 'selected' && !(p.client && p.client.out === 'pass')) { toast('The client interviews engineers before they are selected. Move ' + p.name + ' to Client interview and record a pass first.'); return; }
    const prev = JSON.parse(JSON.stringify(p));
    if (st === 'selected') { p.stage = 'onboarding'; p.ob = p.ob || { start: iso(0), done: {} }; log(p, 'Selected · onboarding started (' + TYPE[p.type] + ' checklist)'); }
    else {
      p.stage = st; log(p, 'Moved to ' + (STAGE[st] || st));
      if (st === 'interview' && !p.interview) p.interview = { when: workday(2) + 'T10:00', score: {} };
      if (st === 'client' && !p.client) p.client = { when: workday(3) + 'T10:00', who: '', out: 'pending', fb: '' };
      if (st === 'rejected' || st === 'hold') { p.gdpr = p.gdpr || {}; const k = addM(iso(0), KEEP_M); if (!p.gdpr.keep || p.gdpr.keep < k) p.gdpr.keep = k; }
    }
    save(); refreshNav(); api.rerender();
    if (!quiet) toast(st === 'selected' ? p.name + ' selected. Onboarding started with the ' + TYPE[p.type] + ' checklist.' : p.name + ' moved to ' + (STAGE[st] || st) + '.', () => { Object.keys(p).forEach(k => delete p[k]); Object.assign(p, prev); save(); refreshNav(); api.rerender(); });
  }

  function openAdd() {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Recruitment</div><div class="h1" style="color:#fff;font-size:24px">Add candidates</div><div class="sub">Paste LinkedIn profile links or names, one per line. Each becomes a Lead card.</div></div>
      <div class="dbody">
        <label class="field"><span>LinkedIn links or names</span><textarea class="inp" id="addList" placeholder="https://www.linkedin.com/in/max-mustermann/&#10;Erika Musterfrau"></textarea></label>
        <div class="fgrid">
          <label class="field"><span>Cluster</span>${sel('cluster', CLUSTERS.map(([c, h]) => [c, cn(c) + ' ' + h]), rf.cluster || '12', 'id="addCl"')}</label>
          <label class="field"><span>Employment type</span>${sel('type', TYPES, 'contractor', 'id="addTy"')}</label>
          <label class="field"><span>Source</span>${sel('src', [['', 'LinkedIn for links, otherwise Other'], ...SOURCES.map(x => [x, x])], '', 'id="addSrc"')}</label>
          <label class="field" id="addAgW" hidden><span>Agency or partner name</span><input class="inp" id="addAg" placeholder="Company name"></label>
        </div>
        <div id="addDup"></div>
        <div class="alert info"><i data-lucide="info"></i><div>CV upload and automatic parsing arrive with the production backend. Record the candidate’s consent on their Screening tab once they reply.</div></div>
      </div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="addGo"><i data-lucide="user-plus"></i>Add to Lead</button></div>`, d => {
      const srcSel = d.querySelector('#addSrc'), agW = d.querySelector('#addAgW');
      srcSel.onchange = () => { agW.hidden = srcSel.value !== 'Agency / partner'; };
      const parse = () => d.querySelector('#addList').value.split(/\n+/).map(s => s.trim()).filter(Boolean).map(l => {
        const m = l.match(/linkedin\.com\/in\/([^/?#]+)/i);
        if (m) return { li: m[1].toLowerCase(), src: 'LinkedIn', name: decodeURIComponent(m[1]).replace(/-[0-9a-f]{5,}$/i, '').split(/[-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ') };
        return { li: '', src: 'Other', name: l };
      }).filter(c => c.name);
      const add = mode => {
        let list = parse();
        if (!list.length) { d.querySelector('#addList').focus(); toast('Paste at least one link or name.'); return; }
        const seen = new Set(), dupOf = c => people().find(p => norm(p.name) === norm(c.name) || (c.li && p.li === c.li));
        const dups = list.filter(c => { const k = c.li || norm(c.name), twice = seen.has(k); seen.add(k); c.dup = dupOf(c) || (twice ? { name: c.name, stage: 'this list' } : null); return c.dup; });
        if (dups.length && !mode) {
          d.querySelector('#addDup').innerHTML = `<div class="alert warn"><i data-lucide="copy"></i><div><b>${dups.length} may already be in Crew</b><ul style="margin:6px 0 8px 18px;padding:0">${dups.map(c => `<li>${esc(c.name)} · ${c.dup.stage === 'this list' ? 'twice in this list' : 'already ' + esc(STAGE[c.dup.stage] || c.dup.stage)}</li>`).join('')}</ul><div class="row" style="flex-wrap:wrap;gap:6px"><button class="btn sec sm" data-dup="skip">Skip these, add the rest</button><button class="btn sec sm" data-dup="all">Add all anyway</button></div></div></div>`;
          icons(); return;
        }
        if (mode === 'skip') list = list.filter(c => !c.dup);
        const cl = d.querySelector('#addCl').value, ty = d.querySelector('#addTy').value, src0 = srcSel.value, ag = d.querySelector('#addAg').value.trim();
        let n = 0;
        list.forEach(c => {
          const src = src0 || c.src;
          people().push({ id: 'p' + Date.now().toString(36) + (n++), name: c.name, li: c.li, city: CL[cl], cluster: cl, type: ty, stage: 'lead', skills: [], langs: [], de: '', en: '', licence: '', travel: 80, rate: '', src, agency: src === 'Agency / partner' ? ag : '', added: iso(0), checks: {}, kit: {}, gdpr: {}, interview: null, notes: '', log: [{ d: iso(0), t: 'Added from ' + src + (src === 'Agency / partner' && ag ? ' (' + ag + ')' : '') }], ob: null, eng: null, off: null });
        });
        save(); closeDrawer(); rf.stage = 'lead'; refreshNav(); api.rerender(); toast(n ? n + ' candidate' + (n === 1 ? '' : 's') + ' added to Lead.' : 'Nothing added.');
      };
      d.querySelector('#addGo').onclick = () => add('');
      d.querySelector('#addList').oninput = () => { d.querySelector('#addDup').innerHTML = ''; };
      d.onclick = e => { const b = e.target.closest('[data-dup]'); if (b) add(b.dataset.dup); };
      setTimeout(() => d.querySelector('#addList').focus(), 50);
    });
  }

  function eraseData(p, then) {
    const i = people().indexOf(p); if (i < 0) return;
    const prev = JSON.parse(JSON.stringify(p));
    people().splice(i, 1); save(); refreshNav(); api.rerender(); if (then) then();
    toast('Personal data for ' + p.name + ' deleted.', () => { people().splice(i, 0, prev); save(); refreshNav(); api.rerender(); if (then) then(); });
  }

  function openParked() {
    const list = people().filter(p => p.stage === 'hold' || p.stage === 'rejected' || gdprDue(p)).sort((a, b) => gdprDue(b) - gdprDue(a));
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Recruitment</div><div class="h1" style="color:#fff;font-size:24px">On hold and rejected</div><div class="sub">Rejected and parked candidates are kept for ${KEEP_M} months, then their personal data is deleted unless they agree to stay in the talent pool.</div></div>
      <div class="dbody">${list.length ? list.map(p => { const due = gdprDue(p); return `<div class="crow" style="flex-wrap:wrap"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div class="grow" style="min-width:160px"><b>${esc(p.name)}</b><div class="sub">${p.stage === 'hold' ? 'On hold' + (p.notes ? ' · ' + esc(p.notes) : '') : p.stage === 'rejected' ? 'Rejected · ' + esc(p.reject || '') : esc(STAGE[p.stage] || p.stage)}</div><div class="mini" style="margin-top:4px">${due ? `<span class="badge bad">Delete due since ${fmtD(keepTill(p))}</span>` : keepTill(p) ? `<span class="badge neu">Keep until ${fmtD(keepTill(p))}</span>` : ''}</div></div>
        <div class="row" style="gap:6px">${due ? `<button class="btn sec sm" data-keep="${p.id}">Consent renewed</button><button class="btn bad sm" data-erase="${p.id}">Delete data</button>` : `<button class="btn sec sm" data-back="${p.id}">Back to Lead</button>`}</div></div>`; }).join('') : '<div class="empty"><b>Nobody parked</b></div>'}</div>`, d => {
      d.onclick = e => {
        const k = e.target.closest('[data-keep]'); if (k) { const p = byId(k.dataset.keep); p.gdpr = Object.assign(p.gdpr || {}, { consent: iso(0), keep: addM(iso(0), 12) }); log(p, 'Consent renewed · keep until ' + fmtD(p.gdpr.keep)); save(); api.rerender(); openParked(); toast('Consent recorded. ' + p.name + ' is kept until ' + fmtD(p.gdpr.keep) + '.'); return; }
        const x = e.target.closest('[data-erase]'); if (x) { if (x.dataset.sure) eraseData(byId(x.dataset.erase), openParked); else { x.dataset.sure = 1; x.textContent = 'Click again to delete'; } return; }
        const b = e.target.closest('[data-back]'); if (!b) return; const p = byId(b.dataset.back); p.stage = 'lead'; delete p.reject; log(p, 'Back to Lead'); save(); closeDrawer(); api.rerender(); toast(p.name + ' is back in Lead.');
      };
    });
  }

  function openCandidate(id, tab = 'screening') {
    const p = byId(id); if (!p) return;
    const m = match(p);
    const stageActs = {
      lead: `<button class="btn pri" data-mv="cv">Move to CV in</button>`,
      cv: `<button class="btn pri" data-mv="screened">Mark screened</button>`,
      screened: `<button class="btn pri" data-tab2="interview"><i data-lucide="calendar-plus"></i>Book interview</button>`,
      interview: `<button class="btn pri" data-mv="shortlist" ${ivScore(p) ? '' : 'disabled title="Score the interview first"'}>Shortlist</button>`,
      shortlist: `<button class="btn pri" data-tab2="client"><i data-lucide="calendar-plus"></i>Book client interview</button>`,
      client: `<button class="btn ok" data-mv="selected" ${p.client && p.client.out === 'pass' ? '' : 'disabled title="Record a passed client interview first"'}><i data-lucide="arrow-right"></i>Select · start onboarding</button>`
    }[p.stage] || '';
    const L = langs(p), r = rateSt(p), g = p.gdpr || {}, due = gdprDue(p), c = p.client || {};
    const body = {
      screening: `
        <div class="crow" style="gap:14px"><div class="grow"><b>Match for ${clLabel(p.cluster)}</b><div class="sub">${(NEEDS[p.cluster] || []).filter(x => p.skills.includes(x)).length} of ${(NEEDS[p.cluster] || []).length} skills the cluster needs · kit ${kitN(p)} of ${KIT.length}</div></div><b style="font-size:24px;color:var(--${mcls(m) === 'ok' ? 'green' : mcls(m) === 'warn' ? 'amber' : 'red'}-ink)">${m}%</b></div>
        ${due ? `<div class="alert bad"><i data-lucide="shield-alert"></i><div><b>Keep-until date has passed (${fmtD(keepTill(p))}).</b> Record fresh consent below or delete this candidate’s data.</div></div>` : ''}
        <div class="sl">Must have${document.body.classList.contains('ro') ? '' : ' · tap to change'}</div>
        ${CHECKS.map(([k, l]) => { const [cc, ic, t] = chk(p.checks[k]); return `<div class="crow"><span class="lbl">${l}${k === 'language' ? `<div class="sub">${langOk(p) ? 'Languages listed meet this rule' : 'Languages listed do not meet this rule yet'}</div>` : ''}</span><button class="badge ${cc} st" data-ck="${k}" aria-label="${l}: ${t}. Change"><i data-lucide="${ic}"></i>${t}</button></div>`; }).join('')}
        <div class="sl">Kit the engineer brings · ${kitN(p)} of ${KIT.length}</div>
        <div>${KIT.map(([k, l]) => `<label class="citem"><input type="checkbox" data-kit="${k}" ${p.kit && p.kit[k] ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
        <div class="sl">Profile</div>
        <div class="fgrid">
          <label class="field"><span>Employment type</span>${sel('type', TYPES, p.type, 'data-set="type"')}</label>
          <label class="field"><span>Cluster</span>${sel('cluster', CLUSTERS.map(([c, h]) => [c, cn(c) + ' ' + h]), p.cluster, 'data-set="cluster"')}</label>
          <label class="field"><span>Driving licence</span>${sel('licence', [['', 'None'], ['B', 'B · no car'], ['B · own car', 'B · own car']], p.licence, 'data-set="licence"')}</label>
          <label class="field"><span>Travel radius (km)</span><input class="inp" type="number" min="0" step="10" value="${p.travel}" data-set="travel"></label>
          <label class="field"><span>Day rate expectation (€)</span><input class="inp" inputmode="numeric" value="${esc(p.rate)}" data-set="rate" placeholder="${salaried(p.type) ? 'Salary band in contract' : 'e.g. 300'}"></label>
          <label class="field"><span>City</span><input class="inp" value="${esc(p.city)}" data-set="city"></label>
          <label class="field"><span>Source</span>${sel('src', [...(SOURCES.includes(p.src) ? [] : [[p.src || '', p.src || '—']]), ...SOURCES.map(x => [x, x])], p.src, 'data-set="src"')}</label>
          ${p.src === 'Agency / partner' ? `<label class="field"><span>Agency or partner name</span><input class="inp" value="${esc(p.agency || '')}" data-set="agency" placeholder="Company name"></label>` : ''}
        </div>
        ${r ? `<div class="alert ${r[0] === 'bad' ? 'bad' : r[0] === 'warn' ? 'warn' : 'ok'}"><i data-lucide="${r[0] === 'ok' ? 'circle-check' : 'triangle-alert'}"></i><div>${esc(r[1])}.${r[0] === 'bad' ? ' Negotiate, or ask the project manager to approve an exception.' : ''}</div></div>` : ''}
        <div class="field"><span>Languages</span>
          ${L.map((x, i) => `<div class="row" style="gap:6px">${sel('ll', [...(LANGS.includes(x.l) ? [] : [[x.l, x.l]]), ...LANGS.map(y => [y, y])], x.l, 'data-lang="' + i + '.l" aria-label="Language ' + (i + 1) + '"')}${sel('lv', LEVELS.map(y => [y, y]), x.lv, 'data-lang="' + i + '.lv" aria-label="Level for ' + esc(x.l) + '"')}<button class="btn sec sm" data-lrm="${i}" aria-label="Remove ${esc(x.l)}"><i data-lucide="x"></i></button></div>`).join('') || '<div class="sub">No languages yet.</div>'}
          <div><button class="btn sec sm" data-ladd><i data-lucide="plus"></i>Add language</button></div></div>
        <div class="field"><span>Skills and certificates</span><div class="mini">${SKILLS.map(s => `<button class="badge ${p.skills.includes(s) ? 'info' : 'neu'}" data-skill="${esc(s)}" aria-pressed="${p.skills.includes(s)}" style="cursor:pointer;border:0;font-size:12px;padding:4px 10px">${p.skills.includes(s) ? '✓ ' : ''}${esc(s)}</button>`).join('')}</div></div>
        <div class="sl">Data protection (GDPR)</div>
        <div class="fgrid">
          <label class="field"><span>Consent recorded on</span><input class="inp" type="date" value="${esc(g.consent || '')}" data-g="consent"></label>
          <label class="field"><span>How</span>${sel('how', [['', '—'], ...['Email', 'Online form', 'LinkedIn message', 'Phone (noted)', 'Agency on the candidate’s behalf'].map(x => [x, x])], g.how || '', 'data-g="how"')}</label>
          <label class="field"><span>Keep data until</span><input class="inp" type="date" value="${esc(keepTill(p) || '')}" data-g="keep"></label>
        </div>
        <div class="sub">Default: 12 months after consent; ${KEEP_M} months after a candidate is rejected or put on hold.${g.consent ? '' : ' <b>No consent recorded yet.</b>'}</div>
        ${due ? `<div><button class="btn bad sm" data-a="erase"><i data-lucide="trash-2"></i>Delete candidate data</button></div>` : ''}`,
      interview: `
        <label class="field"><span>Interview date and time</span><input class="inp" type="datetime-local" data-iv="when" value="${p.interview?.when || workday(2) + 'T10:00'}"></label>
        <div class="alert info"><i data-lucide="video"></i><div>Booking sends a Teams invite and reminder in production. In the demo it records the slot.</div></div>
        ${p.stage === 'screened' ? `<button class="btn pri" data-a="book"><i data-lucide="calendar-check"></i>Book interview</button>` : ''}
        <div class="sl">Scorecard · 1 to 5</div>
        ${SCORECARD.map(([k, l]) => `<div class="crow"><span class="lbl grow">${l}</span><div class="score-sel" role="group" aria-label="${l}">${[1, 2, 3, 4, 5].map(n => `<button data-sc="${k}" data-v="${n}" class="${p.interview?.score?.[k] === n ? 'on' : ''}" aria-pressed="${p.interview?.score?.[k] === n}">${n}</button>`).join('')}</div></div>`).join('')}
        <div class="crow"><b class="grow">Average</b><b>${ivScore(p) ? ivScore(p).toFixed(1) + ' / 5' : '—'}</b></div>`,
      client: `
        <div class="alert info"><i data-lucide="building-2"></i><div>The client interviews every engineer before they go on site. Record the slot and the result here; only a pass can be selected.</div></div>
        <div class="fgrid">
          <label class="field"><span>Date and time</span><input class="inp" type="datetime-local" data-cl="when" value="${esc(c.when || workday(3) + 'T10:00')}"></label>
          <label class="field"><span>Client interviewer</span><input class="inp" data-cl="who" value="${esc(c.who || '')}" placeholder="Name and role"></label>
          <label class="field"><span>Outcome</span>${sel('out', [['pending', 'Waiting for result'], ['pass', 'Passed'], ['fail', 'Not passed']], c.out || 'pending', 'data-cl="out"')}</label>
        </div>
        <label class="field"><span>Client feedback</span><textarea class="inp" data-cl="fb" placeholder="What the client said">${esc(c.fb || '')}</textarea></label>
        ${p.stage === 'shortlist' ? `<button class="btn pri" data-a="bookc"><i data-lucide="calendar-check"></i>Book client interview</button>` : ''}
        ${c.out === 'fail' && p.stage === 'client' ? `<div class="alert warn"><i data-lucide="info"></i><div>Not passed. Reject with “Failed client interview”, or put on hold for another client.</div></div>` : ''}`,
      notes: `<label class="field"><span>Notes</span><textarea class="inp" data-set="notes" placeholder="Anything the next person should know">${esc(p.notes)}</textarea></label>
        <div class="sl">Timeline</div>${p.log.map(l => `<div class="li2"><span class="pill-n" style="min-width:86px">${fmtD(l.d)}</span><span>${esc(l.t)}</span></div>`).join('')}`
    }[tab];
    const hb = x => `<span class="badge" style="background:rgba(255,255,255,.14);color:#fff">${x}</span>`;
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button>
        <div class="row"><span class="av l ${avc(p.name)}">${initials(p.name)}</span><div><div class="h1" style="color:#fff;font-size:22px">${esc(p.name)}</div><div class="sub">${esc(p.city)} · ${clLabel(p.cluster)} · from ${esc(p.src || '—')}${p.agency ? ' (' + esc(p.agency) + ')' : ''}</div></div></div>
        <div class="row" style="flex-wrap:wrap;gap:6px">${hb(STAGE[p.stage] || p.stage)}${hb(esc(TYPE[p.type]))}${L.length ? hb(esc(langTxt(p))) : ''}</div></div>
      <div class="dtabs" role="tablist">${[['screening', 'Screening'], ['interview', 'Interview'], ['client', 'Client interview'], ['notes', 'Notes and timeline']].map(([k, l]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
      <div class="dbody">${body}</div>
      <div class="dfoot"><select class="inp" id="rejWhy" aria-label="Rejection reason" style="max-width:190px"><option value="">Reject because…</option>${REJECT.map(r => `<option>${r}</option>`).join('')}</select><button class="btn sec" data-a="hold">Hold</button><div class="grow"></div>${stageActs}</div>`, d => {
      const again = () => { save(); openCandidate(id, tab); api.rerender(true); };
      d.onclick = e => {
        const t = e.target.closest('[data-tab]'); if (t) { openCandidate(id, t.dataset.tab); return; }
        const t2 = e.target.closest('[data-tab2]'); if (t2) { openCandidate(id, t2.dataset.tab2); return; }
        const ck = e.target.closest('[data-ck]'); if (ck) { const o = ['', 'pass', 'check', 'fail']; const k = ck.dataset.ck; p.checks[k] = o[(o.indexOf(p.checks[k] || '') + 1) % o.length]; again(); return; }
        const sk = e.target.closest('[data-skill]'); if (sk) { const s = sk.dataset.skill; p.skills = p.skills.includes(s) ? p.skills.filter(x => x !== s) : [...p.skills, s]; again(); return; }
        const sc = e.target.closest('[data-sc]'); if (sc) { p.interview = p.interview || { when: workday(2) + 'T10:00', score: {} }; p.interview.score[sc.dataset.sc] = +sc.dataset.v; again(); return; }
        if (e.target.closest('[data-ladd]')) { const have = langs(p).map(x => x.l); setLangs(p, [...langs(p), { l: LANGS.find(x => !have.includes(x)) || 'Other', lv: 'B1' }]); again(); return; }
        const lr = e.target.closest('[data-lrm]'); if (lr) { setLangs(p, langs(p).filter((x, i) => i !== +lr.dataset.lrm)); again(); return; }
        const mv = e.target.closest('[data-mv]'); if (mv && !mv.disabled) { closeDrawer(); moveStage(p, mv.dataset.mv); return; }
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'book') { p.interview = { when: d.querySelector('[data-iv=when]').value, score: p.interview?.score || {} }; closeDrawer(); moveStage(p, 'interview', true); toast('Interview booked with ' + p.name + ' for ' + new Date(p.interview.when).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '.'); }
        if (a.dataset.a === 'bookc') { const v = k => d.querySelector('[data-cl=' + k + ']').value; p.client = { when: v('when'), who: v('who'), out: 'pending', fb: v('fb') }; closeDrawer(); moveStage(p, 'client', true); toast('Client interview booked for ' + p.name + ' on ' + new Date(p.client.when).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '.'); }
        if (a.dataset.a === 'hold') { closeDrawer(); moveStage(p, 'hold'); }
        if (a.dataset.a === 'erase') { if (a.dataset.sure) { closeDrawer(); eraseData(p); } else { a.dataset.sure = 1; a.textContent = 'Click again to delete'; } }
      };
      d.onchange = e => {
        const s = e.target.closest('[data-set]'); if (s) { const k = s.dataset.set; p[k] = k === 'travel' ? +s.value : s.value; if (k === 'cluster') p.city = p.city || CL[p.cluster]; save(); api.rerender(true); if (['type', 'cluster', 'rate', 'src'].includes(k)) openCandidate(id, tab); return; }
        const kt = e.target.closest('[data-kit]'); if (kt) { p.kit = Object.assign({}, p.kit, { [kt.dataset.kit]: kt.checked }); again(); return; }
        const lg = e.target.closest('[data-lang]'); if (lg) { const [i, f] = lg.dataset.lang.split('.'); const L2 = langs(p).map(x => Object.assign({}, x)); L2[+i][f] = lg.value; setLangs(p, L2); again(); return; }
        const gg = e.target.closest('[data-g]'); if (gg) { p.gdpr = Object.assign({}, p.gdpr, { [gg.dataset.g]: gg.value }); if (gg.dataset.g === 'consent' && gg.value && !(p.gdpr.keep > addM(gg.value, 12))) p.gdpr.keep = addM(gg.value, 12); log(p, gg.dataset.g === 'keep' ? 'Keep-until date set to ' + fmtD(gg.value) : 'Consent updated'); again(); return; }
        const cl = e.target.closest('[data-cl]'); if (cl) { p.client = Object.assign({ out: 'pending' }, p.client, { [cl.dataset.cl]: cl.value }); if (cl.dataset.cl === 'out') log(p, 'Client interview: ' + { pending: 'waiting for result', pass: 'passed', fail: 'not passed' }[cl.value]); save(); api.rerender(true); if (cl.dataset.cl === 'out') openCandidate(id, tab); return; }
        const iv = e.target.closest('[data-iv]'); if (iv) { p.interview = p.interview || { score: {} }; p.interview.when = iv.value; save(); api.rerender(true); return; }
        if (e.target.id === 'rejWhy' && e.target.value) { p.reject = e.target.value; closeDrawer(); moveStage(p, 'rejected'); }
      };
    });
  }

  /* ================= ONBOARDING ================= */
  function viewOnboarding() {
    const list = people().filter(p => p.stage === 'onboarding');
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Workforce</div><h1 class="h1">Onboarding</h1></div><div class="row"><span class="badge info">${list.length} in progress</span><span class="badge neu">Target: ready in 10 days</span></div></div>
    ${list.length ? `<div class="card" style="padding:6px 14px;overflow-x:auto"><table class="tbl"><thead><tr><th>Engineer</th><th>Type</th>${CATS.map(([, l, t]) => `<th>${l}<div style="font-weight:500;text-transform:none;letter-spacing:0">${t}</div></th>`).join('')}<th>Overall</th></tr></thead><tbody>
      ${list.map(p => {
        const cl = checklist(p.type); const day = obDay(p); const pct = obPct(p);
        return `<tr class="click" data-ob="${p.id}"><td><div class="row"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div><b>${esc(p.name)}</b><div class="sub">${clLabel(p.cluster)} · day ${day}${day > 10 && pct < 100 ? ' <span class="badge bad">Over target</span>' : ''}</div></div></div></td><td>${esc(TYPE[p.type])}</td>
        ${cl.map(c => { const d = c.items.filter(i => p.ob.done[i.id]).length; const full = d === c.items.length; return `<td><div class="cell"><div class="prog ${full ? 'g' : ''}"><i style="width:${100 * d / c.items.length}%"></i></div><small>${full ? '✓ Done' : d + ' / ' + c.items.length}</small></div></td>`; }).join('')}
        <td><b>${pct}%</b></td></tr>`;
      }).join('')}</tbody></table></div>` : `<div class="card empty"><div class="ic g"><i data-lucide="check-check"></i></div><b>Nobody in onboarding</b><div class="sub">Select a shortlisted candidate in Recruitment to start.</div></div>`}
    ${blockers(list)}
    <div class="alert info"><i data-lucide="info"></i><div>The checklist follows the employment type: employees get tax and social insurance documents and issued kit; contractors and ad-hoc engineers get business registration, VAT ID, liability insurance and a self-employment status check; agency engineers need the partner's assignment confirmation.</div></div>`;
    $('view').onclick = e => { const r = e.target.closest('[data-ob]'); if (r) openOnboard(r.dataset.ob); const n = e.target.closest('[data-nudge]'); if (n) { e.stopPropagation(); toast('Reminder sent to ' + byId(n.dataset.nudge).name + ' in the app and by email.'); } };
    icons();
  }
  function blockers(list) {
    const b = list.map(p => { const day = obDay(p); const miss = allItems(p.type).filter(i => !p.ob.done[i.id]); return { p, day, miss }; }).filter(x => x.miss.length && (x.day > 5 || x.miss.length === 1));
    return b.map(({ p, day, miss }) => `<div class="alert ${day > 10 ? 'bad' : 'warn'}"><i data-lucide="${day > 10 ? 'octagon-alert' : 'triangle-alert'}"></i><div class="grow"><b>${esc(p.name)} ${miss.length === 1 ? 'is one step from ready' : 'is slow'}</b> · day ${day}. Waiting for: ${miss.slice(0, 3).map(i => esc(i.l)).join(', ')}${miss.length > 3 ? ' and ' + (miss.length - 3) + ' more' : ''}.</div><button class="btn sec sm" data-nudge="${p.id}">Nudge</button></div>`).join('');
  }
  function openOnboard(id) {
    const p = byId(id); if (!p) return;
    const cl = checklist(p.type); const pct = obPct(p);
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button>
      <div class="row"><span class="av l ${avc(p.name)}">${initials(p.name)}</span><div><div class="h1" style="color:#fff;font-size:22px">${esc(p.name)}</div><div class="sub">${esc(TYPE[p.type])} · ${clLabel(p.cluster)} · day ${obDay(p)} of 10</div></div></div>
      <div class="prog g" style="background:rgba(255,255,255,.2)"><i style="width:${pct}%"></i></div><div class="sub">${pct}% complete · ${esc(TYPE[p.type])} checklist</div></div>
      <div class="dbody">${cl.map(c => `<div><div class="sl" style="margin-bottom:4px">${CATS.find(x => x[0] === c.k)[1]}</div><div class="card" style="padding:6px">${c.items.map(i => `<label class="citem ${p.ob.done[i.id] ? 'done' : ''}"><input type="checkbox" data-it="${i.id}" ${p.ob.done[i.id] ? 'checked' : ''}><span>${esc(i.l)}</span></label>`).join('')}</div></div>`).join('')}</div>
      <div class="dfoot"><button class="btn sec" data-a="nudge"><i data-lucide="bell-ring"></i>Nudge engineer</button><div class="grow"></div><button class="btn ok" data-a="ready" ${pct < 100 ? 'disabled title="Complete every item first" style="opacity:.5;cursor:not-allowed"' : ''}><i data-lucide="badge-check"></i>Mark ready for dispatch</button></div>`, d => {
      d.onchange = e => { const c = e.target.closest('[data-it]'); if (!c) return; if (c.checked) p.ob.done[c.dataset.it] = true; else delete p.ob.done[c.dataset.it]; save(); openOnboard(id); api.rerender(true); };
      d.onclick = e => {
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'nudge') toast('Reminder sent to ' + p.name + ' in the app and by email.');
        if (a.dataset.a === 'ready' && obPct(p) === 100) {
          p.stage = 'active';
          p.eng = { since: iso(0), jobs: 0, ontime: 100, ftf: 100, rating: 5, ppe: 100, report: 90, paused: false, review: '', trend: [], certs: [{ n: 'Annual safety instruction', exp: iso(365) }, { n: 'Criminal record certificate', exp: iso(365 * 3) }], briefs: [], recent: [] };
          log(p, 'Ready for dispatch'); save(); closeDrawer(); refreshNav(); api.rerender();
          toast(p.name + ' is ready for dispatch and now in the Engineer directory.');
        }
      };
    });
  }

  /* ================= ENGINEER DIRECTORY ================= */
  const ef = { q: '', cluster: '', type: '', tier: '', status: '' };
  function viewEngineers(arg) {
    if (arg) return viewProfile(arg);
    const all = people().filter(p => p.stage === 'active');
    const f = p => (!ef.q || (p.name + ' ' + p.city + ' ' + p.skills.join(' ')).toLowerCase().includes(ef.q.toLowerCase())) && (!ef.cluster || p.cluster === ef.cluster) && (!ef.type || p.type === ef.type) && (!ef.tier || tier(p.eng) === ef.tier) && (!ef.status || dispatchState(p).l === ef.status || compliance(p).l === ef.status);
    const rank = p => p.eng.jobs < 5 ? -1 : score(p.eng);
    const list = all.filter(f).sort((a, b) => rank(b) - rank(a));
    const ready = all.filter(p => dispatchState(p).l === 'Ready').length;
    const gold = all.filter(p => tier(p.eng) === 'Gold').length;
    const due = all.filter(p => compliance(p).st !== 'ok').length;
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Workforce</div><h1 class="h1">Engineer directory</h1></div><div class="row"><button class="btn pri" data-a="brief"><i data-lucide="megaphone"></i>Send change briefing</button></div></div>
    <div class="kpis">
      <div class="kpi"><small>Active engineers</small><b>${all.length}</b></div>
      <div class="kpi"><small>Ready for dispatch</small><b style="color:var(--green-ink)">${ready}</b></div>
      <div class="kpi"><small>Gold tier</small><b>${gold}</b></div>
      <div class="kpi"><small>Need attention</small><b style="color:${due ? 'var(--red-ink)' : 'inherit'}">${due}</b></div>
      <div class="kpi"><small>Average score</small><b>${all.length ? Math.round(all.reduce((a, p) => a + score(p.eng), 0) / all.length) : '—'}</b></div>
    </div>
    <div class="toolbar">
      <input class="inp" type="search" placeholder="Search name, city or skill" value="${esc(ef.q)}" data-f="q" aria-label="Search engineers" style="min-width:220px">
      ${sel('cluster', [['', 'All clusters'], ...CLUSTERS.map(([c, h]) => [c, cn(c) + ' ' + h])], ef.cluster, 'data-f="cluster" aria-label="Cluster"')}
      ${sel('type', [['', 'All employment types'], ...TYPES], ef.type, 'data-f="type" aria-label="Employment type"')}
      ${sel('tier', [['', 'All tiers'], ...['Gold', 'Silver', 'Bronze', 'Watch', 'New'].map(t => [t, t])], ef.tier, 'data-f="tier" aria-label="Tier"')}
      ${sel('status', [['', 'Any status'], ['Ready', 'Ready'], ['Paused', 'Paused'], ['Blocked', 'Blocked'], ['Briefing due', 'Briefing due'], ['Renewal due', 'Renewal due']], ef.status, 'data-f="status" aria-label="Status"')}
    </div>
    <div class="card" style="padding:6px 14px;overflow-x:auto">${list.length ? `<table class="tbl"><thead><tr><th>Engineer</th><th>Type</th><th>Cluster</th><th>Tier</th><th class="num">Score</th><th class="num hide-sm">On time</th><th class="num hide-sm">Rating</th><th class="num hide-sm">Jobs</th><th>Compliance</th><th>Dispatch</th></tr></thead><tbody>
      ${list.map(p => { const e = p.eng, t = tier(e), c = compliance(p), ds = dispatchState(p); return `<tr class="click" data-eng="${p.id}"><td><div class="row"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div><b>${esc(p.name)}</b><div class="sub">${esc(p.skills.slice(0, 2).join(' · '))}</div></div></div></td><td>${esc(TYPE[p.type])}</td><td>${clLabel(p.cluster)}</td><td><span class="badge ${TIERB[t]}">${t === 'Gold' ? '<i data-lucide="award"></i>' : ''}${t}</span></td><td class="num"><b>${e.jobs < 5 ? '—' : score(e)}</b></td><td class="num hide-sm">${e.jobs ? e.ontime + '%' : '—'}</td><td class="num hide-sm">${e.jobs ? e.rating.toFixed(1) : '—'}</td><td class="num hide-sm">${e.jobs}</td><td><span class="badge ${c.st}" title="${esc(c.why)}">${c.l}</span></td><td><span class="badge ${ds.st}">${ds.l}</span></td></tr>`; }).join('')}
    </tbody></table>` : '<div class="empty"><b>No engineers match</b><div class="sub">Clear a filter to see more.</div></div>'}</div>
    <div class="sub">Tier comes from a rolling score: on-time arrival 25%, first-time fix 25%, client rating 20%, PPE compliance 15%, report quality 15%. Gold 88+, Silver 80+, Bronze 70+, otherwise Watch. Engineers with fewer than 5 jobs are New.</div>`;
    const v = $('view');
    v.oninput = e => { const t = e.target.closest('[data-f]'); if (!t) return; ef[t.dataset.f] = t.value; if (t.dataset.f === 'q') { clearTimeout(v._t); v._t = setTimeout(() => { viewEngineers(); const i = v.querySelector('[data-f=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); } else viewEngineers(); };
    v.onclick = e => { const r = e.target.closest('[data-eng]'); if (r) { go('#/engineers/' + r.dataset.eng); return; } const a = e.target.closest('[data-a=brief]'); if (a) openBriefing(); };
    v.ondragstart = v.ondragover = v.ondrop = v.ondragleave = null;
    icons();
  }
  function openBriefing() {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Engineer directory</div><div class="h1" style="color:#fff;font-size:24px">Send change briefing</div><div class="sub">Engineers must acknowledge it before their next dispatch.</div></div>
      <div class="dbody"><label class="field"><span>Title</span><input class="inp" id="bT" placeholder="e.g. New PPE rule for data centres"></label>
      <label class="field"><span>Send to</span>${sel('to', [['', 'All active engineers'], ...CLUSTERS.map(([c, h]) => [c, cn(c) + ' ' + h + ' only'])], '', 'id="bTo"')}</label>
      <label class="field"><span>What changes</span><textarea class="inp" placeholder="Short and specific. Link the SOP from the Knowledge base when it exists."></textarea></label></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="bGo"><i data-lucide="send"></i>Send</button></div>`, d => {
      d.querySelector('#bGo').onclick = () => {
        const t = d.querySelector('#bT').value.trim(); if (!t) { d.querySelector('#bT').focus(); toast('Add a title first.'); return; }
        const to = d.querySelector('#bTo').value; const list = people().filter(p => p.stage === 'active' && (!to || p.cluster === to));
        list.forEach(p => p.eng.briefs.unshift({ t, d: iso(0), ack: false })); save(); closeDrawer(); api.rerender(); toast('Briefing sent to ' + list.length + ' engineers. Dispatch waits for their acknowledgement.');
      };
      setTimeout(() => d.querySelector('#bT').focus(), 50);
    });
  }

  function spark(v) {
    if (v.length < 2) return '<div class="sub">The trend appears after the first jobs.</div>';
    const w = 300, h = 110, min = 60, max = 100;
    const pts = v.map((y, i) => [(i / (v.length - 1)) * w, h - ((Math.max(min, y) - min) / (max - min)) * h]);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    const th = h - ((88 - min) / (max - min)) * h;
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" style="width:100%;height:110px" role="img" aria-label="Score trend over 12 weeks"><defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E68AA" stop-opacity=".25"/><stop offset="1" stop-color="#5E68AA" stop-opacity="0"/></linearGradient></defs><line x1="0" x2="${w}" y1="${th}" y2="${th}" stroke="#C7BC30" stroke-dasharray="4 4"/><path d="${d} L${w} ${h} L0 ${h} Z" fill="url(#sg)"/><path d="${d}" fill="none" stroke="#5E68AA" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  }

  function viewProfile(id) {
    const p = byId(id);
    if (!p || !p.eng) { $('view').innerHTML = `<div class="card empty"><b>Engineer not found</b><div class="sub"><a href="#/engineers">Back to the directory</a></div></div>`; return; }
    const e = p.eng, t = tier(e), c = compliance(p), ds = dispatchState(p);
    const certB = x => { const n = daysTo(x.exp); return n < 0 ? ['bad', 'Expired'] : n <= 30 ? ['warn', n + ' days'] : ['ok', 'to ' + fmtD(x.exp)]; };
    $('view').innerHTML = `
    <div class="row"><a class="btn ter sm" href="#/engineers"><i data-lucide="arrow-left"></i>Engineer directory</a></div>
    <div class="card row" style="gap:16px;flex-wrap:wrap"><span class="av l ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><div class="h1" style="font-size:24px">${esc(p.name)}</div><div class="sub">${esc(TYPE[p.type])} · ${esc(p.city)} · ${clLabel(p.cluster)} · since ${fmtD(e.since)} · ${e.jobs} jobs</div></div>
      <span class="badge ${TIERB[t]}" style="font-size:13px;padding:6px 14px">${t === 'Gold' ? '<i data-lucide="award"></i>' : ''}${t} tier</span><span class="badge ${ds.st}" style="font-size:13px;padding:6px 14px">${ds.l}</span>
      <div class="row" style="flex-wrap:wrap"><button class="btn sec sm" data-a="pause"><i data-lucide="${e.paused ? 'play' : 'snowflake'}"></i>${e.paused ? 'Resume dispatch' : 'Pause dispatch'}</button><button class="btn pri sm" data-a="review"><i data-lucide="calendar-check"></i>${e.review ? 'Review ' + fmtD(e.review) : 'Plan review'}</button></div></div>
    ${c.st !== 'ok' ? `<div class="alert ${c.st === 'bad' ? 'bad' : 'warn'}"><i data-lucide="${c.st === 'bad' ? 'ban' : 'triangle-alert'}"></i><div><b>${c.l}</b> · ${esc(c.why)}.${c.st === 'bad' ? ' Dispatch is blocked until this is fixed.' : ''}</div></div>` : ''}
    <div class="kp5">${[['On time', e.ontime + '%'], ['First-time fix', e.ftf + '%'], ['Client rating', e.rating.toFixed(1)], ['PPE compliance', e.ppe + '%'], ['Report quality', e.report]].map(([l, v]) => `<div class="kpi"><small>${l}</small><b>${e.jobs ? v : '—'}</b></div>`).join('')}</div>
    <div class="g3">
      <section class="card"><div class="row between"><h2 class="h3">Score trend</h2><b>${e.jobs < 5 ? 'New' : score(e)}</b></div>${spark(e.trend)}<div class="sub">Rolling 12 weeks · Gold line at 88</div></section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Skills and certificates</h2>
        <div class="mini" style="padding:6px 0 8px">${p.skills.map(s => `<span class="badge info">${esc(s)}</span>`).join('')}</div>
        ${e.certs.map((x, i) => { const [b, l] = certB(x); return `<div class="li2"><div class="grow"><b>${esc(x.n)}</b></div><span class="badge ${b}">${l}</span>${b !== 'ok' ? `<button class="btn sec sm" data-renew="${i}">Record renewal</button>` : ''}</div>`; }).join('')}</section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Briefings and training</h2>
        ${e.briefs.length ? e.briefs.map((b, i) => `<div class="li2"><div class="ic ${b.ack ? 'g' : 'a'}" style="width:32px;height:32px"><i data-lucide="${b.ack ? 'check' : 'clock'}"></i></div><div class="grow"><b>${esc(b.t)}</b><div class="sub">${b.ack ? 'Acknowledged' : 'Sent ' + fmtD(b.d) + ' · waiting'}</div></div>${b.ack ? '' : `<button class="btn sec sm" data-ack="${i}">Mark acknowledged</button>`}</div>`).join('') : '<div class="sub" style="padding:8px 0">No briefings yet.</div>'}</section>
    </div>
    <div class="g3">
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Recent jobs</h2>${e.recent.length ? e.recent.map(j => `<div class="li2"><span class="mono">${esc(j.id)}</span><span class="stars" aria-label="${j.s} of 5 stars">${'★'.repeat(j.s)}<span style="opacity:.3">${'★'.repeat(5 - j.s)}</span></span><span class="sub grow">${esc(j.n)}</span></div>`).join('') : '<div class="sub" style="padding:8px 0">No jobs yet. Dispatch arrives in phase 4.</div>'}</section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">Profile</h2>
        <div class="li2"><span class="sub grow">Languages</span><span>${esc(langTxt(p)) || '—'}</span></div>
        <div class="li2"><span class="sub grow">Driving licence</span><span>${esc(p.licence || 'None')}</span></div>
        <div class="li2"><span class="sub grow">Travel radius</span><span>${p.travel} km</span></div>
        <div class="li2"><span class="sub grow">${['permanent', 'parttime', 'fixedterm', 'retainer'].includes(p.type) ? 'Pay' : 'Day rate'}</span><span>${p.rate ? '€ ' + esc(p.rate) : 'Per contract'}</span></div></section>
      <section class="card" style="padding:8px 16px"><h2 class="h3" style="padding:8px 0 2px">History</h2>${p.log.slice(0, 5).map(l => `<div class="li2"><span class="pill-n" style="min-width:86px">${fmtD(l.d)}</span><span>${esc(l.t)}</span></div>`).join('')}
        <div style="padding:10px 0"><button class="btn sec sm" data-a="off" style="color:var(--red-ink)"><i data-lucide="log-out"></i>Start offboarding</button></div></section>
    </div>
    ${api.profileExtra ? api.profileExtra(p) : ''}`;
    const v = $('view');
    v.oninput = null;
    v.onclick = ev => {
      const a = ev.target.closest('[data-a]'), r = ev.target.closest('[data-renew]'), k = ev.target.closest('[data-ack]');
      if (r) { const x = e.certs[+r.dataset.renew]; const old = x.exp; x.exp = iso(365); log(p, x.n + ' renewed'); save(); viewProfile(id); refreshNav(); toast(x.n + ' renewed to ' + fmtD(x.exp) + '.', () => { x.exp = old; save(); viewProfile(id); }); return; }
      if (k) { e.briefs[+k.dataset.ack].ack = true; save(); viewProfile(id); toast('Briefing marked as acknowledged.'); return; }
      if (!a) return;
      if (a.dataset.a === 'pause') { e.paused = !e.paused; log(p, e.paused ? 'Dispatch paused' : 'Dispatch resumed'); save(); viewProfile(id); toast(e.paused ? p.name + ' will not receive job offers until resumed.' : p.name + ' can receive job offers again.'); }
      if (a.dataset.a === 'review') openReview(p);
      if (a.dataset.a === 'off') openStartOff(p);
    };
    icons();
  }
  function openReview(p) {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">${esc(p.name)}</div><div class="h1" style="color:#fff;font-size:24px">Plan review</div><div class="sub">Quarterly review and coaching plan.</div></div>
      <div class="dbody"><label class="field"><span>Review date</span><input class="inp" type="date" id="rvD" value="${p.eng.review || iso(14)}"></label>
      <label class="field"><span>Focus</span><textarea class="inp" id="rvN" placeholder="e.g. punctuality on P1 jobs, report photos">${tier(p.eng) === 'Watch' || tier(p.eng) === 'Bronze' ? 'Improve on-time arrival and PPE photos.' : ''}</textarea></label></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="rvGo">Save review</button></div>`, d => {
      d.querySelector('#rvGo').onclick = () => { p.eng.review = d.querySelector('#rvD').value; log(p, 'Review planned for ' + fmtD(p.eng.review)); save(); closeDrawer(); api.rerender(); toast('Review planned for ' + fmtD(p.eng.review) + '. Invite sent.'); };
    });
  }

  /* ================= OFFBOARDING ================= */
  function offList(p) {
    const employee = ['permanent', 'parttime', 'fixedterm', 'retainer'].includes(p.type);
    return [
      ['Kit return', employee ? [['kit.tools', 'Toolkit returned and checked'], ['kit.ppe', 'PPE returned'], ['kit.shirt', 'Uniform returned']] : [['kit.ppe', 'Issued PPE returned'], ['kit.shirt', 'Uniform returned']]],
      ['Spares and parts', [['sp.spares', 'No spares booked out'], ['sp.rma', 'Faulty parts returned with RMA']]],
      ['Access removal', [['acc.portal', 'Crew app and portal access removed'], ['acc.badges', 'Client badges returned'], ['acc.sites', 'Removed from site access lists']]],
      ['Money', [['m.jobs', 'Last jobs approved'], ['m.final', employee ? 'Final payroll run' : 'Final invoice paid']]],
      ['Exit', [['x.int', 'Exit interview held'], ['x.data', 'Personal data retention set']]]
    ];
  }
  function openStartOff(p) {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">${esc(p.name)}</div><div class="h1" style="color:#fff;font-size:24px">Start offboarding</div><div class="sub">Dispatch stops now. The checklist moves to Offboarding.</div></div>
      <div class="dbody"><label class="field"><span>Reason</span>${sel('r', OFF_REASONS.map(r => [r, r]), OFF_REASONS[0], 'id="ofR"')}</label>
      <label class="citem" style="padding:8px 0"><input type="checkbox" id="ofH" checked><span>Would rehire</span></label></div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="ofGo" style="background:var(--red)">Start offboarding</button></div>`, d => {
      d.querySelector('#ofGo').onclick = () => { p.stage = 'offboarding'; p.off = { reason: d.querySelector('#ofR').value, start: iso(0), done: {}, rehire: d.querySelector('#ofH').checked }; log(p, 'Offboarding started · ' + p.off.reason); save(); closeDrawer(); refreshNav(); go('#/offboarding'); toast(p.name + ' moved to Offboarding. Dispatch stopped.'); };
    });
  }
  function viewOffboarding() {
    const list = people().filter(p => p.stage === 'offboarding');
    const left = people().filter(p => p.stage === 'left');
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Workforce</div><h1 class="h1">Offboarding</h1></div><span class="badge info">${list.length} in progress</span></div>
    ${list.length ? list.map(p => { const items = offList(p).flatMap(x => x[1]); const d = items.filter(([k]) => p.off.done[k]).length; return `
      <section class="card" style="display:flex;flex-direction:column;gap:12px">
        <div class="row" style="flex-wrap:wrap"><span class="av ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><b>${esc(p.name)}</b><div class="sub">${esc(TYPE[p.type])} · ${clLabel(p.cluster)} · ${esc(p.off.reason)} · started ${fmtD(p.off.start)}</div></div><span class="badge ${p.off.rehire ? 'ok' : 'neu'}">${p.off.rehire ? 'Would rehire' : 'No rehire'}</span><b>${d} / ${items.length}</b></div>
        <div class="prog g"><i style="width:${100 * d / items.length}%"></i></div>
        <div class="fgrid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${offList(p).map(([g, its]) => `<div><div class="sl" style="margin-bottom:2px">${g}</div>${its.map(([k, l]) => `<label class="citem ${p.off.done[k] ? 'done' : ''}"><input type="checkbox" data-off="${p.id}" data-k="${k}" ${p.off.done[k] ? 'checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div>`).join('')}</div>
        <div class="row" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn sec sm" data-cancel="${p.id}">Cancel offboarding</button><button class="btn ok sm" data-close-off="${p.id}" ${d < items.length ? 'disabled style="opacity:.5;cursor:not-allowed" title="Complete every item first"' : ''}><i data-lucide="check"></i>Complete offboarding</button></div>
      </section>`; }).join('') : `<div class="card empty"><div class="ic g"><i data-lucide="check-check"></i></div><b>Nobody is being offboarded</b><div class="sub">Start offboarding from an engineer's profile.</div></div>`}
    <section class="card" style="padding:6px 14px"><h2 class="h3" style="padding:10px 0 4px">Former engineers</h2>${left.length ? `<table class="tbl"><thead><tr><th>Engineer</th><th>Type</th><th>Reason</th><th>Left</th><th>Rehire</th></tr></thead><tbody>${left.map(p => `<tr><td><b>${esc(p.name)}</b></td><td>${esc(TYPE[p.type])}</td><td>${esc(p.off.reason)}</td><td>${fmtD(p.off.end)}</td><td><span class="badge ${p.off.rehire ? 'ok' : 'neu'}">${p.off.rehire ? 'Yes' : 'No'}</span></td></tr>`).join('')}</tbody></table>` : '<div class="sub" style="padding:6px 0 12px">None yet.</div>'}</section>`;
    const v = $('view');
    v.oninput = null;
    v.onchange = e => { const c = e.target.closest('[data-off]'); if (!c) return; const p = byId(c.dataset.off); if (c.checked) p.off.done[c.dataset.k] = true; else delete p.off.done[c.dataset.k]; save(); viewOffboarding(); };
    v.onclick = e => {
      const x = e.target.closest('[data-close-off]'), cn = e.target.closest('[data-cancel]');
      if (x && !x.disabled) { const p = byId(x.dataset.closeOff); p.stage = 'left'; p.off.end = iso(0); log(p, 'Offboarding complete'); save(); refreshNav(); viewOffboarding(); toast(p.name + ' offboarded. Record kept for rehire decisions.'); }
      if (cn) { const p = byId(cn.dataset.cancel); p.stage = 'active'; log(p, 'Offboarding cancelled'); save(); refreshNav(); viewOffboarding(); toast(p.name + ' is back in the Engineer directory.'); }
    };
    icons();
  }

  /* ---------- action-centre feed and counts ---------- */
  function counts() {
    const ps = people();
    return {
      recruitment: ps.filter(p => p.stage === 'interview' || p.stage === 'shortlist').length,
      onboarding: ps.filter(p => p.stage === 'onboarding').length,
      engineers: ps.filter(p => p.stage === 'active' && compliance(p).st === 'bad').length,
      offboarding: ps.filter(p => p.stage === 'offboarding').length,
      ready: ps.filter(p => p.stage === 'active' && dispatchState(p).l === 'Ready').length
    };
  }
  function search() {
    return people().filter(p => !['rejected', 'left'].includes(p.stage)).map(p => ({
      t: p.name + ' · ' + clLabel(p.cluster), h: p.stage === 'active' ? 'Engineer' : p.stage === 'onboarding' ? 'Onboarding' : p.stage === 'offboarding' ? 'Offboarding' : 'Candidate',
      go: () => { if (p.stage === 'active') go('#/engineers/' + p.id); else if (p.stage === 'onboarding') { go('#/onboarding'); setTimeout(() => openOnboard(p.id), 50); } else if (p.stage === 'offboarding') go('#/offboarding'); else { go('#/recruitment'); setTimeout(() => openCandidate(p.id), 50); } }
    }));
  }

  return { views: { recruitment: viewRecruitment, onboarding: viewOnboarding, engineers: viewEngineers, offboarding: viewOffboarding }, seedPeople, counts, search, helpers: { score, tier, TIERB, compliance, dispatchState } };
};
