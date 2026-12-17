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
