/**
 * Sewar store types = API data shapes = doctype set (see .bildfast/architecture.md).
 * Statuses/phases/cases travel as KEYS; human labels {ar,en} live only in config.lifecycles/cases/etc.
 * Every shared figure is DERIVED (src/lib/derive.ts), never stored, so "one record, one number" holds.
 */

export type Lang = "ar" | "en";
export interface Loc { ar: string; en: string }

// ---------- Config ----------
export type LifecycleKey =
  | "app" | "build_request" | "review_request" | "deployment" | "support_request" | "request_priority" | "project_status" | "project_state"
  | "delivery" | "delivery_phase" | "implementation_item" | "invoice" | "invoice_onetime"
  | "hired_agent" | "implementer_access" | "custom_domain" | "build_phase" | "agent_request" | "deliverable";

export type Tint = "violet" | "teal" | "sky" | "red" | "amber" | "orange" | "muted";
export interface StageDef { key: string; label: Loc; tint: Tint }

export interface TypeCheck { key: string; label: Loc }
export interface CaseDef {
  key: string; name: Loc; desc: Loc; icon: string;
  required_inputs: string[]; coins_per_point: number;
  // Phase 9 — the type profile (everything reads from here):
  platform?: Loc;
  who_uses?: "fixed" | "ask"; // "ask" (Legacy App) shows the Who-uses-it field in the wizard
  what_you_get?: Loc; // one-line deliverables summary on the step-1 card
  first_questions?: Loc[];
  preview_device?: "desktop" | "mobile";
  extra_checks?: TypeCheck[];
  phase04_name?: Loc; // Phase 04 label (Data / Content / Data transfer)
  phase07_action?: Loc;
  main_action?: Loc; // My Projects footer main action
}

// ---------- Deliverables (Phase 9 §4) ----------
export type DeliverableKind = "link" | "file" | "credentials" | "qr" | "note" | "text";
export interface Deliverable {
  id: string; app_id: string; kind: DeliverableKind;
  name: Loc; explanation: Loc;
  value?: string; // link url, note/setting text, or label for a text item
  link_label?: Loc; // for a "link for your website" style item
  file?: { name: string; size: string };
  creds?: { email: string; password: string }[];
  state: string; // deliverable lifecycle: ready_after_publish → preparing → ready
  earlier?: { version: number; file: string; size: string }[]; // mobile Earlier builds
}
export interface RiskRule { key: string; label: Loc }
export interface CoinPackage { key: string; coins: number; price: number }
export interface TopupPackage { coins: number; discount: number; price: number }
export interface StaffMember { id: string; name: string; title: string }

export interface ScriptedReply {
  id: string; app_id: string; prompt_match: string;
  kind: "ready_app" | "plan" | "agent";
  ready_app?: { app_id: string; name: Loc; coins_customize: number; coins_build: number };
  ready_agent_id?: string; // kind "agent": a ready agent that fits (optional)
  stories?: { text: Loc; points: number }[];
  risk_items: string[];
  phase_coin_plan?: { phase_key: string; coins: number }[];
  total_coins?: number; cap_coins?: number;
}

export interface SewarConfig {
  today: string;
  now: string;
  seed_version: string;
  lifecycles: Record<LifecycleKey, StageDef[]>;
  risk_rules: { low: RiskRule[]; high: RiskRule[]; blocked: RiskRule[] };
  cases: CaseDef[];
  coins_config: {
    customize_ready_pct: number;
    cap_margin_pct: number; raise_cap_step: number; manual_backup_daily_limit: number;
  };
  coin_packages: CoinPackage[];
  topup_packages: TopupPackage[];
  recommended: { packages: string[]; addons: string[] };
  sla_tiers: SlaTier[];
  support_stats: { requests: number; first_reply_on_time: number; first_reply_total: number; avg_first_reply: Loc };
  overtime_packages: OvertimePackage[];
  copilot_overtime_packages: OvertimePackage[];
  expert_rate: number;
  review_sla: { new_app: Loc; change: Loc };
  plan_ratios: { on_call: number; part_time: number; full_time: number };
  staff: StaffMember[];
  client_users: string[];
  scripted_replies: ScriptedReply[];
  integrations_catalogue: IntegrationDef[];
  integration_categories: { key: string; name: Loc }[];
  sayr_studio_roles: { key: string; name: Loc }[];
  platform_languages: PlatformLanguage[];
  support_packages: SupportPackage[];
  current_support_package: string;
  /** The AI-agents billing cycle (R6 §2.6) — separate from the subscription's invoice date. */
  agent_cycle: { start: string; end: string; renews: string };
}
/** A support (SLA) package (R4 §4). Price is `included`, or derived from a matching SlaTier. */
export interface SlaTarget { first: string; every: string; resolution: string }
export interface SupportPackage {
  key: string; name: Loc; desc: Loc;
  included?: boolean; tier_key?: string; // tier_key → sla_tiers entry for the monthly price
  channels: string[]; around_the_clock?: boolean;
  targets: Record<Priority, SlaTarget>;
}

