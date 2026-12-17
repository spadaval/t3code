import type { DeskSummary } from "./catalog";
import { createContext, useContext } from "react";
import { defaults, type Repository, type Preferences } from "./preferences";
export type { Repository };

export interface Atelier {
  repositories: Repository[];
  draftRepository: Repository | null;
  current: Repository | null;
  desks: string[];
  references: boolean;
  openRecord(desk: string, repo: string, id: string, kind: "item" | "mission"): void;
  config: Preferences;
  summaries: DeskSummary[];
  refresh(): void;
  waiting: number | null;
  error: string;
  openOverview(): void;
  openSettings(): void;
  openInbox(desk?: string): void;
  newConversation(repo: Repository): void;
  startWork(repo: Repository, id: string): void;
  openThread(id: string): void;
  openHome(repo: Repository): void;
  openMission(desk: string, repo: string, id: string, section?: "Work" | "Conversations"): void;
}

// Popouts and standalone Markdown previews can be outside the main window's sidebar.
export const emptyAtelier: Atelier = {
  summaries: [],
  refresh() {},
  repositories: [],
  draftRepository: null,
  current: null,
  desks: [],
  references: false,
  openRecord() {},
  config: defaults,
  waiting: null,
  error: "",
  openOverview() {},
  openSettings() {},
  newConversation() {},
  startWork() {},
  openInbox() {},
  openThread() {},
  openHome() {},
  openMission() {},
};
export const AtelierContext = createContext<Atelier>(emptyAtelier);
export const useAtelier = () => useContext(AtelierContext);
