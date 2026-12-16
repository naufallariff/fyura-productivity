"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { mobileBottomPages } from "./navigation";
import "@/styles/layouts/mobile-bottom-bar.css";

function isTabActive(pathname: string, href: string) {
  if (href === "/finance") return pathname === "/finance" || pathname.startsWith("/finance/");
  return pathname === href;
}

export function MobileBottomBar() {
  const pathname = usePathname();
  return (
    <nav className="mobile-bottom-bar glass" aria-label="Mobile quick navigation">
      {mobileBottomPages.map((item) => {
        const active = isTabActive(pathname, item.href);
        const isHome = item.href === "/home";
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`mobile-bottom-tab ${isHome ? "is-home" : ""} ${active ? "is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <span className="mobile-bottom-tab__icon" aria-hidden="true">
              <Icon size={isHome ? 22 : 19} strokeWidth={active || isHome ? 2.2 : 1.8} />
            </span>
            <span className="mobile-bottom-tab__label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
