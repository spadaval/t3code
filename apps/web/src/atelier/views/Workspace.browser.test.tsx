import { expect, it, vi } from "vite-plus/test";
import { act, render } from "../../../test/render";
import { useDeskRead } from "../react/desk";
import { parsePreferences, parseUrls } from "../preferences";
import { Workspace } from "./Workspace";

const { deskGet, openThread } = vi.hoisted(() => ({
  deskGet: vi.fn<(desk: string, path: string, signal: AbortSignal) => Promise<string>>(),
  openThread: vi.fn(),
}));
vi.mock("../api", () => ({ deskGet }));
vi.mock("../context", () => ({ useAtelier: () => ({ openThread }) }));
vi.mock("~/hooks/useHtmlRenderTheme", () => ({
  useHtmlRenderTheme: () => ({ appearance: "dark", variables: { "--background": "#121212" } }),
}));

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

it("accepts navigation and Escape only from the currently embedded Desk window and origin", async () => {
  // Load an inert local resource instead of a remote Desk or the app's fallback HTML.
  const desk = location.origin + "/favicon.ico?desk=";
  const close = vi.fn();
  const props = { back: vi.fn(), close, childrenIds: [], mentioned: [], threadId: null };
  await using screen = await render(<Workspace {...props} page={{ type: "inbox", desk }} />);
  const frame = screen.container.querySelector("iframe")!;
  expect(frame.src).toBe(desk + "/embed/inbox");
  const source = frame.contentWindow!;
  function send(sender: Window, origin: string, data: object) {
    window.dispatchEvent(new MessageEvent("message", { source: sender, origin, data }));
  }
  const postMessage = vi.spyOn(source, "postMessage");
  await act(() => {
    send(source, location.origin, { type: "desk:ready", version: 1 });
    send(source, location.origin, { type: "desk:navigated", path: "/inbox", title: "Inbox" });
  });
  expect(document.activeElement).toBe(frame);
  expect(frame.title).toBe("Inbox");
  expect(postMessage).toHaveBeenCalledWith(
    { type: "host:theme", scheme: "dark", colors: { background: "#121212" } },
    location.origin,
  );
  postMessage.mockRestore();
  const request = { type: "desk:open-thread", thread: "review" };
  send(window, location.origin, request);
  send(source, "https://other.test", request);
  send(source, location.origin, { ...request, thread: 123 });
  expect(openThread).not.toHaveBeenCalled();
  send(source, location.origin, request);
  expect(openThread).toHaveBeenCalledExactlyOnceWith("review");
  send(source, location.origin, { type: "desk:key", key: "Escape" });
  expect(close).toHaveBeenCalledOnce();
  await screen.rerender(
    <Workspace
      {...props}
      page={{ type: "record", kind: "item", id: "work-1", repo: "a b", desk }}
    />,
  );
  expect(screen.container.querySelector("iframe")!.src).toBe(desk + "/embed/r/a%20b/item/work-1");
  send(source, location.origin, request);
  expect(openThread).toHaveBeenCalledOnce();
});
