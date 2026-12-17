import { EnvironmentId, ThreadId } from "@t3tools/contracts";
import { describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { render } from "../../../test/render";
import "~/index.css";
import ChatMarkdown from "~/components/ChatMarkdown";
import { AtelierContext, emptyAtelier } from "../context";
import { DraftSuggestions } from "./DraftSuggestions";

const repo = { desk: "https://desk.invalid", repo: "atelier", slug: "atelier", identity: null };
const context = {
  ...emptyAtelier,
  current: repo,
  draftRepository: repo,
  repositories: [repo],
  desks: [repo.desk],
  references: true,
  openRecord: vi.fn(),
  openInbox: vi.fn(),
  openThread: vi.fn(),
  openHome: vi.fn(),
  openMission: vi.fn(),
};
vi.mock(import("../api"), () => ({
  deskGet: vi.fn(async (_desk: string, path: string) => {
    if (path.startsWith("/api/launch?"))
      return {
        ready: [{ id: "atelier-a1", title: "First task", priority: "P2" }],
        waiting: 2,
        in_motion: [],
      };
    if (path === "/api/records/atelier-a1")
      return { repo: "another", id: "atelier-a1", title: "Work", status: "open", kind: "item" };
    if (path === "/api/records/atelier-b2")
      return {
        repo: "atelier",
        id: "atelier-b2",
        title: "Next mission",
        status: "agreed",
        kind: "mission",
      };
    if (path === "/api/repos/atelier/missions/atelier-b2")
      return { items: [], mission: { counts: [{ status: "done", count: 3 }] } };
    throw new Error("Unexpected GET " + path);
  }) as never,
}));

describe("Atelier in the T3 chat", () => {
  it("renders links in real Markdown without changing the copied text or fenced code", async () => {
    const threadRef = {
      environmentId: EnvironmentId.make("test"),
      threadId: ThreadId.make("thread"),
    };
    await using screen = await render(
      <AtelierContext value={context}>
        <ChatMarkdown
          cwd="/tmp"
          threadRef={threadRef}
          text={"See atelier-a1 and `atelier-b2`.\n\n```\natelier-c3\n```"}
        />
      </AtelierContext>,
    );
    const link = screen.getByRole("button", { name: "atelier-a1" });
    await expect.element(link).toBeVisible();
    await expect.element(screen.getByRole("button", { name: "atelier-b2" })).toBeVisible();
    expect(screen.container.querySelector("p")?.textContent).toBe("See atelier-a1 and atelier-b2.");
    await expect
      .element(screen.getByRole("button", { name: "atelier-c3" }))
      .not.toBeInTheDocument();
    await link.click();
    await vi.waitFor(() =>
      expect(context.openRecord).toHaveBeenCalledWith(repo.desk, "another", "atelier-a1", "item"),
    );
  });
  it("shows details on hover in a user message and leaves Markdown links alone", async () => {
    const threadRef = {
      environmentId: EnvironmentId.make("test"),
      threadId: ThreadId.make("thread"),
    };
    await using screen = await render(
      <AtelierContext value={context}>
        <ChatMarkdown
          cwd="/tmp"
          threadRef={threadRef}
          extensions={{ userMessage: true }}
          text={"Check atelier-b2. [atelier-c3](https://example.org/)"}
        />
      </AtelierContext>,
    );
    await expect
      .element(screen.getByRole("button", { name: "atelier-c3" }))
      .not.toBeInTheDocument();
    await screen.getByRole("button", { name: "atelier-b2" }).hover();
    await expect.element(page.getByText("Next mission")).toBeVisible();
    await expect.element(page.getByText("3 done")).toBeVisible();
  });
  it("wraps in a narrow draft and drops stale confirmations on a switch", async () => {
    const replace = vi.fn(() => true);
    const draft = (id: string) => (
      <AtelierContext value={context}>
        <div style={{ width: 260 }}>
          <DraftSuggestions
            draftId={id}
            read={() => (id === "one" ? "existing" : "")}
            replace={replace}
          />
        </div>
      </AtelierContext>
    );
    await using screen = await render(draft("one"));
    const next = screen.getByRole("button", { name: "Ready to start 1" });
    await expect.element(next).toBeVisible();
    const section = screen.container.querySelector("section")!;
    expect(section.scrollWidth).toBeLessThanOrEqual(260);
    await next.click();
    await page.getByRole("button", { name: /First task/ }).click();
    await expect.element(screen.getByRole("button", { name: "Replace draft" })).toBeVisible();
    expect(replace).not.toHaveBeenCalled();
    await screen.rerender(draft("two"));
    await expect
      .element(screen.getByRole("button", { name: "Replace draft" }))
      .not.toBeInTheDocument();
    await screen.getByRole("button", { name: "Plan a mission" }).click();
    expect(replace).toHaveBeenCalledExactlyOnceWith("", "Let's plan a mission for ");
  });
});
