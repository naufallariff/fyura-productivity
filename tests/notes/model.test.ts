import { describe, expect, it } from "vitest";
import {
  filterAndSortNotes,
  summarizeNotesByCategory,
  type NoteCategory,
  type NoteItem,
} from "@/shared/notes/model";

describe("general notes domain model & category filtering", () => {
  const categories: NoteCategory[] = [
    { id: "cat-learn", name: "Catatan Belajar", color: "#06d6c6", position: 0 },
    { id: "cat-idea", name: "Capturing Idea", color: "#b7f34d", position: 1 },
    { id: "cat-tadabbur", name: "Tadabbur", color: "#7c5cff", position: 2 },
  ];

  const notes: NoteItem[] = [
    {
      id: "n1",
      title: "React Server Components",
      content: "Keep pure logic in shared/ and DB writes in repositories.",
      categoryId: "cat-learn",
      pinned: false,
      archivedAt: null,
      createdAt: "2026-12-08T10:00:00Z",
      updatedAt: "2026-12-09T10:00:00Z",
    },
    {
      id: "n2",
      title: "App idea: offline sync",
      content: "Use Postgres cache + manual sync trigger.",
      categoryId: "cat-idea",
      pinned: true,
      archivedAt: null,
      createdAt: "2026-12-07T10:00:00Z",
      updatedAt: "2026-12-07T10:00:00Z",
    },
    {
      id: "n3",
      title: "Old archived note",
      content: "Legacy draft",
      categoryId: "cat-learn",
      pinned: false,
      archivedAt: "2026-12-01T10:00:00Z",
      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
    },
  ];

  it("places pinned notes first, excludes archived by default, and filters by category/search", () => {
    const allActive = filterAndSortNotes(notes, { categoryId: "all", search: "", archivedOnly: false });
    expect(allActive.map((n) => n.id)).toEqual(["n2", "n1"]);

    const learnOnly = filterAndSortNotes(notes, {
      categoryId: "cat-learn",
      search: "",
      archivedOnly: false,
    });
    expect(learnOnly.map((n) => n.id)).toEqual(["n1"]);

    const searched = filterAndSortNotes(notes, {
      categoryId: "all",
      search: "postgres",
      archivedOnly: false,
    });
    expect(searched.map((n) => n.id)).toEqual(["n2"]);

    const archived = filterAndSortNotes(notes, {
      categoryId: "all",
      search: "",
      archivedOnly: true,
    });
    expect(archived.map((n) => n.id)).toEqual(["n3"]);
  });

  it("summarizes counts per user category cleanly", () => {
    const summary = summarizeNotesByCategory(notes, categories);
    expect(summary.activeCount).toBe(2);
    expect(summary.pinnedCount).toBe(1);
    expect(summary.archivedCount).toBe(1);
    expect(summary.byCategory["cat-learn"]).toBe(1);
    expect(summary.byCategory["cat-idea"]).toBe(1);
    expect(summary.byCategory["cat-tadabbur"]).toBe(0);
  });
});
