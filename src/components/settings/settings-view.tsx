"use client";
import { useId, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Check,
  Download,
  Palette,
  Image,
  Type,
  Sun,
  Moon,
  Monitor,
  RefreshCw,
  SlidersHorizontal,
  Keyboard,
  ShieldCheck,
  ArrowUpRight,
  Sparkles,
  Eye,
  Layers,
} from "lucide-react";
import {
  applyPwaUpdate,
  checkPwaUpdates,
  getPwaServerSnapshot,
  getPwaSnapshot,
  promptPwaInstall,
  subscribePwa,
} from "@/client/pwa-store";
import { useAppearance } from "@/client/appearance/provider";
import type { Appearance } from "@/shared/appearance/model";
import { PageHeading } from "@/components/foundation/page-heading";
import { HeroOrbits } from "@/components/foundation/hero-orbits";
import { ModuleAmbientBar } from "@/components/foundation/module-ambient-bar";
import { Panel } from "@/components/ui/panel";
import { Field, Select, Switch } from "@/components/ui/field";
import { Button } from "@/components/ui/button";
import { ShortcutList } from "@/components/shell/shell";
import { ReportLayoutPreview } from "@/components/foundation/report-layout-preview";
import { IdentityPreview } from "@/components/foundation/identity-preview";
import { AgentSettings } from "@/components/settings/agent-settings";

const tabs = [
  { key: "appearance", label: "Appearance", icon: Palette },
  { key: "comfort", label: "Comfort & access", icon: SlidersHorizontal },
  { key: "shortcuts", label: "Shortcuts", icon: Keyboard },
  { key: "agents", label: "AI agents", icon: ShieldCheck },
] as const;

