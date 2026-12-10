import { describe, expect, it } from "vitest";
import { buildNotesGraph, extractWikiLinks } from "@/shared/notes/markdown";
import type { NoteCategory, NoteItem } from "@/shared/notes/model";

function makeNote(id: string, title: string, content: string): NoteItem {
  return {
    id,
    title,
    content,
    categoryId: null,
    pinned: false,
    archivedAt: null,
    createdAt: "2026-12-10T00:00:00Z",
    updatedAt: "2026-12-10T00:00:00Z",
  };
}

describe("notes markdown & wiki-links", () => {
  it("extracts unique wiki-link targets including aliased links", () => {
    const links = extractWikiLinks(
      "See [[Architecture]] and [[Daily Plan|Today]] and [[architecture]] again.",
    );
    expect(links).toEqual(["Architecture", "Daily Plan"]);
  });

  it("builds graph edges and backlinks case-insensitively", () => {
    const cats: NoteCategory[] = [];
    const notes = [
      makeNote("1", "Index", "Links to [[Project Alpha]] and [[Missing Note]]"),
      makeNote("2", "Project Alpha", "Back to [[index]]"),
    ];
    const graph = buildNotesGraph(notes, cats);
    expect(graph.edges).toEqual([
      { source: "1", target: "2" },
      { source: "2", target: "1" },
    ]);
    expect(graph.backlinksById["2"]?.map((n) => n.id)).toEqual(["1"]);
    expect(graph.backlinksById["1"]?.map((n) => n.id)).toEqual(["2"]);
  });
});
