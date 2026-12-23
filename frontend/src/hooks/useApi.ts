import { useQuery, type UseQueryOptions } from "@tanstack/react-query";

/**
 * Thin wrapper over React Query for the mock service layer (src/services/api.ts). Pages read with
 * `useApi(["fn", ...args], () => api.fn(...args))`; mutations call the service then it invalidates everything,
 * so every page recomputes. `refetchMs` keeps timed things (build progress, deployment, backup) polling.
 */
export function useApi<T>(key: (string | number | undefined)[], fn: () => Promise<T> | T, refetchMs?: number) {
  return useQuery({
    queryKey: key,
    queryFn: async () => fn(),
    refetchInterval: refetchMs,
  } as UseQueryOptions<T>);
}
