import type { Element, ElementContent, Root, RootContent } from "hast";
import { wordsHast } from "~/markdown/wordsHast";
import type { RecordName } from "../desk-api/RecordName";

declare module "hast" {
  interface ElementData {
    atelierRecord?: string;
  }
}

// A marker on the parsed node, never an HTML attribute supplied by message text.
export function referenceId(node?: Element) {
  const id = node?.data?.atelierRecord;
  return typeof id === "string" ? id : undefined;
}

function pattern(slugs: readonly string[]) {
  const prefixes = [...new Set(slugs.filter(Boolean))].map((s) =>
    s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  );
  return prefixes.length
    ? new RegExp(`(?<![\\w@/-])(?:${prefixes.join("|")})-[a-z0-9]+(?![\\w/-])`, "g")
    : null;
}

// Keep T3's cached tree immutable. Only ancestors of a match need to change.
function transform(tree: Root, ids: RegExp, matches?: Set<string>): Root {
  function visit(child: RootContent): RootContent | RootContent[] {
    if (child.type === "text") {
      let start = 0;
      const parts: ElementContent[] = [];
      for (const { index, 0: id } of child.value.matchAll(ids)) {
        if (matches) {
          matches.add(id);
          continue;
        }
        if (index > start) parts.push({ type: "text", value: child.value.slice(start, index) });
        parts.push({
          type: "element",
          tagName: "mark",
          data: { atelierRecord: id },
          properties: {},
          children: [{ type: "text", value: id }],
        });
        start = index + id.length;
      }
      if (!start) return child;
      if (start < child.value.length) parts.push({ type: "text", value: child.value.slice(start) });
      return parts;
    }
    if (
      child.type !== "element" ||
      /^(a|button|pre|textarea|input|select|svg|math|summary)$/.test(child.tagName)
    )
      return child;
    const children = child.children.flatMap(visit);
    if (children.every((n, i) => n === child.children[i])) return child;
    return { ...child, children: children as ElementContent[] };
  }
  const children = tree.children.flatMap(visit);
  return children.every((n, i) => n === tree.children[i]) ? tree : { ...tree, children };
}

export function withReferences(tree: Root, slugs: readonly string[]) {
  const ids = pattern(slugs);
  return ids ? transform(tree, ids) : tree;
}

// Collect from messages, not mounted rows. A virtualized thread may have only a
// handful of visible messages. Skip Markdown parsing when there is no candidate.
export function mentionIds(messages: readonly string[], slugs: readonly string[]) {
  const ids = pattern(slugs);
  if (!ids) return [];
  const found = new Set<string>();
  for (const text of messages) {
    if (!text.matchAll(ids).next().done) {
      transform(
        wordsHast(text, {
          math: true,
          breaks: false,
          escapeHtml: false,
          insights: false,
          extensions: {},
        }),
        ids,
        found,
      );
    }
  }
  return [...found];
}

export async function resolveRecord(
  desks: readonly string[],
  id: string,
  read: (desk: string, path: string) => Promise<RecordName>,
) {
  for (const desk of desks) {
    try {
      const result = await read(desk, `/api/records/${encodeURIComponent(id)}`);
      return { ...result, desk };
    } catch (error) {
      // Another Desk may hold the record. A failed connection proves nothing.
      if ((error as { status?: number }).status !== 404) throw error;
    }
  }
  throw new Error(`No record ${id} on ${desks.join(", ")}.`);
}
