import { PullRequestGlyph } from "~/components/pullRequest/pullRequestIcons";
// Leave failed sections out of the project summary and name each failed read.
import { Target } from "lucide-react";
import type { ReactNode } from "react";

import type { InboxResponse } from "~/atelier/desk-api/InboxResponse";
import type { MissionsResponse } from "~/atelier/desk-api/MissionsResponse";
import type { MotionResponse } from "~/atelier/desk-api/MotionResponse";

import type { RequestError } from "../api";
import { useDeskReads } from "../react/desk";
import { Badge } from "~/components/ui/badge";
import * as m from "./model";
import { Heading, Row, StatusDot } from "./parts";
import type { ThreadActions } from "./ThisThread";

const READ_MS = 30_000;

export function ProjectGlance({
  desk,
  repo,
  now,
  actions,
}: {
  desk: string;
  repo: string;
  now: number;
  actions: ThreadActions;
}) {
  const missionsRead = useDeskReads<MissionsResponse>(desk, [m.paths.missions(repo)], READ_MS).get(
    m.paths.missions(repo),
  );
  const motionRead = useDeskReads<MotionResponse>(desk, [m.paths.motion()], READ_MS).get(
    m.paths.motion(),
  );
  const inboxRead = useDeskReads<InboxResponse>(desk, [m.paths.inbox()], READ_MS).get(
    m.paths.inbox(),
  );
  const moving = motionRead?.data?.repos.find((r) => r.repo === repo);
  const waiting = inboxRead?.data?.repos.find((r) => r.repo === repo);
  const moved = moving?.items ?? [];
  if ((missionsRead?.error as RequestError | undefined)?.status === 404)
    return (
      <p className="text-muted-foreground text-xs">
        The Desk does not serve a repository named {repo}.
      </p>
    );
  if (!missionsRead || !motionRead || !inboxRead)
    return <p className="text-muted-foreground text-xs">Reading {repo}…</p>;
  const failed: (readonly [string, string, { error: Error | null }])[] = [
    ["the missions", m.paths.missions(repo), missionsRead],
    ["what is in motion", m.paths.motion(), motionRead],
    ["the inbox", m.paths.inbox(), inboxRead],
  ];

  // The repository's own failures inside reads that answered: its lists are empty, not known to be.
  const unreadable = [
    ["what is in motion", m.paths.motion(), moving?.error],
    ["what waits on you", m.paths.inbox(), waiting?.error],
  ].filter((entry): entry is [string, string, string] => !!entry[2]);

  const active = (missionsRead.data?.missions ?? [])
    .filter((mission) => mission.state === "open")
    .sort((a, b) => Number(b.in_progress) - Number(a.in_progress));
  const needs = (waiting?.needs_human ?? []).flatMap((g) => g.items);
  const startable = (moving?.ready ?? []).filter((r) => !r.needs_human);
  const plans = waiting?.proposed ?? [];
  const threads = waiting?.threads ?? [];
  const waits = needs.length + plans.length + threads.length;
  const fetched = moving?.fetched.at ? m.since(moving.fetched.at, now) : null;

  return (
    <div className="flex flex-col" data-glance={repo}>
      {failed.map(([what, path, read]) =>
        read.error ? (
          <p key={path} className="text-destructive-foreground text-xs" data-note="">
            Could not read {what} (GET {path}): {read.error.message}
          </p>
        ) : null,
      )}
      {unreadable.map(([what, path, error]) => (
        <p key={path} className="text-destructive-foreground text-xs" data-note="">
          The Desk could not read {what} in {repo} (GET {path}): {error}
        </p>
      ))}
      {inboxRead.data && waits > 0 ? (
        <Block name="waiting" title="Needs you" count={waits} warn>
          {plans.map((mission) => (
            <Row
              key={mission.id}
              id={mission.id}
              row={`mission:${mission.id}`}
              title={mission.title}
              glyph={
                <PullRequestGlyph.pullRequest
                  className="size-3.5 text-warning-foreground"
                  aria-hidden
                />
              }
              note={<Badge variant="warning">Review plan</Badge>}
              onClick={() => actions.openMission(repo, mission.id, true)}
            />
          ))}
          {threads.map((t) => (
            <Row
              key={t.id}
              id={m.threadStatus(t.status)}
              row={`thread:${t.id}`}
              title={t.title}
              glyph={
                <span
                  className="size-1.5 justify-self-center rounded-full bg-warning"
                  aria-hidden
                />
              }
              note={<span>Reply</span>}
              onClick={() => actions.openThread(t.id)}
            />
          ))}
          {needs.map((row) => (
            <Row
              key={row.id}
              id={row.id}
              row={`item:${row.id}`}
              title={row.title}
              glyph={<StatusDot status={row.status} />}
              note={<Badge variant="warning">Needs you</Badge>}
              onClick={() => actions.openItem(repo, row.id)}
            />
          ))}
        </Block>
      ) : null}
      {missionsRead.data ? (
        <Block name="missions" title="Missions" count={active.length}>
          {active.map((mission) => (
            <Row
              key={mission.id}
              id={mission.id}
              row={`mission:${mission.id}`}
              title={mission.title}
              glyph={
                <Target
                  className={`size-3.5 ${mission.in_progress ? "text-info-foreground" : "text-muted-foreground"}`}
                  aria-hidden
                />
              }
              note={
                <span className="tabular-nums" title={m.countsLine(mission.counts)}>
                  {m.finished(mission.counts)}/{m.total(mission.counts)}
                </span>
              }
              onClick={() => actions.openMission(repo, mission.id, false)}
            />
          ))}
        </Block>
      ) : null}
      {motionRead.data && !moving?.error ? (
        <>
          <Block name="motion" title="In progress" count={moved.length}>
            {moved.map((item) => {
              return (
                <Row
                  key={item.id}
                  id={item.id}
                  row={`item:${item.id}`}
                  title={item.title}
                  glyph={<StatusDot status={item.status} />}
                  note={
                    <span className="truncate">
                      {m.statusName(item.status, item.approval_note)}
                    </span>
                  }
                  onClick={() => actions.openItem(repo, item.id)}
                />
              );
            })}
          </Block>
          <Block name="next" title="Ready to start" count={startable.length}>
            {startable.map((row) => (
              <Row
                key={row.id}
                id={row.id}
                row={`item:${row.id}`}
                title={row.title}
                glyph={<StatusDot status={row.status} />}
                note={<span>{row.priority}</span>}
                onClick={() => actions.openItem(repo, row.id)}
              />
            ))}
          </Block>
        </>
      ) : null}
      {!failed.some(([, , read]) => read.error) &&
        !unreadable.length &&
        !waits &&
        !active.length &&
        !moved.length &&
        !startable.length && (
          <p className="px-1.5 text-xs text-muted-foreground">No current work in {repo}.</p>
        )}
      <p className="mt-3 text-muted-foreground text-xs">
        {fetched ? `${repo}, fetched ${fetched === "now" ? "just now" : `${fetched} ago`}` : repo}
      </p>
    </div>
  );
}

function Block({
  name,
  title,
  count,
  warn = false,
  children,
}: {
  name: string;
  title: string;
  count: number;
  warn?: boolean;
  children: ReactNode;
}) {
  if (!count) return null;
  return (
    <section data-section={name}>
      <Heading warn={warn} count={count}>
        {title}
      </Heading>
      {children}
    </section>
  );
}
