import { afterEach, expect, it, vi } from "vite-plus/test";
import { readDesk } from "./catalog";
import { defaults } from "./preferences";

afterEach(() => {
  vi.unstubAllGlobals();
});

it("distinguishes unavailable and cached thread counts and clears the warning after recovery", async () => {
  const signal = new AbortController().signal;
  const desk = "https://desk.test";
  let age: number | null = null;
  let reachable = false;
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/api/repos")) return Response.json({ repos: [] });
    return Response.json({
      t3: { reachable, age_seconds: age, error: reachable ? null : "connection refused" },
      repos: [
        { needs_human: [{ items: [{}] }], proposed: [{}], threads: age === null ? [] : [{}] },
      ],
    });
  });
  const first = await readDesk(desk, defaults, signal);
  expect(first.waiting).toBe(2);
  expect(first.error).toContain("No thread list has been read");
  age = 400;
  const stale = await readDesk(desk, defaults, signal, first);
  expect(stale.waiting).toBe(3);
  expect(stale.error).toMatch(/connection refused.*400 seconds ago/);
  reachable = true;
  age = 0;
  const fresh = await readDesk(desk, defaults, signal, stale);
  expect(fresh.waiting).toBe(3);
  expect(fresh.error).toBe("");
});