// ---------- Marketplace ----------
export type MarketGroup = "industry" | "specialized" | "complementary" | "addon";
export interface MarketplaceItem {
  id: string; name: Loc; group: MarketGroup; desc: Loc;
  app_ids: string[]; monthly_price: number; subscribed: boolean; logo_key?: string;
  who_for?: Loc[]; // "Who it's for" bullets on the package page (U3 §5.3)
  headline?: Loc; description?: Loc; // the onboarding "Your solution" explainer (O6 §3.1)
}
/** Apps that live inside a package (shown on its card with a logo) but aren't the client's own apps (R1 §4). */
export interface CatalogApp { id: string; name: Loc; logo_key?: string; desc?: Loc; summary?: Loc; benefits?: Loc[] }
/** One implementation item (S2 §2) — its type sets its phases; `phases` holds each phase's status (ns/ip/done). */
export interface ImplItem { id: string; name: Loc; type: "setup" | "app" | "legacy" | "integration" | "golive"; logo_key?: string; mark_id?: string; icon?: string; phases: ("ns" | "ip" | "done")[] }

// ---------- Subscription (money single source) ----------
export type PayLineKind = "apps" | "server" | "sewar" | "agents" | "copilot";

// ---------- Senaiy Copilot (U4 §5) ----------
export interface CopilotLevel { key: "standard" | "premium"; price: number; credits: number; desc: Loc }
export interface CopilotSeat { user: string; level: "standard" | "premium" }
export interface Copilot {
  id: string; package_key: string; works_in: Loc;
  levels: CopilotLevel[];
  bought: { standard: number; premium: number }; // seats purchased per level
  seats: CopilotSeat[];                            // assigned seats
  used: number; overtime: number;
  cycle_allowance?: number;                        // this cycle's prorated shared credits (set on buy)
  cancel_on?: string;                              // scheduled cancellation date
  requires_package?: string;                       // only shown when this package is in the plan (Saqr)
  usage_daily?: number[];
}
export interface PayLine { key: string; what: Loc; explanation: Loc; amount: number; status: string; kind: PayLineKind }
export interface OnetimeFee { key: "implementation" | "installation"; label: Loc; explanation: Loc; total: number; paid: number; status: string }

export interface Subscription {
  plan_name: Loc;
  tier: number; scheduled_tier?: number; support_tier: string;
  started: string; term_months: number; cycle: string; auto_renew: boolean;
  next_billing: string; annual_saving_pct: number;
  card: { last4: string; exp: string };
  pay_lines: PayLine[];
  onetime_fees: OnetimeFee[];
  counters: { impl_hours_used: number; impl_hours_total: number; sessions_remaining: number; sessions_total: number; ai_credits_used: number; ai_credits_total: number; open_tickets: number };
  server: { name: string; specs: string; country: Loc; storage_used: number; storage_total: number };
  system: { address: string; status: string; users_count: number; active_users: number; allowed_users: number; link_status: string; last_seen: string; login_user: string; login_role: Loc; signin_url: string; password_set: boolean };
  custom_domain: { domain: string; status: "none" | "waiting_dns" | "active"; cname: { type: string; name: string; value: string } };
  has_published_before: boolean;
  liability_acknowledged: boolean;
  liability?: { acked_by: string; acked_at: string };
  client: { name: Loc; country: Loc; industry: Loc; tagline: Loc; source: string; users: number; city?: Loc; logo?: string };
  engineer: string; account_manager: string;
}

