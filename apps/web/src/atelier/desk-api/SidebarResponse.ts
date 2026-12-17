import type { SideRepo } from "./SideRepo";

/**
 * `GET /api/sidebar`: every open mission in every repository, with the
 * threads at work on each, for a host's sidebar.
 */
export type SidebarResponse = { repos: Array<SideRepo> };
