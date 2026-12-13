"use client";

import { useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "./button";
import { Dialog } from "./dialog";

export function ReportDetails({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="report-detail-trigger"
        onClick={() => setOpen(true)}
      >
        {label}
        <ArrowUpRight size={14} aria-hidden="true" />
      </Button>
      {open && (
        <Dialog open onClose={() => setOpen(false)} title={title}>
          {children}
        </Dialog>
      )}
    </>
  );
}
