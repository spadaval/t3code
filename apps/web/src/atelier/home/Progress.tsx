import { workAction } from "../mission/model";
import type { MissionPage } from "../desk-api/MissionPage";

export function Progress({ mission }: { mission: MissionPage }) {
  const { items } = mission;
  const active = items.filter((i) => i.status !== "dropped");
  if (!active.length) return null;
  const done = active.filter((i) => i.status === "done").length;
  const underway = active.filter((i) => i.started).length;
  const ready = active.filter((i) => workAction(mission.mission.state, i)?.kind === "start").length;
  const rest = active.length - done - underway - ready;
  const groups = [
    { name: "Complete", n: done, tone: "bg-success" },
    { name: "In progress", n: underway, tone: "bg-info" },
    { name: "Ready", n: ready, tone: "bg-muted-foreground/70" },
    { name: "Waiting", n: rest, tone: "bg-muted-foreground/25" },
  ];
  return (
    <div className="mx-2 flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="font-medium tabular-nums">
          {done} of {active.length} complete
          {active.length !== items.length && (
            <span className="ml-2 text-xs font-normal text-muted-foreground">
              · {items.length - active.length} dropped
            </span>
          )}
        </span>
        <span className="text-xs tabular-nums text-muted-foreground">
          {Math.round((done * 100) / active.length)}%
        </span>
      </div>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-xs" aria-hidden>
        {groups.map(
          (g) => g.n > 0 && <div key={g.name} style={{ flex: g.n }} className={g.tone} />,
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {groups.slice(1).map(
          (g) =>
            g.n > 0 && (
              <span key={g.name} className="inline-flex items-center gap-1.5">
                <i className={"size-2 rounded-xs " + g.tone} />
                {g.name} <span className="font-medium tabular-nums text-foreground">{g.n}</span>
              </span>
            ),
        )}
      </div>
    </div>
  );
}
