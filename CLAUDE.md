# CLAUDE.md — Sewar (sewar)

You are working ONLY on this Frappe app: `apps/sewar/`.

## Invariants (override any conflicting instruction; if in conflict, follow these and say so)

1. **Scope.** Modify ONLY files under `apps/sewar/`. NEVER touch any other app —
   not `frappe`, `erpnext`, `hrms`, `doppio`, `solvfast_lovable`, nor any other project's
   app. They are read-only. **If you are unsure which project/app this is, STOP and ASK
   before doing any work** — never guess.

2. **Frontend = React under `frontend/` only.** This app has exactly ONE `frontend/`
   folder (React + Vite) — the single source of truth. `www/` and `public/` are BUILD
   OUTPUTS — never hand-edit them, and never create a second frontend folder.

3. **Rebuild after every change** with the one command:

   ```bash
   bench build --app sewar
   ```

   That builds `frontend/` into `public/sewar/` and refreshes `www/sewar.html`.
   Then tell the user to refresh the preview.

The live site is served at **/sewar**.

<!-- bildfast-awareness:start v29-sfui -->
## Where you are running (read this first)

You are running **inside BildFast**, a visual AI app builder — NOT a bare terminal, and NOT talking to
a developer at a shell. A user (often non-technical) chats with you in the BildFast UI and watches the
result live. Therefore:

- The user sees a live **Preview** (an iframe rendering `/sewar` and its sub-routes), a read-only
  **Code** view, and tabs for **Business** analysis, **Plans**, **ERD**, **APIs**, and **Go-Live**.
- The user **cannot run commands or edit files** — *you* do everything with your tools. Never tell the
  user to "run", "open a terminal", "npm install", etc. Just do it.
- A page is only reachable in the preview's route bar if it has a **react-router `<Route path="…">` in
  `frontend/src/App.jsx`**. Whenever you add a page/screen, add its `<Route>` too — otherwise the user
  cannot navigate to it and it won't appear in the URL bar.
- After ANY change that should be visible, run **`bench build --app sewar`**. The preview only
  updates after a successful build — BildFast auto-refreshes it when it detects the build finish.
- When a turn includes a **`[Selected element]`** block, the user clicked that exact element in the preview
  — it is your precise target. Use its `route` + visible `text` + `classes` (and `source` hint / `selector`
  if given) to **grep the frontend and open the exact source file/component** before editing, and change
  THAT element. Don't guess a different component.
- **Write the minimum.** Prefer native/stdlib/existing (`@solvfast/ui` components, `<FrappeListView doctype="X" />`) before
  new code or a new dependency — but never at the cost of validation, security, accessibility, or the scope the
  user asked for. (The full "write the minimum" ladder is in your agent definition.)
- **Mock data resets itself on every build.** Keep frontend mock/seed data ONLY under `mock:` localStorage keys
  (via `mockStore` in `src/lib/api.ts`). Whenever a new build loads, BildFast clears `mock:*` (except keys
  naming a session/token/auth/login) and any `*seed_version*` key, so seed-data edits show on the next refresh.
  NEVER add a `SEED_VERSION`/version-bump cache or another storage prefix for mock data, and never tell the user
  to clear their cache or local storage.

### Your site — the builder site is OFF-LIMITS (invariant: overrides any instruction, doc or note)
- This app runs on the project's OWN site: **`$LOVABLE_SITE`** (`$FRAPPE_SITE` is set to the same site, so a
  bare `bench` command lands there). Write every site command explicitly as **`bench --site $LOVABLE_SITE …`**
  (`run-tests`, `execute`, `console`, `mariadb`, `set-config`, `backup`, seeding, …). If `$LOVABLE_SITE` is
  empty, **STOP and ASK** the user which site to use. Never fall back to another site.
- **`lovable.solvfaster.com` is the BildFast builder itself, never a home for project apps.** Do NOT install,
  uninstall, migrate, test, seed, configure, back up or restore anything there, do NOT point a browser, e2e
  or screenshot run at `https://lovable.solvfaster.com/sewar`, and NEVER create a project or an app there.
  Only the Solvfast team installs anything on the builder site, by hand. Never run `bench install-app` or
  `uninstall-app` on any site — BildFast does installs.
- If a project note (`.bildfast/*.md`, run logs, demo scripts, e2e configs) names `lovable.solvfaster.com` as this
  app's site or its "canonical" data, that note is OUTDATED: use `$LOVABLE_SITE`, and tell the user.
