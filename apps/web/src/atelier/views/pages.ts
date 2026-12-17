export type DeskPage =
  | { view: "overview" }
  | { view: "inbox"; desk?: string }
  | { view: "project"; desk: string; repo: string }
  | { view: "item" | "mission"; desk: string; repo: string; id: string };

export function deskSearch(search: Record<string, unknown>): DeskPage {
  const { view, desk, repo, id } = search;
  if (view === "inbox" && desk === undefined) return { view };
  if (typeof desk === "string" && desk) {
    if (view === "inbox") return { view, desk };
    if (typeof repo === "string" && repo) {
      if (view === "project") return { view, desk, repo };
      if (
        (view === "item" || view === "mission") &&
        typeof id === "string" &&
        /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id)
      )
        return { view, desk, repo, id };
    }
  }
  return { view: "overview" };
}
