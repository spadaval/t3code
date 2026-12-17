import { page } from "vite-plus/test/browser";
import { expect, it, vi } from "vite-plus/test";
import { render } from "../../../test/render";
import "~/index.css";
import { AtelierContext, emptyAtelier } from "../context";
import { ProjectHome } from "./ProjectHome";

vi.mock("~/state/entities", () => ({
  useProjects: () => [
    { id: "p", environmentId: "home", repositoryIdentity: { canonicalKey: "git/repo" } },
  ],
  useVisibleThreadShells: () =>
    ["independent", "mission", "item", "other"].map((id) => ({
      id,
      title: id + " conversation",
      archivedAt: null,
      lineage: {},
      environmentId: id === "other" ? "away" : "home",
      projectId: "p",
      updatedAt: "2026-01-01",
    })),
}));

vi.mock("../api", () => ({
  deskGet: async (_: string, path: string) => {
    if (path.startsWith("/api/repos/demo/missions")) {
      const missions = ["Upgrade storage", "Publish client"].map((title, i) => ({
        title,
        id: "demo-" + i,
        state: "open",
        begun: true,
        waiting: i ? ["demo-2"] : [],
        counts: [
          { status: "done", count: 1 },
          { status: "dropped", count: 2 },
          { status: "open", count: 1 },
        ],
      }));
      if (path.endsWith("/history")) return { actions: [], passed_over: [] };
      if (path.endsWith("?done=true")) return { missions: [], fetched: {} };
      const mission = missions.find((m) => path.endsWith("/" + m.id));
      if (!mission) return { missions, fetched: {} };
      return {
        mission,
        sections: [],
        threads: [],
        fetched: {},
        items: [
          { id: "demo-a", title: "Migrate schema", status: "open", startable: true, decisions: [] },
          { id: "demo-b", title: "Write spec", status: "done", decisions: [] },
          { id: "demo-c", title: "Old spec", status: "dropped", decisions: [] },
          { id: "demo-d", title: "Old schema", status: "dropped", decisions: [] },
        ],
      };
    }
    if (path === "/api/sidebar")
      return {
        repos: [
          {
            repo: "sample",
            missions: [
              { threads: [{ identity: "mission" }], items: [{ threads: [{ identity: "item" }] }] },
            ],
          },
        ],
      };
    if (path === "/api/launch?repo=sample") return { waiting: 0, in_motion: [], ready: [] };
    if (path === "/api/repos/sample/missions") return { missions: [], fetched: {} };
    if (path === "/api/repos/sample/missions?done=true")
      return {
        missions: [
          { title: "A past mission", id: "sample-1", state: "done", counts: [], waiting: [] },
        ],
        fetched: {},
      };
    throw new Error("Unexpected GET " + path);
  },
}));

it("separates project conversations by environment and excludes mission and item participants", async () => {
  await page.viewport(1100, 740);
  const repo = { desk: "https://desk.test", repo: "sample", slug: "sample", identity: "git/repo" };
  const context = { ...emptyAtelier, repositories: [repo] };
  const openMission = vi.fn();
  await using screen = await render(
    <AtelierContext value={context}>
      <ProjectHome desk={repo.desk} repo={repo.repo} openItem={vi.fn()} openMission={openMission} />
    </AtelierContext>,
  );
  await expect.element(screen.getByText("independent conversation")).toBeVisible();
  for (const name of ["mission", "item", "other"])
    expect(screen.container.textContent).not.toContain(name + " conversation");
  await screen.getByRole("button", { name: "History" }).click();
  await screen.getByRole("button", { name: /^A past mission/ }).click();
  expect(openMission).toHaveBeenCalledExactlyOnceWith("sample-1", false);
});

it("prioritizes waiting missions and opens work from the selected mission", async () => {
  await page.viewport(1180, 740);
  const openMission = vi.fn();
  const desk = "https://desk.test";
  await using screen = await render(
    <AtelierContext value={{ ...emptyAtelier, openMission }}>
      <ProjectHome desk={desk} repo="demo" openItem={vi.fn()} openMission={vi.fn()} />
    </AtelierContext>,
  );
  await expect.element(screen.getByRole("heading", { name: "Publish client" })).toBeVisible();
  await screen.getByRole("button", { name: /Upgrade storage/ }).click();
  await expect.element(screen.getByRole("heading", { name: "Upgrade storage" })).toBeVisible();
  await expect.element(screen.getByText(/1 of 2 complete/)).toBeVisible();
  await screen.getByRole("button", { name: "View work list" }).click();
  expect(openMission).toHaveBeenCalledExactlyOnceWith(desk, "demo", "demo-0", "Work");
});
