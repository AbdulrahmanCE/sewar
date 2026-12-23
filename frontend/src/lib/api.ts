/**
 * Data layer. The backend is **Frappe** (NOT Supabase). In the Frontend phase we run in MOCK mode
 * (localStorage), shaping calls to match the architecture API contract so the Backend phase can swap in
 * real whitelisted methods with the same function names + payloads.
 */

export const APP_NAME = "sewar";

declare global {
  interface Window {
    csrf_token?: string;
  }
}

async function postMethod(method: string, args: Record<string, unknown>): Promise<any> {
  const res = await fetch(`/api/method/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Frappe-CSRF-Token": window.csrf_token || "" },
    body: JSON.stringify(args),
  });
  const data = await res.json().catch(() => ({} as any));
  if (!res.ok) {
    let msg = "Request failed";
    try {
      if (data._server_messages) msg = JSON.parse(data._server_messages).map((m: string) => JSON.parse(m).message).join(", ");
    } catch {}
    throw new Error(msg);
  }
  return data;
}

/** Call a real Frappe whitelisted method: POST /api/method/<app>.api.<fn>. Returns `message`. */
export async function callMethod<T = any>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  return (await postMethod(`${APP_NAME}.api.${fn}`, args)).message as T;
}

/** Call ANY whitelisted Frappe method by full dotted path (built-ins like `frappe.client.get_list`).
 * Returns `message`. (Plain DocType lists need none of this: <FrappeListView> from @solvfast/ui/frappe calls Frappe itself.) */
export async function frappeCall<T = any>(method: string, args: Record<string, unknown> = {}): Promise<T> {
  return (await postMethod(method, args)).message as T;
}

/** Like `frappeCall` but returns the FULL response — for methods that write a top-level key (e.g.
 * `frappe.desk.form.load.getdoctype` puts meta in `.docs`, not `.message`). */
export async function frappeCallRaw(method: string, args: Record<string, unknown> = {}): Promise<any> {
  return postMethod(method, args);
}
// (The mock data layer lives in src/lib/store.ts, sessionStorage-backed — NOT localStorage, brief §3.
//  This file keeps only the real-Frappe callers for the Backend phase.)
