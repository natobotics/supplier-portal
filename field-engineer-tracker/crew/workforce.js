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
  const clLabel = c => c ? 'C' + c + ' ' + (CL[c] || '') : 'No cluster';
  const NEEDS = { '10': ['Cisco R&S', 'Fibre', 'Wi-Fi survey'], '11': ['Rack & stack', 'Data centre', 'Cisco R&S'], '12': ['Cisco R&S', 'Fibre', 'Structured cabling', 'Meraki', 'Data centre'], '13': ['Data centre', 'Server build', 'Cisco R&S'], '14': ['Wi-Fi survey', 'Structured cabling', 'Fibre'], 'CH02': ['Structured cabling', 'Hardware swap'] };
  const SKILLS = ['Cisco R&S', 'Meraki', 'Fibre', 'Structured cabling', 'Rack & stack', 'Data centre', 'Wi-Fi survey', 'Server build', 'Hardware swap', 'Desktop / EUC'];
  const STAGES = [['lead', 'Lead'], ['cv', 'CV in'], ['screened', 'Screened'], ['interview', 'Interview'], ['shortlist', 'Shortlist'], ['selected', 'Selected']];
  const STAGE = Object.fromEntries(STAGES);
  const CHECKS = [['skills', 'Core skills and certificates'], ['licence', 'Driving licence and car'], ['language', 'German B2+ and English B1+'], ['rtw', 'Right to work']];
  const REJECT = ['Skills do not match', 'No driving licence', 'Language level too low', 'Rate too high', 'Not available', 'Failed interview', 'Candidate withdrew'];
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
      src: 'LinkedIn', added: iso(-10), checks: {}, interview: null, notes: '', log: [{ d: iso(-10), t: 'Added from LinkedIn' }], ob: null, eng: null, off: null
    }, o);
    const eng = (since, jobs, ontime, ftf, rating, ppe, report, x = {}) => Object.assign({
      since, jobs, ontime, ftf, rating, ppe, report, paused: false, review: '',
      trend: Array.from({ length: 12 }, (_, i) => Math.max(55, Math.min(99, Math.round(score({ ontime, ftf, rating, ppe, report }) - 9 + i * .8 + ((i * 7) % 5) - 2)))),
      certs: [{ n: 'Annual safety instruction', exp: iso(200) }, { n: 'Criminal record certificate', exp: iso(300) }],
      briefs: [{ t: 'New escalation process', d: iso(-2), ack: true }],
      recent: [{ id: '#48213', s: 5, n: '' }, { id: '#48166', s: 4, n: 'late 6 min' }, { id: '#48102', s: 5, n: '' }]
    }, x);
    const pass = { skills: 'pass', licence: 'pass', language: 'pass', rtw: 'pass' };
    const people = [
      P('Jonas Richter', 'Hamburg', '10', 'contractor', 'lead', { skills: ['Fibre'] }),
      P('Ayşe Demir', 'Berlin', '11', 'parttime', 'lead', { skills: ['Rack & stack', 'Desktop / EUC'] }),
      P('Piotr Nowak', 'Leipzig', '11', 'contractor', 'lead', { skills: ['Structured cabling'], de: 'B1' }),
      P('Mia Schulz', 'Munich', '14', 'fixedterm', 'cv', { skills: ['Wi-Fi survey', 'Fibre'], src: 'CV' }),
      P('Felix Bauer', 'Essen', '12', 'contractor', 'cv', { skills: ['Cisco R&S', 'Structured cabling'], src: 'CV' }),
      P('Lars Engel', 'Hamburg', '10', 'agency', 'screened', { skills: ['Cisco R&S', 'Fibre'], checks: { skills: 'pass', licence: 'pass', language: 'pass', rtw: 'check' } }),
      P('Omar Khan', 'Mainz', '13', 'contractor', 'screened', { skills: ['Data centre', 'Server build'], licence: '', de: 'B2', checks: { skills: 'pass', licence: 'check', language: 'pass', rtw: 'pass' } }),
      P('Sara Petrović', 'Darmstadt', '13', 'fixedterm', 'interview', { skills: ['Data centre', 'Cisco R&S'], checks: pass, interview: { when: workday(1) + 'T10:00', score: {} } }),
      P('Daniel Fischer', 'Augsburg', '14', 'contractor', 'shortlist', { skills: ['Wi-Fi survey', 'Structured cabling', 'Fibre'], checks: pass, interview: { when: iso(-3) + 'T14:00', score: { tech: 5, comms: 4, conduct: 5, rel: 4 } }, rate: '310' }),
      P('Hannah Vogel', 'Bonn', '12', 'retainer', 'shortlist', { skills: ['Cisco R&S', 'Meraki'], checks: pass, interview: { when: iso(-2) + 'T11:00', score: { tech: 4, comms: 5, conduct: 4, rel: 4 } } }),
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
      P('Mark Peters', 'Mannheim', '13', 'contractor', 'rejected', { skills: ['Hardware swap'], reject: 'Rate too high' }),
      P('Eva Lang', 'Lübeck', '10', 'adhoc', 'hold', { skills: ['Fibre'], notes: 'Available from February.' })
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
    return Math.round(100 * (.6 * sk + .4 * c));
  };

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
  .board{display:grid;grid-template-columns:repeat(6,minmax(210px,1fr));gap:12px;overflow-x:auto;padding-bottom:6px;align-items:start}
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
  const rf = { q: '', cluster: '', type: '', skill: '' };
  function viewRecruitment() {
    const all = people();
    const rec = all.filter(p => STAGE[p.stage] || p.stage === 'onboarding');
    const f = p => (!rf.q || (p.name + ' ' + p.city).toLowerCase().includes(rf.q.toLowerCase())) && (!rf.cluster || p.cluster === rf.cluster) && (!rf.type || p.type === rf.type) && (!rf.skill || p.skills.includes(rf.skill));
    const col = st => rec.filter(p => (st === 'selected' ? p.stage === 'onboarding' && obPct(p) < 100 : p.stage === st) && f(p));
    const held = all.filter(p => p.stage === 'hold').length, rej = all.filter(p => p.stage === 'rejected').length;
    $('view').innerHTML = `
    <div class="ptitle"><div><div class="sub">Workforce</div><h1 class="h1">Recruitment</h1></div>
      <div class="row" style="flex-wrap:wrap"><button class="btn sec sm" data-a="parked"><i data-lucide="archive"></i>On hold ${held} · Rejected ${rej}</button><button class="btn pri" data-a="add"><i data-lucide="user-plus"></i>Add candidates</button></div></div>
    <div class="toolbar">
      <input class="inp" type="search" placeholder="Search name or city" value="${esc(rf.q)}" data-f="q" aria-label="Search candidates" style="min-width:200px">
      ${sel('cluster', [['', 'All clusters'], ...CLUSTERS.map(([c, h]) => [c, 'C' + c + ' ' + h])], rf.cluster, 'data-f="cluster" aria-label="Cluster"')}
      ${sel('type', [['', 'All employment types'], ...TYPES], rf.type, 'data-f="type" aria-label="Employment type"')}
      ${sel('skill', [['', 'All skills'], ...SKILLS.map(s => [s, s])], rf.skill, 'data-f="skill" aria-label="Skill"')}
      <span class="sub hide-sm" style="margin-left:auto">Drag a card to move it, or open it to screen.</span>
    </div>
    <div class="board">${STAGES.map(([k, l]) => {
      const list = col(k);
      return `<section class="colm" data-col="${k}" aria-label="${l}"><h3>${l}<span class="pill-n">${list.length}</span></h3>${list.map(card).join('') || `<div class="sub" style="padding:8px 4px">${k === 'lead' ? 'Add candidates to start.' : 'None'}</div>`}</section>`;
    }).join('')}</div>`;
    const v = $('view');
    v.oninput = e => { const t = e.target.closest('[data-f]'); if (!t) return; rf[t.dataset.f] = t.value; if (t.dataset.f === 'q') { clearTimeout(v._t); v._t = setTimeout(() => { viewRecruitment(); const i = v.querySelector('[data-f=q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200); } else viewRecruitment(); };
    v.onclick = e => {
      const c = e.target.closest('[data-p]'); if (c) { const p = byId(c.dataset.p); p.stage === 'onboarding' ? go('#/onboarding') : openCandidate(p.id); return; }
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'add') openAdd();
      if (a.dataset.a === 'parked') openParked();
    };
    // drag and drop
    v.ondragstart = e => { const c = e.target.closest('[data-p]'); if (c) { e.dataTransfer.setData('text/plain', c.dataset.p); e.dataTransfer.effectAllowed = 'move'; } };
    v.ondragover = e => { const c = e.target.closest('[data-col]'); if (c) { e.preventDefault(); v.querySelectorAll('.colm.over').forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); } };
    v.ondragleave = e => { const c = e.target.closest('[data-col]'); if (c && !c.contains(e.relatedTarget)) c.classList.remove('over'); };
    v.ondrop = e => { const c = e.target.closest('[data-col]'); if (!c) return; e.preventDefault(); const p = byId(e.dataTransfer.getData('text/plain')); if (p) moveStage(p, c.dataset.col); };
    icons();
  }
  function card(p) {
    const chips = CHECKS.filter(([k]) => p.checks[k] && p.checks[k] !== 'pass').map(([k]) => `<span class="badge ${chk(p.checks[k])[0]}">${{ skills: 'Skills?', licence: 'Licence?', language: 'Language?', rtw: 'Right to work?' }[k]}</span>`).join('');
    const extra = p.stage === 'interview' && p.interview ? `<span class="badge info"><i data-lucide="calendar"></i>${new Date(p.interview.when).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}</span>`
      : p.stage === 'shortlist' && p.interview ? `<span class="badge ok">Score ${ivScore(p).toFixed(1)}</span>`
      : p.stage === 'onboarding' ? `<span class="badge info"><i data-lucide="arrow-right"></i>Onboarding ${obPct(p)}%</span>` : '';
    return `<button class="ccard" draggable="${p.stage !== 'onboarding'}" data-p="${p.id}" aria-label="Open ${esc(p.name)}">
      <span class="nm"><span class="av s ${avc(p.name)}">${initials(p.name)}</span>${esc(p.name)}</span>
      <span class="sub">${esc(p.city)} · ${clLabel(p.cluster)}</span>
      <span class="mini"><span class="badge neu">${esc(TYPE[p.type].replace(' (freelance)', '').replace('Via agency / partner', 'Agency'))}</span>${p.skills.slice(0, 2).map(s => `<span class="badge info">${esc(s)}</span>`).join('')}${chips}${extra}</span></button>`;
  }
  const ivScore = p => { const v = Object.values(p.interview?.score || {}); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; };

  function moveStage(p, st, quiet) {
    if (p.stage === st) return;
    const prev = JSON.parse(JSON.stringify(p));
    if (st === 'selected') { p.stage = 'onboarding'; p.ob = p.ob || { start: iso(0), done: {} }; log(p, 'Selected · onboarding started (' + TYPE[p.type] + ' checklist)'); }
    else { p.stage = st; log(p, 'Moved to ' + (STAGE[st] || st)); if (st === 'interview' && !p.interview) p.interview = { when: workday(2) + 'T10:00', score: {} }; }
    save(); refreshNav(); api.rerender();
    if (!quiet) toast(st === 'selected' ? p.name + ' selected. Onboarding started with the ' + TYPE[p.type] + ' checklist.' : p.name + ' moved to ' + (STAGE[st] || st) + '.', () => { Object.assign(p, prev); save(); refreshNav(); api.rerender(); });
  }

  function openAdd() {
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Recruitment</div><div class="h1" style="color:#fff;font-size:24px">Add candidates</div><div class="sub">Paste LinkedIn profile links or names, one per line. Each becomes a Lead card.</div></div>
      <div class="dbody">
        <label class="field"><span>LinkedIn links or names</span><textarea class="inp" id="addList" placeholder="https://www.linkedin.com/in/max-mustermann/&#10;Erika Musterfrau"></textarea></label>
        <div class="fgrid">
          <label class="field"><span>Cluster</span>${sel('cluster', CLUSTERS.map(([c, h]) => [c, 'C' + c + ' ' + h]), '12', 'id="addCl"')}</label>
          <label class="field"><span>Employment type</span>${sel('type', TYPES, 'contractor', 'id="addTy"')}</label>
        </div>
        <div class="alert info"><i data-lucide="info"></i><div>CV upload and automatic parsing arrive with the production backend. In the demo, cards are created from links and names.</div></div>
      </div>
      <div class="dfoot"><button class="btn sec" data-close>Cancel</button><button class="btn pri" id="addGo"><i data-lucide="user-plus"></i>Add to Lead</button></div>`, d => {
      d.querySelector('#addGo').onclick = () => {
        const lines = d.querySelector('#addList').value.split(/\n+/).map(s => s.trim()).filter(Boolean);
        if (!lines.length) { d.querySelector('#addList').focus(); toast('Paste at least one link or name.'); return; }
        const cl = d.querySelector('#addCl').value, ty = d.querySelector('#addTy').value;
        let n = 0;
        lines.forEach(l => {
          let name = l, src = 'Manual';
          const m = l.match(/linkedin\.com\/in\/([^/?#]+)/i);
          if (m) { src = 'LinkedIn'; name = decodeURIComponent(m[1]).replace(/-[0-9a-f]{5,}$/i, '').split(/[-_]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' '); }
          if (!name) return;
          people().push({ id: 'p' + Date.now().toString(36) + (n++), name, city: CL[cl], cluster: cl, type: ty, stage: 'lead', skills: [], de: '', en: '', licence: '', travel: 80, rate: '', src, added: iso(0), checks: {}, interview: null, notes: '', log: [{ d: iso(0), t: 'Added from ' + src }], ob: null, eng: null, off: null });
        });
        save(); closeDrawer(); refreshNav(); api.rerender(); toast(n + ' candidate' + (n === 1 ? '' : 's') + ' added to Lead.');
      };
      setTimeout(() => d.querySelector('#addList').focus(), 50);
    });
  }

  function openParked() {
    const list = people().filter(p => p.stage === 'hold' || p.stage === 'rejected');
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button><div class="sl" style="color:var(--slate-text)">Recruitment</div><div class="h1" style="color:#fff;font-size:24px">On hold and rejected</div></div>
      <div class="dbody">${list.length ? list.map(p => `<div class="crow"><span class="av s ${avc(p.name)}">${initials(p.name)}</span><div class="grow"><b>${esc(p.name)}</b><div class="sub">${p.stage === 'hold' ? 'On hold' + (p.notes ? ' · ' + esc(p.notes) : '') : 'Rejected · ' + esc(p.reject || '')}</div></div><button class="btn sec sm" data-back="${p.id}">Back to Lead</button></div>`).join('') : '<div class="empty"><b>Nobody parked</b></div>'}</div>`, d => {
      d.onclick = e => { const b = e.target.closest('[data-back]'); if (!b) return; const p = byId(b.dataset.back); p.stage = 'lead'; delete p.reject; log(p, 'Back to Lead'); save(); closeDrawer(); api.rerender(); toast(p.name + ' is back in Lead.'); };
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
      shortlist: `<button class="btn ok" data-mv="selected"><i data-lucide="arrow-right"></i>Select · start onboarding</button>`
    }[p.stage] || '';
    const body = {
      screening: `
        <div class="crow" style="gap:14px"><div class="grow"><b>Match for ${clLabel(p.cluster)}</b><div class="sub">${(NEEDS[p.cluster] || []).filter(x => p.skills.includes(x)).length} of ${(NEEDS[p.cluster] || []).length} skills the cluster needs</div></div><b style="font-size:24px;color:${m >= 75 ? 'var(--green-ink)' : m >= 50 ? 'var(--amber-ink)' : 'var(--red-ink)'}">${m}%</b></div>
        <div class="sl">Must have · tap to change</div>
        ${CHECKS.map(([k, l]) => { const [c, ic, t] = chk(p.checks[k]); return `<div class="crow"><span class="lbl">${l}</span><button class="badge ${c} st" data-ck="${k}" aria-label="${l}: ${t}. Change"><i data-lucide="${ic}"></i>${t}</button></div>`; }).join('')}
        <div class="sl">Profile</div>
        <div class="fgrid">
          <label class="field"><span>Employment type</span>${sel('type', TYPES, p.type, 'data-set="type"')}</label>
          <label class="field"><span>Cluster</span>${sel('cluster', CLUSTERS.map(([c, h]) => [c, 'C' + c + ' ' + h]), p.cluster, 'data-set="cluster"')}</label>
          <label class="field"><span>German</span>${sel('de', [['', '—'], ...['A2', 'B1', 'B2', 'C1', 'C2'].map(x => [x, x])], p.de, 'data-set="de"')}</label>
          <label class="field"><span>English</span>${sel('en', [['', '—'], ...['A2', 'B1', 'B2', 'C1', 'C2'].map(x => [x, x])], p.en, 'data-set="en"')}</label>
          <label class="field"><span>Driving licence</span>${sel('licence', [['', 'None'], ['B', 'B · no car'], ['B · own car', 'B · own car']], p.licence, 'data-set="licence"')}</label>
          <label class="field"><span>Travel radius (km)</span><input class="inp" type="number" min="0" step="10" value="${p.travel}" data-set="travel"></label>
          <label class="field"><span>Day rate expectation (€)</span><input class="inp" inputmode="numeric" value="${esc(p.rate)}" data-set="rate" placeholder="${['permanent', 'parttime', 'fixedterm'].includes(p.type) ? 'Salary band in contract' : 'e.g. 300'}"></label>
          <label class="field"><span>City</span><input class="inp" value="${esc(p.city)}" data-set="city"></label>
        </div>
        <div class="field"><span>Skills</span><div class="mini">${SKILLS.map(s => `<button class="badge ${p.skills.includes(s) ? 'info' : 'neu'}" data-skill="${esc(s)}" aria-pressed="${p.skills.includes(s)}" style="cursor:pointer;border:0;font-size:12px;padding:4px 10px">${p.skills.includes(s) ? '✓ ' : ''}${esc(s)}</button>`).join('')}</div></div>`,
      interview: `
        <label class="field"><span>Interview date and time</span><input class="inp" type="datetime-local" data-iv="when" value="${p.interview?.when || workday(2) + 'T10:00'}"></label>
        <div class="alert info"><i data-lucide="video"></i><div>Booking sends a Teams invite and reminder in production. In the demo it records the slot.</div></div>
        ${p.stage === 'screened' ? `<button class="btn pri" data-a="book"><i data-lucide="calendar-check"></i>Book interview</button>` : ''}
        <div class="sl">Scorecard · 1 to 5</div>
        ${SCORECARD.map(([k, l]) => `<div class="crow"><span class="lbl grow">${l}</span><div class="score-sel" role="group" aria-label="${l}">${[1, 2, 3, 4, 5].map(n => `<button data-sc="${k}" data-v="${n}" class="${p.interview?.score?.[k] === n ? 'on' : ''}" aria-pressed="${p.interview?.score?.[k] === n}">${n}</button>`).join('')}</div></div>`).join('')}
        <div class="crow"><b class="grow">Average</b><b>${ivScore(p) ? ivScore(p).toFixed(1) + ' / 5' : '—'}</b></div>`,
      notes: `<label class="field"><span>Notes</span><textarea class="inp" data-set="notes" placeholder="Anything the next person should know">${esc(p.notes)}</textarea></label>
        <div class="sl">Timeline</div>${p.log.map(l => `<div class="li2"><span class="pill-n" style="min-width:86px">${fmtD(l.d)}</span><span>${esc(l.t)}</span></div>`).join('')}`
    }[tab];
    openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button>
        <div class="row"><span class="av l ${avc(p.name)}">${initials(p.name)}</span><div><div class="h1" style="color:#fff;font-size:22px">${esc(p.name)}</div><div class="sub">${esc(p.city)} · ${clLabel(p.cluster)} · from ${esc(p.src)}</div></div></div>
        <div class="row" style="flex-wrap:wrap;gap:6px"><span class="badge" style="background:rgba(255,255,255,.14);color:#fff">${STAGE[p.stage] || p.stage}</span><span class="badge" style="background:rgba(255,255,255,.14);color:#fff">${esc(TYPE[p.type])}</span>${p.de ? `<span class="badge" style="background:rgba(255,255,255,.14);color:#fff">DE ${p.de} · EN ${p.en || '—'}</span>` : ''}</div></div>
      <div class="dtabs" role="tablist">${[['screening', 'Screening'], ['interview', 'Interview'], ['notes', 'Notes and timeline']].map(([k, l]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}" aria-selected="${k === tab}">${l}</button>`).join('')}</div>
      <div class="dbody">${body}</div>
      <div class="dfoot"><select class="inp" id="rejWhy" aria-label="Rejection reason" style="max-width:190px"><option value="">Reject because…</option>${REJECT.map(r => `<option>${r}</option>`).join('')}</select><button class="btn sec" data-a="hold">Hold</button><div class="grow"></div>${stageActs}</div>`, d => {
      d.onclick = e => {
        const t = e.target.closest('[data-tab]'); if (t) { openCandidate(id, t.dataset.tab); return; }
        const t2 = e.target.closest('[data-tab2]'); if (t2) { openCandidate(id, t2.dataset.tab2); return; }
        const ck = e.target.closest('[data-ck]'); if (ck) { const o = ['', 'pass', 'check', 'fail']; const k = ck.dataset.ck; p.checks[k] = o[(o.indexOf(p.checks[k] || '') + 1) % o.length]; save(); openCandidate(id, tab); api.rerender(true); return; }
        const sk = e.target.closest('[data-skill]'); if (sk) { const s = sk.dataset.skill; p.skills = p.skills.includes(s) ? p.skills.filter(x => x !== s) : [...p.skills, s]; save(); openCandidate(id, tab); api.rerender(true); return; }
        const sc = e.target.closest('[data-sc]'); if (sc) { p.interview = p.interview || { when: workday(2) + 'T10:00', score: {} }; p.interview.score[sc.dataset.sc] = +sc.dataset.v; save(); openCandidate(id, tab); api.rerender(true); return; }
        const mv = e.target.closest('[data-mv]'); if (mv && !mv.disabled) { closeDrawer(); moveStage(p, mv.dataset.mv); return; }
        const a = e.target.closest('[data-a]'); if (!a) return;
        if (a.dataset.a === 'book') { p.interview = { when: d.querySelector('[data-iv=when]').value, score: p.interview?.score || {} }; closeDrawer(); moveStage(p, 'interview', true); toast('Interview booked with ' + p.name + ' for ' + new Date(p.interview.when).toLocaleString('en-GB', { weekday: 'long', hour: '2-digit', minute: '2-digit' }) + '.'); }
        if (a.dataset.a === 'hold') { closeDrawer(); moveStage(p, 'hold'); }
      };
      d.onchange = e => {
        const s = e.target.closest('[data-set]'); if (s) { const k = s.dataset.set; p[k] = k === 'travel' ? +s.value : s.value; if (k === 'cluster') p.city = p.city || CL[p.cluster]; save(); api.rerender(true); if (['type', 'cluster', 'de', 'en'].includes(k)) openCandidate(id, tab); return; }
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
      ${sel('cluster', [['', 'All clusters'], ...CLUSTERS.map(([c, h]) => [c, 'C' + c + ' ' + h])], ef.cluster, 'data-f="cluster" aria-label="Cluster"')}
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
      <label class="field"><span>Send to</span>${sel('to', [['', 'All active engineers'], ...CLUSTERS.map(([c, h]) => [c, 'C' + c + ' ' + h + ' only'])], '', 'id="bTo"')}</label>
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
        <div class="li2"><span class="sub grow">Languages</span><span>DE ${p.de || '—'} · EN ${p.en || '—'}</span></div>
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
