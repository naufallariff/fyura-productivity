export interface NoteCategory {
  id: string;
  name: string;
  color: string;
  position: number;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  categoryId: string | null;
  pinned: boolean;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotesFilter {
  categoryId: string; // "all" | "uncategorized" | uuid
  search: string;
  archivedOnly: boolean;
}

export function filterAndSortNotes(notes: NoteItem[], filter: NotesFilter): NoteItem[] {
  const q = filter.search.trim().toLowerCase();

  return notes
    .filter((note) => {
      const isArchived = Boolean(note.archivedAt);
      if (filter.archivedOnly !== isArchived) return false;

      if (filter.categoryId === "uncategorized") {
        if (note.categoryId !== null) return false;
      } else if (filter.categoryId !== "all") {
        if (note.categoryId !== filter.categoryId) return false;
      }

      if (q) {
        const match =
          note.title.toLowerCase().includes(q) || note.content.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export function summarizeNotesByCategory(notes: NoteItem[], categories: NoteCategory[]) {
  const byCategory: Record<string, number> = {};
  for (const cat of categories) byCategory[cat.id] = 0;

  let activeCount = 0;
  let pinnedCount = 0;
  let archivedCount = 0;
  let uncategorizedCount = 0;

  for (const note of notes) {
    if (note.archivedAt) {
      archivedCount += 1;
      continue;
    }
    activeCount += 1;
    if (note.pinned) pinnedCount += 1;
    if (note.categoryId && byCategory[note.categoryId] !== undefined) {
      byCategory[note.categoryId]! += 1;
    } else {
      uncategorizedCount += 1;
    }
  }

  return {
    activeCount,
    pinnedCount,
    archivedCount,
    uncategorizedCount,
    byCategory,
  };
}
