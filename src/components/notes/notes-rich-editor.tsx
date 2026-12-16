"use client";

import { useImperativeHandle, useMemo, useRef, useState, type KeyboardEvent } from "react";
import {
  nextBlockId,
  parseMarkdownToBlocks,
  serializeBlocksToMarkdown,
  type NoteBlock,
  type NoteBlockType,
} from "@/shared/notes/blocks";
import type { NoteItem } from "@/shared/notes/model";
import { renderInline, SLASH_COMMANDS, type SlashCommandItem } from "./notes-markdown";

export interface NotesRichEditorHandle {
  applyToolbar: (prefix: string, suffix?: string, placeholder?: string) => void;
}

const PREFIX_SHORTCUTS: { prefix: string; type: NoteBlockType; checked?: boolean }[] = [
  { prefix: "### ", type: "h3" },
  { prefix: "## ", type: "h2" },
  { prefix: "# ", type: "h1" },
  { prefix: "- [ ] ", type: "todo", checked: false },
  { prefix: "- [x] ", type: "todo", checked: true },
  { prefix: "- ", type: "bullet" },
  { prefix: "* ", type: "bullet" },
  { prefix: "> ", type: "quote" },
];

export function NotesRichEditor({
  ref,
  content,
  activeNoteId,
  allNotes,
  onChange,
  onNavigateWikiLink,
}: {
  ref?: React.Ref<NotesRichEditorHandle>;
  content: string;
  activeNoteId: string;
  allNotes: readonly NoteItem[];
  onChange: (nextMarkdown: string) => void;
  onNavigateWikiLink: (title: string) => void;
}) {
  const blocks = useMemo(() => parseMarkdownToBlocks(content), [content]);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [slashQuery, setSlashQuery] = useState<string | null>(null);
  const [wikiQuery, setWikiQuery] = useState<string | null>(null);
  const inputRefs = useRef<Map<number, HTMLTextAreaElement>>(new Map());

  function commitBlocks(next: NoteBlock[], focusIdx?: number) {
    onChange(serializeBlocksToMarkdown(next));
    if (focusIdx !== undefined) {
      setFocusedIndex(focusIdx);
      requestAnimationFrame(() => {
        const el = inputRefs.current.get(focusIdx);
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      });
    }
  }

  useImperativeHandle(ref, () => ({
    applyToolbar(prefix, suffix = "", placeholder = "") {
      const idx = focusedIndex ?? Math.max(0, blocks.length - 1);
      const target = blocks[idx];
      if (!target) return;
      const shortcut = PREFIX_SHORTCUTS.find((s) => s.prefix === prefix);
      if (shortcut) {
        const next = blocks.map((b, i) =>
          i === idx
            ? {
                ...b,
                type: b.type === shortcut.type ? "p" : shortcut.type,
                checked: shortcut.checked,
              }
            : b,
        );
        commitBlocks(next, idx);
        return;
      }
      if (prefix === "1. ") {
        const next = blocks.map((b, i) =>
          i === idx
            ? { ...b, type: b.type === "numbered" ? ("p" as const) : ("numbered" as const) }
            : b,
        );
        commitBlocks(next, idx);
        return;
      }
      const el = inputRefs.current.get(idx);
      const start = el?.selectionStart ?? target.text.length;
      const end = el?.selectionEnd ?? target.text.length;
      const sel = target.text.slice(start, end) || placeholder;
      const nextText = `${target.text.slice(0, start)}${prefix}${sel}${suffix}${target.text.slice(end)}`;
      const next = blocks.map((b, i) => (i === idx ? { ...b, text: nextText } : b));
      commitBlocks(next, idx);
    },
  }));

  function handleBlockChange(idx: number, rawValue: string) {
    const block = blocks[idx];
    if (!block) return;
    if (block.type === "p") {
      if (rawValue === "---") {
        const next = [...blocks];
        next[idx] = { ...block, type: "divider", text: "" };
        next.splice(idx + 1, 0, { id: nextBlockId(), type: "p", text: "" });
        commitBlocks(next, idx + 1);
        return;
      }
      for (const sc of PREFIX_SHORTCUTS) {
        if (rawValue.startsWith(sc.prefix)) {
          const next = blocks.map((b, i) =>
            i === idx
              ? { ...b, type: sc.type, checked: sc.checked, text: rawValue.slice(sc.prefix.length) }
              : b,
          );
          commitBlocks(next, idx);
          return;
        }
      }
      if (/^1\. /.test(rawValue)) {
        const next = blocks.map((b, i) =>
          i === idx ? { ...b, type: "numbered" as const, text: rawValue.slice(3) } : b,
        );
        commitBlocks(next, idx);
        return;
      }
    }

    const el = inputRefs.current.get(idx);
    const cursor = el?.selectionStart ?? rawValue.length;
    const before = rawValue.slice(0, cursor);
    const wikiMatch = before.match(/\[\[([^\]]*)$/);
    const slashMatch = before.match(/(?:^|\s)\/([a-z0-9]*)$/i);
    setWikiQuery(wikiMatch ? (wikiMatch[1] ?? "") : null);
    setSlashQuery(!wikiMatch && slashMatch ? (slashMatch[1] ?? "") : null);

    const next = blocks.map((b, i) => (i === idx ? { ...b, text: rawValue } : b));
    onChange(serializeBlocksToMarkdown(next));
  }

  function handleBlockKeyDown(idx: number, e: KeyboardEvent<HTMLTextAreaElement>) {
    const block = blocks[idx];
    if (!block) return;
    if (e.key === "Escape") {
      setSlashQuery(null);
      setWikiQuery(null);
      return;
    }
    if (e.key === "Enter" && !e.shiftKey && block.type !== "code") {
      e.preventDefault();
      if (
        (block.type === "bullet" || block.type === "numbered" || block.type === "todo") &&
        !block.text.trim()
      ) {
        commitBlocks(
          blocks.map((b, i) => (i === idx ? { ...b, type: "p" } : b)),
          idx,
        );
        return;
      }
      const nextType: NoteBlockType =
        block.type === "bullet" || block.type === "numbered" || block.type === "todo"
          ? block.type
          : "p";
      const next = [...blocks];
      next.splice(idx + 1, 0, { id: nextBlockId(), type: nextType, text: "", checked: false });
      setSlashQuery(null);
      setWikiQuery(null);
      commitBlocks(next, idx + 1);
      return;
    }
    if (e.key === "Backspace" && block.text === "" && (e.currentTarget.selectionStart ?? 0) === 0) {
      if (block.type !== "p") {
        e.preventDefault();
        commitBlocks(
          blocks.map((b, i) => (i === idx ? { ...b, type: "p" } : b)),
          idx,
        );
      } else if (blocks.length > 1 && idx > 0) {
        e.preventDefault();
        const next = blocks.filter((_, i) => i !== idx);
        commitBlocks(next, idx - 1);
      }
      return;
    }
    if (e.key === "ArrowUp" && idx > 0 && (e.currentTarget.selectionStart ?? 0) === 0) {
      e.preventDefault();
      setFocusedIndex(idx - 1);
      requestAnimationFrame(() => inputRefs.current.get(idx - 1)?.focus());
    } else if (
      e.key === "ArrowDown" &&
      idx < blocks.length - 1 &&
      (e.currentTarget.selectionStart ?? 0) === block.text.length
    ) {
      e.preventDefault();
      setFocusedIndex(idx + 1);
      requestAnimationFrame(() => inputRefs.current.get(idx + 1)?.focus());
    }
  }

  function applyVisualSlash(cmd: SlashCommandItem) {
    const idx = focusedIndex ?? 0;
    const block = blocks[idx];
    if (!block) return;
    const stripped = block.text.replace(/(?:^|\s)\/[a-z0-9]*$/i, "").trimEnd();
    const sc = PREFIX_SHORTCUTS.find((s) => s.prefix === cmd.snippet);
    if (sc) {
      commitBlocks(
        blocks.map((b, i) =>
          i === idx ? { ...b, type: sc.type, checked: sc.checked, text: stripped } : b,
        ),
        idx,
      );
    } else if (cmd.id === "numbered") {
      commitBlocks(
        blocks.map((b, i) => (i === idx ? { ...b, type: "numbered", text: stripped } : b)),
        idx,
      );
    } else if (cmd.id === "code") {
      commitBlocks(
        blocks.map((b, i) => (i === idx ? { ...b, type: "code", text: stripped } : b)),
        idx,
      );
    } else if (cmd.id === "divider") {
      const next = [...blocks];
      next[idx] = { ...block, type: "divider", text: "" };
      next.splice(idx + 1, 0, { id: nextBlockId(), type: "p", text: "" });
      commitBlocks(next, idx + 1);
    } else if (cmd.id === "link") {
      commitBlocks(
        blocks.map((b, i) => (i === idx ? { ...b, text: `${stripped} [[` } : b)),
        idx,
      );
      setWikiQuery("");
    }
    setSlashQuery(null);
  }

  function applyVisualWiki(title: string) {
    const idx = focusedIndex ?? 0;
    const block = blocks[idx];
    if (!block) return;
    const nextText = block.text.replace(/\[\[[^\]]*$/, `[[${title}]]`);
    setWikiQuery(null);
    commitBlocks(
      blocks.map((b, i) => (i === idx ? { ...b, text: nextText } : b)),
      idx,
    );
  }

  const blockNumbers = useMemo(() => {
    const nums: number[] = [];
    let count = 0;
    for (const b of blocks) {
      if (b.type === "numbered") {
        count += 1;
        nums.push(count);
      } else {
        count = 0;
        nums.push(0);
      }
    }
    return nums;
  }, [blocks]);

  return (
    <div
      className="notes-rich-surface"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          const lastIdx = blocks.length - 1;
          setFocusedIndex(lastIdx);
          requestAnimationFrame(() => inputRefs.current.get(lastIdx)?.focus());
        }
      }}
    >
      {blocks.map((block, idx) => {
        if (block.type === "divider") {
          return (
            <div key={block.id} className="notes-rich-divider-row">
              <hr className="notes-hr" />
            </div>
          );
        }

        const isFocused = focusedIndex === idx;
        const rows = Math.max(1, block.text.split("\n").length);

        return (
          <div
            key={block.id}
            className={`notes-rich-block is-${block.type} ${block.checked ? "is-checked" : ""}`}
          >
            {block.type === "todo" && (
              <button
                type="button"
                className={`notes-check-box ${block.checked ? "is-checked" : ""}`}
                aria-label={block.checked ? "Mark task incomplete" : "Mark task complete"}
                onClick={() =>
                  commitBlocks(
                    blocks.map((b, i) => (i === idx ? { ...b, checked: !b.checked } : b)),
                  )
                }
              >
                {block.checked ? "✓" : ""}
              </button>
            )}
            {block.type === "bullet" && (
              <span className="notes-rich-marker" aria-hidden="true">
                •
              </span>
            )}
            {block.type === "numbered" && (
              <span className="notes-rich-marker" aria-hidden="true">
                {blockNumbers[idx]}.
              </span>
            )}

            <div className="notes-rich-cell">
              {isFocused ? (
                <textarea
                  ref={(el) => {
                    if (el) inputRefs.current.set(idx, el);
                    else inputRefs.current.delete(idx);
                  }}
                  rows={rows}
                  className="notes-rich-input"
                  value={block.text}
                  placeholder={
                    idx === 0
                      ? "Type '/' for commands, '#' for headings, '[[' to link…"
                      : "Type '/' for commands…"
                  }
                  onChange={(e) => handleBlockChange(idx, e.target.value)}
                  onKeyDown={(e) => handleBlockKeyDown(idx, e)}
                  onPaste={(e) => {
                    const pasted = e.clipboardData.getData("text/plain");
                    if (pasted.includes("\n")) {
                      e.preventDefault();
                      const pastedBlocks = parseMarkdownToBlocks(pasted);
                      const next = [...blocks];
                      next.splice(idx, 1, ...pastedBlocks);
                      commitBlocks(next, idx + pastedBlocks.length - 1);
                    }
                  }}
                  onBlur={() => {
                    setTimeout(() => {
                      setFocusedIndex((curr) => (curr === idx ? null : curr));
                      setSlashQuery(null);
                      setWikiQuery(null);
                    }, 120);
                  }}
                />
              ) : (
                <div
                  className="notes-rich-display"
                  tabIndex={0}
                  onFocus={() => {
                    setFocusedIndex(idx);
                    requestAnimationFrame(() => inputRefs.current.get(idx)?.focus());
                  }}
                  onClick={() => {
                    setFocusedIndex(idx);
                    requestAnimationFrame(() => inputRefs.current.get(idx)?.focus());
                  }}
                >
                  {block.text ? (
                    block.type === "code" ? (
                      <code>{block.text}</code>
                    ) : (
                      renderInline(block.text, onNavigateWikiLink)
                    )
                  ) : (
                    <span className="notes-rich-placeholder">
                      {idx === 0 && blocks.length === 1
                        ? "Click to write, or type '/' for commands…"
                        : "\u00A0"}
                    </span>
                  )}
                </div>
              )}

              {isFocused && slashQuery !== null && (
                <div className="notes-slash-menu" role="listbox" aria-label="Slash commands">
                  {SLASH_COMMANDS.filter((c) =>
                    c.label.toLowerCase().includes(slashQuery.toLowerCase()),
                  ).map((cmd) => (
                    <button
                      key={cmd.id}
                      type="button"
                      className="notes-slash-item"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        applyVisualSlash(cmd);
                      }}
                    >
                      <strong>/{cmd.id}</strong>
                      <span>{cmd.label}</span>
                      <small>{cmd.hint}</small>
                    </button>
                  ))}
                </div>
              )}

              {isFocused && wikiQuery !== null && (
                <div className="notes-slash-menu" role="listbox" aria-label="Link a note">
                  {allNotes
                    .filter(
                      (n) =>
                        n.id !== activeNoteId &&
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
                        onMouseDown={(e) => {
                          e.preventDefault();
                          applyVisualWiki(n.title || "Untitled note");
                        }}
                      >
                        <strong>[[{n.title || "Untitled note"}]]</strong>
                      </button>
                    ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
