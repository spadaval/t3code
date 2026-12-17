import { page } from "vite-plus/test/browser";
import { expect, it, vi } from "vite-plus/test";
import { act, render } from "../../../test/render";
import "~/index.css";
import { AtelierContext, emptyAtelier } from "../context";
import { MissionPage } from "./MissionPage";

const { deskGet } = vi.hoisted(() => ({
  deskGet: vi.fn<(desk: string, path: string) => Promise<unknown>>(),
}));
vi.mock("../api", () => ({ deskGet }));

it("routes work to its own reviewer, excludes human decisions and withdraws Start after a failed refresh", async () => {
  await page.viewport(1100, 740);
  const repo = { desk: "https://desk.test", repo: "demo", identity: null, slug: "demo" };
  const openThread = vi.fn();
  const startWork = vi.fn();
  const context = { ...emptyAtelier, repositories: [repo], openThread, startWork };
  const item = { status: "open", startable: true, waiting_on: [], decisions: [] };
  let offline = false;
  deskGet.mockImplementation(async (_, path) => {
    if (path.startsWith("/api/history?")) return { events: [] };
    if (path !== "/api/repos/demo/missions/demo-m") throw new Error("Unexpected GET " + path);
    if (offline) throw new Error("GET " + path + " returned HTTP 503");
    return {
      mission: { id: "demo-m", title: "Rollout", status: "open", state: "open", begun: true },
      sections: [],
      threads: [],
      plan_changes: [],
      plan_reviews: [],
      fetched: {},
      t3: { reachable: true },
      items: [
        { ...item, id: "demo-a", title: "Ready" },
        { ...item, id: "demo-b", title: "Needs input", waits_on_human: true },
        {
          ...item,
          id: "demo-c",
          title: "In review",
          status: "in_review",
          started: true,
          holder: "implementer",
          reviewer: "reviewer",
        },
      ],
    };
  });
  await using screen = await render(
    <AtelierContext value={context}>
      <MissionPage
        desk={repo.desk}
        repo={repo.repo}
        id="demo-m"
        openThread={openThread}
        openItem={vi.fn()}
        openUrl={vi.fn()}
      />
    </AtelierContext>,
  );
  await screen.getByRole("button", { name: "Work", exact: true }).click();
  await screen.getByRole("button", { name: "Review", exact: true }).click();
  expect(openThread).toHaveBeenCalledExactlyOnceWith("reviewer");
  const start = screen.getByRole("button", { name: "Start", exact: true });
  await start.click();
  expect(startWork).toHaveBeenCalledExactlyOnceWith(repo, "demo-a");
  const search = screen.getByRole("searchbox", { name: "Find work items" });
  await search.fill("demo-b");
  await expect.element(screen.getByText("Needs input", { exact: true })).toBeVisible();
  await expect.element(start).not.toBeInTheDocument();
  await search.fill("");
  await expect.element(start).toBeVisible();
  offline = true;
  await act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  expect(screen.container.querySelector('[role="alert"]')?.textContent).toContain("HTTP 503");
  await expect.element(start).not.toBeInTheDocument();
  await expect.element(screen.getByText("Ready", { exact: true })).toBeVisible();
});

it("keeps a selected document pinned to the mission revision and clears its previous text on refresh", async () => {
  await page.viewport(390, 760);
  let revision = "abc123";
  const pending = Promise.withResolvers<unknown>();
  deskGet.mockImplementation(async (_, path) => {
    if (path.startsWith("/api/history?")) return { events: [] };
    if (path === "/api/repos/demo/missions/demo-m") {
      return {
        mission: { id: "demo-m", title: "Plan", status: "draft", state: "proposed" },
        sections: [],
        threads: [],
        plan_changes: [],
        plan_reviews: [],
        fetched: {},
        t3: { reachable: true },
        items: [],
        read_at: revision,
        documents: [{ title: "Design", path: "docs/a & b.md" }],
      };
    }
    if (path === "/api/repos/demo/doc?path=docs%2Fa%20%26%20b.md&at=abc123")
      return { markdown: "First design" };
    if (path === "/api/repos/demo/doc?path=docs%2Fa%20%26%20b.md&at=def456") return pending.promise;
    throw new Error("Unexpected GET " + path);
  });
  await using screen = await render(
    <MissionPage
      desk="https://desk.test"
      repo="demo"
      id="demo-m"
      openThread={vi.fn()}
      openItem={vi.fn()}
      openUrl={vi.fn()}
    />,
  );
  await screen.getByRole("combobox", { name: "Mission views" }).selectOptions("Documents");
  await screen.getByRole("button", { name: /Design/ }).click();
  await expect.element(screen.getByText("First design")).toBeVisible();
  revision = "def456";
  await act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  expect(screen.container.textContent).not.toContain("First design");
  await act(() => pending.resolve({ markdown: "Revised design" }));
  await expect.element(screen.getByText("Revised design")).toBeVisible();
});
