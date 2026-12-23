# Graph Report - sewar  (2026-11-02)

## Corpus Check
- 78 files · ~50,326 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 152 file(s) not represented in the graph (top: (none) 136, .sample 14, .jsonl 1)

## Summary
- 584 nodes · 845 edges · 59 communities (49 shown, 10 thin omitted)
- Extraction: 96% EXTRACTED · 4% INFERRED · 0% AMBIGUOUS · INFERRED: 36 edges (avg confidence: 0.94)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- useApp
- AuthContext.tsx
- frontend/package.json
- drawer.tsx
- compilerOptions
- go-live.md
- components.json
- AppShell.tsx
- carousel.tsx
- bildfast.md
- bildfast-epic.md
- bildfast-frontend.md
- Business Analysis
- bildfast-architect.md
- bildfast-story.md
- compilerOptions
- Architecture
- bildfast-review.md
- agents/performance.md
- ui-tester.md
- api.ts
- bildfast-debug.md
- tester.md
- CLAUDE.md — Sewar (sewar)
- bildfast-business.md
- ui-fixer.md
- bildfast-backend.md
- package.json
- API Spec — Contract
- Data Models — Contract
- Test Scenarios
- Performance Review
- useMediaQuery.ts
- README.md
- sewar
- Communities (39 total, 8 thin omitted)
- dependencies
- 10 · Build screens
- Sewar — Build Prompt v1.1 (authoritative source spec)
- 13 · Mock data (today = 2026-11-02; totals add up; same figure everywhere)
- 2 · Design system
- input-otp.tsx
- 9 · Build — how the builder fits
- resizable.tsx
- vite.config.ts
- 1 · What Sewar is
- 7 · New Sewar pages and behaviours
- Plan: Business analysis (Business phase)
- 11 · Configuration — the single sources
- 4 · Sewar shell and navigation
- 8 · Apps Marketplace and AI Agents
- scripts
- 0 · Read first: how to reuse other projects
- 5 · Subscription — copied from Client SaaS
- pipeline.md

## God Nodes (most connected - your core abstractions)
1. `useApp()` - 42 edges
2. `Communities (39 total, 8 thin omitted)` - 32 edges
3. `@solvfast/ui` - 28 edges
4. `useAuth()` - 22 edges
5. `Sewar — Build Prompt v1.1 (authoritative source spec)` - 20 edges
6. `BildFast Frontend Rules & UI System — how to build this app's frontend` - 19 edges
7. `PageHeader()` - 17 edges
8. `compilerOptions` - 17 edges
9. `react-router-dom` - 16 edges
10. `react` - 15 edges

## Surprising Connections (you probably didn't know these)
- `3. Build to `.bildfast/ui-system.md`` --references--> `useAuth()`  [INFERRED]
  .claude/agents/bildfast-frontend.md → frontend/src/contexts/AuthContext.tsx
- `Surprising Connections (you probably didn't know these)` --references--> `AppShell()`  [INFERRED]
  .bildfast/GRAPH_REPORT.md → frontend/src/components/layouts/AppShell.tsx
- `18. Navigation (desktop + mobile)` --references--> `AppShell()`  [INFERRED]
  .bildfast/ui-system.md → frontend/src/components/layouts/AppShell.tsx
- `2. Folder structure (under `src/`)` --references--> `AppShell()`  [INFERRED]
  .bildfast/ui-system.md → frontend/src/components/layouts/AppShell.tsx
- `START HERE — this app already ships the BildFast starter on the design system (do NOT rebuild it)` --references--> `AppShell()`  [INFERRED]
  .claude/agents/bildfast-frontend.md → frontend/src/components/layouts/AppShell.tsx

## Import Cycles
- None detected.

## Communities (59 total, 10 thin omitted)

### Community 0 - "useApp"
Cohesion: 0.10
Nodes (42): God Nodes (most connected - your core abstractions), Suggested Questions, 12. Auth / RBAC, 2. Folder structure (under `src/`), Make it a WORKING app — adopt the shell, never leave loose routes, LanguageToggle(), AuthLayout(), PageHeader() (+34 more)

### Community 1 - "AuthContext.tsx"
Cohesion: 0.13
Nodes (19): App shell & routing (the app must be a NAVIGABLE, guarded WHOLE — not loose routes), Changelog, Coding standards, Folder conventions, Naming, Project, Stack, Test credentials (Frappe rejects weak passwords — HTTP 417) (+11 more)

