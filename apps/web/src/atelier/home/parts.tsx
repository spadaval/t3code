import type { ReactNode } from "react";
import { Toggle, ToggleGroup } from "~/components/ui/toggle-group";
import type { DeskAnswer } from "../react/desk";

export const rowClass =
  "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

export function Sections<T extends string>({
  label,
  options,
  value,
  select,
}: {
  label: string;
  options: readonly T[];
  value: T;
  select: (value: T) => void;
}) {
  return (
    <div className="overflow-x-auto py-1">
      <ToggleGroup
        aria-label={label}
        value={[value]}
        onValueChange={([next]) => {
          const selected = options.find((option) => option === next);
          if (selected) select(selected);
        }}
      >
        {options.map((option) => (
          <Toggle key={option} value={option}>
            {option}
          </Toggle>
        ))}
      </ToggleGroup>
    </div>
  );
}

export function Heading({
  children,
  count,
  warn,
  action,
}: {
  children: ReactNode;
  count?: ReactNode;
  warn?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="mb-1 flex min-h-7 items-center gap-2 px-2">
      <h2
        className={`text-xs font-semibold ${warn ? "text-warning-foreground" : "text-foreground"}`}
      >
        {children}
      </h2>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
      )}
      <span aria-hidden className="h-px min-w-2 flex-1 bg-border/70" />
      {action}
    </div>
  );
}

export function ReadNotice({ read }: { read: DeskAnswer<unknown> }) {
  if (!read.error) return null;
  return (
    <p
      role="alert"
      className="px-2 py-1 text-xs text-destructive-foreground [overflow-wrap:anywhere]"
    >
      {read.error.message} {read.readAt && `Showing data from ${read.readAt.toLocaleTimeString()}.`}
    </p>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="px-2 py-1 text-xs text-muted-foreground">{children}</p>;
}
