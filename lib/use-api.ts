"use client";

/**
 * Data loading for the panels (React Query on the client, Redis/memory on the server, see lib/api-cache).
 * A screen you already opened shows its data at once and refreshes in the background.
 */
import { useCallback } from "react";
import { keepPreviousData, QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";

const STALE_MS = 30_000;
/** After a change on screen, ask the server to skip its cache for this long (longer than any server TTL). */
const FRESH_MS = 60_000;

let browserClient: QueryClient | undefined;
let freshUntil = 0;

const makeClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: { staleTime: STALE_MS, gcTime: 10 * 60_000, refetchOnWindowFocus: false, retry: 1 },
    },
  });

/** One cache for the whole tab; a new one per request during server rendering. */
export function getQueryClient(): QueryClient {
  if (typeof window === "undefined") return makeClient();
  return (browserClient ??= makeClient());
}

/** Forget everything, e.g. on sign-out so the next account never sees it. */
export function clearApiCache(): void {
  freshUntil = 0;
  browserClient?.clear();
}

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export async function apiGet<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(url, {
    signal,
    cache: "no-store",
    headers: Date.now() < freshUntil ? { "x-fresh": "1" } : undefined,
  });
  const data = (await res.json().catch(() => null)) as (T & { ok?: boolean; error?: string }) | null;
  if (res.status === 401) {
    clearApiCache();
    window.location.assign(window.location.pathname.startsWith("/partner") ? "/partner/login" : "/admin/login");
  }
  if (!res.ok || !data || data.ok === false) {
    const error = data?.error;
    throw new ApiError(error && error !== "forbidden" && error !== "unauthorized" ? error : "Could not load this. Please try again.", res.status);
  }
  return data;
}

/** Call after a change that was not made through a `useApi` hook. */
export function useRefreshApi() {
  const client = useQueryClient();
  return useCallback(() => {
    freshUntil = Date.now() + FRESH_MS;
    return client.invalidateQueries({ queryKey: ["api"] });
  }, [client]);
}

export function useApi<T>(url: string | null, opts: { refetchInterval?: number | ((data: T | undefined) => number | false) } = {}) {
  const client = useQueryClient();
  const refresh = useRefreshApi();
  const { refetchInterval } = opts;
  const q = useQuery({
    queryKey: ["api", url],
    queryFn: ({ signal }) => apiGet<T>(url as string, signal),
    enabled: url !== null,
    placeholderData: keepPreviousData,
    refetchInterval: typeof refetchInterval === "function" ? (query) => refetchInterval(query.state.data) : refetchInterval,
  });

  /** Change what is on screen at once, before the server answers. */
  const mutate = useCallback(
    (change: (data: T) => T) => client.setQueryData<T>(["api", url], (old) => (old === undefined ? old : change(old))),
    [client, url]
  );

  return {
    data: q.data ?? null,
    /** Nothing to show for this address yet. */
    loading: url !== null && (q.isPending || q.isPlaceholderData),
    /** A request is running, possibly behind data that is already on screen. */
    fetching: q.isFetching,
    error: q.isError ? q.error.message : null,
    /** After a change, or a retry: skips both caches. */
    reload: refresh,
    mutate,
  };
}
