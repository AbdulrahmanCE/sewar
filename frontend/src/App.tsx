import { lazy, Suspense } from "react";
import { PageSkeleton } from "@/components/layouts/PageSkeleton";
import { Routes, Route, Navigate, useParams } from "react-router-dom";
import { AppShell } from "@/components/layouts/AppShell";
import { FullScreenLayout } from "@/components/layouts/FullScreenLayout";
import { PublicLayout } from "@/components/layouts/PublicLayout";
import { ImplShell } from "@/components/layouts/WorkspaceAppShell";
import { BuilderShell } from "@/components/layouts/BuilderShell";
import { SystemShell } from "@/components/layouts/SystemShell";
import { RouteGuard } from "@/components/rbac/RouteGuard";
import SignIn from "@/pages/auth/SignIn";
import TwoStep from "@/pages/auth/TwoStep";
import ForgotFlow from "@/pages/auth/ForgotFlow";
import Invite from "@/pages/auth/Invite";
import { SessionExpired, Locked, InviteExpired, NoAccess } from "@/pages/auth/AuthScreens";
import NotFound from "@/pages/NotFound";

/** Redirect an old /build/:appId/<x> or /build/apps/:appId/<x> path to the matching project tab. */
function ProjectTabRedirect({ tab }: { tab: string }) {
  const { appId = "" } = useParams();
  return <Navigate to={tab ? `/projects/${appId}/${tab}` : `/projects/${appId}`} replace />;
}

// Console pages (inside the Sewar AppShell)
const Overview = lazy(() => import("@/pages/overview/Overview"));
const MySite = lazy(() => import("@/pages/site/MySite"));
const ServerBackups = lazy(() => import("@/pages/server/ServerBackups"));
const Plan = lazy(() => import("@/pages/subscription/Plan"));
const Coins = lazy(() => import("@/pages/subscription/Coins"));
const MyApps = lazy(() => import("@/pages/build/MyApps"));
const BuilderHome = lazy(() => import("@/pages/build/BuilderHome"));
const Published = lazy(() => import("@/pages/build/Published"));
const ProjectPage = lazy(() => import("@/pages/projects/ProjectPage"));
const Requests = lazy(() => import("@/pages/support/Requests"));
const NewRequest = lazy(() => import("@/pages/support/NewRequest"));
const RequestPage = lazy(() => import("@/pages/support/RequestPage"));
const Marketplace = lazy(() => import("@/pages/marketplace/Marketplace"));
const MarketplaceDetail = lazy(() => import("@/pages/marketplace/MarketplaceDetail"));
const AgentTeam = lazy(() => import("@/pages/agents/AgentTeam"));
const MarketplaceAI = lazy(() => import("@/pages/marketplace/MarketplaceAI"));
const HirePage = lazy(() => import("@/pages/agents/HirePage"));
const AgentPage = lazy(() => import("@/pages/agents/AgentPage"));
const ModifyChat = lazy(() => import("@/pages/agents/ModifyChat"));
const AICredits = lazy(() => import("@/pages/agents/AICredits"));
const AiLogs = lazy(() => import("@/pages/ai/AiLogs"));
const AiConversation = lazy(() => import("@/pages/ai/AiConversation"));
const ImplementationPage = lazy(() => import("@/pages/implementation/ImplementationPage"));
const ImplBRD = lazy(() => import("@/pages/implementation/ImplBRD"));
const ImplRelease = lazy(() => import("@/pages/implementation/ImplRelease"));
const Payments = lazy(() => import("@/pages/billing/Payments"));
const SettingsProfile = lazy(() => import("@/pages/settings/Profile"));
const SettingsNotifications = lazy(() => import("@/pages/settings/Notifications"));
const SettingsSecurity = lazy(() => import("@/pages/settings/Security"));
const SettingsCompany = lazy(() => import("@/pages/settings/Company"));
const SettingsPaymentMethods = lazy(() => import("@/pages/settings/PaymentMethods"));
const AddToPlan = lazy(() => import("@/pages/billing/AddToPlan"));
const InvoicePage = lazy(() => import("@/pages/billing/InvoicePage"));
const SLA = lazy(() => import("@/pages/support/SLA"));
const Sessions = lazy(() => import("@/pages/support/Sessions"));
const PrototypeControls = lazy(() => import("@/pages/PrototypeControls"));

