"use client";
import { useEffect, useId, useRef, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { IconButton } from "./button";
export type DialogOrigin = { left: number; top: number; width: number; height: number };

export function Dialog({
  open,
  onClose,
  title,
  children,
  className = "",
  initialFocusRef,
  origin,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  initialFocusRef?: RefObject<HTMLElement | null>;
  origin?: DialogOrigin;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduced =
      typeof node.animate !== "function" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      document.documentElement.dataset.reducedMotion === "true";
    if (open) {
      if (!node.open) node.showModal();
      initialFocusRef?.current?.focus({ preventScroll: true });
      const bounds = node.getBoundingClientRect();
      const from = origin
        ? `translate(${origin.left + origin.width / 2 - bounds.left - bounds.width / 2}px, ${origin.top + origin.height / 2 - bounds.top - bounds.height / 2}px) scale(${Math.max(0.2, Math.min(0.85, origin.width / bounds.width))}) rotate(-2deg)`
        : "translateY(12px) scale(.97)";
      const animation = reduced
        ? null
        : node.animate(
            [
              { opacity: 0, transform: from },
              { opacity: 1, transform: "translate(0,0) scale(1) rotate(0)" },
            ],
            { duration: origin ? 340 : 200, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
      return () => animation?.cancel();
    }
    if (!node.open) return;
    if (reduced || !origin) {
      node.close();
      return;
    }
    let cancelled = false;
    const bounds = node.getBoundingClientRect();
    const to = `translate(${origin.left + origin.width / 2 - bounds.left - bounds.width / 2}px, ${origin.top + origin.height / 2 - bounds.top - bounds.height / 2}px) scale(${Math.max(0.2, Math.min(0.85, origin.width / bounds.width))}) rotate(-2deg)`;
    const animation = node.animate(
      [
        { opacity: 1, transform: "scale(1)" },
        { opacity: 0, transform: to },
      ],
      { duration: 220, easing: "cubic-bezier(.4,0,.8,.2)" },
    );
    void animation.finished
      .then(() => {
        if (!cancelled) node.close();
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      animation.cancel();
    };
  }, [open, initialFocusRef, origin]);
  useEffect(() => {
    const node = ref.current;
    return () => node?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`dialog ${className}`}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          const r = event.currentTarget.getBoundingClientRect();
          if (
            event.clientX < r.left ||
            event.clientX > r.right ||
            event.clientY < r.top ||
            event.clientY > r.bottom
          )
            onClose();
        }
      }}
    >
      <header className="dialog-heading">
        <h2 id={id}>{title}</h2>
        <IconButton label="Close dialog" onClick={onClose}>
          <X size={18} />
        </IconButton>
      </header>
      {children}
    </dialog>
  );
}