// ---------- Billing / coins ----------
export type InvoiceType = "subscription" | "implementation" | "installation" | "topup";
export interface Invoice { id: string; type: InvoiceType; period: Loc; installment?: string; date: string; amount: number; status: "due" | "paid"; receipt?: string; paid_on?: string; method?: string }

export interface CoinWallet { monthly_grant: number; next_grant: number; next_grant_date: string; package_key: string; package_key_next?: string; package_from_date?: string; topup_coins_added: number }
export interface CoinLedgerRow { id: string; date: string; app_id: string; request_label: Loc; coins: number; build_request_id?: string }

// ---------- Infra ----------
export interface Backup { id: string; datetime: string; size: string; kind: "automatic" | "manual"; by?: string; in_progress?: boolean; started_at?: string }
export interface DeliveryItem { id: string; name: Loc; kind: "package" | "app" | "addon" | "integration"; status: string; phases: { phase_key: string; status: string }[]; logo_key?: string }
export interface PackageDef { id: string; name: Loc; category: Loc; core: string[]; addons: string[]; logo_key?: string }

// ---------- Apps / build ----------
export type Audience = "employees" | "customers" | "both";
export type Platform = "web" | "mobile";
export interface AppEntity { name: Loc; fields: string[]; links?: string[] }
export interface SayrSetting { name: Loc; kind: Loc; change: "new" | "changed" | "as_is"; stages?: Loc[] }
export interface AppPage { name: Loc }
export interface SewarApp {
  id: string; name: Loc; origin: "subscription" | "sewar"; case_key?: string;
  audience: Audience; platforms: Platform[]; status: string; version: number;
  last_published_at?: string; thumbnail?: string; archived?: boolean;
  pages: AppPage[]; entities: AppEntity[]; sayr_settings: SayrSetting[];
  delivered_at?: string; delivered_version?: number; // the live version's deliverables (Phase 9)
}
export interface Story { id: string; text: Loc; points: number; in_app_agent: boolean; removed: boolean }
export interface BuildRequest {
  id: string; app_id: string; case_key?: string; status: string;
  stories: Story[]; cap_coins: number; consumed_coins: number;
  started_at?: string; phase_key?: string; ready_choice?: "customize" | "build_new";
  scripted_reply_id?: string; messages: ChatMessage[];
  unsaved_changes?: boolean; // build screen: there is work not yet Saved/Published (survives leaving)
  // ----- B2 builder conversation -----
  bmsgs?: BuilderMsg[]; built?: boolean; applied?: string[]; // applied preview tweaks: "form" | "dark" | "light"
  // ----- B5 gated builder -----
  stage?: number; stage_dates?: Record<number, string>;
  start_mode?: "analyse" | "scratch";  // B12 §2 — a website built by analysing the org, or from scratch
  interview_step?: number; iv?: string[]; biz?: BizSection[];
  plans?: BuilderPlanItem[];
  tests?: StageResult[]; speed?: StageResult[];
}
/** One line in a Changes card — jumps the preview to `page` and outlines it (B2 §4.2). */
export interface BuilderChange { label: Loc; page?: string }
export interface BuilderPlan { pages: Loc[]; data: Loc[]; coins: number }
export interface BuilderMsg {
  id: string; role: "user" | "sewar"; text?: Loc;
  card?: "plan" | "building" | "changes" | "stage_passed";
  plan?: BuilderPlan;
  changes?: BuilderChange[];
  chips?: { key: string; label: Loc }[]; // answer chips under a Sewar question (B5 §2.2)
  coins?: number; // "Used N coins" under a Sewar message
  stage?: number; // the stage a stage_passed card refers to
  plan_id?: string; // a card that links to a plan
}
/** The 7-stage gated build (B5 §0). `stage` = the current stage (1..7); 8 = live. */
export interface BizSection { heading: Loc; body?: Loc; bullets?: Loc[]; steps?: { role: Loc; items: Loc[] }[] }
export interface BuilderPlanItem { id: string; title: Loc; status: "waiting" | "approved" | "rejected"; date: string; overview: Loc; changes: Loc[]; by?: string; whole_app?: boolean; data?: Loc[]; rules?: Loc[] }
export interface StageResult { label: Loc; pass: boolean }
export interface ChatMessage { id: string; role: "user" | "sewar"; text: Loc; kind?: "ready_app" | "plan" | "cap" | "agent"; agent_id?: string; ts: string }
export interface VersionChange { kind: "new" | "changed" | "removed"; label: Loc }
export interface Version { id: string; app_id: string; number: number; author: string; datetime: string; summary: Loc; is_live: boolean; kind?: "saved" | "published"; changes?: VersionChange[] }

