import { useApi } from "@/hooks/useApi";
import * as api from "@/services/api";
import type { SewarConfig } from "@/data/types";

/** Reads the Sewar config (lifecycles, staff, expert_rate, plan_ratios …) through the mock API layer,
 * so pages never touch the store directly. Backed by `api.get_bootstrap()`. */
export function useConfig(): SewarConfig | undefined {
  return useApi(["get_bootstrap"], api.get_bootstrap).data?.config;
}