// Public landing + customer onboarding entry (O1 — no sidebar)
const Landing = lazy(() => import("@/pages/landing/Landing"));
const Start = lazy(() => import("@/pages/onboarding/StartFlow"));

// Full-screen surfaces (no sidebar — brief §4.3)
const BuildScreen = lazy(() => import("@/pages/build/BuildScreen"));
const PreviewStandalone = lazy(() => import("@/pages/build/PreviewStandalone"));
const AddApp = lazy(() => import("@/pages/build/AddApp"));
const ImplWorkspace = lazy(() => import("@/pages/implementation/Workspace"));

// "Your system" (/system/*) — own shell, opened in a new tab
const Launcher = lazy(() => import("@/pages/system/Launcher"));
const MyWork = lazy(() => import("@/pages/system/MyWork"));
const SystemApp = lazy(() => import("@/pages/system/SystemApp"));
const SenaiyLogs = lazy(() => import("@/pages/system/SenaiyLogs"));
const SystemMembers = lazy(() => import("@/pages/system/SystemMembers"));
const SayrUserPermissions = lazy(() => import("@/pages/system/SayrUserPermissions"));
const SayrIntegrations = lazy(() => import("@/pages/system/SayrIntegrations"));
const Conversation = lazy(() => import("@/pages/system/Conversation"));
const SystemPortal = lazy(() => import("@/pages/system/SystemPortal"));
const SystemSite = lazy(() => import("@/pages/system/SystemSite"));