// ---------- Requests ----------
export interface ReviewComment { author: string; text: Loc; datetime: string; page?: Loc }
export interface ReviewRequest { id: string; app_id: string; version: number; summary: Loc; status: string; expected_at: string; sent_at?: string; expert: string; comments: ReviewComment[]; deployment_id?: string; decided_at?: string; risk_items?: string[] }
export interface SlaTier { key: string; pct: number; min_usd: number; adds: Loc[] }
// ---------- Support requests (R4) — one model for problems, billing, implementation and expert help ----------
/** The platform's four priorities (Field Library). "Normal" no longer exists. */
export type Priority = "urgent" | "high" | "medium" | "low";
/** A decision the client must make, pinned until answered (estimate / more hours). */
export interface SupportDecision { hours: number; amount: number; note?: Loc; reason?: Loc; assignee?: string; status: "pending" | "approved" | "declined"; declined_reason?: Loc }
/** One status change, for the request's history timeline (R4 §3.1). */
export interface SupportStatusEvent { status: string; at: string }
export interface SupportRequest {
  id: string; subject: Loc; category: string; type: string;
  status: string; priority: Priority;
  created: string; updated: string;
  first_response_at?: string; last_team_response_at?: string; resolved_date?: string;
  assignee?: string; assignee_role?: "support" | "expert";
  // type-specific detail fields (user text stored as Loc with identical ar/en)
  app_id?: string; project_id?: string; version?: number;
  hours_needed?: number; session_topic?: Loc; session_slot?: string; tier_choice?: string;
  meet_via?: "online" | "phone"; phone?: string;
  hours_pay_due?: number; // approved implementation hours awaiting payment (R4 §2.3) — the SAR amount
  // "A new custom agent" (R4 §2.4) — the Senaiy requirements answers + the built agent
  agent_works_in?: string[]; agent_reports_to?: string; agent_needs_approval?: Loc;
  agent_ready?: boolean; agent_id?: string; agent_avatar?: string;
  what?: Loc; what_for?: Loc;
  impl_module?: string;   // "app:module" key for an Implementation request (I6 §3) — powers "Open in implementation"
  impl_excerpt?: Loc;     // the collapsed chat excerpt attached to an Implementation request
  attachments: string[];
  estimate?: SupportDecision; more_hours?: SupportDecision; resolved_card?: boolean;
  history: SupportStatusEvent[];
}
export interface Deployment { id: string; app_id: string; version: number; status: string; started_at: string }

// ---------- Agents ----------
export type AgentMode = "reactive" | "proactive";
export interface HumanLoopItem { action: Loc; approver: string }
export interface Agent {
  id: string; name: Loc; core_name?: Loc; mode: AgentMode; works_in: string[]; desc: Loc;
  skills: Loc[]; functions: Loc[]; files: string[];
  provider: string; model: string; rate_limit: Loc;
  instructions: Loc[]; instructions_kind: "dynamic" | "static";
  character: Loc; creativity: Loc;
  human_in_loop: HumanLoopItem[];
  ft_price: number; ft_allowance: number;
  is_hired: boolean; hired_plan_key?: string; plan_from_renewal?: string; reports_to?: string;
  credits_used: number; status?: string; leaving_on?: string;
  usage_daily?: number[];
  overtime_credits?: number; // R6 §2 — per-agent overtime; used after the allowance; rolls over
  cycle_allowance?: number; // R6 §6.2 — this cycle's prorated allowance when hired/upgraded mid-cycle
  is_custom?: boolean; // a custom agent our team built for this client (patch v1.2 §6)
  avatar?: string; // avatar filename stem in src/assets/agents/ (R6 §3)
}

