import React, { createContext, useContext, useState, useCallback } from "react";
import { type RoleKey, can as rbacCan, canAccessModule } from "@/lib/rbac";

export interface AppUser {
  id: string;
  name: string;
  email: string;
  role: RoleKey;
  portal: boolean;   // "Can manage SolvFast account" — gates the portal (A1 §4.2)
}

/** The result of a sign-in attempt (A1 §2.1) — the page renders the right message / next step from this. */
export type LoginResult =
  | { status: "ok"; user: AppUser }
  | { status: "needs_2fa"; user: AppUser }   // two-step is on → go to /signin/verify
  | { status: "bad_credentials" }            // wrong email OR password — never say which
  | { status: "no_account" }                 // email has no account
  | { status: "locked" }                     // 5 wrong tries
  | { status: "invite"; token: string };     // an invited-but-not-joined account

interface AuthContextValue {
  user: AppUser | null;
  login: (email: string, password: string) => Promise<LoginResult>;
  completeLogin: (user: AppUser) => void;     // finish after the two-step check
  logout: () => void;
  setRole: (role: RoleKey) => void;           // demo role switcher (Frontend phase only)
  can: (action: string) => boolean;
  canAccessModule: (moduleKey: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);
export const ZEINA: AppUser = { id: "zeina", name: "Zeina Mohamed", email: "zeina@rihlat.sa", role: "owner", portal: true };
const OMAR: AppUser = { id: "omar", name: "Omar Al-Harbi", email: "omar@rihlat.sa", role: "member", portal: false };

function readSession(): AppUser {
  // A1b §1 — on EVERY fresh load the prototype is signed in as the account owner (Zeina), so nothing is ever
  // blocked on entry. Switching to Omar or signing out only lasts for that navigation session; a refresh restores
  // Zeina. The session is in-memory only.
  return ZEINA;
}
/** Reset after a password reset — no-op now (sign-in always succeeds, A1c §3). */
export const clearLoginFails = (_email: string) => { void _email; };
/** Whether two-step is on for this account (prototype: only Zeina's, from Settings → Security). */
let twoFactorOn = false;
export const setDemoTwoFactor = (on: boolean) => { twoFactorOn = on; };

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(readSession);

  // In-memory only (A1b §1): a sign-in / sign-out lasts for this navigation session; a refresh restores Zeina.
  const persist = (u: AppUser | null) => setUser(u);

  const login = useCallback(async (email: string, _password: string): Promise<LoginResult> => {
    // A1c §3 — any valid email + any non-empty password signs in (as Zeina). An email starting with "omar"
    // silently signs in as the employee, for testing access; nothing on the screen mentions it.
    const key = email.trim().toLowerCase();
    const user = key.startsWith("omar") ? OMAR : ZEINA;
    if (user.id === "zeina" && twoFactorOn) return { status: "needs_2fa", user };
    persist(user);
    return { status: "ok", user };
  }, []);

  const completeLogin = useCallback((u: AppUser) => persist(u), []);
  const logout = useCallback(() => persist(null), []);
  const setRole = useCallback((role: RoleKey) => setUser((u) => (u ? { ...u, role, portal: role === "owner" } : u)), []);
  const can = useCallback((action: string) => rbacCan(user?.role, action), [user]);
  const canAccess = useCallback((m: string) => canAccessModule(user?.role, m), [user]);

  return (
    <AuthContext.Provider value={{ user, login, completeLogin, logout, setRole, can, canAccessModule: canAccess }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>");
  return ctx;
}

/** Where a user lands after signing in (A1 §4.1). A valid returnTo wins; else owner→portal, member→workspace. */
export function landingFor(user: AppUser, returnTo?: string | null): string {
  if (returnTo && returnTo.startsWith("/") && !returnTo.startsWith("//")) return returnTo;
  return user.portal ? "/overview" : "/system";
}
