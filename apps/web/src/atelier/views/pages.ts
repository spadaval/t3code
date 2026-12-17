export type DeskPage =
  | { view: "overview" }
  | { view: "inbox"; desk?: string }
  | { view: "project"; focus?: string; section?: string; desk: string; repo: string }
  | { view: "item" | "mission"; section?: string; desk: string; repo: string; id: string };

export function deskSearch(search: Record<string, unknown>): DeskPage {
  const { view, desk, repo, id } = search;
  const tab = typeof search.section === "string" ? { section: search.section } : {};
  if (view === "inbox" && desk === undefined) return { view };
  if (typeof desk === "string" && desk) {
    if (view === "inbox") return { view, desk };
    if (typeof repo === "string" && repo) {
      if (view === "project")
        return {
          view,
          desk,
          repo,
          ...tab,
          ...(typeof search.focus === "string" ? { focus: search.focus } : {}),
        };
      if (
        (view === "item" || view === "mission") &&
        typeof id === "string" &&
        /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id)
      )
        return { view, desk, repo, id, ...tab };
    }
  }
  return { view: "overview" };
}
