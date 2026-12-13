"use client";
import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Layers,
  LayoutGrid,
  MousePointer2,
  Palette,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { Button, IconButton } from "@/components/ui/button";
import { Field, Input, Select, Switch } from "@/components/ui/field";
import { Dialog } from "@/components/ui/dialog";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ReportLayoutPreview } from "./report-layout-preview";
import { RhythmPreview } from "./identity-preview";

const SPECTRUM = [
  { name: "Aqua", token: "--aqua", hex: "#06D6C6", role: "Flow & clarity" },
  { name: "Blue", token: "--blue", hex: "#185BE8", role: "Depth & structure" },
  { name: "Violet", token: "--violet", hex: "#6842F5", role: "Focus & identity" },
  { name: "Pink", token: "--pink", hex: "#C51B62", role: "Signal & urgency" },
  { name: "Orange", token: "--orange", hex: "#FF853C", role: "Warm contrast" },
  { name: "Lime", token: "--lime", hex: "#C6F32F", role: "Primary action" },
] as const;

export function ComponentStudio({ signedIn = false }: { signedIn?: boolean }) {
  const [dialog, setDialog] = useState(false);
  const [on, setOn] = useState(true);

  return (
    <div className="foundation-exhibition">
      <RhythmPreview />

      <section className="foundation-bento" aria-label="Fyura design system bento showcase">
        <Panel tone="ink" className="foundation-bento-hero foundation-span-7">
          <HeroOrbits variant="dashboard" />
          <div className="foundation-bento-copy">
            <span className="eyebrow">FYURA DESIGN SYSTEM · PUBLIC EXHIBITION</span>
            <h2>
              Six vivid tokens.
              <br />
              Frosted calm in between.
            </h2>
            <p>
              Built for full-width desktop clarity—combining Apple-clean hierarchy, 12-column bento
              geometry, and deliberate dark mode without visual clutter.
            </p>
            <div className="button-row">
              <Link href={signedIn ? "/profile" : "/login"} className="button button--primary">
                {signedIn ? "Open your profile" : "Sign in with Google"}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Button variant="secondary" onClick={() => setDialog(true)}>
                Preview modal dialog
              </Button>
            </div>
          </div>
        </Panel>

        <Panel
          title="The Fyura spectrum"
          subtitle="One coordinated palette across every module."
          icon={Palette}
          className="foundation-span-5"
        >
          <div className="foundation-spectrum-grid">
            {SPECTRUM.map((swatch) => (
              <div key={swatch.name} className="foundation-swatch-card">
                <span
                  className="foundation-swatch-chip"
                  style={{ background: `var(${swatch.token})` }}
                  aria-hidden="true"
                />
                <div>
                  <strong>{swatch.name}</strong>
                  <small>
                    {swatch.hex} · {swatch.role}
                  </small>
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="12-column bento composition"
          subtitle="Asymmetric ratios built for scanning, not generic boxes."
          icon={LayoutGrid}
          tone="blue"
          className="foundation-span-5"
        >
          <div className="foundation-mini-bento" aria-hidden="true">
            <div className="mini-bento-a">
              <span>Primary KPI</span>
              <strong>5 cols × 2 rows</strong>
            </div>
            <div className="mini-bento-b">
              <span>Pipeline</span>
              <strong>7 × 1</strong>
            </div>
            <div className="mini-bento-c">
              <span>Projects</span>
              <strong>7 × 1</strong>
            </div>
            <div className="mini-bento-d">
              <span>Category breakdown</span>
              <strong>12 cols × 2 rows</strong>
            </div>
          </div>
          <p className="panel-note">
            Use wide tiles for trends and short tiles for key figures. Let long lists open as
            detail.
          </p>
        </Panel>

        <Panel
          title="A shared language"
          subtitle="Consistent actions, wherever you find them."
          icon={MousePointer2}
          tone="violet"
          className="foundation-span-4"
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
          </div>
          <p className="panel-note" role="status">
            {on
              ? "Every control owns a clear, accessible state."
              : "Secondary action toggled. Click again to reset."}
          </p>
        </Panel>

        <Panel
          title="Depth, with intention"
          subtitle="A surface for each kind of moment."
          icon={Layers}
          tone="pink"
          className="foundation-span-3"
        >
          <div className="component-specimen">
            <div className="material-sample">
              <strong>Reading</strong>
              <small>Quiet & clear</small>
            </div>
            <div className="material-sample">
              <strong>Selected</strong>
              <small>Vivid emphasis</small>
            </div>
          </div>
        </Panel>

        <Panel
          title="Familiar inputs"
          subtitle="One shared Field, Input, Select, and Switch system."
          icon={SlidersHorizontal}
          className="foundation-span-7"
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
            hint="Generous 44px touch target with visible keyboard focus."
            checked={on}
            onChange={(event) => setOn(event.target.checked)}
          />
        </Panel>

        <Panel
          title="Public showcase boundary"
          subtitle="Zero private account data is exposed here."
          icon={Sparkles}
          className="foundation-span-5"
        >
          <div className="notice">
            Only /login and /foundation are publicly accessible. All workspace modules and /api/v1/*
            endpoints enforce Google allowlist authentication and PostgreSQL RLS.
          </div>
          <p className="field-hint">
            Appearance changes made on this page preview locally in a non-sensitive browser cookie.
          </p>
        </Panel>
        <Panel
          title="Report bento"
          subtitle="A short summary and a detail dialog on the same scale."
          className="foundation-span-full"
        >
          <ReportLayoutPreview interactive />
        </Panel>
      </section>

      <Dialog open={dialog} onClose={() => setDialog(false)} title="Fyura frosted dialog">
        <p className="dialog-subtitle">
          Opaque frosted overlay with focus trapping, Escape support, and reduced-motion safety.
        </p>
        <div className="button-row" style={{ marginTop: 18 }}>
          <Button onClick={() => setDialog(false)}>Close preview</Button>
        </div>
      </Dialog>
    </div>
  );
}
