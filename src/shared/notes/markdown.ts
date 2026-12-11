import type { NoteCategory, NoteItem } from "@/shared/notes/model";

const WIKILINK_RE = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

/**
 * Extracts unique target note titles from Obsidian-style `[[Title]]` or `[[Title|Alias]]` links.
 */
export function extractWikiLinks(content: string): string[] {
  const seen = new Set<string>();
  const results: string[] = [];
  for (const match of content.matchAll(WIKILINK_RE)) {
    const raw = (match[1] ?? "").trim();
    if (!raw) continue;
    const key = raw.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      results.push(raw);
    }
  }
  return results;
}

export interface GraphNode {
  id: string;
  title: string;
  color: string;
  degree: number;
  pinned: boolean;
}

export interface GraphEdge {
  source: string;
  target: string;
}

export interface NotesGraph {
  nodes: GraphNode[];
  edges: GraphEdge[];
  backlinksById: Record<string, NoteItem[]>;
}

/**
 * Builds an undirected/directed connection graph and backlink index from `[[wiki-links]]`.
 */
export function buildNotesGraph(
  notes: readonly NoteItem[],
  categories: readonly NoteCategory[],
): NotesGraph {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const titleIndex = new Map<string, NoteItem>();
  for (const note of notes) {
    const normalized = (note.title || "Untitled note").trim().toLowerCase();
    if (normalized && !titleIndex.has(normalized)) {
      titleIndex.set(normalized, note);
    }
  }

  const edges: GraphEdge[] = [];
  const edgeKeys = new Set<string>();
  const degreeMap = new Map<string, number>();
  const backlinksById: Record<string, NoteItem[]> = {};

  for (const note of notes) {
    const targets = extractWikiLinks(note.content);
    for (const targetTitle of targets) {
      const target = titleIndex.get(targetTitle.toLowerCase());
      if (!target || target.id === note.id) continue;

      const pairKey = `${note.id}->${target.id}`;
      if (!edgeKeys.has(pairKey)) {
        edgeKeys.add(pairKey);
        edges.push({ source: note.id, target: target.id });
        degreeMap.set(note.id, (degreeMap.get(note.id) ?? 0) + 1);
        degreeMap.set(target.id, (degreeMap.get(target.id) ?? 0) + 1);
        const existing = backlinksById[target.id] ?? [];
        existing.push(note);
        backlinksById[target.id] = existing;
      }
    }
  }

  const nodes: GraphNode[] = notes.map((note) => {
    const cat = note.categoryId ? categoryMap.get(note.categoryId) : null;
    return {
      id: note.id,
      title: note.title || "Untitled note",
      color: cat?.color ?? "var(--accent)",
      degree: degreeMap.get(note.id) ?? 0,
      pinned: note.pinned,
    };
  });

  return { nodes, edges, backlinksById };
}
