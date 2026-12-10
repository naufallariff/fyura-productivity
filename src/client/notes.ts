import { requestJson } from "./http";
import type { NoteCategory, NoteItem } from "@/shared/notes/model";

export interface NotesBootstrapPayload {
  categories: NoteCategory[];
  notes: NoteItem[];
}

export function getNotesBootstrapClient(signal?: AbortSignal) {
  return requestJson<NotesBootstrapPayload>("/api/v1/notes/bootstrap", { signal });
}

export function createNoteClient(input: {
  title: string;
  content: string;
  categoryId: string | null;
  pinned?: boolean;
}) {
  return requestJson<NoteItem>("/api/v1/notes", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function updateNoteClient(
  id: string,
  patch: Partial<{
    title: string;
    content: string;
    categoryId: string | null;
    pinned: boolean;
    archived: boolean;
  }>,
) {
  return requestJson<NoteItem>(`/api/v1/notes/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export function deleteNoteClient(id: string) {
  return requestJson<{ id: string }>(`/api/v1/notes/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export function createNoteCategoryClient(input: {
  name: string;
  color: string;
  position?: number;
}) {
  return requestJson<NoteCategory>("/api/v1/note-categories", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export function deleteNoteCategoryClient(id: string) {
  return requestJson<{ id: string }>(`/api/v1/note-categories/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