// ---------- AI Agents (R6) ----------
export interface OvertimePackage { key: string; credits: number; discount: number; price: number }
export interface Transaction { id: string; date: string; type: "hire" | "plan_change" | "overtime" | "release"; agent_id: string; agent: Loc; credits: number; amount: number }
export interface AgentOutputTable { title: Loc; rows_label?: Loc; columns: Loc[]; rows: string[][] }
export interface AgentLogTurn { role: "user" | "agent"; text: Loc; credits?: number; payload?: string; output_table?: AgentOutputTable }
export interface AgentLog {
  id: string; agent_id: string; user: string; request: Loc; action: Loc; credits: number; status: "success" | "failed"; time: string;
  channel?: "whatsapp" | "email" | "ticket"; fail_reason?: Loc;
  response: Loc; output: Loc; output_table?: AgentOutputTable; turns: AgentLogTurn[];
}

// ---------- Implementer access ----------
export interface AccessLogEntry { datetime: string; person: string; action: Loc }
export interface ImplementerAccess { enabled: boolean; person: string; what_text: Loc; until?: string; log: AccessLogEntry[] }

// ---------- Execution ----------
export interface Session { id: string; title: Loc; date: string; duration_min: number; person: string; rating?: number; is_next?: boolean; with_people?: string[]; status?: "requested" | "confirmed"; hours_used?: number; request_id?: string }
/** Team hours (I10) — hands-on help bought in 5/10-hour packages; lives at the top of Help → Sessions. */
export interface TeamHours { bought: number; used: number; valid_until?: string }

// ---------- Test / docs / implementation ----------
export interface TestPersona { id: string; app_id: string; label: Loc; role: Loc }
export interface TestScenario { id: string; app_id: string; sentence: Loc; last_result?: "passed" | "failed"; is_own_records_check: boolean; steps: { label: Loc; passed: boolean }[] }
export interface ProjectDocument { id: string; app_id: string; group: "user_stories" | "what_built" | "best_practices" | "impl_brd"; title: Loc; body: Loc }

// ---------- Project document (R5 §6) — one readable document per project ----------
export interface DocStory { id: string; feature: Loc; story: Loc; blurb?: Loc; criteria: Loc[]; points: number; status: "built" | "saved_not_live" | "planned"; version?: number }
export interface DocHistory { date: string; asked: Loc; built: Loc[]; version: number; coins?: number; published?: boolean }
export interface DocPractice { name: Loc; what: Loc; why: Loc; where: Loc }
export interface ReleaseRole { role: Loc; can: Loc; where: Loc }
/** Release notes (R5 §5.3, REL template) — one per published version, written for users. */
export interface ProjectRelease { version: number; roles: ReleaseRole[]; data?: { item: Loc; status: Loc }[]; open?: { item: Loc; when: Loc }[] }
export interface ProjectDoc {
  app_id: string;
  about: { purpose: Loc; users: { role: Loc; can: Loc }[]; links: Loc; platforms: Loc };
  stories: DocStory[];
  history: DocHistory[];
  practices: DocPractice[];
  releases?: ProjectRelease[];
  coins_total: number;
}

// ---------- Project settings (R5 §7) — real controls per project ----------
export interface ProjectRole { name: Loc; view: boolean; create: boolean; edit: boolean; approve: boolean; delete: boolean }
export interface ProjectSettings {
  app_id: string;
  description: Loc;
  who_uses: Audience;
  identity: { logo?: string; colors: [string, string, string]; app_icon?: string; font?: string; splash?: string };
  design_system?: string;  // a design-system file name or Figma link (B6 §2.2)
  roles: ProjectRole[];
  open_roles?: string[]; // Business/Legacy only — Sayr Studio role keys that can open this app (U2 §5 Access)
  account_signup?: "self" | "invite"; // Client Web Portal only
  languages: string[]; // platform language codes the app ships in
  default_language: string;
  integrations: { key: string; use: boolean }[]; // per-project "use in this project" flags
  domain?: ProjectDomain; // Website + Client Web Portal only (S6 §2.3)
  publish?: PublishChoices; // the choices made in the Publish popup, kept for the result panel (B9 §3)
}
/** The Publish popup's per-type choices, stored so the result panel stays current (B9 §3/§4.1). */
export interface PublishChoices {
  address?: string;                 // website/portal subdomain (…​.solvfast.com)
  signin?: "customers" | "register" | "invite";  // portal
  roles?: string[];                 // business app / legacy — Sayr role keys
  invited?: string[];               // portal — invited customer emails
  mobile?: {
    android?: boolean; ios?: boolean; stores?: boolean;
    store_name?: string; store_desc?: string; support_email?: string; privacy_url?: string;
    android_status?: "ready"; ios_status?: "ready";
    store_state?: "preparing" | "in_review" | "live";
  };
}
/** A project's own domain record (S6 §2.3) — separate from the system's My Site domain. */
export interface ProjectDomain {
  default_address: string; placeholder: string; custom_domain: string;
  state: "none" | "waiting_dns" | "active";
  cname: { type: string; name: string; value: string };
}
/** Platform integration catalogue (R5 §7 Integrations) — one shared list, from configuration. */
export interface IntegrationDef { key: string; name: Loc; category: string; level: "simple" | "medium" | "advanced" | "very_complex"; status: "connected" | "connecting" | "not_connected" }
export interface PlatformLanguage { code: string; name: Loc }

