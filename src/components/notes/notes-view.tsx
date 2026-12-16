"use client";

import { useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Eye,
  FolderPlus,
  Network,
  Pin,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { buildNotesGraph, extractWikiLinks } from "@/shared/notes/markdown";
import { NotesGraphView } from "./notes-graph";
import { MarkdownToolbar, SLASH_COMMANDS, type SlashCommandItem } from "./notes-markdown";
import { NotesRichEditor, type NotesRichEditorHandle } from "./notes-rich-editor";
import { PageHeading } from "@/components/foundation/page-heading";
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
import { filterAndSortNotes, summarizeNotesByCategory, type NoteItem } from "@/shared/notes/model";
import "@/styles/modules/notes.css";

const CATEGORY_COLORS = ["#06d6c6", "#b7f34d", "#7c5cff", "#ec4899", "#f59e0b", "#38bdf8"];

const STICKY_TINTS = [
  { id: "default", label: "Auto (Category)", color: "" },
  { id: "amber", label: "Warm Yellow", color: "#f59e0b" },
  { id: "mint", label: "Mint", color: "#16e0bd" },
  { id: "indigo", label: "Indigo", color: "#6366f1" },
  { id: "rose", label: "Rose", color: "#ec4899" },
  { id: "lime", label: "Lime", color: "#b7f34d" },
] as const;

const DRAWER_WIDTH_SESSION_KEY = "fyura_notes_drawer_width";
const NOTE_TINTS_STORAGE_KEY = "fyura_notes_tints_v1";
const NOTE_TINTS_EVENT = "fyura-notes-tints-change";

function subscribeNoteTints(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(NOTE_TINTS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(NOTE_TINTS_EVENT, onStoreChange);
  };
}

function getNoteTintsRaw(): string {
  try {
    return localStorage.getItem(NOTE_TINTS_STORAGE_KEY) ?? "{}";
  } catch {
    return "{}";
  }
}

function getEmptyTintsRaw(): string {
  return "{}";
}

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
  const [editorMode, setEditorMode] = useState<"write" | "preview">("preview");
  const [editorOpen, setEditorOpen] = useState(false);
  const [drawerWidth, setDrawerWidth] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const saved = sessionStorage.getItem(DRAWER_WIDTH_SESSION_KEY);
      if (!saved) return null;
      const parsed = Number(saved);
      return Number.isFinite(parsed) && parsed >= 360 && parsed <= 1100 ? parsed : null;
    } catch {
      return null;
    }
  });
  const [isResizing, setIsResizing] = useState(false);
  const noteTintsRaw = useSyncExternalStore(subscribeNoteTints, getNoteTintsRaw, getEmptyTintsRaw);
  const noteTints = useMemo(() => {
    try {
      const parsed = JSON.parse(noteTintsRaw) as Record<string, string>;
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }, [noteTintsRaw]);
  const [viewMode, setViewMode] = useState<"notes" | "graph">("notes");
  const [slashQuery, setSlashQuery] = useState<string | null>(null);
  const [wikiQuery, setWikiQuery] = useState<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const richEditorRef = useRef<NotesRichEditorHandle | null>(null);

  function setNoteTint(noteId: string, color: string) {
    const next = { ...noteTints };
    if (!color) delete next[noteId];
    else next[noteId] = color;
    try {
      localStorage.setItem(NOTE_TINTS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(NOTE_TINTS_EVENT));
    } catch {
      // Ignore storage errors
    }
  }

  function startDrawerResize(e: React.PointerEvent<HTMLDivElement>) {
    if (window.innerWidth < 768) return;
    e.preventDefault();
    setIsResizing(true);
    const maxWidth = Math.min(960, Math.round(window.innerWidth * 0.85));
    const minWidth = 360;

    const onMove = (moveEvent: PointerEvent) => {
      const nextWidth = Math.max(
        minWidth,
        Math.min(maxWidth, Math.round(window.innerWidth - moveEvent.clientX - 12)),
      );
      setDrawerWidth(nextWidth);
    };

    const onUp = (upEvent: PointerEvent) => {
      const finalWidth = Math.max(
        minWidth,
        Math.min(maxWidth, Math.round(window.innerWidth - upEvent.clientX - 12)),
      );
      setDrawerWidth(finalWidth);
      setIsResizing(false);
      try {
        sessionStorage.setItem(DRAWER_WIDTH_SESSION_KEY, String(finalWidth));
      } catch {
        // Ignore storage errors
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  function resetDrawerWidth() {
    setDrawerWidth(null);
    try {
      sessionStorage.removeItem(DRAWER_WIDTH_SESSION_KEY);
    } catch {
      // Ignore storage errors
    }
  }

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

  const notesGraph = useMemo(() => buildNotesGraph(allNotes, categories), [allNotes, categories]);

  const activeNote: NoteItem | null =
    visibleNotes.find((n) => n.id === activeId) ?? visibleNotes[0] ?? null;

  const activeContentText = activeNote ? (draftContent ?? activeNote.content) : "";
  const activeStats = useMemo(() => {
    const trimmed = activeContentText.trim();
    const chars = activeContentText.length;
    const words = trimmed ? trimmed.split(/\s+/).length : 0;
    const readMinutes = words === 0 ? 0 : Math.max(1, Math.ceil(words / 200));
    return { chars, words, readMinutes };
  }, [activeContentText]);

  function insertMarkdown(prefix: string, suffix = "", placeholder = "") {
    if (!activeNote) return;
    if (editorMode === "preview") {
      richEditorRef.current?.applyToolbar(prefix, suffix, placeholder);
      return;
    }
    const current = draftContent ?? activeNote.content;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? current.length;
    const end = el?.selectionEnd ?? current.length;
    const selected = current.slice(start, end) || placeholder;
    const next = `${current.slice(0, start)}${prefix}${selected}${suffix}${current.slice(end)}`;
    setDraftContent(next);
    scheduleTextSave(activeNote.id, draftTitle ?? activeNote.title, next);
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      const cursor = start + prefix.length + selected.length;
      textareaRef.current.setSelectionRange(cursor, cursor);
    });
  }

  function applySlashCommand(cmd: SlashCommandItem) {
    if (!activeNote) return;
    const el = textareaRef.current;
    const current = draftContent ?? activeNote.content;
    const pos = el?.selectionStart ?? current.length;
    const before = current.slice(0, pos);
    const slashIdx = before.lastIndexOf("/");
    if (slashIdx === -1) return;
    const next = `${current.slice(0, slashIdx)}${cmd.snippet}${current.slice(pos)}`;
    setDraftContent(next);
    setSlashQuery(null);
    if (cmd.id === "link") setWikiQuery("");
    scheduleTextSave(activeNote.id, draftTitle ?? activeNote.title, next);
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      const cursor = slashIdx + cmd.snippet.length;
      textareaRef.current.setSelectionRange(cursor, cursor);
    });
  }

  function applyWikiLink(targetTitle: string) {
    if (!activeNote) return;
    const el = textareaRef.current;
    const current = draftContent ?? activeNote.content;
    const pos = el?.selectionStart ?? current.length;
    const before = current.slice(0, pos);
    const openIdx = before.lastIndexOf("[[");
    if (openIdx === -1) return;
    const insertion = `[[${targetTitle}]]`;
    const next = `${current.slice(0, openIdx)}${insertion}${current.slice(pos)}`;
    setDraftContent(next);
    setWikiQuery(null);
    scheduleTextSave(activeNote.id, draftTitle ?? activeNote.title, next);
    requestAnimationFrame(() => {
      if (!textareaRef.current) return;
      textareaRef.current.focus();
      const cursor = openIdx + insertion.length;
      textareaRef.current.setSelectionRange(cursor, cursor);
    });
  }

  function handleNavigateWikiLink(targetTitle: string) {
    const match = allNotes.find(
      (n) => (n.title || "Untitled note").trim().toLowerCase() === targetTitle.trim().toLowerCase(),
    );
    if (match) {
      setViewMode("notes");
      setArchivedOnly(false);
      setCategoryFilter("all");
      selectNote(match);
    }
  }

  function selectNote(note: NoteItem) {
    setActiveId(note.id);
    setDraftTitle(null);
    setDraftContent(null);
    setSlashQuery(null);
    setWikiQuery(null);
    setEditorMode("preview");
    setEditorOpen(true);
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
    setEditorMode("write");
    setEditorOpen(true);

    void createNoteClient({
      title: optimistic.title,
      content: "",
      categoryId: targetCategory,
      pinned: false,
    })
      .then((saved) => {
        queryClient.setQueryData<NotesBootstrapPayload>(["notes", "bootstrap"], (curr) =>
          curr ? { ...curr, notes: curr.notes.map((n) => (n.id === tempId ? saved : n)) } : curr,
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
                      patch.archived === undefined ? n.archivedAt : patch.archived ? nowIso : null,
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
        eyebrow="Personal"
        title="Notes"
        description="Quick capture with custom categories and wiki-links."
      />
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
          <Button
            variant={viewMode === "graph" ? "primary" : "secondary"}
            onClick={() => setViewMode((v) => (v === "graph" ? "notes" : "graph"))}
          >
            <Network size={16} aria-hidden="true" />
            {viewMode === "graph" ? "Back to board" : "Graph view"}
          </Button>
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

      {viewMode === "graph" ? (
        <Panel tone="neutral" title="Knowledge graph">
          <NotesGraphView
            graph={notesGraph}
            activeNoteId={activeNote?.id ?? null}
            onSelectNote={(id) => {
              const target = allNotes.find((n) => n.id === id);
              if (target) {
                selectNote(target);
              }
            }}
          />
        </Panel>
      ) : (
        <Panel tone="neutral" title={`Sticky notes (${visibleNotes.length})`}>
          {bootstrapQuery.isLoading ? (
            <p className="field-hint">Loading notes…</p>
          ) : visibleNotes.length === 0 ? (
            <p className="field-hint">No notes here yet. Click New note to start writing.</p>
          ) : (
            <div className="notes-sticky-grid">
              {visibleNotes.map((note, idx) => {
                const cat = note.categoryId ? categoryMap.get(note.categoryId) : null;
                const customTint = noteTints[note.id];
                const effectiveTint = customTint || cat?.color || "";
                const linkCount = extractWikiLinks(note.content).length;
                const tiltDeg = idx % 2 === 0 ? "-0.7deg" : "0.7deg";
                return (
                  <button
                    key={note.id}
                    type="button"
                    className={`notes-sticky-card ${activeNote?.id === note.id && editorOpen ? "is-active" : ""}`}
                    style={
                      {
                        ["--sticky-tilt" as string]: tiltDeg,
                        ...(effectiveTint ? { ["--sticky-tint" as string]: effectiveTint } : {}),
                      } as React.CSSProperties
                    }
                    onClick={() => selectNote(note)}
                  >
                    <span className="notes-sticky-tape" aria-hidden="true" />
                    <div className="notes-card-head">
                      <strong>{note.title || "Untitled note"}</strong>
                      {note.pinned && (
                        <Pin size={14} className="notes-pin-icon" aria-hidden="true" />
                      )}
                    </div>
                    <p className="notes-sticky-snippet">{note.content || "Empty sticky note…"}</p>
                    <div className="notes-card-meta">
                      <span>
                        {cat ? (
                          <span style={{ color: cat.color }}>● {cat.name}</span>
                        ) : (
                          "Uncategorized"
                        )}
                        {linkCount > 0 ? ` · ${linkCount} link${linkCount > 1 ? "s" : ""}` : ""}
                      </span>
                      <span>
                        {new Intl.DateTimeFormat("en-US", {
                          timeZone: timezone,
                          month: "short",
                          day: "numeric",
                        }).format(new Date(note.updatedAt))}
                      </span>
                    </div>
                    <span className="notes-corner-peel" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          )}
        </Panel>
      )}

      {editorOpen && activeNote && (
        <>
          <div
            className="notes-peek-backdrop"
            aria-hidden="true"
            onClick={() => {
              setEditorOpen(false);
              setSlashQuery(null);
              setWikiQuery(null);
            }}
          />
          <aside
            className={`notes-peek-drawer ${isResizing ? "is-resizing" : ""}`}
            style={
              drawerWidth
                ? ({ ["--peek-width" as string]: `${drawerWidth}px` } as React.CSSProperties)
                : undefined
            }
            role="dialog"
            aria-modal="false"
            aria-label={activeNote.title || "Note editor"}
          >
            <div
              className="notes-peek-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize note panel (double-click to reset)"
              title="Drag to resize · Double-click to reset"
              onPointerDown={startDrawerResize}
              onDoubleClick={resetDrawerWidth}
            />
            <div className="notes-peek-header">
              <div className="notes-peek-title-wrap">
                <button
                  type="button"
                  className="notes-mobile-back"
                  onClick={() => {
                    setEditorOpen(false);
                    setSlashQuery(null);
                    setWikiQuery(null);
                  }}
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  <span>Notes</span>
                </button>
                <span
                  className="notes-cat-dot"
                  style={{
                    background:
                      (activeNote.categoryId && categoryMap.get(activeNote.categoryId)?.color) ||
                      "var(--lime)",
                  }}
                />
                <span className="notes-peek-header-title">
                  {draftTitle ?? (activeNote.title || "Untitled note")}
                </span>
              </div>
              <IconButton
                label="Close note"
                onClick={() => {
                  setEditorOpen(false);
                  setSlashQuery(null);
                  setWikiQuery(null);
                }}
              >
                <X size={16} />
              </IconButton>
            </div>

            <div className="notes-peek-controls">
              <div className="notes-peek-cat-and-tint">
                <div style={{ minWidth: 148 }}>
                  <Select
                    id="note-category-select"
                    value={activeNote.categoryId ?? ""}
                    options={[
                      { value: "", label: "Uncategorized" },
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                    onValueChange={(val) => commitPatch(activeNote.id, { categoryId: val || null })}
                  />
                </div>
                <div className="notes-tint-swatches" role="group" aria-label="Sticky note color">
                  {STICKY_TINTS.map((tint) => {
                    const currentTint = noteTints[activeNote.id] ?? "";
                    const isSelected = currentTint === tint.color;
                    return (
                      <button
                        key={tint.id}
                        type="button"
                        title={tint.label}
                        aria-label={tint.label}
                        aria-pressed={isSelected}
                        className={`notes-tint-swatch ${isSelected ? "is-selected" : ""}`}
                        style={
                          tint.color
                            ? { background: tint.color }
                            : { background: "var(--surface-soft)" }
                        }
                        onClick={() => setNoteTint(activeNote.id, tint.color)}
                      />
                    );
                  })}
                </div>
              </div>

              <div className="notes-actions-group">
                <div className="notes-mode-switch" role="group" aria-label="Editor format">
                  <button
                    type="button"
                    className={editorMode === "preview" ? "is-active" : ""}
                    onClick={() => setEditorMode("preview")}
                    title="Visual editor (Preview)"
                    aria-label="Visual editor"
                  >
                    <Eye size={14} aria-hidden="true" />
                  </button>
                  <span className="notes-mode-slash" aria-hidden="true">
                    /
                  </span>
                  <button
                    type="button"
                    className={editorMode === "write" ? "is-active" : ""}
                    onClick={() => setEditorMode("write")}
                    title="Markdown source (MD)"
                    aria-label="Markdown source"
                  >
                    <span>MD</span>
                  </button>
                </div>
                <IconButton
                  label={activeNote.pinned ? "Unpin note" : "Pin note"}
                  onClick={() => commitPatch(activeNote.id, { pinned: !activeNote.pinned })}
                >
                  <Pin size={15} fill={activeNote.pinned ? "currentColor" : "none"} />
                </IconButton>
                <IconButton
                  label={activeNote.archivedAt ? "Restore from archive" : "Archive note"}
                  onClick={() => {
                    commitPatch(activeNote.id, { archived: !activeNote.archivedAt });
                    setEditorOpen(false);
                  }}
                >
                  {activeNote.archivedAt ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                </IconButton>
                <IconButton
                  label="Delete note"
                  onClick={() => {
                    handleDeleteNote(activeNote.id);
                    setEditorOpen(false);
                  }}
                >
                  <Trash2 size={15} />
                </IconButton>
              </div>
            </div>

            <div className="notes-peek-body">
              <input
                type="text"
                className="notes-editor-title"
                placeholder="Note title…"
                value={draftTitle ?? activeNote.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setDraftTitle(nextTitle);
                  scheduleTextSave(activeNote.id, nextTitle, draftContent ?? activeNote.content);
                }}
              />

              <MarkdownToolbar onInsert={insertMarkdown} />

              {editorMode === "write" ? (
                <div className="notes-textarea-wrap">
                  <textarea
                    ref={textareaRef}
                    className="notes-editor-body"
                    placeholder="Write Markdown (## Heading, - [ ] Task), type / for commands, or [[ to link notes…"
                    value={draftContent ?? activeNote.content}
                    onChange={(e) => {
                      const nextContent = e.target.value;
                      setDraftContent(nextContent);
                      const cursor = e.target.selectionStart ?? nextContent.length;
                      const before = nextContent.slice(0, cursor);
                      const wikiMatch = before.match(/\[\[([^\]]*)$/);
                      const slashMatch = before.match(/(?:^|\s)\/([a-z0-9]*)$/i);
                      setWikiQuery(wikiMatch ? (wikiMatch[1] ?? "") : null);
                      setSlashQuery(!wikiMatch && slashMatch ? (slashMatch[1] ?? "") : null);
                      scheduleTextSave(activeNote.id, draftTitle ?? activeNote.title, nextContent);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSlashQuery(null);
                        setWikiQuery(null);
                      }
                    }}
                  />

                  {slashQuery !== null && (
                    <div className="notes-slash-menu" role="listbox" aria-label="Slash commands">
                      {SLASH_COMMANDS.filter((c) =>
                        c.label.toLowerCase().includes(slashQuery.toLowerCase()),
                      ).map((cmd) => (
                        <button
                          key={cmd.id}
                          type="button"
                          className="notes-slash-item"
                          onClick={() => applySlashCommand(cmd)}
                        >
                          <strong>/{cmd.id}</strong>
                          <span>{cmd.label}</span>
                          <small>{cmd.hint}</small>
                        </button>
                      ))}
                    </div>
                  )}

                  {wikiQuery !== null && (
                    <div className="notes-slash-menu" role="listbox" aria-label="Link a note">
                      {allNotes
                        .filter(
                          (n) =>
                            n.id !== activeNote.id &&
                            (n.title || "Untitled note")
                              .toLowerCase()
                              .includes(wikiQuery.toLowerCase()),
                        )
                        .slice(0, 8)
                        .map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            className="notes-slash-item"
                            onClick={() => applyWikiLink(n.title || "Untitled note")}
                          >
                            <strong>[[{n.title || "Untitled note"}]]</strong>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="notes-preview-pane is-editable">
                  <NotesRichEditor
                    ref={richEditorRef}
                    content={draftContent ?? activeNote.content}
                    activeNoteId={activeNote.id}
                    allNotes={allNotes}
                    onNavigateWikiLink={handleNavigateWikiLink}
                    onChange={(nextContent) => {
                      setDraftContent(nextContent);
                      scheduleTextSave(activeNote.id, draftTitle ?? activeNote.title, nextContent);
                    }}
                  />
                </div>
              )}
            </div>

            <div className="notes-peek-footer">
              <div className="notes-backlinks">
                <span className="field-hint">Backlinks:</span>
                {(notesGraph.backlinksById[activeNote.id]?.length ?? 0) > 0 ? (
                  notesGraph.backlinksById[activeNote.id]!.map((src) => (
                    <button
                      key={src.id}
                      type="button"
                      className="notes-wikilink"
                      onClick={() => selectNote(src)}
                    >
                      {src.title || "Untitled note"}
                    </button>
                  ))
                ) : (
                  <span className="field-hint">None</span>
                )}
              </div>
              <div className="notes-peek-footer-right">
                <span className="notes-word-stats">
                  {activeStats.words} {activeStats.words === 1 ? "word" : "words"} ·{" "}
                  {activeStats.chars} {activeStats.chars === 1 ? "char" : "chars"} ·{" "}
                  {activeStats.readMinutes === 0
                    ? "0 min read"
                    : `~${activeStats.readMinutes} min read`}
                </span>
              </div>
            </div>
          </aside>
        </>
      )}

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
