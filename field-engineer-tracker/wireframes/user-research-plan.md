# NCONS Crew — user research plan

Version 0.1 · December 2026 · companion to `wireframes/index.html` (UX wireframes v0.1)

## 1. Why we are doing this

The wireframes encode our assumptions about how engineers, dispatchers and PMs work. Before we build phases 3–4 (sites, dispatch, job gates, evidence, work report), we test those assumptions with the people who will use the app every day. Building the wrong gate costs weeks; testing it costs a phone call.

## 2. Research questions

| # | Question | Screens it validates |
|---|---|---|
| RQ1 | What actually causes late arrivals, missing PPE/tools and poor site behaviour today, and which of those can an app prevent? | M-01 to M-04, D-08 |
| RQ2 | Will engineers complete photo evidence and checklists on site without slowing the job? Where do they skip steps? | M-03, M-04, M-05 |
| RQ3 | Can engineers raise a "Get support" escalation in under 30 seconds, and do dispatchers respond within 5 minutes? | M-05, D-09 |
| RQ4 | Does the 16-item desk menu match how the operations team thinks about their work? | All D screens (card sort) |
| RQ5 | Can a dispatcher assign the right engineer from the suggested list without opening other screens? | D-07 |
| RQ6 | What would make engineers trust (not resent) location, photo and rating tracking? | M-04, M-07 |
| RQ7 | What do clients' service managers need from a portal and monthly report? | C-01 |
| RQ8 | Is the work report template complete for each job type, and how long does it take to fill in? | M-06, D-12 |

## 3. Participants

| Group | How many | Mix | Recruit from |
|---|---|---|---|
| Field engineers | 8 | 3 permanent, 3 contractor, 1 agency, 1 ad-hoc · at least 3 clusters · 2 who write in German first | Current network (Engineers list) |
| Service desk / dispatchers | 4 | Day and out-of-hours shifts | Service desk team |
| Project managers | 3 | Different clients or programmes | Delivery team |
| Recruiter / onboarding | 2 | — | Talent team |
| Client service managers | 3 | Different clients | Account managers (with client approval) |
| Site contacts (SPOC) | 3 | Sites with strict access rules | Via client managers |

Total: 23 people. Incentive: €40 voucher for engineers and site contacts per session (paid time for permanent staff).

## 4. Methods and timeline (5 weeks)

| Week | Method | Who | Output |
|---|---|---|---|
| 1 | **Field ride-alongs** (contextual inquiry): shadow 4 jobs end to end, from the evening before to close-out | 4 engineers | Journey map of a real job, with pain points timed |
| 1–2 | **Interviews** (45 min, remote) | 4 engineers, 4 dispatchers, 3 PMs, 3 client managers | Needs, workarounds, quotes |
| 2 | **Card sort** (open, online, 20 min) of 40 desk tasks into menus | 15–20 desk staff | Validated or revised menu structure (RQ4) |
| 3 | **Usability tests** of the wireframe (clickable, 45 min) with think-aloud | 6 engineers, 4 dispatchers, 2 PMs | Task success, time, errors, SUS score |
| 3 | **Survey** of the whole engineer network (10 min) | All engineers (target 60+ responses) | Phone type, data plan, languages, attitudes to tracking, top pain points |
| 4 | **Synthesis**: affinity map, impact/effort matrix | Research team | Findings report and wireframe v0.2 changes |
| 5 | **Playback** to stakeholders and sign-off of v0.2 | PM, ops lead, Kiruban | Go / no-go for build phases |

A later **diary study** (2 weeks, 10 engineers) runs during the phase 4 pilot to catch problems that appear only over many jobs (offline use, battery, gloves, rain).

## 5. Interview guides

### 5a. Field engineer (45 min)

1. **Warm-up (5 min)** — role, years in field work, typical week, which clients and regions.
2. **Context (10 min)** — "Walk me through your last job, from when you first heard about it." Probe: how did you get the job details? What did you check before leaving? What did you carry?
3. **Deep dive (20 min)**
   - Tell me about a job that went wrong. What happened first? What would have prevented it?
   - When you get stuck on site, who do you contact and how? How long until someone helps?
   - What do you do with photos and notes today? Where do they go?
   - Have you ever arrived without a tool, part or PPE item? Why?
   - Site rules: how do you learn them today? Any you found out too late?
   - How do you feel about being rated? About location being recorded during jobs?
4. **Reaction (10 min)** — show M-01 (Today), M-04 (check-in) and M-05 (Get support). "What would you do first? What would annoy you? What's missing?"
5. **Wrap-up (5 min)** — "If you could change one thing about how jobs work today, what would it be?"

