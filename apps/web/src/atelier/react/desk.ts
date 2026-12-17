import { useEffect, useState } from "react";
import { deskGet } from "../api";

export type DeskAnswer<T> = { data: T | undefined; error: Error | null; readAt: Date | null };

// The shared pages ask for groups of related reads (for example, a mission's threads).
// A failed refresh keeps the last answer and its timestamp, never another Desk's data.
export function useDeskReads<T>(desk: string, paths: string[], intervalMs = 15_000) {
  const key = JSON.stringify([...new Set(paths)]);
  const [snapshot, setSnapshot] = useState<{
    desk: string;
    key: string;
    answers: Map<string, DeskAnswer<T>>;
  }>();

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Cancel outstanding Desk requests when the displayed records change.
  useEffect(() => {
    const list: string[] = JSON.parse(key);
    if (!list.length) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let reading = false;

    async function refresh() {
      clearTimeout(timer);
      if (reading || document.hidden) return;
      reading = true;
      const results = await Promise.all(
        list.map(async (path) => {
          try {
            const data = await deskGet<T>(desk, path, signal);
            return { path, data, error: null, readAt: new Date() };
          } catch (error) {
            return { path, error: error instanceof Error ? error : new Error(String(error)) };
          }
        }),
      );
      reading = false;
      if (signal.aborted) return;
      setSnapshot((last) => {
        const answers = new Map<string, DeskAnswer<T>>();
        for (const result of results) {
          const previous = last?.desk === desk ? last.answers.get(result.path) : undefined;
          answers.set(
            result.path,
            result.error
              ? { data: previous?.data, error: result.error, readAt: previous?.readAt ?? null }
              : result,
          );
        }
        return { desk, key, answers };
      });
      if (!document.hidden) timer = setTimeout(refresh, intervalMs);
    }

    document.addEventListener("visibilitychange", refresh, { signal });
    window.addEventListener("focus", refresh, { signal });
    void refresh();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [desk, key, intervalMs]);

  // A route switch commits before the effect runs. Never flash the previous result.
  return snapshot?.desk === desk && snapshot.key === key
    ? snapshot.answers
    : new Map<string, DeskAnswer<T>>();
}

export function useDeskRead<T>(desk: string, path: string, intervalMs?: number) {
  const answer = useDeskReads<T>(desk, [path], intervalMs).get(path);
  return {
    data: answer?.data,
    error: answer?.error ?? null,
    readAt: answer?.readAt ?? null,
    loading: !answer,
  };
}
