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
    <div className="min-w-0 @min-[510px]:border-b @min-[510px]:border-border">
      <select
        aria-label={label}
        className="w-full rounded-md border bg-background px-2 py-2 text-sm font-medium @min-[510px]:hidden"
        value={value}
        onChange={(e) => {
          const option = options.find((v) => v === e.target.value);
          if (option) select(option);
        }}
      >
        {options.map((v) => (
          <option key={v} value={v}>
            {v}
          </option>
        ))}
      </select>
      <ToggleGroup
        className="hidden max-w-full flex-wrap gap-x-3 gap-y-0 @min-[510px]:flex"
        variant="default"
        aria-label={label}
        value={[value]}
        onValueChange={([next]) => {
          const selected = options.find((option) => option === next);
          if (selected) select(selected);
        }}
      >
        {options.map((option) => (
          <Toggle
            key={option}
            value={option}
            className="h-9 rounded-none border-x-0 border-t-0 border-b-2 border-transparent px-2 text-[13px] font-medium text-muted-foreground hover:bg-transparent hover:text-foreground data-pressed:border-b-primary data-pressed:bg-transparent data-pressed:text-foreground data-pressed:shadow-none"
          >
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
    <div className="mb-1.5 flex min-h-7 items-center gap-2 px-2">
      <h2
        className={`text-sm font-semibold tracking-tight ${warn ? "text-warning-foreground" : "text-foreground"}`}
      >
        {children}
      </h2>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
      )}
      <span aria-hidden className="min-w-2 flex-1" />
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
