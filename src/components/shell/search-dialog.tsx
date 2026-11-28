"use client";
import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { workspacePages } from "./navigation";

export default function SearchDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const results = workspacePages.filter((page) =>
    page.label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const active = Math.min(selected, results.length - 1);
  function choose(index: number) {
    const page = results[index];
    if (page) {
      onClose();
      router.push(page.href);
    }
  }
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Find your way"
      className="search-dialog"
      initialFocusRef={inputRef}
    >
      <p className="dialog-subtitle">Jump to a page in your workspace.</p>
      <div className="command-input">
        <Search size={20} aria-hidden="true" />
        <input
          ref={inputRef}
          role="combobox"
          aria-label="Search workspace pages"
          aria-expanded="true"
          aria-controls={id}
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
          value={query}
          placeholder="Where would you like to go?"
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setSelected((value) => (value + 1) % Math.max(1, results.length));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setSelected((value) => (value + results.length - 1) % Math.max(1, results.length));
            }
            if (event.key === "Enter") {
              event.preventDefault();
              choose(active);
            }
          }}
        />
      </div>
      <div role="listbox" id={id} aria-label="Pages" className="command-results">
        {results.map((page, index) => (
          <button
            type="button"
            id={`${id}-${index}`}
            role="option"
            aria-selected={index === active}
            key={page.href}
            onClick={() => choose(index)}
            onPointerMove={() => setSelected(index)}
          >
            <page.icon size={19} aria-hidden="true" />
            <span>{page.label}</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        ))}
        {!results.length && <p className="empty-message">No pages match “{query}”.</p>}
      </div>
      <p className="command-footer">Use ↑ ↓ to browse · Enter to open · Esc to close</p>
    </Dialog>
  );
}
