import { expect, it, vi } from "vite-plus/test";
import { act, render } from "../../../test/render";
import { useDeskRead } from "../react/desk";
import { parsePreferences, parseUrls } from "../preferences";
import { SidebarProvider } from "~/components/ui/sidebar";
import { AtelierContext, emptyAtelier } from "../context";
import { Workspace } from "./Workspace";
import { deskSearch } from "./pages";

const { deskGet } = vi.hoisted(() => ({
  deskGet: vi.fn<(desk: string, path: string, signal: AbortSignal) => Promise<string>>(),
}));
vi.mock("../api", () => ({ deskGet }));
function Read({ desk }: { desk: string }) {
  const read = useDeskRead<string>(desk, "/api/repos");
  return (
    <p>
      {read.data ?? "waiting"} {read.error?.message}
    </p>
  );
}

it("retains stale data on refresh failure but never across Desks, even on late responses", async () => {
  const pending = Promise.withResolvers<string>();
  const next = Promise.withResolvers<string>();
  deskGet
    .mockResolvedValueOnce("first")
    .mockRejectedValueOnce(new Error("offline"))
    .mockReturnValueOnce(pending.promise)
    .mockReturnValueOnce(next.promise);
  await using screen = await render(<Read desk="https://one.test" />);
  expect(screen.container.textContent).toContain("first");
  await act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  expect(screen.container.textContent).toContain("first offline");
  await act(() => {
    window.dispatchEvent(new Event("focus"));
  });
  const signal = deskGet.mock.calls[2]![2];
  await screen.rerender(<Read desk="https://two.test" />);
  expect(signal.aborted).toBe(true);
  expect(screen.container.textContent).toContain("waiting");
  await act(() => next.resolve("second"));
  await act(() => pending.resolve("late"));
  expect(screen.container.textContent?.trim()).toBe("second");
});

it("rejects the app origin for both new and stored Desk settings", () => {
  expect(() => parseUrls([location.origin])).toThrow("different origin");
  expect(() => parsePreferences(JSON.stringify({ urls: [location.origin] }))).toThrow(
    "different origin",
  );
});

it("never reads a Desk supplied only by a URL", async () => {
  const page = deskSearch({
    view: "item",
    desk: "https://wrong.test",
    repo: "sample",
    id: "sample-42",
  });
  const before = deskGet.mock.calls.length;
  const desk = "https://one.test";
  const config = {
    ...emptyAtelier,
    desks: [desk],
    summaries: [{ desk, checked: new Date(0), waiting: 0, error: "", repositories: [] }],
  };
  await using screen = await render(
    <SidebarProvider>
      <AtelierContext value={config}>
        <Workspace page={page} />
      </AtelierContext>
    </SidebarProvider>,
  );
  expect(screen.container.querySelector("[role=alert]")?.textContent).toContain(
    "https://wrong.test",
  );
  expect(deskGet.mock.calls.length).toBe(before);
});

it("opens a linked item without a thread and limits start to explicit user action", async () => {
  const repo = { desk: "https://one.test", repo: "project a", identity: null, slug: "project" };
  const startWork = vi.fn();
  const config = {
    ...emptyAtelier,
    startWork,
    desks: [repo.desk],
    repositories: [repo],
    summaries: [
      { desk: repo.desk, checked: new Date(0), waiting: 0, error: "", repositories: [repo] },
    ],
  };
  const page = deskSearch({ view: "item", desk: repo.desk, repo: repo.repo, id: "project-42" });
  deskGet.mockResolvedValue({
    commit: "abcdef01",
    row: {
      status: "open",
      id: "project-42",
      title: "Check the sidebar",
      startable: true,
      decisions: [],
      waiting_on: [],
      cannot_start: [],
    },
    decisions: [],
    done_when: [],
    reviews: [],
    t3: { reachable: true },
    threads: [],
    body: "Test",
  } as never);
  await using screen = await render(
    <SidebarProvider>
      <AtelierContext value={config}>
        <Workspace page={page} />
      </AtelierContext>
    </SidebarProvider>,
  );
  const start = screen.getByRole("button", { name: "Start work" });
  await expect.element(start).toBeVisible();
  expect(deskGet).toHaveBeenLastCalledWith(
    repo.desk,
    "/api/repos/project%20a/items/project-42",
    expect.any(AbortSignal),
  );
  expect(startWork).not.toHaveBeenCalled();
  await start.click();
  expect(startWork).toHaveBeenCalledWith(repo, "project-42");
  expect(screen.container.querySelector("iframe")).toBeNull();
});

it("keeps the originating Desk when two inboxes name the same project and mission", async () => {
  const desks = ["https://one.test", "https://two.test"];
  const openMission = vi.fn();
  const summaries = desks.map((desk) => ({
    desk,
    checked: new Date(0),
    waiting: 0,
    error: "",
    repositories: [],
    inbox: {
      repos: [],
      t3: { reachable: true, age_seconds: 0, error: null },
      news: [
        {
          repo: "app",
          mission: "app-1",
          title: "Plan on " + desk,
          kind: "merged" as const,
          at: "2026-10-01",
          link: "/r/app/mission/app-1",
        },
      ],
    },
  }));
  await using screen = await render(
    <SidebarProvider>
      <AtelierContext value={{ ...emptyAtelier, desks, summaries, openMission }}>
        <Workspace page={{ view: "inbox", desk: "https://two.test" }} />
      </AtelierContext>
    </SidebarProvider>,
  );
  expect(screen.container.textContent).not.toContain("one.test");
  await screen.getByText(/Recent plans/).click();
  await screen.getByRole("button", { name: /Plan on https:\/\/two.test/ }).click();
  expect(openMission).toHaveBeenCalledExactlyOnceWith("https://two.test", "app", "app-1");
});
