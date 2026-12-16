import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/finance/cashflow",
}));

import { MobileBottomBar } from "@/components/shell/mobile-bottom-bar";
import { MobileHomeLauncher } from "@/components/shell/mobile-home-launcher";
import { launcherGroups, mobileBottomPages } from "@/components/shell/navigation";

describe("Mobile navigation & launcher hub", () => {
  it("renders exactly 5 labeled bottom tabs with Home in the center and marks nested finance routes active", () => {
    const html = renderToStaticMarkup(<MobileBottomBar />);
    expect(mobileBottomPages).toHaveLength(5);
    expect(mobileBottomPages[2]?.href).toBe("/home");
    for (const item of mobileBottomPages) {
      expect(html).toContain(`href="${item.href}"`);
      expect(html).toContain(item.label);
    }
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('aria-current="page" href="/finance"');
  });

  it("renders all grouped workspace modules in the mobile home launcher", () => {
    const html = renderToStaticMarkup(<MobileHomeLauncher displayName="Fyura" />);
    expect(html).toContain("Quick access");
    for (const group of launcherGroups) {
      expect(html).toContain(group.title.replaceAll("&", "&amp;"));
      for (const item of group.items) {
        expect(html).toContain(`href="${item.href}"`);
      }
    }
  });
});
