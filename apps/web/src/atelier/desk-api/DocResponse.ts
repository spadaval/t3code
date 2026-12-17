/**
 * `GET /api/repos/{repo}/doc?path=&at=`.
 */
export type DocResponse = { commit: string; path: string; markdown: string };
