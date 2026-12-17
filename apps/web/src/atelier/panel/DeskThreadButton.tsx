import type { ScopedThreadRef } from "@t3tools/contracts";
import { PanelsTopLeft } from "lucide-react";
import { Button } from "~/components/ui/button";
import { SharedTooltipTrigger } from "~/components/ui/shared-tooltip";
import { selectActiveRightPanel, useRightPanelStore } from "~/rightPanelStore";
import { useAtelier } from "../context";

export function useOpenDeskPanel(threadRef: ScopedThreadRef | null) {
  const { desks } = useAtelier();
  return threadRef && desks.length
    ? () => useRightPanelStore.getState().open(threadRef, "desk")
    : undefined;
}

export function DeskThreadButton({ threadRef }: { threadRef: ScopedThreadRef }) {
  const open = useOpenDeskPanel(threadRef);
  const active = useRightPanelStore(
    (state) => selectActiveRightPanel(state.byThreadKey, threadRef) === "desk",
  );
  if (!open) return null;
  const label = active ? "Hide Desk" : "Open Desk for this thread";
  return (
    <SharedTooltipTrigger
      label={label}
      render={
        <Button
          size="icon-sm"
          variant={active ? "secondary" : "ghost-muted"}
          aria-label={label}
          aria-pressed={active}
          onClick={active ? () => useRightPanelStore.getState().close(threadRef) : open}
        />
      }
    >
      <PanelsTopLeft />
    </SharedTooltipTrigger>
  );
}
