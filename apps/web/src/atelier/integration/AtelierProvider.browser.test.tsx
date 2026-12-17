import { expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "../../../test/render";
import "~/index.css";
import { ToastProvider } from "~/components/ui/toast";
import { DraftSuggestions } from "../chat/DraftSuggestions";
import { preferenceKey } from "../preferences";
import { AtelierSettings, AtelierProvider } from "./AtelierProvider";

import { useAtelier } from "../context";
import { startPrompt } from "../chat/draft";

const { createDraft, readProjects } = vi.hoisted(() => ({
  createDraft: vi.fn(),
  readProjects: vi.fn<() => unknown[]>(() => []),
}));
vi.mock("~/hooks/useHandleNewThread", () => ({ useNewThreadHandler: () => createDraft }));
vi.mock("~/state/entities", () => ({ useProjects: () => [], readProjects }));

function ConnectionStatus() {
  const { error, repositories } = useAtelier();
  return (
    <div>
      {error} {repositories.map((r) => r.repo).join(", ")}
    </div>
  );
}
vi.mock("./host", () => ({
  useProjectContext: () => ({
    ref: null,
    project: { key: "env:1", title: "Example", identity: "org/example" },
  }),
  useChildren: () => [],
  findThread: () => {
    throw new Error("Connect its environment and try again.");
  },
}));

function cleanUp() {
  return {
    [Symbol.dispose]() {
      localStorage.removeItem(preferenceKey);
      vi.unstubAllGlobals();
    },
  };
}

it("saves settings, reports partial results and keeps project links available", async () => {
  using _cleanup = cleanUp();
  localStorage.removeItem(preferenceKey);
  const fetcher = vi.fn(async (url: string, init: RequestInit) => {
    expect(init).toMatchObject({
      credentials: "omit",
      redirect: "error",
      referrerPolicy: "no-referrer",
    });
    if (url.startsWith("https://down.test/"))
      return Response.json({ error: "maintenance" }, { status: 503 });
    if (url === "https://desk.test/api/repos")
      return Response.json({ repos: [{ name: "example", identity: "org/example" }] });
    if (url === "https://desk.test/api/inbox")
      return Response.json({
        t3: { reachable: true, age_seconds: 0, error: null },
        repos: [{ needs_human: [{ items: [{}] }], threads: [{}], proposed: [] }],
      });
    throw new Error("Unexpected request " + url);
  });
  vi.stubGlobal("fetch", fetcher);
  await using screen = await render(
    <AtelierProvider>
      <AtelierSettings />
      <ConnectionStatus />
    </AtelierProvider>,
  );
  await expect.element(screen.getByRole("combobox", { name: "Link for Example" })).toBeVisible();
  const input = page.getByRole("textbox", { name: "Desk origins" });
  await input.fill("https://desk.test/subpath");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect.element(page.getByText(/Save failed/)).toBeVisible();
  expect(fetcher.mock.calls.some(([url]) => url.startsWith("https://desk.test"))).toBe(false);
  await input.fill("https://desk.test\nhttps://down.test");
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect.element(screen.getByText(/HTTP 503 maintenance.*example/)).toBeVisible();
  await expect
    .element(screen.getByText("Saved. Desk matches are updated automatically."))
    .toBeVisible();
  expect(JSON.parse(localStorage.getItem(preferenceKey)!).urls).toEqual([
    "https://desk.test",
    "https://down.test",
  ]);
});

it("shows the missing holder in a toast from In progress without changing the draft", async () => {
  using _cleanup = cleanUp();
  localStorage.setItem(preferenceKey, JSON.stringify({ urls: ["https://desk.test"] }));
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/api/repos"))
      return Response.json({ repos: [{ name: "example", identity: "org/example" }] });
    if (url.endsWith("/api/inbox"))
      return Response.json({ repos: [], t3: { reachable: true, age_seconds: 0, error: null } });
    if (url.endsWith("/api/launch?repo=example"))
      return Response.json({
        waiting: 0,
        ready: [],
        in_motion: [
          { id: "example-1", title: "Active work", live: true, holder: { identity: "absent-42" } },
        ],
      });
    throw new Error("Unexpected request " + url);
  });
  const replace = vi.fn(() => true);
  await using screen = await render(
    <ToastProvider timeout={0}>
      <AtelierProvider>
        <DraftSuggestions draftId="one" read={() => "unsent text"} replace={replace} />
      </AtelierProvider>
    </ToastProvider>,
  );
  await screen.getByRole("button", { name: /In progress 1/ }).click();
  await page.getByRole("button", { name: /Active work/ }).click();
  await expect.element(page.getByText("Could not open thread absent-42")).toBeVisible();
  await expect.element(page.getByText("Connect its environment and try again.")).toBeVisible();
  expect(replace).not.toHaveBeenCalled();
});

function StartWork() {
  const { startWork, repositories } = useAtelier();
  const repo = repositories[0];
  return (
    repo && (
      <button type="button" onClick={() => startWork(repo, "example-12")}>
        Start work
      </button>
    )
  );
}

it("asks which linked workspace to use before preparing a start draft", async () => {
  using _cleanup = cleanUp();
  localStorage.setItem(
    preferenceKey,
    JSON.stringify({ urls: ["https://desk.test"], pinnedRepo: "example" }),
  );
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.endsWith("/api/repos"))
      return Response.json({ repos: [{ name: "example", identity: "org/example" }] });
    if (url.endsWith("/api/inbox"))
      return Response.json({
        repos: [],
        news: [],
        t3: { reachable: true, age_seconds: 0, error: null },
      });
    throw new Error("Unexpected request " + url);
  });
  readProjects.mockReturnValue(
    ["local", "remote", "archived", "other"].map((env) => ({
      title: env,
      id: "p",
      workspaceRoot: "/work/" + env,
      environmentId: env,
      archivedAt: env === "archived" ? "2026-10-01" : null,
      repositoryIdentity: { canonicalKey: env === "other" ? "org/other" : "org/example" },
    })),
  );
  createDraft.mockResolvedValue({ draftId: "existing" });
  await using screen = await render(
    <ToastProvider timeout={0}>
      <AtelierProvider>
        <StartWork />
      </AtelierProvider>
    </ToastProvider>,
  );
  await screen.getByRole("button", { name: "Start work" }).click();
  const dialog = page.getByRole("dialog");
  await expect.element(dialog.getByText("Choose a workspace for example-12")).toBeVisible();
  expect(dialog.element().textContent).not.toMatch(/archived|other/);
  expect(createDraft).not.toHaveBeenCalled();
  await dialog.getByRole("button", { name: /remote/ }).click();
  expect(createDraft).toHaveBeenCalledExactlyOnceWith(
    { environmentId: "remote", projectId: "p" },
    { prompt: startPrompt("example-12") },
  );
  await expect.element(page.getByText("Existing draft kept")).toBeVisible();
});
