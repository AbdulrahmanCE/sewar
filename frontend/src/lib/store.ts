/**
 * Sewar mock store — sessionStorage-backed (NOT localStorage; brief §3: changes survive navigation + reload
 * for the session, reset on a new session/tab). Runtime truth is an in-memory object; every mutation snapshots
 * the whole state to sessionStorage. Hydrate from the snapshot ONLY if seed_version matches, else from seed.
 * `?reset=1` clears the snapshot. The Backend phase replaces the service layer; this file stays frontend-only.
 *
 * O14 — two "Workspace data" modes:
 *   • "demo"       → the full Rihlat Travel seed (the default; demo snapshot = `sewar_store`).
 *   • "new_client" → the workspace provisioned by onboarding/payment (`sewar_store_client`).
 * Onboarding NEVER overwrites the demo seed: `start_pay` provisions the client snapshot separately. Switching
 * modes just reloads the active snapshot — nothing is lost. "Go to your workspace" opens the current mode
 * (Demo by default), so a presentation runs straight from onboarding into a full workspace.
 */
import type { StoreState } from "@/data/types";
import { buildSeed } from "@/data/seed";

const SNAPSHOT_KEY = "sewar_store";          // demo (Rihlat) — the base/default
const CLIENT_KEY = "sewar_store_client";     // the onboarding-provisioned client
const MODE_KEY = "sewar_mode";

export type WorkspaceMode = "demo" | "new_client";

function freshStartFlow() { return { step: 1, answers: {} } as StoreState["start_flow"]; }

/** Read + validate a snapshot under `key`; null if missing/invalid/version-mismatched. */
function readSnapshot(key: string): StoreState | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const snap = JSON.parse(raw) as StoreState;
    if (snap?.config?.seed_version !== buildSeed().config.seed_version) return null;
    return snap;
  } catch { return null; }
}

let mode: WorkspaceMode = "demo";

function hydrate(): StoreState {
  if (new URLSearchParams(window.location.search).get("reset") === "1") {
    [SNAPSHOT_KEY, CLIENT_KEY, MODE_KEY].forEach((k) => sessionStorage.removeItem(k));
  }
  // seed_version bump → drop a stale client snapshot so it can't survive the bump.
  if (!readSnapshot(SNAPSHOT_KEY)) sessionStorage.removeItem(CLIENT_KEY);

  mode = (sessionStorage.getItem(MODE_KEY) as WorkspaceMode) || "demo";
  const demo = readSnapshot(SNAPSHOT_KEY) ?? seedDemo();
  const active = mode === "new_client" ? (readSnapshot(CLIENT_KEY) ?? demo) : demo;
  // The customer onboarding (/start) always restarts on a page load — it never resumes from the snapshot.
  active.start_flow = freshStartFlow();
  return active;
}

function seedDemo(): StoreState {
  const seed = buildSeed();
  try { sessionStorage.setItem(SNAPSHOT_KEY, JSON.stringify(seed)); } catch { /* quota: ignore */ }
  return seed;
}

/** Persist `s` to whichever snapshot the active mode owns. */
function persist(s: StoreState) {
  try { sessionStorage.setItem(mode === "new_client" ? CLIENT_KEY : SNAPSHOT_KEY, JSON.stringify(s)); } catch { /* quota: ignore */ }
}

let state: StoreState = hydrate();
const listeners = new Set<() => void>();

export function getState(): StoreState { return state; }

/** Replace state via a producer that returns the next state (work on a clone). Snapshots + notifies. */
export function setState(producer: (draft: StoreState) => StoreState): StoreState {
  state = producer(structuredClone(state));
  persist(state);
  listeners.forEach((l) => l());
  return state;
}

export function subscribe(l: () => void): () => void {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function getMode(): WorkspaceMode { return mode; }

/** Switch the active "Workspace data" mode — reloads that snapshot. Nothing is lost (both are persisted). */
export function setMode(next: WorkspaceMode): StoreState {
  if (next === mode) return state;
  mode = next;
  try { sessionStorage.setItem(MODE_KEY, next); } catch { /* ignore */ }
  const demo = readSnapshot(SNAPSHOT_KEY) ?? seedDemo();
  state = (next === "new_client" ? (readSnapshot(CLIENT_KEY) ?? structuredClone(demo)) : demo);
  state.start_flow = freshStartFlow();
  persist(state);
  listeners.forEach((l) => l());
  return state;
}

/** Build the onboarding client workspace as a SEPARATE snapshot, cloned from the demo seed — never mutating demo.
 * If the user is currently viewing new_client, the active state is refreshed to the new snapshot. */
export function provisionClient(producer: (draft: StoreState) => StoreState): StoreState {
  const demo = readSnapshot(SNAPSHOT_KEY) ?? structuredClone(state);
  const client = producer(structuredClone(demo));
  try { sessionStorage.setItem(CLIENT_KEY, JSON.stringify(client)); } catch { /* quota: ignore */ }
  if (mode === "new_client") { state = client; listeners.forEach((l) => l()); }
  return client;
}

/** Reset to the seed (used by the "new session" / reset affordance) — clears every snapshot + mode. */
export function resetStore(): StoreState {
  [SNAPSHOT_KEY, CLIENT_KEY, MODE_KEY].forEach((k) => sessionStorage.removeItem(k));
  mode = "demo";
  state = buildSeed();
  persist(state);
  listeners.forEach((l) => l());
  return state;
}