### 5b. Dispatcher / service desk (45 min)

1. **Warm-up** — shift pattern, tools used (Freshservice, phone, WhatsApp?), volume per shift.
2. **Context** — "Show me how you handled the last P1." Probe: how did you choose the engineer? How did you know they were on the way?
3. **Deep dive**
   - What tells you a job is going wrong before the client tells you?
   - How do you run the pre-visit briefing call today? What do you cover? What gets missed?
   - How do you track spares that left the warehouse?
   - What do you check before closing a ticket?
4. **Reaction** — D-01 (Action centre), D-07 (Dispatch), D-09 (Escalations).
5. **Wrap-up** — what would save you the most time per shift?

### 5c. Project manager (45 min)

Focus: coverage gaps, quality incidents, client reporting, compliance expiries, cost and margin. Reaction screens: D-01, D-13, D-14, D-15.

### 5d. Client service manager (30 min)

Focus: what they report upward, what they ask NCONS for today, SLA disputes, evidence they need after an incident. Reaction screen: C-01. Ask what they would never want to see (e.g. engineer personal data).

### 5e. Site contact / SPOC (20 min, can be on site)

Focus: what makes a good visit, escort and access pain points, attitude to photos in their building, signing on an engineer's phone. Reaction: M-04 consent card and M-06 sign-off.

## 6. Usability test tasks (wireframe)

Success = completed without help. Time targets in brackets.

**Engineers**
1. You have a P1 offer. Find out what you need to collect before going, then accept it. (60 s)
2. You are outside the site. Check in. (90 s)
3. Security won't let you in without an escort. Get help. (30 s)
4. Finish the job and hand over to the site contact. (3 min)
5. Find which of your documents expires next. (30 s)

**Dispatchers**
1. A P1 has arrived. Assign the best available engineer. (60 s)
2. One engineer hasn't left yet for a P1. Take action. (45 s)
3. An escalation is waiting. Acknowledge it and pause the SLA because the client caused the delay. (60 s)
4. Approve today's work report, or send it back if something is missing. (2 min)

**PMs**
1. Which cluster most needs another engineer? (30 s)
2. Which engineer is closest to losing Gold tier and why? (60 s)
3. Prepare the evidence for an auditor for last month's jobs at one site. (90 s)

**Measures per task:** success / partial / fail, time on task, errors, confidence (1–5). **Per session:** System Usability Scale (target ≥ 85) and "What one thing would you change?"

## 7. Survey (engineer network, 10 minutes)

- Phone: iOS / Android, age, storage free, data plan limits
- Languages: first language, comfortable reading English / German
- Connectivity: how often do you lose signal on site (comms rooms, basements)?
- Top 3 frustrations with how jobs work today (pick from list + other)
- Attitude scales (1–5): location tracked during jobs only; photos of yourself in PPE; client rating after each job; mandatory briefing calls
- Preferred contact for job offers: app notification, WhatsApp, SMS, call
- Willingness to join the pilot

## 8. Synthesis approach

1. **Affinity mapping** of all observations into themes (e.g. "information arrives too late", "no one owns access booking").
2. **Journey map** of a job: evening before → warehouse → travel → arrival → work → close-out → payment, with pain intensity per step.
3. **Jobs to be done** per role, e.g. engineer: "When I'm about to leave for a job, I want to know everything I need so I never arrive unprepared."
4. **Impact / effort matrix** for every proposed change to the wireframes.
5. Every finding links to a screen ID (D-07, M-04 …) so changes land directly in wireframe v0.2.

## 9. Deliverables

- This research plan
- Discussion guides (section 5) and test script (section 6)
- Findings report: themes, insights, quotes, severity-rated usability issues
- Wireframe v0.2 with changes marked against findings
- Highlight reel: 10–15 anonymised quotes and clips (with consent)

## 10. Ethics, consent and data

- Written consent for every session; recordings only with permission, deleted after 6 months.
- Ride-alongs need client and site approval first; no photos of client staff, screens or documents.
- Participation is voluntary and never affects ratings, tiers or work allocation — say this at the start of each session.
- Data stored in NCONS systems only; quotes anonymised in reports.
- Permanent staff in Germany: inform the works council if one exists, since tracking features are being researched.

## 11. Success criteria for moving to build

- SUS ≥ 80 on the wireframe (target 85 in the built app)
- Each engineer task ≥ 80% success; "Get support" under 30 s for 5 of 6 engineers
- Card sort agreement ≥ 70% on the top-level menu
- No unresolved "critical" usability issue on dispatch, check-in or escalation
- Majority of surveyed engineers neutral-or-positive on job-only location tracking