export default function App() {
  return (
    <Routes>
      {/* Auth (A1) */}
      <Route path="/signin" element={<SignIn />} />
      <Route path="/signin/verify" element={<TwoStep />} />
      <Route path="/forgot" element={<ForgotFlow />} />
      <Route path="/forgot/code" element={<ForgotFlow />} />
      <Route path="/forgot/new" element={<ForgotFlow />} />
      <Route path="/forgot/done" element={<ForgotFlow />} />
      <Route path="/invite/expired" element={<InviteExpired />} />
      <Route path="/invite/:token" element={<Invite />} />
      <Route path="/signed-out" element={<Navigate to="/signin?bye=1" replace />} />
      <Route path="/session-expired" element={<SessionExpired />} />
      <Route path="/locked" element={<Locked />} />
      <Route path="/no-access" element={<NoAccess />} />
      {/* Old auth paths → new ones */}
      <Route path="/login" element={<Navigate to="/signin" replace />} />
      <Route path="/forgot-password" element={<Navigate to="/forgot" replace />} />
      <Route path="/reset-password" element={<Navigate to="/forgot/new" replace />} />
      <Route path="/register" element={<Navigate to="/start" replace />} />

      {/* A project's own preview at its own address (B6 §4.3) — full screen, no Sewar/BuildFast chrome */}
      <Route path="/preview/:appId" element={<Suspense fallback={<PageSkeleton />}><PreviewStandalone /></Suspense>} />

      {/* O1 — the public landing page + customer-onboarding entry (no Sewar sidebar, scrollable) */}
      <Route element={<PublicLayout />}>
        <Route index element={<Landing />} />
        <Route path="start" element={<Start />} />
        <Route path="start/welcome" element={<Start />} />
      </Route>

      {/* Sewar console */}
      <Route element={<RouteGuard><AppShell /></RouteGuard>}>
        <Route path="overview" element={<Overview />} />
        <Route path="my-site" element={<MySite />} />
        <Route path="implementation" element={<Navigate to="/system/apps/senaiy-implementation" replace />} />
        <Route path="server-backups" element={<Navigate to="/my-site" replace />} />
        <Route path="subscription/execution" element={<Navigate to="/implementation" replace />} />
        <Route path="prototype-controls" element={<PrototypeControls />} />

        {/* Projects list redirects into the Sewar App Builder app (I2) */}
        <Route path="projects" element={<Navigate to="/system/apps/sewar-app-builder/projects" replace />} />
        <Route path="projects/:appId/versions/compare" element={<Navigate to="/system/apps/sewar-app-builder" replace />} />
        <Route path="projects/:appId/reviews" element={<Navigate to="/system/apps/sewar-app-builder" replace />} />

        {/* Billing (R1 canonical; R3 rebuilds) */}
        <Route path="billing" element={<Navigate to="/billing/plan" replace />} />
        <Route path="billing/plan" element={<Plan />} />
        <Route path="billing/plan/add/:itemId" element={<AddToPlan />} />
        <Route path="marketplace/:itemId" element={<MarketplaceDetail />} />
        <Route path="billing/coins" element={<Coins />} />
        <Route path="billing/payments" element={<Payments />} />
        <Route path="billing/payments/:id" element={<InvoicePage />} />

        {/* Settings (P1 §3) — Company and Payment methods are admin-only (guarded in the sidebar; routes stay reachable) */}
        <Route path="settings" element={<Navigate to="/settings/profile" replace />} />
        <Route path="settings/profile" element={<SettingsProfile />} />
        <Route path="settings/notifications" element={<SettingsNotifications />} />
        <Route path="settings/security" element={<SettingsSecurity />} />
        <Route path="settings/company" element={<SettingsCompany />} />
        <Route path="settings/payment-methods" element={<SettingsPaymentMethods />} />
        {/* Redirects from the old pages */}
        <Route path="profile" element={<Navigate to="/settings/profile" replace />} />
        <Route path="billing/settings" element={<Navigate to="/settings/payment-methods" replace />} />

        {/* Support (R1 canonical; R4 rebuilds — an expert request is a support request) */}
        {/* Help (was Support) — live routes under /help, with redirects from the old /support/… */}
        <Route path="help" element={<Navigate to="/help/requests" replace />} />
        <Route path="help/requests" element={<Requests />} />
        <Route path="help/requests/new" element={<NewRequest />} />
        <Route path="help/requests/:id" element={<RequestPage />} />
        <Route path="help/sessions" element={<Sessions />} />
        <Route path="help/support-plan" element={<SLA />} />
        <Route path="support" element={<Navigate to="/help/requests" replace />} />
        <Route path="support/requests" element={<Navigate to="/help/requests" replace />} />
        <Route path="support/requests/new" element={<NewRequest />} />
        <Route path="support/requests/:id" element={<RequestPage />} />
        <Route path="support/sessions" element={<Navigate to="/help/sessions" replace />} />
        <Route path="support/sla" element={<Navigate to="/help/support-plan" replace />} />

        {/* Marketplace group (O15): Apps · AI (Copilot + agents merged) */}
        <Route path="marketplace" element={<Navigate to="/marketplace/apps" replace />} />
        <Route path="marketplace/apps" element={<Marketplace />} />
        <Route path="marketplace/ai" element={<MarketplaceAI />} />
        {/* old routes redirect, keeping the right filter selected */}
        <Route path="marketplace/agents" element={<Navigate to="/marketplace/ai?type=agents" replace />} />
        <Route path="marketplace/copilot" element={<Navigate to="/marketplace/ai?type=copilot" replace />} />
        <Route path="ai/copilot" element={<Navigate to="/marketplace/ai?type=copilot" replace />} />
        <Route path="agents" element={<AgentTeam />} />
        <Route path="agents/credits" element={<AICredits />} />
        <Route path="agents/requests" element={<Navigate to="/help/requests" replace />} />
        <Route path="agents/requests/:id" element={<Navigate to="/help/requests" replace />} />
        <Route path="agents/hire" element={<Navigate to="/marketplace/ai?type=agents" replace />} />
        <Route path="agents/hire/:id" element={<HirePage />} />
        <Route path="agents/request" element={<Navigate to="/help/requests/new?type=new_custom_agent" replace />} />
        <Route path="agents/:id" element={<AgentPage />} />
        <Route path="agents/:id/modify" element={<ModifyChat />} />

        {/* AI (U4) — Logs + Copilot inside Sewar (no new tab) */}
        <Route path="ai/logs" element={<AiLogs />} />
        <Route path="ai/logs/:logId" element={<AiConversation />} />

        {/* Redirects from the old paths to the new structure (old links + deep links keep working) */}
        <Route path="build/reviews" element={<Navigate to="/projects" replace />} />
        <Route path="build/reviews/:id" element={<Navigate to="/projects" replace />} />
        <Route path="build/documents" element={<Navigate to="/projects" replace />} />
        <Route path="build/apps/:appId/deliverables" element={<ProjectTabRedirect tab="" />} />
        <Route path="subscription" element={<Navigate to="/billing/plan" replace />} />
        <Route path="subscription/plan" element={<Navigate to="/billing/plan" replace />} />
        <Route path="subscription/coins" element={<Navigate to="/billing/coins" replace />} />
        <Route path="subscription/billing" element={<Navigate to="/billing/payments" replace />} />
        <Route path="subscription/invoices" element={<Navigate to="/billing/payments" replace />} />
        <Route path="build" element={<Navigate to="/projects" replace />} />
        <Route path="build/apps" element={<Navigate to="/projects" replace />} />
        <Route path="build/experts" element={<Navigate to="/help/requests" replace />} />
      </Route>

      {/* The implementation workspace (I4) — chat on the start side, the client's live app on the end side.
          Its own 56px top bar; no SolvFast sidebar and no ImplShell (that would double the header). */}
      <Route element={<RouteGuard><FullScreenLayout /></RouteGuard>}>
        <Route path="system/apps/senaiy-implementation/work" element={<ImplWorkspace />} />
        <Route path="system/apps/senaiy-implementation/work/:app" element={<ImplWorkspace />} />
        <Route path="system/apps/senaiy-implementation/work/:app/:module" element={<ImplWorkspace />} />
        <Route path="implementation/onboarding" element={<Navigate to="/system/apps/senaiy-implementation/work" replace />} />
        <Route path="implementation/flow" element={<Navigate to="/system/apps/senaiy-implementation/work" replace />} />
        {/* New project — full screen, no sidebar (B8 §3) */}
        <Route path="build/apps/add" element={<AddApp />} />
      </Route>

      {/* Full-screen surfaces */}
      <Route element={<FullScreenLayout />}>
        <Route path="build/:appId" element={<BuildScreen />} />
        <Route path="build/:appId/versions" element={<ProjectTabRedirect tab="versions" />} />
        <Route path="build/:appId/settings" element={<ProjectTabRedirect tab="settings" />} />
      </Route>

      {/* Sewar App Builder — its own shell inside the client's system (I2 §3) */}
      {/* Sewar App Builder — the portal-style shell (B6 §1) */}
      <Route element={<RouteGuard><BuilderShell /></RouteGuard>}>
        <Route path="system/apps/sewar-app-builder" element={<BuilderHome />} />
        <Route path="system/apps/sewar-app-builder/projects" element={<MyApps />} />
        <Route path="system/apps/sewar-app-builder/published" element={<Published />} />
        <Route path="projects/:appId" element={<ProjectPage tab="settings" />} />
        <Route path="projects/:appId/versions" element={<ProjectPage tab="versions" />} />
        <Route path="projects/:appId/settings" element={<ProjectPage tab="settings" />} />
        <Route path="projects/:appId/documents" element={<ProjectTabRedirect tab="" />} />
        <Route path="projects/:appId/deliverables" element={<ProjectTabRedirect tab="" />} />
      </Route>
      {/* Senaiy Implementation — its own shell (no sidebar) */}
      <Route element={<RouteGuard><ImplShell /></RouteGuard>}>
        <Route path="system/apps/senaiy-implementation" element={<ImplementationPage />} />
        <Route path="implementation/brd" element={<ImplBRD />} />
        <Route path="implementation/release/:id" element={<ImplRelease />} />
      </Route>

      {/* Your system (new tab) */}
      <Route element={<SystemShell />}>
        <Route path="system" element={<Launcher />} />
        {/* Workspace account settings (P1 §5) — Profile · Notifications · Security only */}
        <Route path="system/settings/profile" element={<SettingsProfile />} />
        <Route path="system/settings/notifications" element={<SettingsNotifications />} />
        <Route path="system/settings/security" element={<SettingsSecurity />} />
        <Route path="system/my-work" element={<MyWork />} />
        <Route path="system/members" element={<SystemMembers />} />
        <Route path="system/apps/sayr-studio/members" element={<SystemMembers />} />
        <Route path="system/apps/sayr-studio/user-permissions" element={<SayrUserPermissions />} />
        <Route path="system/apps/sayr-studio/integrations" element={<SayrIntegrations />} />
        <Route path="system/agents/logs" element={<SenaiyLogs />} />
        <Route path="system/agents/logs/:logId" element={<Conversation />} />
        {/* R6 §6 — the AI Agents Logs module of the Senaiy Agentic System app */}
        <Route path="system/apps/senaiy-agentic-system/logs" element={<SenaiyLogs />} />
        <Route path="system/apps/senaiy-agentic-system/logs/:logId" element={<Conversation />} />
        <Route path="system/portal" element={<SystemPortal />} />
        <Route path="system/site" element={<SystemSite />} />
        <Route path="system/app/:appId" element={<SystemApp />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
