/**
 * The implementation plan (I4 §3) — pure DATA, never hardcoded in the screens. Apps in dependency order, each
 * with its real sidebar (ref-27 / 29 / 30 / 31 / 32) and the modules that need setting up ("steps", in dependency
 * order, which may differ from the sidebar order). The mock api (`sewar.api.implementation`) reads this; later it
 * comes from the implementation guide in the admin. For now the implementation covers Sayr Studio + ServeFast only.
 */
import type { Loc } from "@/data/types";

const L = (ar: string, en: string): Loc => ({ ar, en });

export type FieldType = "text" | "textarea" | "email" | "phone" | "number" | "select" | "date";
export interface ModField { key: string; label: Loc; type: FieldType; options?: Loc[]; required?: boolean; list?: boolean }
export interface HelpTopic { id: string; q: Loc; a: Loc; example?: Loc }

/** A sidebar entry. `step` links it to a step key (gets a status icon); groups nest items. */
export interface SidebarItem { key: string; label: Loc; icon: string; expandable?: boolean }
export interface SidebarGroup { group: string; label: Loc; icon: string; items: SidebarItem[] }
export type SidebarNode = SidebarItem | SidebarGroup;
export const isGroup = (n: SidebarNode): n is SidebarGroup => "group" in n;

export interface ModuleStep {
  key: string;            // the :module URL param, unique within the app
  label: Loc;
  sidebar_key: string;    // the sidebar entry that carries this step's status icon
  tab?: Loc;             // an optional segmented tab inside that page (e.g. Leads › Lead Types)
  intro: Loc;             // what it is, in plain words
  used: Loc;              // where it's used
  ask: Loc;               // the ask
  help: HelpTopic[];      // at least two help topics
  fields: ModField[];     // the create form + the list columns
  chat_fields?: string[]; // field-key order for the typed-line parser (defaults to the list-field order)
  data_module?: boolean;  // enables the Upload chip + mapping card
  create_label?: Loc;     // the primary button label (defaults to "Create")
  example?: Loc;          // what "Show me an example" says
  draft?: Loc[];          // what "Set it up for me" drafts (short item names)
}
/** The product package an app belongs to (I12 §2.2) — the app-path popover groups apps by this. */
export type AppPackage = "foundation" | "servefast" | "sada" | "saqr";
export interface AppDef { key: string; name: Loc; logo_key: string; pkg: AppPackage; sidebar: SidebarNode[]; steps: ModuleStep[] }

// ── shared field shapes ─────────────────────────────────────────────────
const nameField: ModField = { key: "name", label: L("الاسم", "Name"), type: "text", required: true, list: true };
const descField: ModField = { key: "description", label: L("الوصف", "Description"), type: "textarea", list: true };
const twoHelp = (a: HelpTopic, b: HelpTopic): HelpTopic[] => [a, b];