export function SettingsView({
  studio = false,
  agentPair = false,
}: {
  studio?: boolean;
  agentPair?: boolean;
}) {
  const { preferences: value, preview, save, reset, saving, error, isPreview } = useAppearance();
  const [tab, setTab] = useState(agentPair && !studio ? 3 : 0);
  const [saved, setSaved] = useState(false);
  const pwa = useSyncExternalStore(subscribePwa, getPwaSnapshot, getPwaServerSnapshot);
  const [pwaNotice, setPwaNotice] = useState("");
  const id = useId();
  const visibleTabs = studio ? tabs.slice(0, 3) : tabs;
  function change(patch: Partial<Appearance>) {
    setSaved(false);
    preview(patch);
  }
  async function commit() {
    setSaved(await save());
  }
  return (
    <>
      <PageHeading
        eyebrow={studio ? "THE FYURA FOUNDATION / 01" : "YOUR WORKSPACE"}
        title={studio ? "Your workspace, your way." : "Settings"}
        description={
          studio
            ? "More energy. More possibility. Make room for your everyday."
            : "Small choices that make this space feel like yours."
        }
        action={
          <span className="studio-badge">
            <span className="status-dot" />
            {studio ? "Design studio" : "Personal preferences"}
          </span>
        }
      />
      {studio ? (
        <IdentityPreview />
      ) : (
        <Panel tone="ink" className="settings-intro">
          <HeroOrbits variant="settings" />
          <div>
            <span className="eyebrow">PERSONAL COMFORT</span>
            <h2>
              Quiet defaults.
              <br />
              Tuned to how you read and work.
            </h2>
            <p>
              Adjust mode, backdrop, scale, and motion once—every module follows your preference.
            </p>
          </div>
        </Panel>
      )}
      <ModuleAmbientBar caption="Tuned to how you read and work." />
      <div
        role="tablist"
        aria-label="Settings sections"
        className={studio ? "tabs" : "tabs settings-tabs--agents"}
      >
        {visibleTabs.map((item, index) => (
          <button
            key={item.key}
            id={`${id}-tab-${index}`}
            role="tab"
            aria-selected={index === tab}
            aria-controls={`${id}-panel-${index}`}
            tabIndex={index === tab ? 0 : -1}
            onClick={() => setTab(index)}
            onKeyDown={(event) => {
              let next = index;
              if (event.key === "ArrowRight") next = (index + 1) % visibleTabs.length;
              else if (event.key === "ArrowLeft")
                next = (index + visibleTabs.length - 1) % visibleTabs.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = visibleTabs.length - 1;
              else return;
              event.preventDefault();
              setTab(next);
              event.currentTarget.parentElement
                ?.querySelectorAll<HTMLButtonElement>("[role=tab]")
                [next]?.focus();
            }}
          >
            <item.icon size={16} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-panel-${tab}`} aria-labelledby={`${id}-tab-${tab}`}>
        <fieldset className="settings-fieldset" disabled={saving}>
          <legend className="sr-only">Workspace settings</legend>
          {tab === 3 && !studio && <AgentSettings />}
          {tab === 0 && (
            <div className="settings-grid">
              <Panel
                title="Light & contrast"
                subtitle="One identity. In every light."
                icon={Palette}
                className="appearance-panel"
              >
                <p className="control-label" id={`${id}-mode`}>
                  Theme
                </p>
                <div className="segmented" role="group" aria-labelledby={`${id}-mode`}>
                  {[
                    { key: "light", label: "Light", icon: Sun },
                    { key: "dark", label: "Dark", icon: Moon },
                    { key: "system", label: "System", icon: Monitor },
                  ].map((mode) => (
                    <button
                      key={mode.key}
                      type="button"
                      aria-pressed={value.themeMode === mode.key}
                      onClick={() => change({ themeMode: mode.key as Appearance["themeMode"] })}
                    >
                      <mode.icon size={21} aria-hidden="true" />
                      {mode.label}
                    </button>
                  ))}
                </div>
                <div className="identity-spectrum" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <p className="panel-note">
                  A full spectrum, working together. Change the light, keep the energy.
                </p>
              </Panel>
              <Panel
                title="Your backdrop"
                subtitle="Set the scene. Keep your content clear."
                icon={Image}
                className="backdrop-panel"
              >
                <div className="background-options" role="group" aria-label="Background style">
                  {[
                    { key: "aurora", name: "Aurora" },
                    { key: "mist", name: "Spectrum" },
                    { key: "solid", name: "Solid tint" },
                  ].map((scene) => (
                    <button
                      key={scene.key}
                      type="button"
                      className="scene-option"
                      aria-pressed={value.backgroundStyle === scene.key}
                      onClick={() =>
                        change({ backgroundStyle: scene.key as Appearance["backgroundStyle"] })
                      }
                    >
                      <span className="scene-sample" data-scene={scene.key} />
                      <span>
                        {scene.name}
                        {value.backgroundStyle === scene.key && <Check size={12} />}
                      </span>
                    </button>
                  ))}
                </div>
                <Field
                  label="Custom background tint"
                  htmlFor={`${id}-color`}
                  hint="Changes the backdrop while content surfaces keep their contrast."
                >
                  <div className="color-row">
                    <input
                      id={`${id}-color`}
                      type="color"
                      value={value.backgroundColor}
                      onChange={(event) =>
                        change({ backgroundColor: event.target.value, backgroundStyle: "solid" })
                      }
                    />
                    <span>{value.backgroundColor.toUpperCase()}</span>
                  </div>
                </Field>
              </Panel>
              <Panel
                title="Type & space"
                subtitle="Easy on your eyes. Room for more."
                icon={Type}
                className="typography-panel"
              >
                <div className="typography-controls">
                  <Field label="Typeface" htmlFor={`${id}-font`}>
                    <Select
                      id={`${id}-font`}
                      value={value.fontFamily}
                      onValueChange={(fontFamily) =>
                        change({ fontFamily: fontFamily as Appearance["fontFamily"] })
                      }
                      options={[
                        { value: "inter", label: "Inter · clear & considered" },
                        { value: "system", label: "Your device’s system font" },
                      ]}
                    />
                  </Field>
                  <Field
                    label="Layout density"
                    htmlFor={`${id}-density`}
                    hint="Changes spacing on Dashboard, Finance and Private Room reports."
                  >
                    <Select
                      id={`${id}-density`}
                      value={value.density}
                      onValueChange={(density) =>
                        change({ density: density as Appearance["density"] })
                      }
                      options={[
                        { value: "comfortable", label: "Balanced · a little breathing room" },
                        { value: "compact", label: "Compact · more in view" },
                      ]}
                    />
                  </Field>
                </div>
                <Field label="Text size" htmlFor={`${id}-scale`}>
                  <div className="range-row">
                    <input
                      id={`${id}-scale`}
                      type="range"
                      min="90"
                      max="120"
                      step="5"
                      value={value.fontScale}
                      onChange={(event) => change({ fontScale: Number(event.target.value) })}
                    />
                    <output htmlFor={`${id}-scale`}>{value.fontScale}%</output>
                  </div>
                </Field>
                <div className="type-specimen">
                  <span>Aa</span>
                  <p>
                    <strong>A clearer space for your everyday.</strong>Good type lets the little
                    things breathe.
                  </p>
                </div>
              </Panel>
              {!studio && (
                <>
                  <Panel
                    title="Report layout preview"
                    subtitle="See how your density choice changes card padding and spacing."
                    className="full-span"
                  >
                    <ReportLayoutPreview />
                  </Panel>
                  <Panel
                    title="Install & App Updates (PWA)"
                    subtitle="Install Fyura on desktop or mobile, check for updates, or manage installation."
                    className="full-span"
                  >
                    <div
                      style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}
                    >
                      {pwa.canInstall && (
                        <Button
                          onClick={() => {
                            void promptPwaInstall().then((accepted) => {
                              if (accepted) setPwaNotice("Fyura installed as an app.");
                            });
                          }}
                        >
                          <Download size={15} aria-hidden="true" />
                          Install Fyura App
                        </Button>
                      )}
                      {pwa.updateReady ? (
                        <Button onClick={applyPwaUpdate}>
                          <RefreshCw size={15} aria-hidden="true" />
                          Reload to apply update
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          onClick={() => {
                            void checkPwaUpdates().then((found) => {
                              setPwaNotice(
                                found
                                  ? "Update ready. Click Reload to apply."
                                  : "App is up to date.",
                              );
                            });
                          }}
                        >
                          <RefreshCw size={15} aria-hidden="true" />
                          Check for updates
                        </Button>
                      )}
                      <span className="field-hint">
                        {pwa.installed
                          ? "Running as installed app · Uninstall anytime from OS App Settings or browser menu."
                          : pwa.isIosBrowser
                            ? "On iPhone/iPad: tap Share, then Add to Home Screen."
                            : "Use your browser address bar or Install button above to install on desktop/Android."}
                      </span>
                    </div>
                    {pwaNotice && (
                      <p role="status" className="field-hint" style={{ marginTop: 8 }}>
                        {pwaNotice}
                      </p>
                    )}
                  </Panel>
                </>
              )}
            </div>
          )}
          {tab === 1 && (
            <div className="settings-grid">
              <Panel
                title="Motion & readability"
                subtitle="Keep the calm. Keep the clarity."
                icon={Eye}
                className="comfort-panel"
              >
                <Switch
                  label="Reduce motion"
                  hint="Pause ambient movement and simplify transitions."
                  checked={value.reduceMotion}
                  onChange={(event) => change({ reduceMotion: event.target.checked })}
                />
                <Switch
                  label="Reduce transparency"
                  hint="Use solid surfaces for a more defined, readable workspace."
                  checked={value.reduceTransparency}
                  onChange={(event) => change({ reduceTransparency: event.target.checked })}
                />
                <div className="comfort-note">
                  <Sparkles size={19} />
                  <span>Your device’s reduced-motion preference is always respected.</span>
                </div>
              </Panel>
              <Panel
                title="Your account, your space"
                subtitle="A few things worth knowing."
                icon={ShieldCheck}
                tone="ink"
              >
                <ul className="safety-list">
                  <li>
                    <ShieldCheck size={19} />
                    <span>
                      <strong>Sign in with Google</strong>Use your permitted account. Your workspace
                      stays personal.
                    </span>
                  </li>
                  <li>
                    <Layers size={19} />
                    <span>
                      <strong>Separate from Google Workspace</strong>Signing in does not connect
                      Gmail, Calendar, or Drive.
                    </span>
                  </li>
                  <li>
                    <Eye size={19} />
                    <span>
                      <strong>You decide what feels comfortable</strong>Typography, contrast and
                      motion can be adjusted independently.
                    </span>
                  </li>
                </ul>
                <Link
                  className="button button--secondary"
                  href={isPreview ? "/login" : "/profile"}
                  style={{ marginTop: 24 }}
                >
                  {isPreview ? "Sign in to Fyura" : "Manage profile"}
                  <ArrowUpRight size={15} />
                </Link>
              </Panel>
            </div>
          )}
          {tab === 2 && (
            <Panel
              title="Find your flow"
              subtitle="Familiar shortcuts, right where you need them."
              icon={Keyboard}
              className="shortcuts-panel"
            >
              <ShortcutList />
              <p className="panel-note">
                Shortcuts are fixed for now. Standard browser and accessibility shortcuts stay
                available.
              </p>
            </Panel>
          )}
        </fieldset>
      </div>
      {tab !== 3 && (
        <div className="save-bar">
          <p
            className={`save-message ${error ? "is-error" : saved ? "is-success" : ""}`}
            role="status"
            aria-live="polite"
          >
            {error ||
              (saved
                ? isPreview
                  ? "Preview saved on this browser."
                  : "Your preferences are saved."
                : isPreview
                  ? "Preview changes here. Your account is unchanged."
                  : "Changes preview instantly. Save to keep them.")}
          </p>
          <div className="save-actions">
            <Button
              variant="ghost"
              onClick={() => {
                reset();
                setSaved(false);
              }}
              disabled={saving}
            >
              Reset
            </Button>
            <Button onClick={() => void commit()} disabled={saving}>
              {saving ? "Saving…" : isPreview ? "Keep preview" : "Save changes"}
              {!saving && <Check size={15} />}
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
