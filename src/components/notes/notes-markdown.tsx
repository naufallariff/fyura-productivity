"use client";

import type { ReactNode } from "react";
import {
  Bold,
  CheckSquare,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
} from "lucide-react";

export interface SlashCommandItem {
  id: string;
  label: string;
  hint: string;
  snippet: string;
}

export const SLASH_COMMANDS: readonly SlashCommandItem[] = [
  { id: "h1", label: "Heading 1", hint: "# Big section", snippet: "# " },
  { id: "h2", label: "Heading 2", hint: "## Section", snippet: "## " },
  { id: "h3", label: "Heading 3", hint: "### Subsection", snippet: "### " },
  { id: "todo", label: "Checklist", hint: "- [ ] Task item", snippet: "- [ ] " },
  { id: "bullet", label: "Bullet list", hint: "- List item", snippet: "- " },
  { id: "numbered", label: "Numbered list", hint: "1. List item", snippet: "1. " },
  { id: "quote", label: "Blockquote", hint: "> Callout or quote", snippet: "> " },
  { id: "code", label: "Code block", hint: "``` code ```", snippet: "```\n\n```" },
  { id: "link", label: "Link note", hint: "[[Note Title]]", snippet: "[[" },
  { id: "divider", label: "Divider", hint: "--- horizontal rule", snippet: "\n---\n" },
];

export function MarkdownToolbar({
  onInsert,
}: {
  onInsert: (prefix: string, suffix?: string, placeholder?: string) => void;
}) {
  const buttons: {
    label: string;
    icon: typeof Bold;
    action: () => void;
  }[] = [
    { label: "Heading 1", icon: Heading1, action: () => onInsert("# ", "", "Heading") },
    { label: "Heading 2", icon: Heading2, action: () => onInsert("## ", "", "Section") },
    { label: "Heading 3", icon: Heading3, action: () => onInsert("### ", "", "Subsection") },
    { label: "Bold", icon: Bold, action: () => onInsert("**", "**", "bold text") },
    { label: "Italic", icon: Italic, action: () => onInsert("*", "*", "italic text") },
    { label: "Bullet list", icon: List, action: () => onInsert("- ", "", "List item") },
    { label: "Numbered list", icon: ListOrdered, action: () => onInsert("1. ", "", "Item") },
    { label: "Checklist", icon: CheckSquare, action: () => onInsert("- [ ] ", "", "Task") },
    { label: "Quote", icon: Quote, action: () => onInsert("> ", "", "Quote") },
    { label: "Code", icon: Code2, action: () => onInsert("`", "`", "code") },
    { label: "Link note [[…]]", icon: Link2, action: () => onInsert("[[", "]]", "Note Title") },
  ];

  return (
    <div className="notes-md-toolbar" role="toolbar" aria-label="Markdown formatting">
      {buttons.map((btn) => (
        <button
          key={btn.label}
          type="button"
          title={btn.label}
          aria-label={btn.label}
          className="notes-md-toolbtn"
          onClick={btn.action}
        >
          <btn.icon size={15} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export function renderInline(
  text: string,
  onNavigateWikiLink: (title: string) => void,
): ReactNode[] {
  const tokens = text.split(/(\[\[[^\]]+\]\]|\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|https?:\/\/[^\s)]+)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("[[") && token.endsWith("]]")) {
      const inner = token.slice(2, -2);
      const [target, alias] = inner.split("|");
      const cleanTarget = (target ?? "").trim();
      return (
        <button
          key={idx}
          type="button"
          className="notes-wikilink"
          onClick={(e) => {
            e.stopPropagation();
            onNavigateWikiLink(cleanTarget);
          }}
        >
          {(alias ?? cleanTarget).trim()}
        </button>
      );
    }
    if (token.startsWith("**") && token.endsWith("**") && token.length > 4) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (token.startsWith("*") && token.endsWith("*") && token.length > 2) {
      return <em key={idx}>{token.slice(1, -1)}</em>;
    }
    if (token.startsWith("`") && token.endsWith("`") && token.length > 2) {
      return (
        <code key={idx} className="notes-inline-code">
          {token.slice(1, -1)}
        </code>
      );
    }
    if (/^https?:\/\/[^\s)]+$/.test(token)) {
      return (
        <a
          key={idx}
          href={token}
          target="_blank"
          rel="noopener noreferrer"
          className="notes-ext-link"
          onClick={(e) => e.stopPropagation()}
        >
          {token}
        </a>
      );
    }
    return token;
  });
}

