import { useState } from "react";
import { ChevronDown, Inbox, Target } from "lucide-react";
import { Button, InlineButton } from "~/components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "~/components/ui/popover";
import { useAtelier, type Repository } from "../context";
import type { LaunchResponse } from "../desk-api/LaunchResponse";
import { useDeskRead } from "../react/desk";
import { fillDraft, startPrompt } from "./draft";

type DraftProps = {
  draftId: string;
  read: (id: string) => string | null;
  replace: (expected: string, text: string) => boolean;
};

export function DraftSuggestions(props: DraftProps) {
  const { draftRepository: current } = useAtelier();
  return current ? (
    <Suggestions
      key={JSON.stringify([props.draftId, current.desk, current.repo])}
      {...props}
      repo={current}
    />
  ) : null;
}

function Suggestions({ draftId, read, replace, repo }: DraftProps & { repo: Repository }) {
  const { openHome, openInbox, openRecord, openThread } = useAtelier();
  const { data, error } = useDeskRead<LaunchResponse>(
    repo.desk,
    `/api/launch?repo=${encodeURIComponent(repo.repo)}`,
    60_000,
  );
  const [motion, setMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState<{ text: string; expected: string }>();
  const [failure, setFailure] = useState<string | null>(null);
  function insert(text: string, expected: string) {
    setPending(undefined);
    setFailure(fillDraft(draftId, text, expected, read, replace));
  }
  function suggest(text: string) {
    setReady(false);
    const expected = read(draftId);
    if (expected) setPending({ text, expected });
    else insert(text, "");
  }
  const trigger =
    "flex shrink-0 items-center gap-1 rounded px-1.5 py-1 hover:bg-accent hover:text-foreground";
  const row =
    "flex w-full items-center gap-2 rounded px-2 py-1.5 text-start text-sm hover:bg-accent disabled:opacity-50";
  return (
    <section
      aria-label="Atelier project suggestions"
      className="mx-auto mt-1 flex max-w-(--chat-content-max-width) flex-wrap items-center gap-1 px-1 text-xs text-muted-foreground"
    >
      {pending ? (
        <>
          <span className="min-w-0 flex-1 truncate" title={pending.text}>
            Replace draft with “{pending.text}”?
          </span>
          <Button type="button" variant="ghost" size="xs" onClick={() => setPending(undefined)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => insert(pending.text, pending.expected)}
          >
            Replace draft
          </Button>
        </>
      ) : (
        <>
          <InlineButton
            type="button"
            tone="muted"
            className="max-w-40"
            onClick={() => openHome(repo)}
          >
            <Target className="size-3.5" />
            <span className="truncate">{repo.repo}</span>
          </InlineButton>
          {data ? (
            <>
              <button type="button" className={trigger} onClick={() => openInbox(repo.desk)}>
                <Inbox className="size-3.5" /> Needs you {data.waiting}
              </button>
              <Popover open={motion} onOpenChange={setMotion}>
                <PopoverTrigger className={trigger}>
                  In progress {data.in_motion.length}
                  <ChevronDown className="size-3" />
                </PopoverTrigger>
                <PopoverPopup width="md" padding="compact" aria-label="Work in progress">
                  {data.in_motion.length ? (
                    data.in_motion.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={row}
                        title={item.id + " · " + item.stage}
                        onClick={() => {
                          setMotion(false);
                          if (item.live && item.holder) openThread(item.holder.identity);
                          else openRecord(repo.desk, repo.repo, item.id, "item");
                        }}
                      >
                        <span className="line-clamp-2 text-left wrap-anywhere">{item.title}</span>
                      </button>
                    ))
                  ) : (
                    <p className="p-2 text-sm">No work in progress.</p>
                  )}
                </PopoverPopup>
              </Popover>
              <Popover open={ready} onOpenChange={setReady}>
                <PopoverTrigger className={trigger}>
                  Ready to start {data.ready.length}
                  <ChevronDown className="size-3" />
                </PopoverTrigger>
                <PopoverPopup
                  width="md"
                  padding="compact"
                  aria-label="Add to draft"
                  finalFocus={false}
                >
                  <p className="px-2 py-1 text-xs text-muted-foreground">
                    {data.ready.length
                      ? "Choose an item to draft a start prompt."
                      : "No items ready to start."}
                  </p>
                  {data.ready.map((item) => {
                    const text = startPrompt(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={row}
                        disabled={!text}
                        title={text ?? `Invalid Atelier item ID: ${item.id}`}
                        onClick={() => text && suggest(text)}
                      >
                        <span className="line-clamp-2 text-left wrap-anywhere">{item.title}</span>
                        <code className="ml-auto shrink-0 text-xs text-muted-foreground">
                          {item.id}
                        </code>
                      </button>
                    );
                  })}
                </PopoverPopup>
              </Popover>
            </>
          ) : null}
          <Button
            type="button"
            size="xs"
            variant="ghost"
            className="ms-auto"
            onClick={() => suggest("Let's plan a mission for ")}
          >
            Plan a mission
          </Button>
          {failure || error ? (
            <p role="alert" className="basis-full break-words text-destructive-foreground">
              {failure ?? error?.message}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}