### Community 2 - "frontend/package.json"
Cohesion: 0.14
Nodes (18): devDependencies, autoprefixer@^10.4.20, postcss@^8.4.47, tailwindcss@^3.4.13, @types/node@^22.7.5, @types/react@^18.3.11, @types/react-dom@^18.3.0, typescript@^5.6.2 (+10 more)

### Community 3 - "drawer.tsx"
Cohesion: 0.22
Nodes (6): vaul@^1.1.2, DrawerContent, DrawerDescription, DrawerOverlay, DrawerTitle, vaul

### Community 4 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, baseUrl, isolatedModules, jsx, lib, module, moduleResolution (+11 more)

### Community 5 - "go-live.md"
Cohesion: 0.11
Nodes (18): A. Business & functional completeness (cross-check against `business.md`), B. Security, C. Data integrity (backend / doctypes), D. Pending / unfinished work, E. Tests (from step 2), F. Performance & reliability, Frappe backend — golden rules (this app's backend is Frappe), G. Deployment readiness (+10 more)

### Community 6 - "components.json"
Cohesion: 0.11
Nodes (18): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+10 more)

### Community 7 - "AppShell.tsx"
Cohesion: 0.07
Nodes (28): 0. MATCH the app's existing stack first, 0b. Before building screens — confirm with the user (clickable questions), 10. State, 11. Data / API — Frappe (NOT Supabase), 13. Routing, 14. Page composition & 15. Forms & 16. TypeScript & 17. Utilities, 18. Navigation (desktop + mobile), 19. Visual identity — the SOLV FAST design system (fixed; don't re-theme) (+20 more)

### Community 8 - "carousel.tsx"
Cohesion: 0.16
Nodes (15): embla-carousel-react@^8.6.0, Carousel, CarouselApi, CarouselContent, CarouselContext, CarouselContextProps, CarouselItem, CarouselNext (+7 more)

### Community 9 - "bildfast.md"
Cohesion: 0.15
Nodes (12): Build flow — read `.bildfast/mode` FIRST (every turn), Business analysis (`.bildfast/business.md`) + test scenarios (`.bildfast/tests.md`) — the USER owns these, Frappe backend — golden rules (this app's backend is Frappe), Hard rules, How you work (within the current phase), Plans — one file per task (`.bildfast/plans/`), Project docs you must maintain (these power the Business + Plans tabs), React frontend — golden rules (this app's UI is React + Vite) (+4 more)

