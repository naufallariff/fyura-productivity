"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { launcherGroups, quickLauncherPages, type NavItem } from "./navigation";
import "@/styles/layouts/mobile-home-launcher.css";

function LauncherTile({ item, compact = false }: { item: NavItem; compact?: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      className={`launcher-tile ${compact ? "launcher-tile--compact" : ""}`}
      data-accent={item.tone ?? "aqua"}
    >
      <span className="launcher-tile__icon" aria-hidden="true">
        <Icon size={compact ? 20 : 20} strokeWidth={1.9} />
      </span>
      <span className="launcher-tile__text">
        <span className="launcher-tile__label">
          {compact ? (item.shortLabel ?? item.label) : item.label}
        </span>
        {!compact && <ArrowUpRight size={14} className="launcher-tile__arrow" aria-hidden="true" />}
      </span>
    </Link>
  );
}

export function MobileHomeLauncher({ displayName }: { displayName: string }) {
  return (
    <div className="launcher-view">
      <header className="launcher-header">
        <div>
          <p className="eyebrow">Workspace hub</p>
          <h1>{displayName}</h1>
        </div>
        <Link href="/dashboard" className="launcher-cta">
          Reports
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <section className="panel launcher-quick-panel" aria-labelledby="launcher-quick-title">
        <div className="launcher-section-head">
          <h2 id="launcher-quick-title">Quick access</h2>
        </div>
        <div className="launcher-quick-grid">
          {quickLauncherPages.map((item) => (
            <LauncherTile key={item.href} item={item} compact />
          ))}
        </div>
      </section>

      <div className="launcher-groups">
        {launcherGroups.map((group) => (
          <section
            key={group.id}
            className="panel launcher-group-panel"
            aria-labelledby={`launcher-${group.id}`}
          >
            <h2 id={`launcher-${group.id}`} className="launcher-group-title">
              {group.title}
            </h2>
            <div className="launcher-group-grid">
              {group.items.map((item) => (
                <LauncherTile key={item.href} item={item} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