// ═══════════════════════════════════════ SAYR STUDIO ═══════════════════════════════════════
const SAYR: AppDef = {
  key: "sayr-studio",
  name: L("سَيْر ستوديو", "Sayr Studio"),
  logo_key: "sayr",
  pkg: "foundation",
  sidebar: [
    { key: "overview", label: L("نظرة عامة", "Overview"), icon: "LayoutGrid" },
    { group: "org", label: L("هيكل المؤسسة", "Organization Structure"), icon: "Network", items: [
      { key: "org_units", label: L("وحدات المؤسسة", "Organization Units"), icon: "Building2" },
      { key: "positions", label: L("المناصب", "Positions"), icon: "Briefcase" },
      { key: "skills", label: L("المهارات", "Skills"), icon: "Award" },
      { key: "roles", label: L("الأدوار", "Roles"), icon: "ShieldCheck" },
      { key: "role_profiles", label: L("ملفّات الأدوار", "Role Profiles"), icon: "IdCard" },
      { key: "role_permissions", label: L("صلاحيات الأدوار", "Role Permissions"), icon: "KeyRound" },
      { key: "members", label: L("الأعضاء", "Members"), icon: "Users" },
      { key: "teams", label: L("الفِرق", "Teams"), icon: "UsersRound" },
      { key: "user_permissions", label: L("صلاحيات المستخدمين", "User Permissions"), icon: "UserCog" },
      { key: "org_tree", label: L("شجرة المؤسسة", "Organization Tree"), icon: "GitFork" },
    ] },
    { key: "field_library", label: L("مكتبة الحقول", "Field Library"), icon: "ListChecks" },
    { key: "calendars", label: L("التقاويم", "Calendars"), icon: "Calendar" },
    { key: "channels", label: L("القنوات", "Channels"), icon: "Radio" },
    { key: "connectors", label: L("الموصّلات", "Connectors"), icon: "Cable" },
    { key: "notification_templates", label: L("قوالب الإشعارات", "Notification Templates"), icon: "Bell" },
    { key: "assignment_profile", label: L("ملف الإسناد", "Assignment Profile"), icon: "UserPlus" },
    { key: "workflows", label: L("مسارات العمل", "Workflows"), icon: "Workflow" },
    { key: "playbooks", label: L("أدلة العمل", "Playbooks"), icon: "BookOpen" },
    { key: "surveys", label: L("الاستبيانات", "Surveys"), icon: "ClipboardList" },
    { key: "sla_policies", label: L("سياسات مستوى الخدمة", "SLA Policies"), icon: "Timer" },
    { key: "life_cycles", label: L("دورات الحياة", "Life Cycles"), icon: "RefreshCw" },
    { key: "routing", label: L("التوجيه", "Routing"), icon: "Route" },
  ],
  steps: [
    { key: "org_units", sidebar_key: "org_units", label: L("وحدات المؤسسة", "Organization Units"),
      intro: L("وحدات المؤسسة هي أقسام شركتك وفروعها — مثل المبيعات والدعم والفرع الرئيسي. كل شيء آخر يُعلّق على هذه الوحدات.", "Organization Units are your company's departments and branches — like Sales, Support, and Head Office. Everything else hangs off these units."),
      used: L("تظهر عند إسناد العمل، وفي التقارير، وعند تحديد من يرى ماذا.", "They appear when work is assigned, in reports, and when deciding who sees what."),
      ask: L("لننشئ أول وحدة في مؤسستك.", "Let's create your first unit."),
      create_label: L("إضافة وحدة", "Add unit"),
      example: L("لشركة سفر: الإدارة · المبيعات · الحجوزات · مركز الاتصال · المحاسبة.", "For a travel company: Management · Sales · Bookings · Call Centre · Accounting."),
      draft: [L("الإدارة", "Management"), L("المبيعات", "Sales"), L("الحجوزات", "Bookings"), L("مركز الاتصال", "Call Centre")],
      fields: [nameField, { key: "parent", label: L("الوحدة الأم", "Parent unit"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "parent", q: L("ما الوحدة الأم؟", "What is a parent unit?"), a: L("الوحدة الأم تجعل قسمًا يتبع قسمًا أكبر، فتتكوّن شجرة مؤسستك.", "A parent unit nests a department under a larger one, forming your org tree.") },
        { id: "why", q: L("لماذا أحتاجها؟", "Why do I need units?"), a: L("تحدّد الوحدات مَن يملك كل سجل ومَن يراه.", "Units decide who owns each record and who can see it.") }) },
    { key: "positions", sidebar_key: "positions", label: L("المناصب", "Positions"),
      intro: L("المناصب هي المسمّيات الوظيفية في شركتك — مثل مدير مبيعات أو موظف دعم.", "Positions are the job titles in your company — like Sales Manager or Support Agent."),
      used: L("تُستخدم في بطاقة كل عضو وفي قواعد التصعيد.", "Used on each member's card and in escalation rules."),
      ask: L("لنضف أول منصب.", "Let's add your first position."),
      create_label: L("إضافة منصب", "Add position"),
      draft: [L("مدير مبيعات", "Sales Manager"), L("موظف حجوزات", "Booking Agent"), L("موظف دعم", "Support Agent")],
      fields: [nameField, { key: "unit", label: L("الوحدة", "Unit"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "vs_role", q: L("منصب أم دور؟", "Position vs. role?"), a: L("المنصب مسمّى وظيفي؛ الدور يمنح صلاحيات.", "A position is a job title; a role grants permissions.") },
        { id: "why", q: L("لماذا المناصب؟", "Why positions?"), a: L("تنظّم فريقك وتظهر في التقارير.", "They organise your team and show up in reports.") }) },
    { key: "skills", sidebar_key: "skills", label: L("المهارات", "Skills"),
      intro: L("المهارات هي قدرات يملكها أعضاؤك — مثل اللغة الإنجليزية أو حجوزات الطيران. تساعد في توجيه العمل للشخص المناسب.", "Skills are abilities your members have — like English or Flight Bookings. They help route work to the right person."),
      used: L("تُستخدم في التوجيه وملف الإسناد.", "Used in routing and the assignment profile."),
      ask: L("لنضف أول مهارة.", "Let's add your first skill."),
      create_label: L("إضافة مهارة", "Add skill"),
      draft: [L("الإنجليزية", "English"), L("حجوزات الطيران", "Flight Bookings"), L("التأشيرات", "Visas")],
      fields: [nameField, descField],
      help: twoHelp(
        { id: "use", q: L("كيف تُستخدم المهارة؟", "How are skills used?"), a: L("يُسند العمل لمن يملك المهارة المطلوبة.", "Work is routed to whoever has the required skill.") },
        { id: "many", q: L("هل يملك العضو عدّة مهارات؟", "Can a member have several?"), a: L("نعم، لكل عضو قائمة مهارات.", "Yes, each member has a list of skills.") }) },
    { key: "roles", sidebar_key: "roles", label: L("الأدوار", "Roles"),
      intro: L("الأدوار تمنح الصلاحيات — ما يستطيع الشخص رؤيته وفعله. مثل مدير أو موظف أو مشاهد.", "Roles grant permissions — what a person can see and do. Like Manager, Agent, or Viewer."),
      used: L("تُجمع في ملفّات الأدوار، ثم تُسند للأعضاء.", "Grouped into role profiles, then assigned to members."),
      ask: L("لننشئ أول دور.", "Let's create your first role."),
      create_label: L("إضافة دور", "Add role"),
      draft: [L("مدير", "Manager"), L("موظف", "Agent"), L("مشاهد", "Viewer")],
      fields: [nameField, descField],
      help: twoHelp(
        { id: "profile", q: L("دور أم ملف دور؟", "Role vs. role profile?"), a: L("الدور صلاحية واحدة؛ ملف الدور يجمع عدّة أدوار معًا.", "A role is one permission set; a role profile bundles several roles.") },
        { id: "team", q: L("الفرق بين الدور والفريق؟", "Role vs. team?"), a: L("الدور يحدّد الصلاحيات؛ الفريق يحدّد مَن يعمل معًا.", "A role sets permissions; a team sets who works together.") }) },
    { key: "role_profiles", sidebar_key: "role_profiles", label: L("ملفّات الأدوار", "Role Profiles"),
      intro: L("ملف الدور يجمع عدّة أدوار في حزمة واحدة تُسند لعضو دفعة واحدة.", "A role profile bundles several roles into one package you assign to a member at once."),
      used: L("يُسند لكل عضو عند إضافته.", "Assigned to each member when you add them."),
      ask: L("لننشئ أول ملف دور.", "Let's create your first role profile."),
      create_label: L("إضافة ملف دور", "Add role profile"),
      draft: [L("مدير مبيعات", "Sales Manager"), L("موظف دعم", "Support Agent")],
      fields: [nameField, { key: "roles", label: L("الأدوار", "Roles"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "why", q: L("لماذا أجمع الأدوار؟", "Why bundle roles?"), a: L("لتسند حزمة صلاحيات كاملة بنقرة واحدة.", "So you assign a full set of permissions in one click.") },
        { id: "change", q: L("ماذا لو تغيّرت؟", "What if it changes?"), a: L("عدّل الملف فيُحدَّث لكل من يحمله.", "Edit the profile and everyone holding it updates.") }) },
    { key: "role_permissions", sidebar_key: "role_permissions", label: L("صلاحيات الأدوار", "Role Permissions"),
      intro: L("هنا تحدّد ما يستطيع كل دور رؤيته وتعديله في كل نوع من السجلات.", "Here you set what each role can view and edit on each kind of record."),
      used: L("تُطبّق في كل شاشة يفتحها العضو.", "Applied on every screen a member opens."),
      ask: L("لنضبط صلاحيات أول دور.", "Let's set the first role's permissions."),
      create_label: L("إضافة صلاحية", "Add permission"),
      fields: [{ key: "role", label: L("الدور", "Role"), type: "text", required: true, list: true }, { key: "record", label: L("نوع السجل", "Record type"), type: "text", list: true }, { key: "access", label: L("الوصول", "Access"), type: "select", list: true, options: [L("قراءة", "Read"), L("تعديل", "Write"), L("كامل", "Full")] }],
      help: twoHelp(
        { id: "level", q: L("ما مستويات الوصول؟", "What are the access levels?"), a: L("قراءة ترى فقط؛ تعديل تغيّر؛ كامل تنشئ وتحذف.", "Read sees only; Write edits; Full creates and deletes.") },
        { id: "default", q: L("ماذا لو تركتها؟", "What if I leave it?"), a: L("تُستخدم الإعدادات الافتراضية الآمنة.", "Safe defaults are used.") }) },
    { key: "members", sidebar_key: "members", label: L("الأعضاء", "Members"), data_module: true,
      chat_fields: ["name", "email", "position", "reports_to"],
      intro: L("الأعضاء هم فريقك الذين سيستخدمون النظام. لكل عضو منصب وملف دور ووحدة ومدير يرفع إليه.", "Members are your team who will use the system. Each has a position, a role profile, a unit, and a manager they report to."),
      used: L("تظهر دعواتهم عند الانطلاق، ويُسند العمل إليهم.", "Their invitations go out at go-live, and work is assigned to them."),
      ask: L("لنضف أول عضو في فريقك.", "Let's add your first team member."),
      create_label: L("إضافة عضو", "Add member"),
      example: L("لشركة سفر صغيرة: مدير عام، موظفا حجوزات، موظف دعم، محاسب.", "For a small travel firm: a GM, two booking agents, a support agent, an accountant."),
      fields: [
        nameField,
        { key: "email", label: L("البريد", "Email"), type: "email", required: true, list: true },
        { key: "unit", label: L("الوحدة", "Unit"), type: "text", list: true },
        { key: "position", label: L("المنصب", "Position"), type: "text", list: true },
        { key: "role_profile", label: L("ملف الدور", "Role profile"), type: "text", list: true },
        { key: "reports_to", label: L("يرفع إلى", "Reports to"), type: "text", list: true },
        { key: "skills", label: L("المهارات", "Skills"), type: "text", list: true },
      ],
      help: twoHelp(
        { id: "reports_to", q: L("فيمَ يُستخدم «يرفع إلى»؟", "What is 'Reports to' used for?"), a: L("يرسم خطّ الإدارة؛ يصعد التصعيد لأعلى هذا الخطّ.", "It draws the management line; escalation goes up this line.") },
        { id: "profile_team", q: L("الفرق بين ملف الدور والفريق؟", "Role profile vs. team?"), a: L("ملف الدور يمنح الصلاحيات؛ الفريق يجمع من يعمل معًا على العمل نفسه.", "A role profile grants permissions; a team groups who works together on the same work.") }) },
    { key: "teams", sidebar_key: "teams", label: L("الفِرق", "Teams"),
      intro: L("الفريق مجموعة من الأعضاء يعملون على نوع واحد من العمل — مثل فريق الحجوزات أو فريق الدعم.", "A team is a group of members who work on one kind of work — like the Bookings team or the Support team."),
      used: L("تختارها ملفّات الإسناد، ويصل إليها تصعيد مستوى الخدمة.", "Assignment profiles pick a team, and SLA escalation reaches them."),
      ask: L("لننشئ أول فريق.", "Let's create your first team."),
      create_label: L("إضافة فريق", "Add team"),
      draft: [L("فريق الحجوزات", "Bookings Team"), L("فريق الدعم", "Support Team")],
      fields: [nameField, { key: "unit", label: L("الوحدة", "Unit"), type: "text", list: true }, { key: "members", label: L("الأعضاء", "Members"), type: "number", list: true }, descField],
      help: twoHelp(
        { id: "vs_unit", q: L("فريق أم وحدة؟", "Team vs. unit?"), a: L("الوحدة قسم ثابت؛ الفريق مجموعة عمل قد تضمّ وحدات عدّة.", "A unit is a fixed department; a team is a working group that may span units.") },
        { id: "assign", q: L("كيف يُسند العمل للفريق؟", "How is work assigned to a team?"), a: L("عبر ملف الإسناد الذي يختار الفريق.", "Through the assignment profile that picks the team.") }) },
    { key: "user_permissions", sidebar_key: "user_permissions", label: L("صلاحيات المستخدمين", "User Permissions"),
      intro: L("هنا تقصر عضوًا على بيانات محدّدة — مثل رؤية وحدته فقط.", "Here you restrict a member to specific data — like seeing only their own unit."),
      used: L("تضيّق ما يراه العضو فوق صلاحيات دوره.", "They narrow what a member sees on top of their role permissions."),
      ask: L("لنضف أول قيد.", "Let's add your first restriction."),
      create_label: L("إضافة قيد", "Add restriction"),
      fields: [{ key: "member", label: L("العضو", "Member"), type: "text", required: true, list: true }, { key: "limit_to", label: L("يقتصر على", "Limited to"), type: "text", list: true }],
      help: twoHelp(
        { id: "vs_role", q: L("أليست الأدوار كافية؟", "Aren't roles enough?"), a: L("الأدوار تحدّد ماذا؛ هذه تحدّد أيّ السجلات بالضبط.", "Roles set what; these set exactly which records.") },
        { id: "skip", q: L("هل أتخطّاها؟", "Can I skip it?"), a: L("نعم، معظم الفرق تبدأ دون قيود إضافية.", "Yes, most teams start without extra restrictions.") }) },
    // ── the rest (dependency order) ──
    { key: "field_library", sidebar_key: "field_library", label: L("مكتبة الحقول", "Field Library"),
      intro: L("مكتبة الحقول هي النماذج التي يملؤها فريقك — مثل نموذج حجز أو طلب تأشيرة. تصمّم الأقسام والحقول مرّة، وتُعاد في كل مكان.", "The Field Library is the forms your team fills in — like a booking form or a visa request. You design the sections and fields once, and reuse them everywhere."),
      used: L("تظهر هذه النماذج عندما ينشئ فريقك حجزًا أو طلب تأشيرة.", "These forms appear when your team creates a booking or a visa request."),
      ask: L("لننشئ أول نموذج لك.", "Let's create your first form."),
      create_label: L("إنشاء نموذج حقول", "Create Field Preset"),
      example: L("لشركة سفر: «حجز سفر مؤسسي» بثلاثة أقسام — المسافر، الرحلة، ملاحظات.", "For a travel company: a 'Corporate Travel Booking' with three sections — Traveller, Trip, Notes."),
      draft: [L("حجز سفر مؤسسي", "Corporate Travel Booking"), L("طلب تأشيرة", "Visa Application"), L("تفاصيل المسافر", "Traveller Details")],
      fields: [nameField, descField, { key: "fields_count", label: L("الحقول", "Fields"), type: "number", list: true }],
      help: [
        { id: "wizard", q: L("ما وضع المعالج؟", "What is Wizard mode?"), a: L("يحوّل كل قسم إلى خطوة، فيملأ المستخدم النموذج على مراحل.", "It turns each section into a step, so the user fills the form stage by stage.") },
        { id: "sections", q: L("الأقسام والأعمدة؟", "Sections and columns?"), a: L("الأقسام تجمع الحقول؛ الأعمدة ترتّبها جنبًا إلى جنب.", "Sections group fields; columns lay them side by side.") },
        { id: "unique", q: L("ما معنى «فريد»؟", "What does Unique mean?"), a: L("يمنع تكرار القيمة نفسها في سجلّين — مثل بريد لا يتكرّر.", "It stops the same value appearing in two records — like an email that can't repeat."), example: L("مثال: اجعل «رقم الجواز» فريدًا كي لا يُسجَّل مسافر مرّتين.", "Example: make 'Passport number' unique so a traveller isn't entered twice.") },
        { id: "maxlen", q: L("ما «أقصى طول»؟", "What is max length?"), a: L("أقصى عدد من الحروف يقبله الحقل.", "The most characters the field will accept."), example: L("مثال: اجعل «الملاحظات» بحدّ ٢٠٠ حرف.", "Example: cap 'Notes' at 200 characters.") },
        { id: "conditions", q: L("ما «يظهر عندما / مطلوب عندما / للقراءة فقط عندما»؟", "What is Show when / Required when / Read-only when?"), a: L("قواعد تُظهر الحقل أو تجعله مطلوبًا أو للقراءة فقط حسب قيمة حقل آخر.", "Rules that show a field, make it required, or lock it based on another field's value."), example: L("مثال: أظهر «رقم التأشيرة» فقط عندما تكون الوجهة خارجية.", "Example: show 'Visa number' only when the destination is international.") },
      ] },
    { key: "calendars", sidebar_key: "calendars", label: L("التقاويم", "Calendars"),
      intro: L("التقاويم تحدّد ساعات عمل فريقك والعطلات. تُحسب عليها مواعيد مستوى الخدمة.", "Calendars set your team's working hours and holidays. Service-level deadlines are measured against them."),
      used: L("تُستخدم في سياسات مستوى الخدمة وجدولة المواعيد.", "Used in SLA policies and appointment scheduling."),
      ask: L("لننشئ أول تقويم.", "Let's create your first calendar."),
      create_label: L("إضافة تقويم", "Add calendar"),
      draft: [L("المكتب الرئيسي (الأحد–الخميس ٩–٦)", "Head office (Sun–Thu 9–6)"), L("مركز الاتصال (٢٤/٧)", "Call centre (24/7)"), L("ساعات رمضان", "Ramadan hours")],
      fields: [nameField, { key: "hours", label: L("الساعات", "Hours"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "why", q: L("لماذا أكثر من تقويم؟", "Why more than one calendar?"), a: L("لأن للفِرق ساعات مختلفة — المكتب والدعم على مدار الساعة.", "Because teams have different hours — office vs. 24/7 support.") },
        { id: "sla", q: L("كيف يرتبط بمستوى الخدمة؟", "How does it link to SLA?"), a: L("تُحسب مهل الخدمة ضمن ساعات العمل فقط.", "SLA deadlines count only within working hours.") }) },
    { key: "assignment_profile", sidebar_key: "assignment_profile", label: L("ملف الإسناد", "Assignment Profile"),
      intro: L("ملف الإسناد يقرّر مَن يتولّى كل عمل جديد — فريق بعينه أو بالتناوب أو حسب المهارة.", "The assignment profile decides who takes each new piece of work — a specific team, round-robin, or by skill."),
      used: L("يعمل لحظة إنشاء أي سجل جديد.", "It runs the moment any new record is created."),
      ask: L("لننشئ أول ملف إسناد.", "Let's create your first assignment profile."),
      create_label: L("إضافة ملف إسناد", "Add assignment profile"),
      fields: [nameField, { key: "team", label: L("الفريق", "Team"), type: "text", list: true }, { key: "strategy", label: L("الاستراتيجية", "Strategy"), type: "select", list: true, options: [L("بالتناوب", "Round-robin"), L("حسب المهارة", "By skill"), L("الأقل انشغالًا", "Least busy")] }],
      help: twoHelp(
        { id: "strategy", q: L("ما الاستراتيجية؟", "What is the strategy?"), a: L("طريقة الاختيار: بالتناوب، أو حسب المهارة، أو الأقل انشغالًا.", "How the person is picked: round-robin, by skill, or least busy.") },
        { id: "team", q: L("لماذا أختار فريقًا؟", "Why pick a team?"), a: L("يُسند العمل داخل هذا الفريق فقط.", "Work is assigned within that team only.") }) },
    { key: "notification_templates", sidebar_key: "notification_templates", label: L("قوالب الإشعارات", "Notification Templates"),
      intro: L("قوالب الإشعارات هي الرسائل الجاهزة التي يرسلها النظام تلقائيًا — مثل تأكيد حجز أو تذكير.", "Notification templates are the ready-made messages the system sends automatically — like a booking confirmation or a reminder."),
      used: L("تُرسل عبر البريد أو الرسائل عند أحداث معيّنة.", "Sent by email or message on certain events."),
      ask: L("لننشئ أول قالب.", "Let's create your first template."),
      create_label: L("إضافة قالب", "Add template"),
      draft: [L("تأكيد حجز", "Booking confirmation"), L("تذكير بالموعد", "Appointment reminder")],
      fields: [nameField, { key: "channel", label: L("القناة", "Channel"), type: "select", list: true, options: [L("بريد", "Email"), L("رسالة نصية", "SMS"), L("واتساب", "WhatsApp")] }, descField],
      help: twoHelp(
        { id: "vars", q: L("هل أدرج اسم العميل؟", "Can I insert the customer's name?"), a: L("نعم، تُدرج تفاصيل السجل تلقائيًا في الرسالة.", "Yes, record details are merged into the message automatically.") },
        { id: "when", q: L("متى تُرسل؟", "When is it sent?"), a: L("عند الحدث الذي تربطه به في مسار العمل.", "On the event you tie it to in a workflow.") }) },
    { key: "workflows", sidebar_key: "workflows", label: L("مسارات العمل", "Workflows"),
      intro: L("مسار العمل سلسلة خطوات يمرّ بها السجل — مثل طلب جديد ← قيد المعالجة ← مكتمل.", "A workflow is the series of steps a record moves through — like New ← In progress ← Done."),
      used: L("يحكم كيف تتقدّم الطلبات والمهام.", "It governs how requests and tasks progress."),
      ask: L("لننشئ أول مسار.", "Let's create your first workflow."),
      create_label: L("إضافة مسار", "Add workflow"),
      fields: [nameField, { key: "steps", label: L("الخطوات", "Steps"), type: "number", list: true }, descField],
      help: twoHelp(
        { id: "condition", q: L("ما الشروط؟", "What are conditions?"), a: L("قواعد تقرّر متى ينتقل السجل من خطوة لأخرى.", "Rules that decide when a record moves between steps.") },
        { id: "notify", q: L("هل يرسل إشعارًا؟", "Can it notify?"), a: L("نعم، اربط قالب إشعار بأي خطوة.", "Yes, tie a notification template to any step.") }) },
    { key: "playbooks", sidebar_key: "playbooks", label: L("أدلة العمل", "Playbooks"),
      intro: L("دليل العمل قائمة خطوات يتّبعها فريقك في موقف متكرّر — مثل التعامل مع شكوى.", "A playbook is a checklist your team follows in a recurring situation — like handling a complaint."),
      used: L("يظهر للفريق داخل السجل ليرشده خطوة بخطوة.", "It appears to the team inside the record to guide them step by step."),
      ask: L("لننشئ أول دليل.", "Let's create your first playbook."),
      create_label: L("إضافة دليل", "Add playbook"),
      fields: [nameField, descField],
      help: twoHelp(
        { id: "vs_wf", q: L("دليل أم مسار؟", "Playbook vs. workflow?"), a: L("المسار يغيّر حالة السجل؛ الدليل يرشد الشخص فقط.", "A workflow changes the record's state; a playbook just guides the person.") },
        { id: "when", q: L("متى أستخدمه؟", "When do I use it?"), a: L("للمواقف المتكرّرة التي تريد توحيد التعامل معها.", "For recurring situations you want handled consistently.") }) },
    { key: "surveys", sidebar_key: "surveys", label: L("الاستبيانات", "Surveys"),
      intro: L("الاستبيانات أسئلة ترسلها لعملائك لتقيس رضاهم بعد الخدمة.", "Surveys are questions you send customers to measure their satisfaction after a service."),
      used: L("تُرسل تلقائيًا عند إغلاق طلب أو تذكرة.", "Sent automatically when a request or ticket closes."),
      ask: L("لننشئ أول استبيان.", "Let's create your first survey."),
      create_label: L("إضافة استبيان", "Add survey"),
      fields: [nameField, { key: "questions", label: L("الأسئلة", "Questions"), type: "number", list: true }, descField],
      help: twoHelp(
        { id: "when", q: L("متى يُرسل؟", "When is it sent?"), a: L("عند الحدث الذي تختاره، كإغلاق التذكرة.", "On the event you choose, like a ticket closing.") },
        { id: "score", q: L("كيف أقرأ النتائج؟", "How do I read results?"), a: L("تظهر النتائج في لوحة نظرة عامة.", "Results appear on the Overview dashboard.") }) },
    { key: "sla_policies", sidebar_key: "sla_policies", label: L("سياسات مستوى الخدمة", "SLA Policies"),
      intro: L("سياسة مستوى الخدمة وعدٌ بالوقت — مثل الردّ خلال ساعة والحلّ خلال يوم. عند التأخّر يصعد الأمر للمدير.", "An SLA policy is a time promise — like reply within an hour, resolve within a day. When it's late, it escalates to a manager."),
      used: L("تُقاس على كل تذكرة وطلب خدمة.", "Measured on every ticket and service request."),
      ask: L("لننشئ أول سياسة.", "Let's create your first policy."),
      create_label: L("إضافة سياسة", "Add policy"),
      fields: [nameField, { key: "respond", label: L("مهلة الردّ", "Respond within"), type: "text", list: true }, { key: "resolve", label: L("مهلة الحلّ", "Resolve within"), type: "text", list: true }],
      help: twoHelp(
        { id: "escalation", q: L("ما التصعيد؟", "What is escalation?"), a: L("عند تجاوز المهلة يُنبَّه مدير العضو عبر خطّ «يرفع إلى».", "When the deadline passes, the member's manager is alerted up the 'Reports to' line.") },
        { id: "calendar", q: L("هل يحسب خارج الدوام؟", "Does it count after hours?"), a: L("لا، يُحسب ضمن ساعات التقويم فقط.", "No, it counts only within the calendar's hours.") }) },
    { key: "life_cycles", sidebar_key: "life_cycles", label: L("دورات الحياة", "Life Cycles"),
      intro: L("دورة الحياة هي الحالات التي يمرّ بها سجل من بدايته لنهايته، ومن يملك صلاحية كل انتقال.", "A life cycle is the states a record passes through from start to finish, and who may make each transition."),
      used: L("تحكم الحالات وصلاحيات تغييرها.", "It governs the states and who can change them."),
      ask: L("لننشئ أول دورة حياة.", "Let's create your first life cycle."),
      create_label: L("إضافة دورة حياة", "Add life cycle"),
      fields: [nameField, { key: "states", label: L("الحالات", "States"), type: "number", list: true }, descField],
      help: twoHelp(
        { id: "perm", q: L("مَن يغيّر الحالة؟", "Who changes the state?"), a: L("صلاحيات دورة الحياة تستخدم الأدوار والوحدات والفِرق.", "Life-cycle permissions use roles, units, and teams.") },
        { id: "vs_wf", q: L("دورة حياة أم مسار؟", "Life cycle vs. workflow?"), a: L("دورة الحياة تحدّد الحالات الممكنة؛ المسار يحرّك بينها.", "A life cycle defines the possible states; a workflow moves between them.") }) },
    { key: "routing", sidebar_key: "routing", label: L("التوجيه", "Routing"),
      intro: L("التوجيه يوزّع الرسائل الواردة على الفريق المناسب حسب القناة أو الموضوع.", "Routing sends incoming messages to the right team by channel or topic."),
      used: L("يعمل على كل رسالة تصل من القنوات.", "It runs on every message arriving from your channels."),
      ask: L("لننشئ أول قاعدة توجيه.", "Let's create your first routing rule."),
      create_label: L("إضافة قاعدة", "Add rule"),
      fields: [nameField, { key: "channel", label: L("القناة", "Channel"), type: "text", list: true }, { key: "to_team", label: L("إلى فريق", "To team"), type: "text", list: true }],
      help: twoHelp(
        { id: "order", q: L("ما ترتيب القواعد؟", "What order do rules run?"), a: L("من الأعلى للأسفل، وتُطبّق أول قاعدة مطابقة.", "Top to bottom; the first matching rule applies.") },
        { id: "default", q: L("ماذا لو لم تطابق؟", "What if none match?"), a: L("تذهب الرسالة للفريق الافتراضي.", "The message goes to the default team.") }) },
    { key: "channels", sidebar_key: "channels", label: L("القنوات", "Channels"),
      intro: L("القنوات هي الطرق التي يصلك بها عملاؤك — واتساب، البريد، الدردشة. تُربط هنا مرّة واحدة.", "Channels are the ways your customers reach you — WhatsApp, email, chat. You connect them here once."),
      used: L("تغذّي التوجيه والمحادثات في أومني.", "They feed routing and the conversations in Omni."),
      ask: L("لنربط أول قناة.", "Let's connect your first channel."),
      create_label: L("إضافة قناة", "Add channel"),
      fields: [nameField, { key: "kind", label: L("النوع", "Kind"), type: "select", list: true, options: [L("واتساب", "WhatsApp"), L("بريد", "Email"), L("دردشة", "Web chat")] }],
      help: twoHelp(
        { id: "connect", q: L("كيف تُربط القناة؟", "How is a channel connected?"), a: L("عبر موصّل يربط حسابك بالمنصّة.", "Through a connector that links your account to the platform.") },
        { id: "many", q: L("عدّة قنوات من النوع نفسه؟", "Several of the same kind?"), a: L("نعم، يمكن ربط أكثر من رقم أو بريد.", "Yes, you can connect more than one number or inbox.") }) },
    { key: "connectors", sidebar_key: "connectors", label: L("الموصّلات", "Connectors"),
      intro: L("الموصّلات تربط نظامك بأدوات خارجية — بوّابة دفع أو مزوّد رسائل.", "Connectors link your system to outside tools — a payment gateway or a messaging provider."),
      used: L("تمكّن القنوات والمدفوعات والمزامنة.", "They power channels, payments, and syncing."),
      ask: L("لنضف أول موصّل.", "Let's add your first connector."),
      create_label: L("إضافة موصّل", "Add connector"),
      fields: [nameField, { key: "provider", label: L("المزوّد", "Provider"), type: "text", list: true }, { key: "status", label: L("الحالة", "Status"), type: "select", list: true, options: [L("متّصل", "Connected"), L("غير متّصل", "Not connected")] }],
      help: twoHelp(
        { id: "safe", q: L("هل بياناتي آمنة؟", "Is my data safe?"), a: L("تُحفظ المفاتيح مشفّرة ولا تظهر بعد الحفظ.", "Keys are stored encrypted and hidden after saving.") },
        { id: "vs_channel", q: L("موصّل أم قناة؟", "Connector vs. channel?"), a: L("الموصّل يربط المزوّد؛ القناة تستخدمه لاستقبال الرسائل.", "A connector links the provider; a channel uses it to receive messages.") }) },
  ],
};

// ═══════════════════════════════════════ ServeFast helpers ═══════════════════════════════════════
const cfgStep = (app: string): ModuleStep => ({
  key: "configuration", sidebar_key: "configuration", label: L("الإعدادات", "Configuration"),
  intro: L("الإعدادات تضبط الأساسيات لهذا التطبيق — دورة الحياة الافتراضية ومستوى الخدمة وشجرة التوجيه. كل نوع وتصنيف جديد يبدأ منها.", "Configuration sets the basics for this app — the default life cycle, SLA, and routing tree. Every new type and category starts from these."),
  used: L("تُطبَّق على كل سجل جديد في هذا التطبيق.", "Applied to every new record in this app."),
  ask: L("لنضبط إعدادات هذا التطبيق.", "Let's set this app's configuration."),
  create_label: L("حفظ الإعدادات", "Save configuration"),
  fields: [
    { key: "life_cycle", label: L("دورة الحياة الافتراضية", "Default life cycle"), type: "text", list: true },
    { key: "sla", label: L("سياسة مستوى الخدمة", "SLA policy"), type: "text", list: true },
    { key: "routing", label: L("شجرة التوجيه", "Routing tree"), type: "text", list: true },
  ],
  help: twoHelp(
    { id: "why_first", q: L("لماذا الإعدادات أولًا؟", "Why Configuration first?"), a: L("لأنها تحدّد الافتراضيات التي يرثها كل نوع وتصنيف تنشئه بعدها.", "Because it sets the defaults every type and category you create next will inherit.") },
    { id: "change", q: L("هل أغيّرها لاحقًا؟", "Can I change it later?"), a: L("نعم، لكن الأفضل ضبطها أولًا لتبدأ العناصر منها.", "Yes, but it's best to set it first so items start from it.") }),
});
const typesStep = (): ModuleStep => ({
  key: "task_types", sidebar_key: "task_types", label: L("أنواع المهام", "Task Types"),
  intro: L("أنواع المهام هي الأعمال التي يتابعها فريقك داخل كل سجل — مثل اتصال أو متابعة أو زيارة.", "Task types are the pieces of work your team tracks inside each record — like Call, Follow-up, or Visit."),
  used: L("تظهر عند إضافة مهمة إلى أي سجل.", "They appear when adding a task to any record."),
  ask: L("لنضف أول نوع مهمة.", "Let's add your first task type."),
  create_label: L("إضافة نوع", "Add type"),
  draft: [L("اتصال", "Call"), L("متابعة", "Follow-up"), L("زيارة", "Visit")],
  fields: [nameField, descField],
  help: twoHelp(
    { id: "why", q: L("لماذا أنواع المهام؟", "Why task types?"), a: L("لتوحيد أعمال فريقك وقياسها في التقارير.", "To standardise your team's work and measure it in reports.") },
    { id: "default", q: L("هل هناك افتراضي؟", "Is there a default?"), a: L("نعم، إن تخطّيت تُستخدم أنواع عامّة.", "Yes, if you skip, generic types are used.") }),
});

// ═══════════════════════════════════════ CRM ═══════════════════════════════════════
const CRM: AppDef = {
  key: "crm",
  name: L("إدارة علاقات العملاء", "CRM"),
  logo_key: "crm",
  pkg: "servefast",
  sidebar: [
    { key: "overview", label: L("نظرة عامة", "Overview"), icon: "LayoutGrid" },
    { key: "contacts", label: L("جهات الاتصال", "Contacts"), icon: "Contact" },
    { key: "organizations", label: L("المؤسسات", "Organizations"), icon: "Building2" },
    { key: "leads", label: L("العملاء المحتملون", "Leads"), icon: "UserPlus" },
    { key: "deals", label: L("الصفقات", "Deals"), icon: "Handshake" },
    { key: "task_types", label: L("أنواع المهام", "Task Types"), icon: "ListChecks" },
    { key: "activities", label: L("الأنشطة", "Activities"), icon: "Activity", expandable: true },
    { key: "data_quality", label: L("جودة البيانات", "Data Quality"), icon: "ShieldCheck", expandable: true },
    { key: "selling_rules", label: L("قواعد البيع", "Selling Rules"), icon: "Scale", expandable: true },
    { key: "commission", label: L("العمولة والإحالة", "Commission & Referral"), icon: "BadgePercent" },
    { key: "proposals", label: L("العروض", "Proposals"), icon: "FileText" },
    { key: "proposal_templates", label: L("قوالب العروض", "Proposal Templates"), icon: "FileStack" },
    { key: "configuration", label: L("الإعدادات", "Configuration"), icon: "Settings" },
  ],
  steps: [
    cfgStep("crm"),
    { key: "lead_types", sidebar_key: "leads", tab: L("أنواع العملاء", "Lead Types"), label: L("أنواع العملاء المحتملين", "Lead Types"),
      intro: L("أنواع العملاء المحتملين تصنّف من أين جاء العميل — وارد، صادر، إحالة.", "Lead types classify where a lead came from — inbound, outbound, referral."),
      used: L("تظهر على كل عميل محتمل وفي التقارير.", "Shown on every lead and in reports."),
      ask: L("لنضف أول نوع.", "Let's add your first type."),
      create_label: L("إضافة نوع", "Add type"),
      draft: [L("وارد", "Inbound"), L("صادر", "Outbound"), L("إحالة", "Referral")],
      fields: [nameField, descField],
      help: twoHelp(
        { id: "why", q: L("لماذا أصنّف؟", "Why classify?"), a: L("لتعرف أيّ مصدر يجلب أفضل العملاء.", "To learn which source brings the best leads.") },
        { id: "default", q: L("هل هناك افتراضي؟", "Any defaults?"), a: L("نعم، وارد وصادر وإحالة جاهزة.", "Yes, inbound, outbound, and referral are ready.") }) },
    { key: "deal_types", sidebar_key: "deals", tab: L("أنواع الصفقات", "Deal Types"), label: L("أنواع الصفقات", "Deal Types"),
      intro: L("أنواع الصفقات تصنّف فرص البيع — جديدة، تجديد، ترقية.", "Deal types classify your sales — New, Renewal, Upsell."),
      used: L("تظهر على كل صفقة وفي مسار المبيعات.", "Shown on every deal and in the pipeline."),
      ask: L("لنضف أول نوع صفقة.", "Let's add your first deal type."),
      create_label: L("إضافة نوع", "Add type"),
      draft: [L("جديدة", "New"), L("تجديد", "Renewal"), L("ترقية", "Upsell")],
      fields: [nameField, descField],
      help: twoHelp(
        { id: "why", q: L("لماذا أنواع الصفقات؟", "Why deal types?"), a: L("لقياس مصدر إيرادك: جديد أم تجديد.", "To measure where revenue comes from: new vs. renewal.") },
        { id: "pipeline", q: L("هل تؤثّر في المسار؟", "Do they affect the pipeline?"), a: L("تساعد في تصفية المسار وقراءته.", "They help filter and read the pipeline.") }) },
    typesStep(),
    { key: "selling_rules", sidebar_key: "selling_rules", label: L("قواعد البيع", "Selling Rules"),
      intro: L("قواعد البيع تضبط حدودًا على الصفقات — مثل أقصى خصم أو موافقة مطلوبة فوق مبلغ.", "Selling rules set limits on deals — like a maximum discount or an approval required above an amount."),
      used: L("تُطبّق عند إنشاء صفقة أو تعديلها.", "Applied when a deal is created or edited."),
      ask: L("لنضف أول قاعدة.", "Let's add your first rule."),
      create_label: L("إضافة قاعدة", "Add rule"),
      fields: [nameField, { key: "limit", label: L("الحدّ", "Limit"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "approval", q: L("ما قاعدة الموافقة؟", "What is an approval rule?"), a: L("تطلب موافقة مدير قبل تجاوز حدّ معيّن.", "It requires a manager's approval before passing a set limit.") },
        { id: "skip", q: L("هل أتخطّاها؟", "Can I skip it?"), a: L("نعم، ابدأ دون قيود وأضفها لاحقًا.", "Yes, start without limits and add them later.") }) },
    { key: "commission", sidebar_key: "commission", label: L("العمولة والإحالة", "Commission & Referral"),
      intro: L("هنا تحدّد كيف تُحسب عمولات المبيعات ومكافآت الإحالة.", "Here you set how sales commissions and referral rewards are calculated."),
      used: L("تُحسب تلقائيًا عند إغلاق الصفقة.", "Calculated automatically when a deal closes."),
      ask: L("لنضف أول خطة.", "Let's add your first plan."),
      create_label: L("إضافة خطة", "Add plan"),
      fields: [nameField, { key: "rate", label: L("النسبة", "Rate"), type: "text", list: true }, descField],
      help: twoHelp(
        { id: "how", q: L("كيف تُحسب؟", "How is it calculated?"), a: L("كنسبة من قيمة الصفقة المغلقة.", "As a percentage of the closed deal's value.") },
        { id: "referral", q: L("ما الإحالة؟", "What is referral?"), a: L("مكافأة لمن يجلب عميلًا جديدًا.", "A reward for whoever brings a new customer.") }) },
    { key: "proposal_templates", sidebar_key: "proposal_templates", label: L("قوالب العروض", "Proposal Templates"),
      intro: L("قوالب العروض هي عروض أسعار جاهزة تملؤها بسرعة وترسلها للعميل.", "Proposal templates are ready-made quotes you fill quickly and send to a customer."),
      used: L("تُستخدم عند إنشاء عرض من صفقة.", "Used when creating a proposal from a deal."),
      ask: L("لننشئ أول قالب.", "Let's create your first template."),
      create_label: L("إضافة قالب", "Add template"),
      draft: [L("باقة سفر مؤسسي", "Corporate travel package"), L("خدمة تأشيرات", "Visa service")],
      fields: [nameField, descField],
      help: twoHelp(
        { id: "why", q: L("لماذا قالب؟", "Why a template?"), a: L("لتوحيد عروضك وتسريع إرسالها.", "To standardise your quotes and send them faster.") },
        { id: "edit", q: L("هل أعدّله لكل عميل؟", "Can I tweak per customer?"), a: L("نعم، القالب نقطة بداية تعدّلها بحرّية.", "Yes, the template is a starting point you edit freely.") }) },
    { key: "organizations", sidebar_key: "organizations", label: L("المؤسسات", "Organizations"), data_module: true,
      intro: L("المؤسسات هي الشركات التي تتعامل معها. ترتبط بها جهات الاتصال والصفقات.", "Organizations are the companies you deal with. Contacts and deals link to them."),
      used: L("تظهر على جهات الاتصال والصفقات والعروض.", "Shown on contacts, deals, and proposals."),
      ask: L("لنضف أول مؤسسة.", "Let's add your first organization."),
      create_label: L("إضافة مؤسسة", "Add organization"),
      fields: [nameField, { key: "industry", label: L("القطاع", "Industry"), type: "text", list: true }, { key: "city", label: L("المدينة", "City"), type: "text", list: true }],
      help: twoHelp(
        { id: "vs_contact", q: L("مؤسسة أم جهة اتصال؟", "Organization vs. contact?"), a: L("المؤسسة شركة؛ جهة الاتصال شخص داخلها.", "An organization is a company; a contact is a person inside it.") },
        { id: "upload", q: L("هل أرفع ملفًا؟", "Can I upload a file?"), a: L("نعم، ارفع ملف CSV أو Excel وسأطابق الأعمدة.", "Yes, upload a CSV or Excel and I'll map the columns.") }) },
    { key: "contacts", sidebar_key: "contacts", label: L("جهات الاتصال", "Contacts"), data_module: true,
      intro: L("جهات الاتصال هم الأشخاص الذين تتعامل معهم — بأسمائهم وبريدهم وهواتفهم ومؤسساتهم.", "Contacts are the people you deal with — their names, emails, phones, and organizations."),
      used: L("تظهر على العملاء المحتملين والصفقات والمحادثات.", "Shown on leads, deals, and conversations."),
      ask: L("لنضف أول جهة اتصال.", "Let's add your first contact."),
      create_label: L("إضافة جهة اتصال", "Add Contact"),
      example: L("لشركة سفر: مدير مشتريات في شركة عميلة، باسمه وبريده وهاتفه.", "For a travel firm: a procurement manager at a client company, with their name, email, and phone."),
      fields: [
        nameField,
        { key: "email", label: L("البريد", "Email"), type: "email", required: true, list: true },
        { key: "phone", label: L("الهاتف", "Phone"), type: "phone", list: true },
        { key: "organization", label: L("المؤسسة", "Organization"), type: "text", list: true },
      ],
      help: twoHelp(
        { id: "org_auto", q: L("ماذا لو لم تكن المؤسسة موجودة؟", "What if the organization doesn't exist?"), a: L("أنشئها تلقائيًا وأربطها بجهة الاتصال.", "I create it automatically and link it to the contact.") },
        { id: "upload", q: L("كيف أرفع قائمتي؟", "How do I upload my list?"), a: L("ارفع ملف CSV أو Excel وسأعرض بطاقة مطابقة الأعمدة.", "Upload a CSV or Excel and I'll show a column-mapping card.") }) },
    { key: "leads_deals", sidebar_key: "leads", label: L("العملاء والصفقات", "Leads and Deals"), data_module: true,
      intro: L("هنا تُدخل عملاءك المحتملين وصفقاتك المفتوحة الحالية لتبدأ من حيث أنت.", "Here you bring in your current open leads and deals so you start where you are."),
      used: L("تملأ مسار المبيعات وتظهر في النظرة العامة.", "They fill the sales pipeline and show in the Overview."),
      ask: L("لنُدخل أول عميل محتمل.", "Let's bring in your first lead."),
      create_label: L("إضافة عميل محتمل", "Add Lead"),
      fields: [{ key: "contact", label: L("جهة الاتصال", "Contact"), type: "text", required: true, list: true }, { key: "type", label: L("النوع", "Type"), type: "text", list: true }, { key: "organization", label: L("المؤسسة", "Organization"), type: "text", list: true }, { key: "status", label: L("الحالة", "Status"), type: "select", list: true, options: [L("نشط", "Working"), L("مؤهّل", "Qualified"), L("رعاية", "Nurture")] }],
      help: twoHelp(
        { id: "open", q: L("أيّ الصفقات أُدخل؟", "Which deals do I bring in?"), a: L("المفتوحة فقط؛ المغلقة ليست ضرورية الآن.", "Only open ones; closed deals aren't needed now.") },
        { id: "upload", q: L("هل أرفعها؟", "Can I upload them?"), a: L("نعم، ارفع ملفًا وسأطابق الأعمدة.", "Yes, upload a file and I'll map the columns.") }) },
  ],
};

// ═══════════════════════════════════════ Tickets ═══════════════════════════════════════
const catStep = (draftItems: Loc[]): ModuleStep => ({
  key: "categories", sidebar_key: "categories", label: L("التصنيفات", "Categories"),
  intro: L("التصنيفات تنظّم ما يصلك حسب الموضوع — مثل شكوى أو استفسار أو طلب دعم.", "Categories organise what comes in by topic — like Complaint, Enquiry, or Support request."),
  used: L("تظهر على كل سجل وتوجّهه للفريق المناسب.", "They appear on each record and route it to the right team."),
  ask: L("لنضف أول تصنيف.", "Let's add your first category."),
  create_label: L("إضافة تصنيف", "Add category"),
  draft: draftItems,
  fields: [nameField, { key: "team", label: L("الفريق", "Team"), type: "text", list: true }, descField],
  help: twoHelp(
    { id: "why", q: L("لماذا أصنّف؟", "Why categorise?"), a: L("لتوجيه العمل بسرعة وقياسه حسب النوع.", "To route work fast and measure it by type.") },
    { id: "sub", q: L("هل هناك تصنيفات فرعية؟", "Are there sub-categories?"), a: L("نعم، يمكن تعشيش التصنيفات في شجرة.", "Yes, categories can nest in a tree.") }),
});
const TICKETS: AppDef = {
  key: "tickets",
  name: L("إدارة التذاكر", "Tickets Management"),
  logo_key: "ticket-management",
  pkg: "servefast",
  sidebar: [
    { key: "overview", label: L("نظرة عامة", "Overview"), icon: "LayoutGrid" },
    { key: "categories", label: L("التصنيفات", "Categories"), icon: "Tag" },
    { key: "tickets", label: L("التذاكر", "Tickets"), icon: "Ticket" },
    { key: "task_types", label: L("أنواع المهام", "Task Types"), icon: "ListChecks" },
    { key: "configuration", label: L("الإعدادات", "Configuration"), icon: "Settings" },
  ],
  steps: [
    cfgStep("tickets"),
    catStep([L("شكوى", "Complaint"), L("استفسار", "Enquiry"), L("طلب دعم", "Support request")]),
    typesStep(),
    { key: "tickets", sidebar_key: "tickets", label: L("التذاكر", "Tickets"), data_module: true,
      intro: L("هنا تُدخل تذاكرك المفتوحة الحالية لتبدأ من حيث أنت.", "Here you bring in your current open tickets so you start where you are."),
      used: L("تملأ قائمة التذاكر ولوحة النظرة العامة.", "They fill the tickets list and the Overview dashboard."),
      ask: L("لنُدخل أول تذكرة.", "Let's bring in your first ticket."),
      create_label: L("إضافة تذكرة", "Add ticket"),
      fields: [{ key: "subject", label: L("الموضوع", "Subject"), type: "text", required: true, list: true }, { key: "category", label: L("التصنيف", "Category"), type: "text", list: true }, { key: "status", label: L("الحالة", "Status"), type: "select", list: true, options: [L("مفتوحة", "Open"), L("قيد المعالجة", "In progress"), L("مغلقة", "Closed")] }],
      help: twoHelp(
        { id: "open", q: L("أيّ التذاكر أُدخل؟", "Which tickets?"), a: L("المفتوحة فقط؛ المغلقة ليست ضرورية.", "Open ones only; closed ones aren't needed.") },
        { id: "upload", q: L("هل أرفعها؟", "Can I upload them?"), a: L("نعم، ارفع ملفًا وسأطابق الأعمدة.", "Yes, upload a file and I'll map the columns.") }) },
  ],
};

// ═══════════════════════════════════════ Services ═══════════════════════════════════════
const SERVICES: AppDef = {
  key: "services",
  name: L("إدارة الخدمات", "Services Management"),
  logo_key: "service-management",
  pkg: "servefast",
  sidebar: [
    { key: "overview", label: L("نظرة عامة", "Overview"), icon: "LayoutGrid" },
    { key: "categories", label: L("التصنيفات", "Categories"), icon: "Tag" },
    { key: "service_requests", label: L("طلبات الخدمة", "Service Requests"), icon: "ShoppingCart" },
    { key: "task_types", label: L("أنواع المهام", "Task Types"), icon: "ListChecks" },
    { key: "configuration", label: L("الإعدادات", "Configuration"), icon: "Settings" },
  ],
  steps: [
    cfgStep("services"),
    catStep([L("صيانة", "Maintenance"), L("تركيب", "Installation"), L("استشارة", "Consultation")]),
    typesStep(),
    { key: "service_requests", sidebar_key: "service_requests", label: L("طلبات الخدمة", "Service Requests"), data_module: true,
      intro: L("هنا تُدخل طلبات الخدمة المفتوحة الحالية لتبدأ من حيث أنت.", "Here you bring in your current open service requests so you start where you are."),
      used: L("تملأ قائمة الطلبات ولوحة النظرة العامة.", "They fill the requests list and the Overview dashboard."),
      ask: L("لنُدخل أول طلب خدمة.", "Let's bring in your first service request."),
      create_label: L("إضافة طلب", "Add request"),
      fields: [{ key: "subject", label: L("الموضوع", "Subject"), type: "text", required: true, list: true }, { key: "category", label: L("التصنيف", "Category"), type: "text", list: true }, { key: "status", label: L("الحالة", "Status"), type: "select", list: true, options: [L("مفتوح", "Open"), L("قيد التنفيذ", "On it"), L("مغلق", "Closed")] }],
      help: twoHelp(
        { id: "open", q: L("أيّ الطلبات أُدخل؟", "Which requests?"), a: L("المفتوحة فقط.", "Open ones only.") },
        { id: "upload", q: L("هل أرفعها؟", "Can I upload them?"), a: L("نعم، ارفع ملفًا وسأطابق الأعمدة.", "Yes, upload a file and I'll map the columns.") }) },
  ],
};

// ═══════════════════════════════════════ Omni-Channels ═══════════════════════════════════════
const OMNI: AppDef = {
  key: "omni",
  name: L("إدارة القنوات الموحّدة", "Omni-Channels Management"),
  logo_key: "omnichannel",
  pkg: "servefast",
  sidebar: [
    { key: "overview", label: L("نظرة عامة", "Overview"), icon: "LayoutGrid" },
    { key: "chats", label: L("المحادثات", "Chats"), icon: "MessageCircle" },
    { key: "comments", label: L("التعليقات", "Comments"), icon: "MessageSquare" },
    { key: "task_types", label: L("أنواع المهام", "Task Types"), icon: "ListChecks" },
    { key: "quick_replies", label: L("الردود السريعة", "Quick Replies"), icon: "Zap" },
    { key: "configuration", label: L("الإعدادات", "Configuration"), icon: "Settings" },
  ],
  steps: [
    cfgStep("omni"),
    typesStep(),
    { key: "quick_replies", sidebar_key: "quick_replies", label: L("الردود السريعة", "Quick Replies"),
      intro: L("الردود السريعة هي رسائل جاهزة يرسلها فريقك بنقرة في المحادثات — مثل تحية أو ساعات العمل.", "Quick replies are ready-made messages your team sends with one click in conversations — like a greeting or your opening hours."),
      used: L("تظهر لفريقك داخل نافذة المحادثة.", "They appear to your team inside the chat window."),
      ask: L("لنضف أول ردّ سريع.", "Let's add your first quick reply."),
      create_label: L("إضافة ردّ", "Add reply"),
      draft: [L("تحية", "Greeting"), L("ساعات العمل", "Opening hours"), L("شكرًا", "Thanks")],
      fields: [nameField, { key: "text", label: L("النصّ", "Text"), type: "textarea", list: true }],
      help: twoHelp(
        { id: "vars", q: L("هل أدرج اسم العميل؟", "Can I insert the name?"), a: L("نعم، يُدرج اسم العميل تلقائيًا.", "Yes, the customer's name is merged automatically.") },
        { id: "why", q: L("لماذا الردود السريعة؟", "Why quick replies?"), a: L("لترد أسرع وبنبرة موحّدة.", "To reply faster and in a consistent tone.") }) },
  ],
};

export const IMPL_PLAN: AppDef[] = [SAYR, CRM, TICKETS, SERVICES, OMNI];

export const planApp = (key?: string): AppDef | undefined => IMPL_PLAN.find((a) => a.key === key);
export const planStep = (appKey?: string, stepKey?: string): ModuleStep | undefined =>
  planApp(appKey)?.steps.find((s) => s.key === stepKey);
/** The flat ordered list of (app, step) pairs — the single journey through the plan. */
export const planSequence = (): { app: AppDef; step: ModuleStep }[] =>
  IMPL_PLAN.flatMap((app) => app.steps.map((step) => ({ app, step })));
