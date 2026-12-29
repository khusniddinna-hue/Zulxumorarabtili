"use client";
import { useCallback, useEffect, useState } from "react";
import { tg } from "./telegram";
import type { Entry } from "./types";

/** `entry`: ilovaga ruxsat yo‘qligi uchun rad etilgan so‘rov (lib/auth.ts: requireUser). */
export class ApiError extends Error {
  constructor(message: string, public entry?: Entry) { super(message); }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const form = init.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method: init.method ?? (init.body === undefined ? "GET" : "POST"),
      headers: { Authorization: `tma ${tg()?.initData ?? ""}`, ...(init.body !== undefined && !form && { "Content-Type": "application/json" }) },
      body: form ? (init.body as FormData) : init.body === undefined ? undefined : JSON.stringify(init.body),
    });
  } catch {
    throw new Error("Internet aloqasi yo‘q. Ulanishni tekshirib, qayta urining.");
  }
  const data = await res.json().catch(() => null);
  // Ruxsat ish paytida olib qo‘yilsa, ilova buni istalgan so‘rovdan biladi (components/App.tsx).
  if (data?.entry && path !== "home") window.dispatchEvent(new Event("entry"));
  if (!res.ok) throw new ApiError(data?.error ?? "Xatolik yuz berdi. Qayta urining.", data?.entry);
  return data as T;
}

const cache = new Map<string, unknown>();

/** Eski javobni darhol ko‘rsatadi, orqa fonda yangilaydi. */
export function useApi<T>(path: string) {
  const [state, setState] = useState<{ path: string; data?: T; error?: string; entry?: Entry }>({ path, data: cache.get(path) as T });
  const reload = useCallback(async () => {
    try {
      const data = await api<T>(path);
      cache.set(path, data);
      setState({ path, data });
    } catch (e) {
      setState((s) => ({ path, data: s.path === path ? s.data : undefined, error: (e as Error).message, entry: (e as ApiError).entry }));
    }
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  const fresh = state.path === path;
  return { data: fresh ? state.data : (cache.get(path) as T | undefined), error: fresh ? state.error : undefined, entry: fresh ? state.entry : undefined, reload };
}
