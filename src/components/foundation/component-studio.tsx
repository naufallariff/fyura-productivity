"use client";
import { useState } from "react";
import { ArrowRight, Check, Layers, MousePointer2, SlidersHorizontal } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { RhythmPreview } from "./identity-preview";

export function ComponentStudio() {
  const [dialog, setDialog] = useState(false);
  const [on, setOn] = useState(true);
  return (
    <div className="component-board">
      <RhythmPreview />
      <Panel
        title="A shared language"
        subtitle="Consistent actions, wherever you find them."
        icon={MousePointer2}
        tone="violet"
      >
        <div className="button-row">
          <Button onClick={() => setDialog(true)}>
            Open a dialog
            <ArrowRight size={15} />
          </Button>
          <Button variant="secondary" onClick={() => setOn((value) => !value)} aria-pressed={on}>
            Secondary action
          </Button>
          <IconButton label="Preview confirmation" onClick={() => setDialog(true)}>
            <Check size={18} />
          </IconButton>
          <Button disabled>Unavailable</Button>
        </div>
        <p className="panel-note" role="status">
          {on
            ? "Every control has a clear, familiar purpose."
            : "Secondary action selected. Try it again to reset."}
        </p>
      </Panel>
      <Panel
        title="Depth, with intention"
        subtitle="A surface for each kind of moment."
        icon={Layers}
        tone="pink"
      >
        <div className="component-specimen">
          <div className="material-sample">
            <strong>Reading</strong>
            <small>Quiet & clear</small>
          </div>
          <div className="material-sample">
            <strong>Selected</strong>
            <small>A little emphasis</small>
          </div>
          <div className="material-sample">
            <strong>Floating</strong>
            <small>Gently lifted</small>
          </div>
        </div>
      </Panel>
      <Panel
        title="Familiar inputs"
        subtitle="One pattern for selection and entry."
        icon={SlidersHorizontal}
      >
        <div className="typography-controls">
          <Field label="A text field" htmlFor="specimen-name">
            <Input id="specimen-name" placeholder="A thought, a plan, a little idea…" />
          </Field>
          <Field label="A select field" htmlFor="specimen-select">
            <Select
              id="specimen-select"
              defaultValue="balanced"
              options={[
                { value: "balanced", label: "Balanced" },
                { value: "focused", label: "Focused" },
                { value: "unavailable", label: "Unavailable option", disabled: true },
              ]}
            />
          </Field>
        </div>
        <Switch
          label="A considered toggle"
          hint="A visible state, with a generous touch target."
          checked={on}
          onChange={(event) => setOn(event.target.checked)}
        />
      </Panel>
      <Panel
        title="Built for the everyday"
        subtitle="Clear states, without getting in your way."
        icon={Check}
      >
        <div className="notice">
          This is a public component studio. No personal records are shown or edited here.
        </div>
        <p className="field-hint">
          Keyboard focus, reduced motion, readable surfaces, responsive layouts and predictable
          controls belong in every page.
        </p>
      </Panel>
      <Dialog open={dialog} onClose={() => setDialog(false)} title="A little space to focus">
        <p className="dialog-subtitle">
          A shared dialog for decisions and small edits. Press Escape to return, or choose Done.
        </p>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setDialog(false)}>
            Cancel
          </Button>
          <Button onClick={() => setDialog(false)}>
            Done
            <Check size={15} />
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
