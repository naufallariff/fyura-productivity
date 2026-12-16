"use client";

import { useState, type ReactNode } from "react";

import "@/styles/ui/scroll-history.css";

const BATCH = 5;

export function ScrollHistory<T>({
  items,
  label,
  children,
  className,
}: {
  items: readonly T[];
  label: string;
  children: (item: T) => ReactNode;
  className?: string;
}) {
  const [limit, setLimit] = useState(BATCH);
  return (
    <div
      className="scroll-history"
      role="region"
      aria-label={label}
      tabIndex={0}
      onScroll={({ currentTarget }) => {
        if (
          currentTarget.scrollHeight - currentTarget.clientHeight - currentTarget.scrollTop <=
          16
        ) {
          setLimit((count) => Math.min(items.length, count + BATCH));
        }
      }}
    >
      <div className={className}>{items.slice(0, limit).map(children)}</div>
      {items.length > limit && <p className="scroll-history-more">Scroll for more</p>}
    </div>
  );
}
