"use client";
import { useEffect, useState, useCallback } from "react";
import { isAbort } from "./client";

export type AsyncState<T> = { status: "loading"; data?: undefined; error?: undefined } | { status: "ready"; data: T; error?: undefined } | { status: "error"; data?: undefined; error: Error };

type Settled<T> = { key: string; state: AsyncState<T> };

/**
 * Abortable async loader. Results are tagged with the request key (deps + retry count), so a
 * result for older deps is never shown: while the current key is unsettled the state is "loading".
 * Deps must be JSON-serialisable primitives (ids, years, flags).
 */
export function useAsync<T>(fn: (signal: AbortSignal) => Promise<T>, deps: unknown[]): AsyncState<T> & { retry: () => void } {
  const [nonce, setNonce] = useState(0);
  const key = JSON.stringify([...deps, nonce]);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  useEffect(() => {
    const ctrl = new AbortController();
    fn(ctrl.signal).then(
      (data) => {
        if (!ctrl.signal.aborted) setSettled({ key, state: { status: "ready", data } });
      },
      (error: unknown) => {
        if (!ctrl.signal.aborted && !isAbort(error)) setSettled({ key, state: { status: "error", error: error instanceof Error ? error : new Error(String(error)) } });
      },
    );
    return () => ctrl.abort();
    // `fn` is intentionally excluded: callers pass inline closures; `key` captures what it depends on.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const state: AsyncState<T> = settled && settled.key === key ? settled.state : { status: "loading" };
  return { ...state, retry };
}