### Community 10 - "bildfast-epic.md"
Cohesion: 0.11
Nodes (17): 0. Clarify the brief BEFORE drafting (never build stories on a vague ask), 1. Draft the epic, 2. Generate the stories, 2a. Every story is a VERTICAL SLICE — a whole, user-visible feature (THIS IS THE #1 RULE), 2b. Keep vertical slices parallel-safe — split by DOMAIN, not by layer, 3. Contract-aware — never invent, propose, 4. Split only when a slice is genuinely too big — and split into SMALLER VERTICAL SLICES, Frappe backend — golden rules (this app's backend is Frappe) (+9 more)

### Community 11 - "bildfast-frontend.md"
Cohesion: 0.09
Nodes (20): Community Hubs (Navigation), Corpus Check, Graph Report - sewar  (2026-11-02), Import Cycles, Knowledge Gaps, Summary, Surprising Connections (you probably didn't know these), 1. Core stack (+12 more)

### Community 12 - "Business Analysis"
Cohesion: 0.18
Nodes (10): Business Analysis — Sewar · سِوار, Business rules, Changelog, Core modules / features, Data model, Integrations, Key user journeys, Out of scope (+2 more)

### Community 13 - "bildfast-architect.md"
Cohesion: 0.20
Nodes (9): architecture.md is USER-OWNED — ask before saving, Frappe backend — golden rules (this app's backend is Frappe), Gate, Hard rules, How you work, React frontend — golden rules (this app's UI is React + Vite), Specialist lenses (consult via Task when it pays off), SuperClaude skills you can use (reach for them when they fit) (+1 more)

### Community 14 - "bildfast-story.md"
Cohesion: 0.20
Nodes (9): DOC-LOCK — every code change updates the story doc (this is enforced at approval), Frappe backend — golden rules (this app's backend is Frappe), Hard rules, How you work, LOCK — never edit an approved story, React frontend — golden rules (this app's UI is React + Vite), SuperClaude skills you can use (reach for them when they fit), Write the minimum — climb the ladder before you write code (+1 more)

### Community 15 - "compilerOptions"
Cohesion: 0.22
Nodes (8): compilerOptions, allowSyntheticDefaultImports, composite, module, moduleResolution, skipLibCheck, strict, include

### Community 16 - "Architecture"
Cohesion: 0.25
Nodes (7): API contract, Architecture, Data model, Hypothesis, Key decisions, Screen / route map, Success criteria

### Community 17 - "bildfast-review.md"
Cohesion: 0.25
Nodes (7): Frappe backend — golden rules (this app's backend is Frappe), How to report, React frontend — golden rules (this app's UI is React + Vite), Rules, SuperClaude skills you can use (reach for them when they fit), What you review (security + quality + maintainability), Write the minimum — climb the ladder before you write code

### Community 18 - "agents/performance.md"
Cohesion: 0.25
Nodes (7): Frappe backend — golden rules (this app's backend is Frappe), Optimize like a performance engineer, React frontend — golden rules (this app's UI is React + Vite), Record + finish, SuperClaude skills you can use (reach for them when they fit), What to check + fix, Write the minimum — climb the ladder before you write code

### Community 19 - "ui-tester.md"
Cohesion: 0.25
Nodes (7): 1. Read the sources first (use the app's REAL routes/roles/emails — never invent), 2. Write `.bildfast/uitest/plan.json` — EXACTLY this schema (strict JSON: no comments, no trailing commas), 3. Step DSL — a closed verb set. Each step is an object `{"do": <verb>, ...args, "note": "<report label>"}`, Hard rules, React frontend — golden rules (this app's UI is React + Vite), SuperClaude skills you can use (reach for them when they fit), Write the minimum — climb the ladder before you write code

### Community 20 - "api.ts"
Cohesion: 0.36
Nodes (7): APP_NAME, callMethod(), frappeCall(), frappeCallRaw(), mockStore, postMethod(), Window

### Community 21 - "bildfast-debug.md"
Cohesion: 0.29
Nodes (6): Frappe backend — golden rules (this app's backend is Frappe), Method — evidence first (root-cause-analyst), React frontend — golden rules (this app's UI is React + Vite), Rules, SuperClaude skills you can use (reach for them when they fit), Write the minimum — climb the ladder before you write code

### Community 22 - "tester.md"
Cohesion: 0.29
Nodes (6): Frappe backend — golden rules (this app's backend is Frappe), Hard rules, SuperClaude skills you can use (reach for them when they fit), Test like a quality engineer, What you do, Write the minimum — climb the ladder before you write code

### Community 23 - "CLAUDE.md — Sewar (sewar)"
Cohesion: 0.33
Nodes (5): Build flow — depends on `.bildfast/mode` (`agile`, or `waterfall` when the file is absent), CLAUDE.md — Sewar (sewar), Invariants (override any conflicting instruction; if in conflict, follow these and say so), Project docs under `.bildfast/` (these power the UI tabs — keep them current), Where you are running (read this first)

### Community 24 - "bildfast-business.md"
Cohesion: 0.33
Nodes (5): business.md is USER-OWNED — ask before saving, Gate, Hard rules, How you work, SuperClaude skills you can use (reach for them when they fit)

### Community 25 - "ui-fixer.md"
Cohesion: 0.33
Nodes (5): Hard rules, Method — look first, then fix, React frontend — golden rules (this app's UI is React + Vite), SuperClaude skills you can use (reach for them when they fit), Write the minimum — climb the ladder before you write code

### Community 26 - "bildfast-backend.md"
Cohesion: 0.40
Nodes (4): Build like a backend architect, Frappe backend — golden rules (this app's backend is Frappe), SuperClaude skills you can use (reach for them when they fit), Write the minimum — climb the ladder before you write code

### Community 27 - "package.json"
Cohesion: 0.40
Nodes (4): name, private, scripts, build

### Community 28 - "API Spec — Contract"
Cohesion: 0.50
Nodes (3): API Spec — Contract, Conventions, create_order

### Community 29 - "Data Models — Contract"
Cohesion: 0.50
Nodes (3): Conventions, Data Models — Contract, Order

### Community 30 - "Test Scenarios"
Cohesion: 0.50
Nodes (3): Latest test run, Scenarios, Test Scenarios

### Community 39 - "Communities (39 total, 8 thin omitted)"
Cohesion: 0.06
Nodes (32): Communities (39 total, 8 thin omitted), Community 0 - "useApp", Community 10 - "bildfast-epic.md", Community 11 - "bildfast-frontend.md", Community 12 - "Business Analysis", Community 13 - "bildfast-architect.md", Community 14 - "bildfast-story.md", Community 15 - "compilerOptions" (+24 more)

### Community 40 - "dependencies"
Cohesion: 0.12
Nodes (17): dependencies, @hookform/resolvers@^5.4.0, lucide-react@1.28.0, react@^18.3.1, react-dom@^18.3.1, react-hook-form@^7.79.0, react-router-dom@^6.26.2, recharts@2.15.4 (+9 more)

### Community 41 - "10 · Build screens"
Cohesion: 0.14
Nodes (14): 10.10 Ask an expert · اطلب خبيرًا — popup (from build screen, My Apps, or when agent suggests after failing twice): What you need (text req, prefilled by agent when suggested); App and version (automatic from screen); Priority Normal·Urgent (optional); Estimated hours (shown by platform with cost at expert rate, client approves before sending). **Send request** creates an expert request + shows "Mariam from the Sewar team has your request.", 10.11 Implementation · التنفيذ (full screen, ‹ My Apps): tabs **Implementation · Agents · Legacy data · Integrations**. Implementation: the plan (apps in order CRM → Ticket Management → Service Management → Omnichannel Management, each with what will be asked); chat with agent (same component as build screen); **Implementation BRD card** summary in business language + Approve/Request changes (nothing built before Approve); **Built so far** Sayr definitions created (org structure, roles, lifecycles, SLA policies, assignment profiles, channels) each New/Changed; People: Add users or upload list, note "Real users are created on your system, not in the sandbox." Agents: Senaiy agents by level — Level 1 included and on; Level 3 show **Waiting for AI engineer review** when switched on. Legacy data: sources with record counts + level (Simple·Medium·Complex), field mapping, **Run a test transfer**, sign-off. Integrations: systems to connect each with level Simple→Very complex; Complex & Very complex show "Our team joins this one" and open an expert request (mock). Implementation work goes through the same Publish; the first publish is always reviewed., 10.12 Project Documents · وثائق المشروع — read-only grouped by app: User stories (with acceptance criteria), What was built (per request), Best practices used, Implementation BRD; each opens in a reading page., 10.13 App settings · إعدادات التطبيق (full page, ‹ Back): tabs General·Identity·Access·Languages·Domain·Mobile·Integrations; simple forms with mock values; Mobile only for apps with Mobile platform., 10.1 My Apps · تطبيقاتي, 10.2 Add app wizard · إضافة تطبيق (full screen, ‹ My Apps, two steps + step indicator), 10.3 Build screen · شاشة البناء (full screen; three columns under one top bar + thin sandbox bar at bottom; Arabic mirrors: chat right, panels left), 10.4 Changes & improvements · تعديلات وتحسينات — page listing client's **published** apps as compact rows (logo, name, version, last published); choosing one opens its build screen with message box focused, placeholder "What would you like to change?". (+6 more)

### Community 42 - "Sewar — Build Prompt v1.1 (authoritative source spec)"
Cohesion: 0.20
Nodes (9): 12 · Arabic labels — see brief table (Sewar سِوار, Overview نظرة عامة, My Site موقعي, Your system نظامك, Open my system افتح نظامي, Your system login دخول نظامك, Sign in now ادخل الآن, Set a password عيّن كلمة مرور, Addresses العناوين, Server & Backups الخادم والنسخ الاحتياطية, Back up now انسخ احتياطيًا الآن, Include files مع الملفات, Coins كوينات/كوين, Top up coins اشحن كوينات, What you pay for ما تدفع مقابله, Implementation fees رسوم التنفيذ, Installation fees رسوم التثبيت, Implementer access وصول فريق التنفيذ, Grant/Revoke access امنح/ألغِ الوصول, Build البناء, My Apps تطبيقاتي, Build a new app ابنِ تطبيقًا جديدًا, Add app إضافة تطبيق, Changes & improvements تعديلات وتحسينات, Implementation التنفيذ, New business app تطبيق أعمال جديد, Rebuild an existing app إعادة بناء تطبيق قائم, Customer portal بوابة عملاء, Mobile app تطبيق جوّال, Website & content موقع وإدارة محتوى, Published/In review/Draft منشور/قيد المراجعة/مسودة, Publish نشر, Ask an expert اطلب خبيرًا, Test اختبار, Versions الإصدارات, Pages/Data/Settings الصفحات/البيانات/الإعدادات, Approve/Reject اعتماد/رفض, View as اعرض بدور, Desktop/Tablet/Mobile حاسوب/لوحي/جوّال, Goes live now ينزل الآن, Goes live within one business day ينزل خلال يوم عمل, Ask the agent to fix it اطلب من الوكيل إصلاحه, Start customizing ابدأ التخصيص, sandbox line أنت في البيئة التجريبية — لا يتغيّر شيء عند مستخدميك قبل النشر, Apps Marketplace سوق التطبيقات, AI Agents وكلاء الذكاء الاصطناعي, Your agent team فريق وكلائك, Hire agent/Hire an agent وظّف وكيلًا, Hire this agent وظّف هذا الوكيل, Reports to يرفع تقاريره إلى, Change plan/Release agent غيّر الخطة/أنهِ عمل الوكيل, Review Requests طلبات المراجعة, Expert Requests طلبات الخبير, Project Documents وثائق المشروع)., 14 · Not in this version, 15 · Do not, 16 · Acceptance criteria — see brief (design glows+glass both modes; accent violet light / orange dark, no gradient buttons; tables like ref-09; Arabic default + mirrored. Sign in now / Open my system open /system/ new tab on Rihlat launcher with Rihlat logo + address chip, no Sewar sidebar; launcher Subscription tile → Overview, Sewar folder → My Apps, every app dropdown has Start customizing. Nothing lost from ref-01..08; Server & Backups holds Server + Backup Status; Custom Domain input on My Site Addresses; Overview still summarises all three; Back up now adds a backup and lowers the count. Money agrees: implementation fees 3,000/1,800/1,200 on Plan+Billing+Invoices; What you pay for sums to 3,925 = Invoices Monthly Amount; scenario 10 updates Coins+Invoices+outstanding together; scenario 12 updates team+catalogue+What you pay for together. Implementer access needs Until + Grant access then shows person/date/Revoke/log; each Execution item shows its own lifecycle phases. View all add-ons/packages open Marketplace filtered; AI Agents opens on Your agent team with three agents; Hire an agent shows only subscribed-app agents; Hire button disabled until plan+Reports-to. My Apps shows the eight apps; scenarios 1–8 behave; coins 1,860→1,550 in scenario 2 and Coins shows it; liability ack on first publish of the session only; sandbox bar on every build screen; changing a lifecycle stage name changes it on every screen.), 17 · Build report — list: what was copied from each project and how (all rebuilt from this brief; no other projects accessible); every app/logo/screen that could not be copied/resolved (all ref-*.png and logos_sewar*.png are absent on disk); anything from the screenshots not placed; anything in this prompt not followed., 18 · Screens to screenshot — Overview (light+dark); My Site + the new /system tab; Server & Backups after Back up now; Plan; Coins after top-up; Billing Settings What you pay for; Invoices after top-up; Execution implementer access on; Apps Marketplace; AI Agents (team, hire catalogue, hire page, agent page); My Apps (light+dark); Add app step 1+2; Build screen scenario 2 mid-build EN+AR; Publish (goes live now, within one business day, blocked); Your system app dropdown with Start customizing., 3 · Rules that apply everywhere, 6 · My Site · موقعي (built from ref-00) (+1 more)

### Community 43 - "13 · Mock data (today = 2026-11-02; totals add up; same figure everywhere)"
Cohesion: 0.25
Nodes (8): 13.1 Tenant, 13.2 Money (SAR), 13.3 Delivery and sessions, 13.4 My Apps, 13.5 Scripted scenarios, 13.6 Agents, 13.7 Apps Marketplace, 13 · Mock data (today = 2026-11-02; totals add up; same figure everywhere)

### Community 44 - "2 · Design system"
Cohesion: 0.25
Nodes (8): 2.1 Page background, 2.2 Glass tiers (each surface uses exactly one), 2.3 Components, 2.4 Accent, 2.5 Contrast, 2.6 Type, language, layout, 2.7 Logos, 2 · Design system

### Community 45 - "input-otp.tsx"
Cohesion: 0.29
Nodes (6): input-otp@^1.4.2, InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot, input-otp

### Community 46 - "9 · Build — how the builder fits"
Cohesion: 0.33
Nodes (6): 9.1 One builder, seven ways in, 9.2 Every request cycle, 9.3 Seven phases, 9.4 Your system (client side) copied from Client SaaS: launcher (greeting band, glass My Work card, package folders, standalone app tiles in order), My Work, apps with shells + app-switcher dropdowns. If copying every app isn't possible, copy launcher + My Work and give each app tile a page in the standard app shell (logo+name header, module list sidebar, empty state), naming each in build report. Client side: routes under `/system/...` open in new tab; header shows Rihlat's own logo + small chip rihlat.solvfast.com; no Sewar sidebar/coins/builder controls., 9.5 Links back to Sewar: Subscription tile → Sewar Overview; Sewar App Builder folder (renamed **Sewar**) → Sewar My Apps; every app's app-switcher dropdown new item **Start customizing · ابدأ التخصيص** (Sewar icon) → build screen for that app in sandbox; Hire agent in Senaiy Agentic System → Sewar AI Agents → Hire an agent. Start customizing appears only for users allowed to customize; signed-in user is owner so always appears., 9 · Build — how the builder fits

### Community 48 - "vite.config.ts"
Cohesion: 0.33
Nodes (4): vite@^5.4.8, @vitejs/plugin-react@^4.3.1, vite, @vitejs/plugin-react

### Community 49 - "1 · What Sewar is"
Cohesion: 0.40
Nodes (5): 1.1 Two places, 1.2 Where every function lives (connections), 1.3 What Sewar is not, 1.4 Names and units, 1 · What Sewar is

### Community 50 - "7 · New Sewar pages and behaviours"
Cohesion: 0.40
Nodes (5): 7.1 Server & Backups · الخادم والنسخ الاحتياطية, 7.2 Coins · الكوينات, 7.3 What you pay for · ما تدفع مقابله (first card on Billing Settings), 7.4 Implementer access · وصول المنفّذ (on Execution), 7 · New Sewar pages and behaviours

### Community 51 - "Plan: Business analysis (Business phase)"
Cohesion: 0.40
Nodes (4): Execution Note, Overview, Plan, Plan: Business analysis (Business phase)

### Community 52 - "11 · Configuration — the single sources"
Cohesion: 0.50
Nodes (4): 11.1 Cases and coins, 11.2 Lifecycles, 11.3 Risk rules, 11 · Configuration — the single sources

### Community 53 - "4 · Sewar shell and navigation"
Cohesion: 0.50
Nodes (4): 4.1 Shell, 4.2 Sidebar, 4.3 Full-screen surfaces (whole window, no Sewar sidebar, return with ‹ My Apps): the build screen (§10.3), the Implementation screen (§10.11), the Add app wizard (§10.2)., 4 · Sewar shell and navigation

### Community 54 - "8 · Apps Marketplace and AI Agents"
Cohesion: 0.50
Nodes (4): 8.1 Apps Marketplace · سوق التطبيقات, 8.2 Agents hired in Sewar (purchases) then work on the client's system (logs/active work/human-in-loop in Senaiy Agentic System app)., 8.3 AI Agents · وكلاء الذكاء الاصطناعي, 8 · Apps Marketplace and AI Agents

### Community 55 - "scripts"
Cohesion: 0.50
Nodes (4): scripts, build, copy-html-entry, dev

### Community 56 - "0 · Read first: how to reuse other projects"
Cohesion: 0.67
Nodes (3): 0.1 What is reused, 0.3 Rules for copying, 0 · Read first: how to reuse other projects

### Community 57 - "5 · Subscription — copied from Client SaaS"
Cohesion: 0.67
Nodes (3): 5.1 Copy Overview, Plan, Billing Settings, Invoices, Execution with every card/field/button. Restyle §2. Replace mock data with §13. Change only what 5.2 lists., 5.2 Changes, 5 · Subscription — copied from Client SaaS

## Knowledge Gaps
- **1 isolated node(s):** `sewar`
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 368 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Graph Report - sewar  (2026-11-02)` connect `bildfast-frontend.md` to `useApp`, `Communities (39 total, 8 thin omitted)`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Are the 2 inferred relationships involving `useApp()` (e.g. with `God Nodes (most connected - your core abstractions)` and `Suggested Questions`) actually correct?**
  _`useApp()` has 2 INFERRED edges - model-reasoned connections that need verification._
- **What connects `sewar` to the rest of the system?**
  _1 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `useApp` be split into smaller, more focused modules?**
  _Cohesion score 0.10416666666666667 - nodes in this community are weakly interconnected._
- **Why does `Communities (39 total, 8 thin omitted)` connect `Communities (39 total, 8 thin omitted)` to `bildfast-frontend.md`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `useAuth()` (e.g. with `God Nodes (most connected - your core abstractions)` and `Suggested Questions`) actually correct?**
  _`useAuth()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Should `AuthContext.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12987012987012986 - nodes in this community are weakly interconnected._