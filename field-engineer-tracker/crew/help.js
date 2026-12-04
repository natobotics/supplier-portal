/* NCONS Crew · in-app help
   1. Page help: the "?" button (or the ? key) opens a panel explaining the page you are on.
   2. Welcome tour: a short guided tour per role, shown once on first sign-in and replayable from the account menu.
   All wording lives in this file so it stays consistent and is easy to update. */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ page help
     p: what the page is for · see: what is on screen · tasks: [title, [steps]] · tips */
  const PAGE = {
    'action-centre': {
      p: 'Your start page. Everything that needs a person today is in one list, so you can work top to bottom and stop when it is empty.',
      see: [
        ['Numbers at the top', 'Counted from the jobs: jobs today or this week, on-time arrival, open escalations, SLA at risk and engineers ready for dispatch. Click a number to open the list behind it.'],
        ['Items needing your action', 'Red is urgent, amber is today, blue is for information. The timer shows how long is left, or how long it is overdue.'],
        ['Contract items', 'Rules from the client contract: send engineer details 5 days before a visit, replace a no-show within 2 business hours, get approval for out-of-hours work, bill late cancellations, and get client sign-off before invoicing.'],
        ['Coverage today', 'For each cluster: how many sites there are and how many engineers are ready.']
      ],
      tasks: [
        ['Clear an urgent item', ['Start with the red items at the top of the list.', 'Press the button on the row, for example Take, Swap backup or Mark as sent.', 'The item leaves the list. Use Undo in the message at the bottom if you pressed the wrong one.']],
        ['Replace an engineer who has not arrived', ['Find "Engineer not on site". The timer shows the 2 business hours the contract allows.', 'Press Call to reach the engineer, or Swap backup to open the job and pick someone else.']],
        ['See only contract items or your own', ['Above the list, choose Contract or Mine. Choose All to see everything again.']],
        ['Hide an item you have dealt with elsewhere', ['Press Done on the row.']],
        ['Choose what the page shows', ['Press Customise.', 'Tick the sections you want and untick the rest.']]
      ],
      tips: ['Press ⌘K (Ctrl+K on Windows) anywhere to search for a menu, engineer, job or SALCODE.', 'The country menu at the top shows which countries are set up. Germany is live today.']
    },
    recruitment: {
      p: 'Find new engineers and move them from first contact to selected. Each column is one stage.',
      see: [
        ['Columns', 'Lead → CV in → Screened → Interview → Shortlist → Client interview → Selected. The number shows how many people are in each stage. On a phone, tap a stage at the top to see its cards.'],
        ['Cards', 'One card per candidate with city, employment type, key skills and a match % for the cluster (green 75%+, amber 50%+, red below). Amber tags such as “Right to work: to check” show what is still open.'],
        ['On hold and rejected', 'Candidates you have parked, with the date their personal data must be deleted.']
      ],
      tasks: [
        ['Add candidates', ['Press Add candidates.', 'Paste LinkedIn links or names, one per line. Pick cluster, employment type and source (for an agency, add its name).', 'Press Add to Lead. If someone looks like they are already in Crew, you can skip them or add anyway.']],
        ['Move a candidate to the next stage', ['Drag the card to the next column.', 'Or open the card and use the button at the bottom.']],
        ['Screen a candidate', ['Open the card. It opens on the Screening tab.', 'Tap each must-have to set Passed, To check or Failed, and tick the kit they bring.', 'Fill in type, cluster, rate, languages, skills and certificates. The rate is checked against the rate card.']],
        ['Book the interviews', ['Interview tab: pick a time, then score it to shortlist.', 'Client interview tab: book the client’s interview, then record Passed or Not passed. Only a pass can be selected.']],
        ['Record consent and delete old data', ['On the Screening tab, fill in Data protection: when and how the candidate agreed.', 'When the keep-until date passes, a warning appears. Record fresh consent or press Delete candidate data.']],
        ['Park a candidate', ['Open the card and press Hold, or pick a reason under Reject because…. Find them again under On hold at the top.']]
      ],
      tips: ['Selected candidates appear in Onboarding automatically.', 'Filters: on a phone, press Filters to choose cluster, type and skill.', 'If your role can only view this page, the title shows View only and edit buttons are hidden.']
    },
    onboarding: {
      p: 'Take a selected candidate to dispatch-ready. The steps depend on the employment type.',
      see: [
        ['One row per engineer', 'Steps from left to right: documents, background check, contract, induction, kit and PPE, site clearance. The typical time for each step is in the column heading.'],
        ['Overall', 'How far the engineer is, and what is holding them up.']
      ],
      tasks: [
        ['Update a step', ['Click the engineer\'s row. A checklist opens, grouped by step.', 'Tick each item that is done.', 'When everything is ticked, press Mark ready for dispatch.']],
        ['Chase an engineer who is stuck', ['Press Nudge on their row, or Nudge engineer inside the checklist.', 'They get a reminder about what is missing.']]
      ],
      tips: ['A step that runs longer than its typical time turns amber.']
    },
    engineers: {
      p: 'Every active engineer, with tier, scores, training and compliance in one list.',
      see: [
        ['Numbers at the top', 'Active engineers, ready for dispatch, Gold tier, engineers who need attention, and the average score.'],
        ['Filters', 'Narrow the list by tier, status, skill, employment type or cluster.'],
        ['Table', 'Tier (Gold, Silver, Bronze), score, on-time arrival and client rating per engineer.']
      ],
      tasks: [
        ['Open an engineer\'s profile', ['Click the engineer\'s row. Their profile page opens.', 'It shows skills, ratings, training, documents and the sites they are cleared for.', 'From there you can Pause dispatch, Plan review or Record renewal.']],
        ['Tell engineers about a change', ['Press Send change briefing.', 'Write what changed and choose who it is for.', 'Send. Engineers must acknowledge it in the app, and you can see who has.']],
        ['Start offboarding', ['Open the engineer\'s profile.', 'Press Start offboarding. They move to Offboarding.']]
      ],
      tips: ['Tier is worked out from on-time arrival, first-time fix, client rating and PPE checks.']
    },
    offboarding: {
      p: 'Close out an engineer cleanly so nothing is left open: kit, access, final invoice and feedback.',
      see: [
        ['Engineers leaving', 'A checklist per engineer: kit, PPE and spares returned, app and site access removed, last jobs and final payroll, exit interview and data retention.'],
        ['Former engineers', 'Engineers who have left, for reference.']
      ],
      tasks: [
        ['Finish an offboarding', ['Tick each checklist item as it is done.', 'Press Complete offboarding when everything is ticked.']],
        ['Stop an offboarding', ['Press Cancel offboarding. The engineer goes back to active.']]
      ],
      tips: ['Start an offboarding from the engineer\'s profile in Engineer directory.']
    },
    scheduling: {
      p: 'Planned work and break-fix on one weekly calendar, with the briefing call before every visit.',
      see: [
        ['Week view', 'One column per day. Each block is a job; the colour shows its priority.'],
        ['Briefing calls', 'Every visit needs a service desk briefing call a few days before. Missing calls are flagged.']
      ],
      tasks: [
        ['Plan new work', ['Press Plan work.', 'Choose the site, engineer, date and time, and describe the work.', 'Save. The job appears on the calendar and a ticket is created in Freshservice.']],
        ['Move a job to another day', ['Drag the job block to the new day.']],
        ['See another week', ['Use Previous week and Next week at the top. This week brings you back.']],
        ['Open a job', ['Click the job block to see the details and the engineer.']]
      ],
      tips: ['Book the briefing call from the site in Site directory or from the job.']
    },
    dispatch: {
      p: 'Freshservice tickets become jobs here. Pick the best engineer, or offer the job to several and let the first to accept take it.',
      see: [
        ['Tabs', 'Needs dispatch, Live today, Reports to review, Upcoming. The number shows how many jobs are in each.'],
        ['Selected job', 'Site, priority, SLA and what the ticket says.'],
        ['Suggested engineers', 'Ranked by drive time, skills, tier, site clearance and compliance. A red mark means the engineer cannot be sent.']
      ],
      tasks: [
        ['Dispatch a job', ['Stay on Needs dispatch and choose the job.', 'Check the suggested engineers.', 'Press Assign directly for one engineer, or Offer to top 3. With an offer, the first engineer to accept gets the job.']],
        ['Pull in new tickets', ['Press Sync now. New Freshservice tickets appear in Needs dispatch.']],
        ['Follow a live job', ['Open Live today to see who is en route, on site or finished.']],
        ['Check a finished job', ['Open Reports to review. Approve the report or send it back (also in Quality assurance).']]
      ],
      tips: ['An engineer with an expired certificate or no clearance for the site is never suggested first.']
    },
    escalations: {
      p: 'Everything an engineer raises on site (no access, parts, site not ready and so on), with timers so nothing waits too long.',
      see: [
        ['Numbers at the top', 'Open, waiting for acknowledgement, escalated a level, SLA paused and resolved.'],
        ['Table', 'Timer, category, job and site, engineer, who holds it now, and who gets it next if no one acts.'],
        ['Escalation matrix', 'Who is called at each level for this client, and after how long.']
      ],
      tasks: [
        ['Take an escalation', ['Press Take on the row. The timer stops and you are now the holder.']],
        ['Work an escalation', ['Press Open on the row.', 'Call the engineer or the site, pause the SLA if the client caused the delay, or pass it up a level.', 'Press Resolve when it is sorted, with a short note.']]
      ],
      tips: ['Acknowledge within 5 minutes. If no one does, it moves to the next level by itself.', 'Simulate engineer escalation adds a test one so you can practise.']
    },
    sites: {
      p: 'Every client site by SALCODE, with the address, access rules and site-specific instructions engineers must follow.',
      see: [
        ['Numbers at the top', 'Sites, sites with escort rules, visits in the next 7 days, missing briefing calls and engineers who must re-acknowledge rules.'],
        ['Table', 'SALCODE, site, cluster, rules, cleared engineers, next visit and briefing status.']
      ],
      tasks: [
        ['Look up a site', ['Use ⌘K and type the SALCODE, or click the row.', 'The site page shows address, contacts, comms rooms, access rules and site documents.']],
        ['Add a site', ['Press Add site.', 'Fill in SALCODE, name, cluster, city and address.', 'Save, then open the site and press Edit site and rules.']],
        ['Book a briefing call', ['Press Book on the site\'s row and pick a time before the visit.']],
        ['Clear an engineer for a site', ['Open the site and press Add engineer.', 'When they have read the rules, press Mark acknowledged.']]
      ],
      tips: ['When site rules change, cleared engineers must acknowledge them again before their next visit.']
    },
    inventory: {
      p: 'Spare parts in each cluster warehouse: who has what, what is running low and what must go back.',
      see: [
        ['Warehouse tabs', 'One tab per cluster warehouse. The number shows items needing attention.'],
        ['Stock', 'On hand, minimum and status per item. Reorder appears when stock is below minimum.'],
        ['Out with engineers', 'Parts booked out to a job and not yet fitted or returned.'],
        ['RMA chain of custody', 'Faulty parts on their way back to the supplier, step by step.']
      ],
      tasks: [
        ['Book out a spare', ['Choose the warehouse tab.', 'Press Book out a spare.', 'Choose the item, serial number, engineer and job, then save.']],
        ['Close a booked-out part', ['In Out with engineers, press Fitted, Returned or Faulty.', 'Faulty starts the RMA steps.']],
        ['Chase a late return', ['Press Chase on the row. The engineer gets a reminder.']]
      ],
      tips: ['Reorder when an item is below its minimum, so engineers are never sent without the part.']
    },
    quality: {
      p: 'Check every finished job before it goes to the client: report, photos and score.',
      see: [
        ['Tabs', 'To review, Scored jobs and By engineer.'],
        ['Report', 'What the engineer did, with arrival, PPE, toolkit and before and after photos.']
      ],
      tasks: [
        ['Review a report', ['Open To review and pick the job.', 'Check the report and photos. Use Job timeline to see each step with times.', 'Press Approve with the score, or Return to engineer with what to fix.']],
        ['See how an engineer is doing', ['Open By engineer.']]
      ],
      tips: ['QA scores and client ratings set the engineer\'s tier.']
    },
    compliance: {
      p: 'Certificates, health and safety, data protection and working time in one place. Anything that blocks dispatch shows first.',
      see: [
        ['Expiring and blocked', 'What runs out soon or already stops an engineer being dispatched. The Effect column says what happens.'],
        ['Other tabs', 'Certificates, Health and safety, Data protection, Working time and status, Audits.']
      ],
      tasks: [
        ['Get a renewal', ['Press Request on the row. The engineer is asked for the new document.']],
        ['Record a renewal', ['Press Record renewal and enter the new expiry date.']],
        ['Close an incident', ['Open Health and safety, choose the incident and press Resolve with a note.']],
        ['Prepare for an audit', ['Press Export audit pack.']]
      ],
      tips: ['An expired certificate blocks dispatch automatically, so renew before the date.']
    },
    contracts: {
      p: 'Each client contract with its SLA targets and sites. The targets set the timers used everywhere else.',
      see: [
        ['SLA table', 'Response and fix times per priority, and the client price per job.'],
        ['Sites on this contract', 'The SALCODEs covered by the contract.']
      ],
      tasks: [
        ['Change SLA targets', ['Press Edit SLA targets, change the times and save.']],
        ['See what the client sees', ['Press Open client portal.']]
      ],
      tips: ['Client prices are only visible to roles with access to commercials.']
    },
    commercials: {
      p: 'Rates, costs and margin per job, engineer and client, plus contractor and agency invoices.',
      see: [
        ['Tabs', 'Margin, Per job, Rate cards and Invoices.'],
        ['Invoices', 'Contractor and agency invoices. They are approved in the supplier portal through four levels, one person at a time. Nothing is approved automatically.']
      ],
      tasks: [
        ['Send an invoice for approval', ['Open Invoices and check the jobs and amounts.', 'Press Send to supplier portal. Approval then runs there, level 1 to 4.', 'When it is paid, press Mark paid.']],
        ['Check margin', ['Open Margin for the month, or Per job for a single job.']]
      ],
      tips: ['Pay rates depend on employment type; client prices come from the contract.']
    },
    reports: {
      p: 'Operational and workforce figures, with exports for clients and management.',
      see: [['Tabs', 'Operations (on-time arrival, first-time fix, SLA, escalations), Workforce, and Exports.']],
      tasks: [['Export a report', ['Open Exports.', 'Choose the report and download it as CSV or PDF.']]],
      tips: ['The monthly client pack is in Exports.']
    },
    knowledge: {
      p: 'The one library for SOPs, training, site packs, change briefings, templates and policies. Engineers open it from the app on site.',
      see: [
        ['Numbers at the top', 'Documents, training courses, site packs, training completed and reads that are overdue.'],
        ['Filters', 'All, SOP, Training, Site pack, Change briefing, Template, Policy.']
      ],
      tasks: [
        ['Add a document', ['Press Add document.', 'Choose the type, give it a title and say who must read it.', 'Save. The people it is for see it in the engineer app.']],
        ['Publish a new version', ['Click the document.', 'Press Publish with the next version number. Everyone must read it again.']],
        ['See who has read it', ['Click the document. Read receipts show who has read the current version and who has not.']]
      ],
      tips: ['Training assigned in Onboarding comes from here.']
    },
    users: {
      p: 'Who can sign in, what each role can see and change, and a log of every change.',
      see: [
        ['Tabs', 'Users, Roles and permissions, Audit log.'],
        ['Users', 'Name, role, two-factor, last sign-in and status. Filter by desk, engineers or clients.'],
        ['Roles and permissions', 'For each role: none, view or edit, per area.']
      ],
      tasks: [
        ['Invite someone', ['Press Invite user.', 'Enter name, email and role.', 'They get an email to set their own password.']],
        ['Remove someone\'s access', ['Press Disable on their row. They are signed out and cannot sign in again.']],
        ['Check who changed something', ['Open Audit log.']]
      ],
      tips: ['Give each person the smallest role that lets them do their job.']
    },
    portal: {
      p: 'What a client sees when they sign in: their own sites, jobs, reports and evidence. No prices and no engineer personal details.',
      see: [['Jobs', 'Status of each job on the client\'s sites, with the report and photos once approved.']],
      tasks: [['Go back to the desk', ['Press Back to desk.']]],
      tips: ['Only reports approved in Quality assurance are shown to the client.']
    }
  };

  /* ------------------------------------------------------------------ tours
     Each step: [selector or nav key, title, text]. A nav key like 'nav:dispatch' points at that menu item.
     Steps the person's role cannot see are skipped automatically. */
  const START = [
    [null, 'Welcome to NCONS Crew', 'This short tour shows where things are for your role. It takes about a minute. You can replay it any time from your account menu.'],
    ['nav:action-centre', 'Action centre', 'Your start page. Everything that needs someone today is listed here, most urgent first.']
  ];
  const END = [
    ['#searchBtn', 'Search', 'Find any menu, engineer, job or SALCODE. Shortcut: ⌘K, or Ctrl+K on Windows.'],
    ['#helpBtn', 'Help on every page', 'Press this, or the ? key, to see what the page you are on is for and how to do the common tasks.'],
    ['#meBtn', 'Your account', 'Replay this tour, switch light or dark mode, or sign out.']
  ];
  const TOURS = {
    'Project manager': [
      ['nav:recruitment', 'Workforce', 'Recruitment, Onboarding, Engineer directory and Offboarding cover an engineer from first contact to leaving.'],
      ['nav:dispatch', 'Service delivery', 'Scheduling, Dispatch and Escalations run the day. Sites and Inventory hold the site rules and spares.'],
      ['nav:quality', 'Governance', 'Quality, Compliance, Contracts, Commercials and Reports keep the work checked, compliant and paid.'],
      ['nav:users', 'User access', 'Invite people and choose what each role can see.']
    ],
    'Dispatcher': [
      ['nav:scheduling', 'Scheduling', 'Planned work and break-fix on one week view, with the briefing call before each visit.'],
      ['nav:dispatch', 'Dispatch', 'Tickets from Freshservice land here. Pick an engineer, or offer the job to the top three.'],
      ['nav:escalations', 'Escalations', 'Issues engineers raise on site. Take them within 5 minutes or they move up a level.'],
      ['nav:sites', 'Site directory', 'Access rules and instructions for each SALCODE. Check them before you send someone.']
    ],
    'Recruiter': [
      ['nav:recruitment', 'Recruitment', 'Your board: drag candidates from Lead through the client interview to Selected.'],
      ['nav:onboarding', 'Onboarding', 'Selected candidates continue here until they are ready for dispatch.'],
      ['nav:engineers', 'Engineer directory', 'Everyone already working with us, with tiers and scores.']
    ],
    'Onboarding': [
      ['nav:onboarding', 'Onboarding', 'One row per new engineer. Tick each step; use Nudge when someone is stuck.'],
      ['nav:engineers', 'Engineer directory', 'Engineers who finished onboarding, with training and compliance.'],
      ['nav:knowledge', 'Knowledge base', 'Induction courses and SOPs you assign to new engineers.']
    ],
    'Finance': [
      ['nav:commercials', 'Commercials', 'Margin per job and client, rate cards, and contractor invoices to approve.'],
      ['nav:contracts', 'Contracts & SLAs', 'Client prices and SLA targets per contract.'],
      ['nav:reports', 'Reports', 'Figures and exports for management and clients.']
    ],
    'Compliance lead': [
      ['nav:compliance', 'Compliance', 'Certificates, health and safety, data protection and working time. Anything blocking dispatch shows first.'],
      ['nav:quality', 'Quality assurance', 'Review reports and photos before they reach the client.'],
      ['nav:knowledge', 'Knowledge base', 'Policies and SOPs, with who has read them.']
    ]
  };

  /* ------------------------------------------------------------------ styles */
  const css = `
.hp-sec{margin:0 0 18px}.hp-sec h3{font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-3);margin:0 0 8px;font-weight:600}
.hp-p{font-size:15px;line-height:1.55;margin:0 0 18px;color:var(--ink)}
.hp-see{display:grid;gap:8px}.hp-see div{background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:10px 12px}.hp-see b{display:block;font-size:13.5px}.hp-see span{font-size:13px;color:var(--ink-2)}
.hp-task{border:1px solid var(--line);border-radius:12px;margin:0 0 8px;background:var(--surface)}.hp-task summary{cursor:pointer;padding:11px 12px;font-weight:600;list-style:none;display:flex;align-items:center;gap:8px}
.hp-task summary::-webkit-details-marker{display:none}.hp-task summary:before{content:'+';display:inline-grid;place-items:center;width:20px;height:20px;border-radius:50%;background:var(--blue-50);color:var(--blue);font-weight:700;flex:none}
.hp-task[open] summary:before{content:'–'}.hp-task ol{margin:0;padding:0 14px 12px 40px}.hp-task li{margin:4px 0;font-size:13.5px;color:var(--ink-2)}
.hp-tip{display:flex;gap:8px;font-size:13px;color:var(--ink-2);margin:6px 0}.hp-tip:before{content:'💡'}
.hp-foot{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.tour-scrim{position:fixed;inset:0;z-index:200;pointer-events:auto}
.tour-hole{position:fixed;z-index:201;border-radius:12px;box-shadow:0 0 0 9999px rgba(10,14,28,.62);transition:all .25s ease;pointer-events:none;outline:2px solid #fff;outline-offset:2px}
.tour-hole.none{box-shadow:0 0 0 9999px rgba(10,14,28,.62);outline:0;width:0!important;height:0!important;left:50%!important;top:50%!important}
.tour-card{position:fixed;z-index:202;width:min(340px,calc(100vw - 24px));background:var(--surface);color:var(--ink);border:1px solid var(--line);border-radius:16px;box-shadow:var(--sh-3);padding:16px 16px 12px}
.tour-card h4{margin:0 0 6px;font-size:16px}.tour-card p{margin:0 0 12px;font-size:14px;line-height:1.5;color:var(--ink-2)}
.tour-card .tr{display:flex;align-items:center;gap:8px}.tour-card .tr .grow{flex:1}.tour-card small{color:var(--ink-3);font-size:12px}
.tour-dots{display:flex;gap:4px;margin-bottom:10px}.tour-dots i{width:6px;height:6px;border-radius:50%;background:var(--line-2)}.tour-dots i.on{background:var(--blue);width:16px;border-radius:3px}
@media (prefers-reduced-motion:reduce){.tour-hole{transition:none}}`;

  /* ------------------------------------------------------------------ init */
  window.CrewHelp = function (o) {
    // o: { esc, icons, openDrawer, closeDrawer, page(), role(), user(), live, canSee(k) }
    const esc = o.esc;
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

    // "?" button in the top bar, left of the light/dark switch
    const theme = document.getElementById('themeBtn');
    const hb = document.createElement('button');
    hb.className = 'btn ico'; hb.id = 'helpBtn'; hb.setAttribute('aria-label', 'Help for this page'); hb.title = 'Help for this page (?)';
    hb.innerHTML = '<i data-lucide="circle-help"></i>';
    theme.parentNode.insertBefore(hb, theme);
    hb.onclick = () => openHelp();

    // account menu: tour + help
    const pop = document.getElementById('mePop');
    const hr = pop && pop.querySelector('hr');
    if (hr) {
      const a1 = document.createElement('button'); a1.className = 'mi'; a1.type = 'button'; a1.innerHTML = '<i data-lucide="route"></i>Take the tour';
      const a2 = document.createElement('button'); a2.className = 'mi'; a2.type = 'button'; a2.innerHTML = '<i data-lucide="circle-help"></i>Help for this page';
      a1.onclick = () => { pop.hidden = true; startTour(); };
      a2.onclick = () => { pop.hidden = true; openHelp(); };
      hr.after(a1, a2);
    }

    // ? key opens help (not while typing)
    document.addEventListener('keydown', e => {
      if (!(e.key === '?' || (e.key === '/' && e.shiftKey)) || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault(); openHelp();
    });

    function openHelp() {
      const k = o.page(); const h = PAGE[k] || PAGE['action-centre'];
      const title = (document.title || '').split(' · ')[0] || 'Help';
      o.openDrawer(`<div class="dhead"><button class="x" data-close aria-label="Close"><i data-lucide="x"></i></button>
        <div class="sl" style="color:var(--slate-text)">Help</div><div class="h1" style="color:#fff;font-size:24px">${esc(title)}</div></div>
        <div class="dbody">
          <p class="hp-p">${esc(h.p)}</p>
          <div class="hp-sec"><h3>On this page</h3><div class="hp-see">${h.see.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div></div>
          <div class="hp-sec"><h3>How to</h3>${h.tasks.map(([t, steps], i) => `<details class="hp-task"${i === 0 ? ' open' : ''}><summary>${esc(t)}</summary><ol>${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>`).join('')}</div>
          ${h.tips && h.tips.length ? `<div class="hp-sec"><h3>Good to know</h3>${h.tips.map(t => `<div class="hp-tip">${esc(t)}</div>`).join('')}</div>` : ''}
          <div class="hp-foot"><button class="btn sec sm" type="button" data-tour><i data-lucide="route"></i>Take the tour</button></div>
        </div>`, d => {
        d.onclick = e => {
          if (e.target.closest('[data-close]')) o.closeDrawer();
          if (e.target.closest('[data-tour]')) { o.closeDrawer(); startTour(); }
        };
      });
    }

    /* ---------------- tour */
    const seenKey = () => 'ncons.crew.tour.v1.' + (o.user() || 'demo');
    let steps = [], at = 0, el = {};
    const mobile = () => window.matchMedia('(max-width:860px)').matches;

    function target(sel) {
      if (!sel) return null;
      if (sel.startsWith('nav:')) return document.querySelector(`.nav a.it[href="#/${sel.slice(4)}"]`);
      return document.querySelector(sel);
    }
    function startTour() {
      const role = o.role() || 'Project manager';
      const mid = TOURS[role] || TOURS['Project manager'];
      steps = [...START, ...mid, ...END].filter(s => !s[0] || !s[0].startsWith('nav:') || !o.live || o.canSee(s[0].slice(4)));
      at = 0;
      if (location.hash && !/^#\/?(action-centre)?$/.test(location.hash) && !location.hash.startsWith('#/action-centre')) location.hash = '#/action-centre';
      el.scrim = document.createElement('div'); el.scrim.className = 'tour-scrim';
      el.hole = document.createElement('div'); el.hole.className = 'tour-hole none';
      el.card = document.createElement('div'); el.card.className = 'tour-card'; el.card.setAttribute('role', 'dialog'); el.card.setAttribute('aria-modal', 'true'); el.card.setAttribute('aria-labelledby', 'tourT');
      document.body.append(el.scrim, el.hole, el.card);
      el.card.onclick = e => {
        const b = e.target.closest('[data-t]'); if (!b) return;
        if (b.dataset.t === 'next') at < steps.length - 1 ? (at++, show()) : endTour();
        if (b.dataset.t === 'back' && at > 0) { at--; show(); }
        if (b.dataset.t === 'skip') endTour();
      };
      el.key = e => {
        if (e.key === 'Escape') endTour();
        if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); at < steps.length - 1 ? (at++, show()) : endTour(); }
        if (e.key === 'ArrowLeft' && at > 0) { at--; show(); }
      };
      el.re = () => place();
      document.addEventListener('keydown', el.key, true);
      window.addEventListener('resize', el.re);
      show();
    }
    function show() {
      const [sel, t, p] = steps[at];
      const inNav = sel && sel.startsWith('nav:');
      const app = document.getElementById('app');
      if (mobile()) app.classList.toggle('open', !!inNav);
      const last = at === steps.length - 1;
      el.card.innerHTML = `<div class="tour-dots">${steps.map((_, i) => `<i class="${i === at ? 'on' : ''}"></i>`).join('')}</div>
        <h4 id="tourT">${esc(t)}</h4><p>${esc(p)}</p>
        <div class="tr">${at > 0 ? '<button class="btn sec sm" data-t="back">Back</button>' : '<button class="btn sec sm" data-t="skip">Skip tour</button>'}
        <span class="grow"></span><small>${at + 1} of ${steps.length}</small>
        <button class="btn sm" data-t="next">${last ? 'Done' : 'Next'}</button></div>`;
      const n = target(sel); if (n) n.scrollIntoView({ block: 'nearest' });
      place();
      if (mobile()) { setTimeout(place, 260); setTimeout(place, 500); } // the menu slides in on phones
      el.card.querySelector('[data-t="next"]').focus({ preventScroll: true });
    }
    function place() {
      if (!el.card) return;
      const n = target(steps[at][0]);
      const r = n && n.getBoundingClientRect();
      const vis = r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight;
      const cw = el.card.offsetWidth, ch = el.card.offsetHeight, m = 12;
      if (!vis) {
        el.hole.className = 'tour-hole none';
        el.card.style.left = Math.max(m, (innerWidth - cw) / 2) + 'px'; el.card.style.top = Math.max(m, (innerHeight - ch) / 2) + 'px';
        return;
      }
      const pad = 4;
      el.hole.className = 'tour-hole';
      Object.assign(el.hole.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      // card: right of target if room, else below, else above
      let x, y;
      if (r.right + m + cw < innerWidth) { x = r.right + m + pad; y = r.top + r.height / 2 - ch / 2; }
      else if (r.bottom + m + ch < innerHeight) { x = r.left + r.width / 2 - cw / 2; y = r.bottom + m + pad; }
      else { x = r.left + r.width / 2 - cw / 2; y = r.top - ch - m - pad; }
      el.card.style.left = Math.min(innerWidth - cw - m, Math.max(m, x)) + 'px';
      el.card.style.top = Math.min(innerHeight - ch - m, Math.max(m, y)) + 'px';
    }
    function endTour() {
      try { localStorage.setItem(seenKey(), '1'); } catch (e) { }
      document.removeEventListener('keydown', el.key, true); window.removeEventListener('resize', el.re);
      ['scrim', 'hole', 'card'].forEach(k => el[k] && el[k].remove()); el = {};
      document.getElementById('app').classList.remove('open');
      document.getElementById('helpBtn').focus({ preventScroll: true });
    }

    o.icons();
    // first visit for this login (or this browser in the demo): run the tour once
    let seen = false; try { seen = !!localStorage.getItem(seenKey()); } catch (e) { }
    if (!seen && o.page() !== 'portal') setTimeout(startTour, 700);

    return { openHelp, startTour, pages: PAGE, tours: TOURS };
  };
})();