// ---------- Implementation step flow (patch v1.2 §3) ----------
export interface StepAnswerOption { key: string; label: Loc }
export interface StepQuestion {
  id: string; prompt: Loc; kind: "single" | "multiple" | "proposal";
  options?: StepAnswerOption[];
  proposal?: Loc; // kind "proposal": a stages/roles proposal with Accept/Change
  answer?: string[]; // the client's chosen option keys (persisted)
  answer_text?: Loc; // a seeded free-text answer (Done steps) — preferred over resolving keys (B1 §4)
  accepted?: boolean; // proposal accepted
}
// ---------- Onboarding (B3) — one question at a time, built from the plan ----------
export type OBKind = "single" | "multiple" | "proposal" | "text" | "logo" | "person" | "chips" | "file" | "readonly" | "days" | "brand";
export interface OBOption { key: string; label: Loc; desc?: Loc }
export interface OBQuestion {
  id: string; prompt: Loc; help?: Loc; kind: OBKind;
  options?: OBOption[]; proposal?: Loc; optional?: boolean; readonly_text?: Loc; placeholder?: Loc;
  label: Loc; // the short summary label, e.g. "Who handles visas"
}
export interface OBApp { key: string; label: Loc; logo_key?: string; addon?: boolean; impl_key?: string; questions: OBQuestion[] }
export interface OBSection { key: string; label: Loc; apps: OBApp[] }
export interface OBAnswer { value: string[]; text?: string }

export interface ImplementationStep {
  key: string; name: Loc; status: string; // implementation_item lifecycle: not_started|your_turn|with_team|done
  what_we_setup: Loc[];
  questions?: StepQuestion[];
  kind?: "normal" | "legacy_data" | "integrations" | "users" | "go_live";
  group?: "setup" | "apps" | "data" | "integrations" | "golive"; // Steps-column grouping (B1 §1.1)
  set_up_on?: string; // the date our team finished it (Done steps, B1 §2)
  depends_on?: string[]; // step keys that must be Done before this opens (B1 §3.3)
  phase?: "configuration" | "testing" | "training"; // where a With-our-team / Testing step sits (B1 §3.4)
  risk_items?: string[]; // legacy — used by the old publish path
}

// ---------- System (client side) ----------
export interface SystemApp { id: string; name: Loc; logo?: string; logo_key?: string; target?: string; folder?: string; modules: Loc[] }
export interface Launcher {
  greeting: Loc; greeting_sub: Loc; catalog: Loc;
  my_work: { title: Loc; subtitle: Loc; due_today: number; at_risk: number };
  grid: string[]; // ordered app ids for the flat workspace grid (Client SaaS layout)
  folders: { key: string; name: Loc; app_ids: string[] }[]; standalone: string[];
}

// ---------- Root ----------
/** Billing settings (B-settings) — saved cards, company details on invoices, and invoice recipients. */
export interface SavedCard { id: string; brand: string; last4: string; exp: string; bank: string; is_default: boolean }
export interface CompanyDetails { name: string; legal_name: string; vat: string; cr: string; address: string; industry: string; country: string; city: string; currency: string; users: number; logo?: string }
export interface BillingSettings { cards: SavedCard[]; company: CompanyDetails; invoice_recipients: string[] }

