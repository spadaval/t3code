import type { Element, Root } from "hast";
import { useEffect, useRef, useState, type ComponentProps } from "react";

import { PreviewCard, PreviewCardPopup, PreviewCardTrigger } from "~/components/ui/preview-card";
import { Button } from "~/components/ui/button";
import { useAtelier } from "../context";
import { deskGet } from "../api";
import type { ItemPage } from "../desk-api/ItemPage";
import type { MissionPage } from "../desk-api/MissionPage";
import type { RecordName } from "../desk-api/RecordName";
import { referenceId, resolveRecord, withReferences } from "./references";

export function useRecordLinks(tree: Root, enabled: boolean) {
  const { references, repositories } = useAtelier();
  return enabled && references
    ? withReferences(
        tree,
        repositories.map((repo) => repo.slug),
      )
    : tree;
}

export function MarkdownMark({
  node,
  children,
  ...props
}: ComponentProps<"mark"> & { node?: Element | undefined }) {
  const id = referenceId(node);
  const { desks } = useAtelier();
  return id ? (
    <RecordLink key={JSON.stringify([desks, id])} id={id} desks={desks} />
  ) : (
    <mark {...props}>{children}</mark>
  );
}

// Identical hover and activation reads share their promise. Expire inactive
// entries even if the user never returns to the message.
function cache<T>() {
  const pending = new Map<string, Promise<T>>();
  return (key: string, load: () => Promise<T>, refresh: boolean) => {
    const cached = pending.get(key);
    if (cached && !refresh) return cached;
    const next = load();
    pending.set(key, next);
    const expire = () => {
      if (pending.get(key) === next) pending.delete(key);
    };
    void next.then(() => setTimeout(expire, 30_000), expire);
    return next;
  };
}

type RecordInfo = RecordName & { desk: string };
const records = cache<RecordInfo>();
const details = cache<ItemPage | MissionPage>();

function RecordLink({ id, desks }: { id: string; desks: readonly string[] }) {
  const { openRecord } = useAtelier();
  const [open, setOpen] = useState(false);
  const [record, setRecord] = useState<RecordInfo>();
  const [detail, setDetail] = useState<ItemPage | MissionPage>();
  const item = detail && "row" in detail ? detail : null;
  const mission = detail && "items" in detail ? detail.mission : null;
  const blockers = item?.row.waiting_on.length ? item.row.waiting_on : item?.blocked_by;
  const [error, setError] = useState<string>();
  const request = useRef(0);
  const activating = useRef(false);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Discard any pending hover or click result when the link unmounts.
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );

  async function load(activate = false, refresh = false) {
    // The delayed hover callback can arrive while a click is resolving.
    if (activating.current) return;
    activating.current = activate;
    const token = ++request.current;
    setError(undefined);
    setDetail(undefined);
    setRecord(undefined);
    try {
      const result = await records(
        JSON.stringify([desks, id]),
        () => resolveRecord(desks, id, deskGet<RecordName>),
        refresh,
      );
      if (activate) activating.current = false;
      if (request.current !== token) return;
      setRecord(result);
      if (activate) {
        setOpen(false);
        openRecord(result.desk, result.repo, id, result.kind);
        return;
      }
      const collection = result.kind === "item" ? "items" : "missions";
      const path = `/api/repos/${encodeURIComponent(result.repo)}/${collection}/${encodeURIComponent(id)}`;
      const page = await details(
        result.desk + path,
        () => deskGet<ItemPage | MissionPage>(result.desk, path),
        refresh,
      );
      if (request.current === token) setDetail(page);
    } catch (cause) {
      if (activate) activating.current = false;
      if (request.current !== token) return;
      setError(cause instanceof Error ? cause.message : String(cause));
      if (activate) setOpen(true);
    }
  }

  return (
    <PreviewCard
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        if (value) void load();
      }}
    >
      <PreviewCardTrigger
        render={<button type="button" />}
        delay={250}
        className="cursor-pointer select-text font-medium text-primary underline decoration-current/40 underline-offset-2 hover:decoration-current"
        onClick={(event) => {
          if (
            event.detail > 0 &&
            event.currentTarget.ownerDocument.getSelection()?.isCollapsed === false
          )
            return;
          void load(true);
        }}
      >
        {id}
      </PreviewCardTrigger>
      <PreviewCardPopup className="w-80 max-w-[90vw] space-y-2 p-3 text-xs">
        <div className="flex justify-between gap-2 text-muted-foreground">
          <code>{id}</code>
          {record ? (
            <span>
              {record.kind} · {record.status}
            </span>
          ) : null}
        </div>
        {record ? <strong className="block text-sm">{record.title}</strong> : null}
        {item ? (
          <>
            <p>
              {[
                item.row.priority,
                item.row.holder && `Held by ${item.row.holder}`,
                item.done_when.length &&
                  `${item.done_when.filter((line) => line.ticked).length}/${item.done_when.length} checks`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
            {blockers?.length ? <p>Blocked by {blockers.join(", ")}</p> : null}
            {item.goal ? <p className="line-clamp-4 text-muted-foreground">{item.goal}</p> : null}
          </>
        ) : null}
        {mission ? (
          <p>{mission.counts.map(({ status, count }) => `${count} ${status}`).join(" · ")}</p>
        ) : null}
        {detail ? (
          <p className="text-muted-foreground">From {record?.repo} · cached for 30 seconds</p>
        ) : null}
        {error ? (
          <p role="alert" className="break-words text-destructive-foreground">
            {error}
          </p>
        ) : !record ? (
          <p>Looking up {id}…</p>
        ) : !detail ? (
          <p>Reading details…</p>
        ) : null}
        <div className="flex gap-2">
          {record ? (
            <Button size="xs" type="button" onClick={() => void load(true)}>
              Open in Desk
            </Button>
          ) : null}
          <Button size="xs" type="button" variant="outline" onClick={() => void load(false, true)}>
            {error ? "Retry" : "Refresh"}
          </Button>
        </div>
      </PreviewCardPopup>
    </PreviewCard>
  );
}
