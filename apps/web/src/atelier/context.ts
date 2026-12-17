import { createContext, useContext } from "react";
import type { Repository } from "./preferences";
export type { Repository };

export interface Atelier {
  repositories: Repository[];
  draftRepository: Repository | null;
  current: Repository | null;
  desks: string[];
  references: boolean;
  openRecord(desk: string, repo: string, id: string, kind: "item" | "mission"): void;
  openInbox(desk: string): void;
  openThread(id: string): void;
  openHome(repo: Repository): void;
  openMission(desk: string, repo: string, id: string): void;
}

// Popouts and standalone Markdown previews can be outside the main window's sidebar.
export const AtelierContext = createContext<Atelier>({
  repositories: [],
  draftRepository: null,
  current: null,
  desks: [],
  references: false,
  openRecord() {},
  openInbox() {},
  openThread() {},
  openHome() {},
  openMission() {},
});
export const useAtelier = () => useContext(AtelierContext);