/** Account settings (P1 §3) — the signed-in user's profile, notifications and security. */
export interface ProfileSettings { first_name: string; last_name: string; mobile: string; mobile_cc: string; job_title: string; department: string; language: "en" | "ar"; theme: "light" | "dark" | "system"; photo?: string }
export interface NotifCategory { on: boolean; channels: string[] }
export interface NotificationSettings {
  channels: { inapp: boolean; email: boolean; whatsapp: boolean };
  categories: Record<"billing" | "implementation" | "ai" | "help" | "builder", NotifCategory>;
}
export interface SessionInfo { id: string; device: string; browser: string; city: string; at: string; current?: boolean }
export interface SecuritySettings { provider: "email" | "google"; two_factor: boolean; two_factor_method: "email" | "whatsapp"; login_alerts: boolean; sessions: SessionInfo[] }
export interface AccountSettings { profile: ProfileSettings; notifications: NotificationSettings; security: SecuritySettings }

/** The account-wide brand kit (B8 §8) — reused by every new project with "Use my brand kit" on. */
export interface BrandKit {
  logo?: string; logo_dark?: string; app_icon?: string;
  primary: string; secondary: string; accent?: string;
  font_heading: string; font_body: string;
  corners: "sharp" | "soft" | "round";
  design_system?: string;   // a filename or a link
}

export interface StoreState {
  config: SewarConfig;
  brand_kit: BrandKit;
  subscription: Subscription;
  billing_settings: BillingSettings;
  settings: AccountSettings;
  invoices: Invoice[];
  wallet: CoinWallet;
  ledger: CoinLedgerRow[];
  backups: Backup[];
  manual_left_today: number;
  delivery: DeliveryItem[];
  packages: PackageDef[];
  apps: SewarApp[];
  build_requests: BuildRequest[];
  versions: Version[];
  reviews: ReviewRequest[];
  support_requests: SupportRequest[];
  deployments: Deployment[];
  agents: Agent[];
  marketplace: MarketplaceItem[];
  catalog_apps: CatalogApp[];
  access: ImplementerAccess;
  sessions: Session[];
  team_hours: TeamHours;
  personas: TestPersona[];
  scenarios: TestScenario[];
  documents: ProjectDocument[];
  project_docs: ProjectDoc[];
  project_settings: ProjectSettings[];
  transactions: Transaction[];
  agent_logs: AgentLog[];
  copilots: Copilot[];
  impl_items: ImplItem[];
  impl_brd: { approved?: boolean; comment?: string; approved_at?: string };
  deliverables: Deliverable[];
  impl_steps: ImplementationStep[];
  onboarding: OBSection[];
  ob_answers: Record<string, OBAnswer>;
  system_apps: SystemApp[];
  launcher: Launcher;
  start_flow: StartFlow;
  implementation: ImplState;
}

// ---------- Implementation workspace (I4) ----------
export type ImplSource = "chat" | "upload" | "screen" | "senaiy-draft" | "sample";
export interface ImplRecord { id: string; created_at: number; source: ImplSource; data: Record<string, string> }
export type ConnLevel = "simple" | "medium" | "advanced" | "complex" | "very_complex";
/** A connection or data import added during implementation (I10). Free — the client sets it up themselves; our
 * team only steps in via booked team hours. Never blocks the client. */
export type ImplItemKind = "connection" | "data";
export type ImplItemStatus =
  | "needs_setup"       // a connection the client added but still has to configure + test
  | "connected"         // connection tested; goes live on publish
  | "moves_at_publish"  // data import ready; moves on publish
  | "team_on_it"        // our team is handling it (a booked team-hours session)
  | "live";             // connection live, or data moved, after publish
