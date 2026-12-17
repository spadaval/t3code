import type { Element, Root } from "hast";
import { describe, expect, it, vi } from "vite-plus/test";
import { wordsHast } from "~/markdown/wordsHast";
import type { RecordName } from "../desk-api/RecordName";
import { fillDraft, startPrompt } from "./draft";
import { mentionIds, referenceId, resolveRecord, withReferences } from "./references";

function parse(text: string) {
  return wordsHast(text, {
    math: true,
    breaks: false,
    escapeHtml: false,
    insights: false,
    extensions: {},
  });
}

function marked(node: Root | Element): string[] {
  const id = node.type === "element" && referenceId(node);
  return id
    ? [id]
    : node.children.flatMap((child) => (child.type === "element" ? marked(child) : []));
}

describe("Atelier chat Markdown", () => {
  it("preserves T3's cached tree and handles inline code and prose identically", () => {
    const text = "**atelier-a1**, `atelier-b2` and atelier-a1.\n\n- other-team-c3";
    const tree = parse(text);
    const before = structuredClone(tree);
    const slugs = ["atelier", "other-team"];
    expect(marked(withReferences(tree, slugs))).toEqual([
      "atelier-a1",
      "atelier-b2",
      "atelier-a1",
      "other-team-c3",
    ]);
    expect(mentionIds([text, "atelier-a1"], slugs)).toEqual([
      "atelier-a1",
      "atelier-b2",
      "other-team-c3",
    ]);
    expect(tree).toEqual(before);
    expect(withReferences(tree, [])).toBe(tree);
  });

  it("leaves links, fenced code, paths, email, unknown slugs and longer tokens alone", () => {
    const text = [
      "[atelier-link](https://example.com/atelier-id) `/tmp/atelier-path` a@atelier-mail",
      "foo-atelier-bar atelier-b-c atelier-id_3 unknown-a2",
      "```sh\natelier-code\n```",
    ].join("\n\n");
    const tree = parse(text);
    expect(withReferences(tree, ["atelier"])).toBe(tree);
    expect(mentionIds([text], ["atelier"])).toEqual([]);
  });

  it("escapes slug punctuation and recomputes streamed or switched messages", () => {
    expect(mentionIds(["a.b-a aXb-b a.b-"], ["a.b"])).toEqual(["a.b-a"]);
    expect(mentionIds(["a.b-abcd"], ["a.b"])).toEqual(["a.b-abcd"]);
    expect(mentionIds([], ["a.b"])).toEqual([]);
  });

  it("ignores authored mark attributes and controls", () => {
    const control: Element = {
      type: "element",
      tagName: "button",
      properties: { atelierRecord: "atelier-x" },
      children: [{ type: "text", value: "atelier-x" }],
    };
    expect(referenceId(control)).toBeUndefined();
    expect(marked(withReferences({ type: "root", children: [control] }, ["atelier"]))).toEqual([]);
  });
});

describe("Desk resolution", () => {
  const record: RecordName = {
    id: "atelier-123",
    kind: "item",
    title: "Fix",
    status: "open",
    repo: "another",
  };
  it("uses the first match, including a record from a different repository", async () => {
    const read = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("missing"), { status: 404 }))
      .mockResolvedValue(record);
    expect(await resolveRecord(["one", "two", "three"], record.id, read)).toEqual({
      ...record,
      desk: "two",
    });
    expect(read.mock.calls).toEqual([
      ["one", "/api/records/atelier-123"],
      ["two", "/api/records/atelier-123"],
    ]);
  });

  it("exposes an offline first Desk, even if the second would have a match", async () => {
    const read = vi.fn().mockRejectedValueOnce(new Error("Offline: one")).mockResolvedValue(record);
    await expect(resolveRecord(["one", "two"], record.id, read)).rejects.toThrow("Offline: one");
    expect(read).toHaveBeenCalledTimes(1);
  });
});

describe("Draft insertion", () => {
  it("offers a fixed prompt for valid IDs only", () => {
    expect(startPrompt("other-team-a3")).toContain("atelier start other-team-a3");
    for (const id of ["", "single", "x--y", "a-b;ls", "x-y\nrun", "x-y z", "x-`pwd`"]) {
      expect(startPrompt(id)).toBeNull();
    }
  });

  it("checks draft identity and exact text again when confirming replacement", () => {
    let active = "a";
    let text = "my draft";
    const read = (id: string) => (id === active ? text : null);
    const replace = vi.fn(() => true);
    const insert = () => fillDraft("a", "prompt", "my draft", read, replace);
    active = "b";
    expect(insert()).toContain("no longer active");
    active = "a";
    text += " edited";
    expect(insert()).toContain("changed");
    expect(replace).not.toHaveBeenCalled();
    text = "my draft";
    expect(insert()).toBeNull();
    expect(replace).toHaveBeenCalledWith("my draft", "prompt");
  });
});
