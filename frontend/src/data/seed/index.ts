import type { StoreState } from "@/data/types";
import { demoImpl } from "@/lib/implementation/state";
import { config } from "./config";
import * as r from "./records";
import * as ob from "./onboarding";

/** Builds a fresh StoreState from the seed. Called on hydrate when there is no valid snapshot. */
export function buildSeed(): StoreState {
  return structuredClone({
    config,
    brand_kit: r.brand_kit,
    subscription: r.subscription,
    billing_settings: r.billing_settings,
    settings: r.settings,
    invoices: r.invoices,
    wallet: r.wallet,
    ledger: r.ledger,
    backups: r.backups,
    manual_left_today: config.coins_config.manual_backup_daily_limit,
    delivery: r.delivery,
    packages: r.packages,
    apps: r.apps,
    build_requests: r.buildRequests,
    versions: r.versions,
    reviews: r.reviews,
    support_requests: r.support_requests,
    deployments: r.deployments,
    agents: r.agents,
    marketplace: r.marketplace,
    catalog_apps: r.catalogApps,
    access: r.access,
    sessions: r.sessions,
    team_hours: r.team_hours,
    personas: r.personas,
    scenarios: r.scenarios,
    documents: r.documents,
    project_docs: r.project_docs,
    project_settings: r.project_settings,
    deliverables: r.deliverables,
    impl_steps: r.implSteps,
    impl_items: r.implItems,
    impl_brd: {},
    transactions: r.transactions,
    agent_logs: r.agent_logs,
    copilots: r.copilots,
    onboarding: ob.onboarding,
    ob_answers: ob.obAnswers,
    system_apps: r.systemApps,
    launcher: r.launcher,
    start_flow: { step: 1, answers: {} },
    implementation: demoImpl(),
  });
}