export interface ImplPaidItem {
  id: string;
  kind: ImplItemKind;
  name: Loc;                 // provider name, or "Contacts import"
  provider_key?: string;     // connectors catalogue key (connections)
  status: ImplItemStatus;
  app?: string;              // data import: which app/module it belongs to
  module?: string;
  rows?: number;             // data import row counts
  request_id?: string;       // linked Help request (team_on_it)
  session_date?: string;     // the booked session date (team_on_it)
  created_at: number;
}
/** The launch review (I5 §7) — a SolvFast expert checks the setup, then it goes live or comes back with notes. */
export interface ImplReviewNote { module: string; note: Loc }  // module = "app:module" key
export interface ImplReview {
  status: "pending" | "in_review" | "changes_requested" | "live";
  sent_at?: string;
  expected_at?: string;   // when the expert's check is expected by
  live_at?: string;
  notes?: ImplReviewNote[];
}
export interface ImplState {
  current_app: string;      // the furthest-reached active app key (plan.ts)
  current_module: string;   // the furthest-reached active module key
  done: string[];           // "app:module" keys marked done
  skipped: string[];        // "app:module" keys marked skipped
  records: Record<string, ImplRecord[]>;  // "app:module" → the records created in it
  config: Record<string, Record<string, string>>;  // app key → { life_cycle, sla, routing }
  started: boolean;         // the client has started (clicked "Let's start" or acted on the screen)
  plan_seen: boolean;       // the first-visit plan card was shown
  phase1_done: boolean;     // I12 — the get-to-know-you phase finished (demo seeds this true)
  phase1_systems: string[]; // I12 §4.3 — the systems the client named in phase 1 (connected in the Connectors module)
  phase1_answers?: import("@/data/implPhase1").Phase1Answers;  // I13 — the structured phase-1 answers (drive phase-2 drafts)
  low_credit_warned: boolean;
  review: ImplReview;       // launch review state
  expert_requests: Record<string, string[]>;  // "app:module" → Support request ids raised from it
  items: ImplPaidItem[];   // priced connections + data imports added during setup (I7)
  old_data_answer?: "spreadsheets" | "system" | "fresh";  // the plan-message data question (I7 §1)
}

/** Customer onboarding (O2) — the pre-purchase journey state at /start. Saved as the visitor answers. */
export interface StartFlowAnswers {
  company_name?: string;
  industry?: string;            // INDUSTRIES key
  industry_text?: string;       // what the client typed when their industry isn't offered (O7 §5.4)
  country?: string;             // COUNTRIES key
  city?: string;                // city en label
  users?: number;
  customers?: string;           // CUSTOMERS_CHIPS key
  logo?: string;                // data URL
  website?: string;
  colors?: string[];            // two suggested brand colours
  challenges?: string[];        // CHALLENGES ids
  challenge_text?: string;
  clarify?: Record<string, string>; // clarify question id → answer label
  skipped?: string[];           // optional question ids the visitor skipped
  done?: string[];              // question-screen ids the visitor has passed (fixed step counts)
  want_agents?: "yes" | "no";   // step 5 screen 1
}
export interface StartAccount { full_name: string; job_title: string; email: string; mobile: string }
export interface DataSource {
  id: string;
  type: "spreadsheet" | "system" | "paper";
  rows?: number;            // spreadsheets / system records / paper pages
  kinds?: string[];         // what's in it (customers/requests/bookings/products/other)
  system?: string;          // another-system name
  access?: "export" | "api" | "unsure";
  files?: string[];         // uploaded file names
}
export interface StartFlow {
  step: number;                 // 1..5
  answers: StartFlowAnswers;
  recommended?: string[];       // extra marketplace ids on the offer (beyond the industry package)
  removed?: string[];           // optional items the client switched off
  added?: string[];             // catalogue items the client switched on
  account?: StartAccount;
  account_method?: "email" | "google";
  verified?: boolean;
  offer_id?: string;
  billing?: "yearly" | "monthly";
  with_team?: boolean;
  team_option?: "none" | "starter" | "consultation"; // optional team hours alongside the agents (O4 §6.4)
  agent_plans?: Record<string, string>; // agent id → plan key (on_call|part_time|full_time); absence = not added
  connections?: string[];               // chosen integration ids
  custom_connections?: string[];        // systems the client typed ("We'll assess it")
  old_data?: "yes" | "no";
  old_data_where?: string;
  old_data_sources?: DataSource[];      // the sources to move (O4 §3.2)
  saved?: boolean;
  paid?: boolean;
  invoice_id?: string;
  revisit?: string;                     // a question id the client went Back/Edit to (overrides first-unanswered)
  path?: "payment" | "not_open" | "over300" | "talk";  // which outcome this journey is on
  welcome_seen?: boolean;               // the /start/welcome success screen was shown once (O6 §6)
  receipt_no?: string; paid_at?: string; card_brand?: string; card_last4?: string; // O11 §9 receipt
}