/**
 * Lightweight, safe Markdown + [[Wiki-Link]] preview renderer.
 */
export function MarkdownPreview({
  content,
  onNavigateWikiLink,
  onToggleChecklistLine,
}: {
  content: string;
  onNavigateWikiLink: (title: string) => void;
  onToggleChecklistLine?: (lineIndex: number) => void;
}) {
  if (!content.trim()) {
    return (
      <p className="field-hint">Nothing written yet. Type `/` for commands or `[[` to link.</p>
    );
  }

  const lines = content.split(/\r?\n/);
  const blocks: ReactNode[] = [];
  let inCode = false;
  let codeLines: string[] = [];

  lines.forEach((line, i) => {
    if (line.trim().startsWith("```")) {
      if (!inCode) {
        inCode = true;
        codeLines = [];
      } else {
        inCode = false;
        blocks.push(
          <pre key={`code-${i}`} className="notes-code-block">
            <code>{codeLines.join("\n")}</code>
          </pre>,
        );
      }
      return;
    }
    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (line.startsWith("### ")) {
      blocks.push(<h3 key={i}>{renderInline(line.slice(4), onNavigateWikiLink)}</h3>);
    } else if (line.startsWith("## ")) {
      blocks.push(<h2 key={i}>{renderInline(line.slice(3), onNavigateWikiLink)}</h2>);
    } else if (line.startsWith("# ")) {
      blocks.push(<h1 key={i}>{renderInline(line.slice(2), onNavigateWikiLink)}</h1>);
    } else if (line.trim() === "---") {
      blocks.push(<hr key={i} className="notes-hr" />);
    } else if (line.startsWith("> ")) {
      blocks.push(
        <blockquote key={i} className="notes-quote">
          {renderInline(line.slice(2), onNavigateWikiLink)}
        </blockquote>,
      );
    } else if (/^- \[( |x|X)\] /.test(line)) {
      const checked = line[3] === "x" || line[3] === "X";
      blocks.push(
        <div key={i} className={`notes-check-line ${checked ? "is-checked" : ""}`}>
          <button
            type="button"
            className={`notes-check-box ${checked ? "is-checked" : ""}`}
            aria-label={checked ? "Mark task incomplete" : "Mark task complete"}
            aria-pressed={checked}
            onClick={() => onToggleChecklistLine?.(i)}
          >
            {checked ? "✓" : ""}
          </button>
          <span>{renderInline(line.slice(6), onNavigateWikiLink)}</span>
        </div>,
      );
    } else if (/^[-*] /.test(line)) {
      blocks.push(
        <div key={i} className="notes-bullet-line">
          <span aria-hidden="true">•</span>
          <span>{renderInline(line.slice(2), onNavigateWikiLink)}</span>
        </div>,
      );
    } else if (/^\d+\. /.test(line)) {
      const dotIdx = line.indexOf(". ");
      blocks.push(
        <div key={i} className="notes-bullet-line">
          <span>{line.slice(0, dotIdx + 1)}</span>
          <span>{renderInline(line.slice(dotIdx + 2), onNavigateWikiLink)}</span>
        </div>,
      );
    } else if (!line.trim()) {
      blocks.push(<div key={i} className="notes-blank" />);
    } else {
      blocks.push(<p key={i}>{renderInline(line, onNavigateWikiLink)}</p>);
    }
  });

  return <div className="notes-md-preview">{blocks}</div>;
}
