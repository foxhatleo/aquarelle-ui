"use client";
import { useState, useEffect, useMemo, useRef } from "react";
/**
 * Where the latest request stands. Narrow it by `status` before reading `data` or `error`. `previous` is the last
 * result of any earlier key, to keep on screen meanwhile. Ignore it when the key names another source.
 */
export type LatestQueryState<T> =
  | {
      /** The request for this key runs. */
      status: "pending";
      /** The last result of any earlier key. */
      previous: T | undefined;
    }
  | {
      /** The request for this key failed. */
      status: "failed";
      /** What `load` threw. */
      error: unknown;
      /** The last result of any earlier key. */
      previous: T | undefined;
    }
  | {
      /** The result for this key is here. */
      status: "ready";
      /** The result. */
      data: T;
    };
interface Answer<T> {
  /** The request it belongs to. Null for data that answers another key. */
  token: object | null;
  result: LatestQueryState<T>;
}
const resultOf = <T>(state: LatestQueryState<T> | undefined) =>
  state?.status === "ready" ? state.data : state?.previous;
/**
 * Load a result again whenever `key` changes and ignore late answers. Include every input of the request in the key, and
 * the identity of its source.
 */
export function useLatestQuery<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
  {
    initial,
  }: {
    /**
     * A result fetched earlier, such as on the server, with the key it answers. It is shown at once and the first request
     * is skipped. For another key it only counts as `previous`. Later changes have no effect.
     */
    initial?: {
      /** The key that the result answers. */
      key: string;
      /** The result. */
      data: T;
    };
  } = {},
): LatestQueryState<T> & {
  /** Load the same key again. */
  retry: () => void;
} {
  const [attempt, set] = useState(0);
  const token = useMemo(() => ({ key, attempt }), [key, attempt]);
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  const [first] = useState<Answer<T> | undefined>(
    () => initial && { token: initial.key === key ? token : null, result: { status: "ready", data: initial.data } },
  );
  const [saved, save] = useState(first);
  useEffect(() => {
    if (first?.token === token) return;
    const task = new AbortController();
    const settle = (next: (previous: T | undefined) => LatestQueryState<T>) => {
      if (!task.signal.aborted) save((old) => ({ token, result: next(resultOf(old?.result)) }));
    };
    async function request() {
      try {
        const data = await latest.current(task.signal);
        settle(() => ({ status: "ready", data }));
      } catch (error) {
        settle((previous) => ({ status: "failed", error, previous }));
      }
    }
    void request();
    return () => task.abort();
  }, [token, first]);
  const result: LatestQueryState<T> =
    saved?.token === token ? saved.result : { status: "pending", previous: resultOf(saved?.result) };
  return { ...result, retry: () => set((n) => n + 1) };
}