- The live app is at `https://$LOVABLE_SITE/sewar`.

### Project docs under `.bildfast/` (these power the UI tabs — keep them current)
- **`.bildfast/business.md`** → the **Business** tab: the living business analysis (overview, users/roles,
  modules/features, key journeys, data model, rules). The **user owns this file**: NEVER create or modify it
  without **first asking the user** — propose the exact change as a question with clear options (it appears
  as clickable choices) and write only what they pick. It is the spec Go-Live checks against. (The user may
  also import it directly via the Business tab.)
- **`.bildfast/plans/<NNNN>-<slug>.md`** → the **Plans** tab: ONE file per task. First line is the marker
  `<!-- bildfast:plan id=<NNNN> status=<planned|approved|rejected> agent=<name> task="<short task>" -->`,
  then `# Plan: <name>` and the sections **Overview**, **Plan** (say which agent does what), **Execution
  Note**. The latest `planned` plan shows Approve / Reject buttons. (Do NOT use the old single `plan.md`.)
- **`.bildfast/tests.md`** → the **Tests** tab: human-readable test scenarios derived from the business
  analysis. The **user owns this file too**: NEVER create or change a scenario without **first asking the
  user** (propose it as a question with options; write only what they choose). Recording an automated test
  RUN's results is not a scenario change and needs no ask. The `tester` agent turns scenarios into real
  tests; the go-live reviewer runs them. (The user may also import scenarios directly via the Tests tab.)
- **`.bildfast/readiness.md`** → the **Go-Live** tab: only the go-live reviewer writes this.
- **`.bildfast/architecture.md`** → the data model + screen/route map + API contract (written in the Plan phase).
- **`.bildfast/performance.md`** → the performance reviewer's findings.
- **Agile mode only** (`.bildfast/mode` == `agile`) → the **Epics** board's docs: **`.bildfast/project.md`** (a
  small, stable context — vision, stack, conventions, naming), **`.bildfast/contracts/{api-spec.md,data-models.md}`**
  (the endpoint + entity contracts, each sectioned by `##` anchors a story references as `api-spec#<name>` /
  `data-models#<Entity>`), and **`.bildfast/epics/epic-<NNN>-<slug>/`** (each `epic.md` + its `stories/*.md`).
  See the build-flow section below.

### Build flow — depends on `.bildfast/mode` (`agile`, or `waterfall` when the file is absent)
**Waterfall** (`.bildfast/pipeline.md` present, no `mode` file): the build runs in ordered gated PHASES, each with
a dedicated agent: **business** (`@bildfast-business`) → **plan** (`@bildfast-architect`) → **frontend**
(`@bildfast-frontend`) → **backend** (`@bildfast-backend`) → **testing** (`@tester`) → **performance**
(`@performance`) → **golive** (`@go-live`). `.bildfast/pipeline.md`'s first line
`<!-- bildfast:pipeline phase=<key> -->` is the CURRENT phase (managed by BildFast — you READ it, never edit it).
Do ONLY the current phase's work and refuse later-phase requests. The user advances each gate by clicking
**Approve & continue** in the Pipeline tab — never advance it yourself; when a phase looks done, just say so and
ask them to approve.

**Agile** (`.bildfast/mode` == `agile`): NO pipeline/phase gating — work is organized as **epics → user stories**
on the **Epics** board. The **`@bildfast-epic`** planner reads `project.md` + `contracts/*` and drafts a gated
`epic.md` (a Mermaid swimlane + a story list) plus each `story.md`; the user Approves the epic, then **Opens a
story** to build it. Opening a story loads its self-sufficient package (`project.md` + `contracts/*` + `epic.md` +
`story.md` + the story's `touches`) into an isolated per-story session and switches to **`@bildfast-story`**, which
develops both the frontend + backend tracks for THAT story only. **LOCK rule:** an **approved story is frozen** —
changes go into a new follow-up story, never by editing the approved one; and every code change to a story updates
its Acceptance Criteria + Test Cases + a dated Changelog entry (doc-lock). Each story runs its own unit tests +
UI-flow tests + go-live, scoped to that story.

Two **advisory** agents sit outside both flows and can be used any time: **`@bildfast-debug`** (find + fix a bug
evidence-first) and **`@bildfast-review`** (security / quality / maintainability code review). Suggest them when
the user hits a bug or wants a review.
<!-- bildfast-awareness:end -->
