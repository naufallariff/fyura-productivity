"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  FolderPlus,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import {
  createNoteCategoryClient,
  createNoteClient,
  deleteNoteCategoryClient,
  deleteNoteClient,
  getNotesBootstrapClient,
  updateNoteClient,
  type NotesBootstrapPayload,
} from "@/client/notes";
import {
  filterAndSortNotes,
  summarizeNotesByCategory,
  type NoteItem,
} from "@/shared/notes/model";
import "./notes.css";

const CATEGORY_COLORS = ["#06d6c6", "#b7f34d", "#7c5cff", "#ec4899", "#f59e0b", "#38bdf8"];

export function NotesView({ timezone }: { timezone: string }) {
  const queryClient = useQueryClient();
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [archivedOnly, setArchivedOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(CATEGORY_COLORS[0]!);

  const [draftTitle, setDraftTitle] = useState<string | null>(null);
  const [draftContent, setDraftContent] = useState<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const bootstrapQuery = useQuery({
    queryKey: ["notes", "bootstrap"],
    queryFn: ({ signal }) => getNotesBootstrapClient(signal),
    staleTime: 60_000,
  });

  const data = bootstrapQuery.data;
  const categories = useMemo(() => data?.categories ?? [], [data?.categories]);
  const allNotes = useMemo(() => data?.notes ?? [], [data?.notes]);

  const visibleNotes = useMemo(
    () =>
      filterAndSortNotes(allNotes, {
        categoryId: categoryFilter,
        search,
        archivedOnly,
      }),
    [allNotes, categoryFilter, search, archivedOnly],
  );

  const summary = useMemo(
    () => summarizeNotesByCategory(allNotes, categories),
    [allNotes, categories],
  );

  const activeNote: NoteItem | null =
    visibleNotes.find((n) => n.id === activeId) ?? visibleNotes[0] ?? null;

  function selectNote(note: NoteItem) {
    setActiveId(note.id);
    setDraftTitle(null);
    setDraftContent(null);
  }

  function handleCreateNote() {
    setActionError("");
    const targetCategory =
      categoryFilter !== "all" && categoryFilter !== "uncategorized" ? categoryFilter : null;
    const tempId = `temp-${Date.now()}`;
    const nowIso = new Date().toISOString();
    const optimistic: NoteItem = {
      id: tempId,
      title: "Untitled note",
      content: "",
      categoryId: targetCategory,
      pinned: false,
      archivedAt: null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const previous = queryClient.getQueryData<NotesBootstrapPayload>(["notes", "bootstrap"]);
    queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
      curr ? { ...curr, notes: [optimistic, ...curr.notes] } : curr,
    );
    setArchivedOnly(false);
    setActiveId(tempId);
    setDraftTitle(null);
    setDraftContent(null);

    void createNoteClient({
      title: optimistic.title,
      content: "",
      categoryId: targetCategory,
      pinned: false,
    })
      .then((saved) => {
        queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
          curr
            ? { ...curr, notes: curr.notes.map((n) => (n.id === tempId ? saved : n)) }
            : curr,
        );
        setActiveId((curr) => (curr === tempId ? saved.id : curr));
      })
      .catch((error) => {
        if (previous) queryClient.setQueryData(["notes", "bootstrap"], previous);
        setActionError(error instanceof Error ? error.message : "Could not create note.");
      });
  }

  function commitPatch(
    id: string,
    patch: Partial<{
      title: string;
      content: string;
      categoryId: string | null;
      pinned: boolean;
      archived: boolean;
    }>,
  ) {
    if (id.startsWith("temp-")) return;
    const previous = queryClient.getQueryData<NotesBootstrapPayload>(["notes", "bootstrap"]);
    const nowIso = new Date().toISOString();
    queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
      curr
        ? {
            ...curr,
            notes: curr.notes.map((n) =>
              n.id === id
                ? {
                    ...n,
                    ...patch,
                    archivedAt:
                      patch.archived === undefined
                        ? n.archivedAt
                        : patch.archived
                          ? nowIso
                          : null,
                    updatedAt: nowIso,
                  }
                : n,
            ),
          }
        : curr,
    );

    void updateNoteClient(id, patch).catch((error) => {
      if (previous) queryClient.setQueryData(["notes", "bootstrap"], previous);
      setActionError(error instanceof Error ? error.message : "Could not save note.");
    });
  }

  function scheduleTextSave(id: string, nextTitle: string, nextContent: string) {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      commitPatch(id, { title: nextTitle, content: nextContent });
    }, 350);
  }

  function handleDeleteNote(id: string) {
    const previous = queryClient.getQueryData<NotesBootstrapPayload>(["notes", "bootstrap"]);
    queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
      curr ? { ...curr, notes: curr.notes.filter((n) => n.id !== id) } : curr,
    );
    if (activeId === id) setActiveId(null);
    void deleteNoteClient(id).catch((error) => {
      if (previous) queryClient.setQueryData(["notes", "bootstrap"], previous);
      setActionError(error instanceof Error ? error.message : "Could not delete note.");
    });
  }

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setActionError("");
    try {
      const created = await createNoteCategoryClient({
        name: newCatName.trim(),
        color: newCatColor,
        position: categories.length,
      });
      queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
        curr ? { ...curr, categories: [...curr.categories, created] } : curr,
      );
      setNewCatName("");
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not create category.");
    }
  }

  function handleDeleteCategory(catId: string) {
    setActionError("");
    const previous = queryClient.getQueryData<NotesBootstrapPayload>(["notes", "bootstrap"]);
    queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
      curr
        ? {
            ...curr,
            categories: curr.categories.filter((c) => c.id !== catId),
            notes: curr.notes.map((n) => (n.categoryId === catId ? { ...n, categoryId: null } : n)),
          }
        : curr,
    );
    if (categoryFilter === catId) setCategoryFilter("all");
    void deleteNoteCategoryClient(catId).catch((error) => {
      if (previous) queryClient.setQueryData(["notes", "bootstrap"], previous);
      setActionError(error instanceof Error ? error.message : "Could not remove category.");
    });
  }

  const categoryMap = new Map(categories.map((c) => [c.id, c]));

  return (
    <div className="notes-workspace">
      <PageHeading
        eyebrow="Knowledge & capture"
        title="Notes"
        description="Unified general notes with custom categories for study notes, ideas, and personal reflection."
      />

      <Panel tone="ink" className="notes-intro">
        <HeroOrbits variant="project" />
        <div>
          <span className="eyebrow">GENERAL NOTES</span>
          <h2>
            Capture everything once.
            <br />
            Filter by your own categories.
          </h2>
          <p>
            Create custom categories like Study Notes, Daily Notes, Ideas, or Reflections, pin key
            pages, and search across all your writing in milliseconds.
          </p>
        </div>
        <span className="notes-intro-icon" aria-hidden="true">
          <StickyNote size={32} />
        </span>
      </Panel>

      <ModuleAmbientBar caption="Instant capture · Custom categories." timezone={timezone} />

      <div className="notes-hero-actions">
        <Input
          type="search"
          placeholder="Search notes by title or content…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "min(100%, 340px)" }}
        />

        <div className="notes-actions-group">
          <Button variant="secondary" onClick={() => setCatModalOpen(true)}>
            <FolderPlus size={16} aria-hidden="true" />
            Manage categories
          </Button>
          <Button onClick={handleCreateNote}>
            <Plus size={16} aria-hidden="true" />
            New note
          </Button>
        </div>
      </div>

      {actionError && (
        <div role="alert" className="notice">
          {actionError}
        </div>
      )}

      <div className="notes-filter-bar">
        <div className="notes-category-pills" role="tablist" aria-label="Filter notes by category">
          <button
            type="button"
            className={`notes-cat-pill ${!archivedOnly && categoryFilter === "all" ? "is-active" : ""}`}
            onClick={() => {
              setArchivedOnly(false);
              setCategoryFilter("all");
            }}
          >
            All ({summary.activeCount})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`notes-cat-pill ${
                !archivedOnly && categoryFilter === cat.id ? "is-active" : ""
              }`}
              onClick={() => {
                setArchivedOnly(false);
                setCategoryFilter(cat.id);
              }}
            >
              <span className="notes-cat-dot" style={{ background: cat.color }} />
              {cat.name} ({summary.byCategory[cat.id] ?? 0})
            </button>
          ))}
          <button
            type="button"
            className={`notes-cat-pill ${
              !archivedOnly && categoryFilter === "uncategorized" ? "is-active" : ""
            }`}
            onClick={() => {
              setArchivedOnly(false);
              setCategoryFilter("uncategorized");
            }}
          >
            Uncategorized ({summary.uncategorizedCount})
          </button>
          <button
            type="button"
            className={`notes-cat-pill ${archivedOnly ? "is-active" : ""}`}
            onClick={() => setArchivedOnly((v) => !v)}
          >
            Archived ({summary.archivedCount})
          </button>
        </div>
      </div>

      <div className="notes-shell">
        <Panel tone="neutral" title={`Notes (${visibleNotes.length})`}>
          <div className="notes-list">
            {bootstrapQuery.isLoading ? (
              <p className="field-hint">Loading notes…</p>
            ) : visibleNotes.length === 0 ? (
              <p className="field-hint">No notes here yet. Click New note to start writing.</p>
            ) : (
              visibleNotes.map((note) => {
                const cat = note.categoryId ? categoryMap.get(note.categoryId) : null;
                return (
                  <button
                    key={note.id}
                    type="button"
                    className={`notes-card ${activeNote?.id === note.id ? "is-active" : ""}`}
                    onClick={() => selectNote(note)}
                  >
                    <div className="notes-card-head">
                      <strong>{note.title || "Untitled note"}</strong>
                      {note.pinned && <Pin size={13} aria-hidden="true" />}
                    </div>
                    <span className="notes-card-snippet">
                      {note.content || "Empty note…"}
                    </span>
                    <div className="notes-card-meta">
                      <span>
                        {cat ? (
                          <span style={{ color: cat.color }}>● {cat.name}</span>
                        ) : (
                          "Uncategorized"
                        )}
                      </span>
                      <span>
                        {new Intl.DateTimeFormat("en-US", {
                          timeZone: timezone,
                          month: "short",
                          day: "numeric",
                        }).format(new Date(note.updatedAt))}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Panel>

        <Panel tone="neutral" className="notes-editor-panel">
          {!activeNote ? (
            <p className="field-hint">Select a note on the left or create a new one.</p>
          ) : (
            <>
              <div className="notes-editor-toolbar">
                <div style={{ minWidth: 190 }}>
                  <Select
                    id="note-category-select"
                    value={activeNote.categoryId ?? ""}
                    options={[
                      { value: "", label: "Uncategorized" },
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                    onValueChange={(val) =>
                      commitPatch(activeNote.id, { categoryId: val || null })
                    }
                  />
                </div>

                <div className="notes-actions-group">
                  <IconButton
                    label={activeNote.pinned ? "Unpin note" : "Pin note"}
                    onClick={() =>
                      commitPatch(activeNote.id, { pinned: !activeNote.pinned })
                    }
                  >
                    <Pin
                      size={16}
                      fill={activeNote.pinned ? "currentColor" : "none"}
                    />
                  </IconButton>
                  <IconButton
                    label={activeNote.archivedAt ? "Restore from archive" : "Archive note"}
                    onClick={() =>
                      commitPatch(activeNote.id, { archived: !activeNote.archivedAt })
                    }
                  >
                    {activeNote.archivedAt ? (
                      <ArchiveRestore size={16} />
                    ) : (
                      <Archive size={16} />
                    )}
                  </IconButton>
                  <IconButton
                    label="Delete note"
                    onClick={() => handleDeleteNote(activeNote.id)}
                  >
                    <Trash2 size={16} />
                  </IconButton>
                </div>
              </div>

              <input
                type="text"
                className="notes-editor-title"
                placeholder="Note title…"
                value={draftTitle ?? activeNote.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setDraftTitle(nextTitle);
                  scheduleTextSave(
                    activeNote.id,
                    nextTitle,
                    draftContent ?? activeNote.content,
                  );
                }}
              />

              <textarea
                className="notes-editor-body"
                placeholder="Start writing your thoughts, study summary, or ideas…"
                value={draftContent ?? activeNote.content}
                onChange={(e) => {
                  const nextContent = e.target.value;
                  setDraftContent(nextContent);
                  scheduleTextSave(
                    activeNote.id,
                    draftTitle ?? activeNote.title,
                    nextContent,
                  );
                }}
              />
            </>
          )}
        </Panel>
      </div>

      <Dialog
        open={catModalOpen}
        onClose={() => setCatModalOpen(false)}
        title="Manage note categories"
      >
        <div className="notes-cat-manager">
          {actionError && (
            <div role="alert" className="notice">
              {actionError}
            </div>
          )}
          <form onSubmit={(e) => void handleCreateCategory(e)} className="notes-cat-form">
            <Field label="Category name" htmlFor="new-note-cat">
              <Input
                id="new-note-cat"
                placeholder="e.g. Catatan Belajar, Capturing Idea, Tadabbur…"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                required
              />
            </Field>
            <div className="notes-color-row">
              {CATEGORY_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  className={`notes-color-chip ${newCatColor === hex ? "is-selected" : ""}`}
                  style={{ background: hex }}
                  onClick={() => setNewCatColor(hex)}
                />
              ))}
            </div>
            <Button type="submit">Add category</Button>
          </form>

          <div className="notes-list" style={{ maxHeight: 220 }}>
            {categories.map((c) => (
              <div key={c.id} className="notes-cat-row">
                <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                  <span className="notes-cat-dot" style={{ background: c.color }} />
                  {c.name}
                </span>
                <IconButton
                  label={`Delete ${c.name}`}
                  onClick={() => void handleDeleteCategory(c.id)}
                >
                  <Trash2 size={14} />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
