"use client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import dynamic from "next/dynamic";
import { signOut } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  Menu,
  Moon,
  Search,
  Settings2,
  Shapes,
  Sun,
  UserRound,
  LogOut,
  WifiOff,
  LayoutDashboard,
  LayoutGrid,
} from "lucide-react";
import { Brand, BrandMark } from "@/components/brand/brand";
import { Dialog } from "@/components/ui/dialog";
import { Button, IconButton } from "@/components/ui/button";
import { useAppearance } from "@/client/appearance/provider";
import { Avatar } from "@/components/profile/avatar";
import { getDashboardBootstrap } from "@/client/dashboard";
import { getDailyBootstrap } from "@/client/daily-tracker";
import { getWeeklyBootstrap } from "@/client/weekly-scheduler";
import { getJobsBootstrap } from "@/client/job-tracker";
import { localDate } from "@/shared/daily-tracker/model";
import {
  financePages,
  googlePages,
  personalPages,
  productivityPages,
  workspacePages,
  type ProfileSummary,
} from "./navigation";
import { MobileBottomBar } from "./mobile-bottom-bar";

const SearchDialog = dynamic(() => import("./search-dialog"), { ssr: false });
const subscribeOnline = (callback: () => void) => {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
};

function ShortcutList() {
  return (
    <dl className="shortcut-list">
      <div>
        <dt>Find a page</dt>
        <dd>
          <kbd>⌘ / Ctrl</kbd> <kbd>K</kbd>
        </dd>
      </div>
      <div>
        <dt>Close a panel</dt>
        <dd>
          <kbd>Esc</kbd>
        </dd>
      </div>
      <div>
        <dt>Move between controls</dt>
        <dd>
          <kbd>Tab</kbd>
        </dd>
      </div>
      <div>
        <dt>Choose a search result</dt>
        <dd>
          <kbd>↑</kbd> <kbd>↓</kbd> <kbd>Enter</kbd>
        </dd>
      </div>
    </dl>
  );
}
export { ShortcutList };

export function WorkspaceShell({
  children,
  profile,
  collapsedInitially = false,
}: {
  children: ReactNode;
  profile: ProfileSummary;
  collapsedInitially?: boolean;
}) {
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(collapsedInitially);
  const [expanded, setExpanded] = useState(true);
  const [financeExpanded, setFinanceExpanded] = useState(true);
  const [personalExpanded, setPersonalExpanded] = useState(true);
  const [googleExpanded, setGoogleExpanded] = useState(true);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [panel, setPanel] = useState<"help" | "notifications" | "signout" | null>(null);
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDetailsElement>(null);
  const { preferences, toggleMode, saving } = useAppearance();
  const online = useSyncExternalStore(
    subscribeOnline,
    () => navigator.onLine,
    () => true,
  );
  const current = workspacePages.find((page) => page.href === path);
  const name = profile?.name || "Your workspace";
  const queryClient = useQueryClient();

  const prefetchRoute = useCallback(
    (href: string) => {
      if (!profile) return;
      if (href === "/dashboard") {
        void queryClient.prefetchQuery({
          queryKey: ["dashboard", "bootstrap"],
          queryFn: ({ signal }) => getDashboardBootstrap(signal),
        });
      } else if (href === "/daily-tracker") {
        const tz = profile.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
        const today = localDate(new Date(), tz);
        void queryClient.prefetchQuery({
          queryKey: ["daily-tracker", "bootstrap", today],
          queryFn: ({ signal }) => getDailyBootstrap(today, signal),
        });
      } else if (href === "/weekly-scheduler") {
        void queryClient.prefetchQuery({
          queryKey: ["weekly-scheduler", "bootstrap"],
          queryFn: ({ signal }) => getWeeklyBootstrap(signal),
        });
      } else if (href === "/jobs") {
        void queryClient.prefetchQuery({
          queryKey: ["jobs", "bootstrap"],
          queryFn: ({ signal }) => getJobsBootstrap(signal),
        });
      }
    },
    [profile, queryClient],
  );

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearch((value) => !value);
      }
      if (event.key === "Escape" && menu.current?.open) {
        menu.current.open = false;
        menu.current.querySelector("summary")?.focus();
      }
    };
    const outside = (event: PointerEvent) => {
      if (menu.current && !menu.current.contains(event.target as Node)) menu.current.open = false;
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", outside);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  useEffect(() => {
    let previous = window.scrollY;
    let frame = 0;
    if (header.current) header.current.dataset.hidden = "false";
    const scroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (
          header.current &&
          !header.current.contains(document.activeElement) &&
          Math.abs(y - previous) > 3
        )
          header.current.dataset.hidden = String(y > 120 && y > previous);
        previous = y;
      });
    };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", scroll);
      cancelAnimationFrame(frame);
    };
  }, [path]);

  function collapse() {
    const next = !collapsed;
    document.cookie = `fyura-sidebar=${next ? "closed" : "open"}; Path=/; SameSite=Lax; Max-Age=31536000`;
    setCollapsed(next);
  }
  function navContent(isMobile = false) {
    const compact = collapsed && !isMobile;
    return (
      <>
        <div className="sidebar-brand">
          {compact ? (
            <IconButton label="Expand sidebar" onClick={collapse} className="brand-symbol">
              <BrandMark />
            </IconButton>
          ) : (
            <>
              <Brand />
              <IconButton
                label={isMobile ? "Close navigation" : "Collapse sidebar"}
                onClick={isMobile ? () => setMobile(false) : collapse}
              >
                <ChevronLeft size={17} />
              </IconButton>
            </>
          )}
        </div>
        <nav
          className="sidebar-navigation"
          aria-label={isMobile ? "Mobile workspace" : "Workspace"}
        >
          <Link
            href="/home"
            onClick={() => setMobile(false)}
            className={`nav-link nav-link--mobile-only ${path === "/home" ? "is-active" : ""}`}
            aria-current={path === "/home" ? "page" : undefined}
            title={compact ? "Home" : undefined}
          >
            <LayoutGrid size={19} />
            <span className="nav-label">Home</span>
          </Link>
          <Link
            href="/dashboard"
            onClick={() => setMobile(false)}
            onMouseEnter={() => prefetchRoute("/dashboard")}
            onFocus={() => prefetchRoute("/dashboard")}
            className={`nav-link ${path === "/dashboard" ? "is-active" : ""}`}
            aria-current={path === "/dashboard" ? "page" : undefined}
            title={compact ? "Dashboard" : undefined}
          >
            <LayoutDashboard size={19} />
            <span className="nav-label">Dashboard</span>
          </Link>
          <div className="nav-group">
            <button
              className="nav-group-toggle"
              onClick={() => {
                if (compact) {
                  collapse();
                  setExpanded(true);
                } else setExpanded((value) => !value);
              }}
              aria-expanded={compact ? true : expanded}
            >
              <span>{compact ? "P" : "Productivity"}</span>
              {!compact && <ChevronDown size={14} className={expanded ? "is-open" : ""} />}
            </button>
            {(expanded || compact) && (
              <div className="nav-children">
                {productivityPages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    title={compact ? page.label : undefined}
                    className={`nav-link ${path === page.href ? "is-active" : ""}`}
                    aria-current={path === page.href ? "page" : undefined}
                    onMouseEnter={() => prefetchRoute(page.href)}
                    onFocus={() => prefetchRoute(page.href)}
                    onClick={() => setMobile(false)}
                  >
                    <page.icon size={19} aria-hidden="true" />
                    <span className="nav-label">{page.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="nav-group">
            <button
              type="button"
              className="nav-group-toggle"
              onClick={() => {
                if (compact) {
                  setCollapsed(false);
                  setFinanceExpanded(true);
                } else setFinanceExpanded((value) => !value);
              }}
              aria-expanded={compact ? true : financeExpanded}
            >
              <span>{compact ? "F" : "Personal financial"}</span>
              {!compact && <ChevronDown size={14} className={financeExpanded ? "is-open" : ""} />}
            </button>
            {(financeExpanded || compact) && (
              <div className="nav-children">
                {financePages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    title={compact ? page.label : undefined}
                    className={`nav-link ${path === page.href ? "is-active" : ""}`}
                    aria-current={path === page.href ? "page" : undefined}
                    onClick={() => setMobile(false)}
                  >
                    <page.icon size={19} aria-hidden="true" />
                    <span className="nav-label">{page.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="nav-group">
            <button
              type="button"
              className="nav-group-toggle"
              onClick={() => {
                if (compact) {
                  setCollapsed(false);
                  setPersonalExpanded(true);
                } else setPersonalExpanded((value) => !value);
              }}
              aria-expanded={compact ? true : personalExpanded}
            >
              <span>{compact ? "Me" : "Personal"}</span>
              {!compact && <ChevronDown size={14} className={personalExpanded ? "is-open" : ""} />}
            </button>
            {(personalExpanded || compact) && (
              <div className="nav-children">
                {personalPages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    title={compact ? page.label : undefined}
                    className={`nav-link ${path === page.href ? "is-active" : ""}`}
                    aria-current={path === page.href ? "page" : undefined}
                    onClick={() => setMobile(false)}
                  >
                    <page.icon size={19} aria-hidden="true" />
                    <span className="nav-label">{page.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="nav-group">
            <button
              type="button"
              className="nav-group-toggle"
              onClick={() => {
                if (compact) {
                  setCollapsed(false);
                  setGoogleExpanded(true);
                } else setGoogleExpanded((value) => !value);
              }}
              aria-expanded={compact ? true : googleExpanded}
            >
              <span>{compact ? "G" : "Google workspace"}</span>
              {!compact && <ChevronDown size={14} className={googleExpanded ? "is-open" : ""} />}
            </button>
            {(googleExpanded || compact) && (
              <div className="nav-children">
                {googlePages.map((page) => (
                  <Link
                    key={page.href}
                    href={page.href}
                    title={compact ? page.label : undefined}
                    className={`nav-link ${path === page.href ? "is-active" : ""}`}
                    aria-current={path === page.href ? "page" : undefined}
                    onClick={() => setMobile(false)}
                  >
                    <page.icon size={19} aria-hidden="true" />
                    <span className="nav-label">{page.label}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </nav>
        <div className="sidebar-footer">
          <Link
            href={profile ? "/profile" : "/login"}
            className={`account-dock ${path === "/profile" ? "is-active" : ""}`}
            onClick={() => setMobile(false)}
            title={compact ? name : undefined}
          >
            <Avatar
              name={profile ? profile.name || profile.email : "Fyura"}
              version={profile?.photoVersion}
            />
            <span className="nav-label">
              <strong>{profile ? name : "Your own little space"}</strong>
              <small>{profile ? "Personal account" : "Sign in to make it yours"}</small>
            </span>
          </Link>
          <Link
            href="/settings"
            className={`nav-link ${path === "/settings" ? "is-active" : ""}`}
            title={compact ? "Settings" : undefined}
            aria-current={path === "/settings" ? "page" : undefined}
            onClick={() => setMobile(false)}
          >
            <Settings2 size={19} />
            <span className="nav-label">Settings</span>
          </Link>
          <Link
            href="/foundation"
            className={`nav-link ${path === "/foundation" ? "is-active" : ""}`}
            title={compact ? "Foundation studio" : undefined}
            onClick={() => setMobile(false)}
          >
            <Shapes size={19} />
            <span className="nav-label">Foundation studio</span>
          </Link>
          <button
            className="nav-link help-link"
            onClick={() => {
              setMobile(false);
              setPanel("help");
            }}
            title={compact ? "Help & shortcuts" : undefined}
          >
            <CircleHelp size={18} />
            <span className="nav-label">Help & shortcuts</span>
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="workspace" data-sidebar={collapsed ? "collapsed" : "expanded"}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <aside className="sidebar glass">{navContent()}</aside>
      <div className="workspace-body">
        <header
          ref={header}
          className="navbar glass"
          onFocusCapture={() => {
            if (header.current) header.current.dataset.hidden = "false";
          }}
        >
          <div className="navbar-context">
            <IconButton
              label="Open navigation"
              className="mobile-menu-button"
              onClick={() => setMobile(true)}
            >
              <Menu size={20} />
            </IconButton>
            <nav aria-label="Breadcrumb">
              <Link href="/dashboard">Workspace</Link>
              <ChevronRight size={13} aria-hidden="true" />
              <span aria-current="page">{current?.label || "Workspace"}</span>
            </nav>
          </div>
          <div className="navbar-actions">
            <button
              className="navbar-search"
              onClick={() => setSearch(true)}
              aria-label="Search workspace pages"
            >
              <Search size={18} />
              <span>Find a page</span>
            </button>
            <IconButton label="Notifications" onClick={() => setPanel("notifications")}>
              <Bell size={18} />
            </IconButton>
            <IconButton
              label="Toggle light and dark mode"
              onClick={toggleMode}
              disabled={saving}
              aria-pressed={preferences.themeMode === "dark"}
            >
              <Sun size={18} className="sun-icon" />
              <Moon size={18} className="moon-icon" />
            </IconButton>
            {profile ? (
              <details ref={menu} className="account-menu">
                <summary aria-label="Account menu">
                  <Avatar name={profile.name || profile.email} version={profile.photoVersion} />
                </summary>
                <div className="account-popover">
                  <div className="popover-identity">
                    <strong>{name}</strong>
                    <small>{profile.email}</small>
                  </div>
                  <Link
                    href="/profile"
                    onClick={() => {
                      if (menu.current) menu.current.open = false;
                    }}
                  >
                    <UserRound size={17} />
                    Profile
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => {
                      if (menu.current) menu.current.open = false;
                    }}
                  >
                    <Settings2 size={17} />
                    Settings
                  </Link>
                  <button
                    onClick={() => {
                      if (menu.current) menu.current.open = false;
                      setPanel("signout");
                    }}
                  >
                    <LogOut size={17} />
                    Sign out
                  </button>
                </div>
              </details>
            ) : (
              <Link href="/login" className="button button--primary sign-in-link">
                Sign in <ChevronRight size={15} />
              </Link>
            )}
          </div>
        </header>
        {!online && (
          <div className="offline-banner" role="status">
            <WifiOff size={16} />
            You’re offline. Your open page is still here; saving needs a connection.
          </div>
        )}
        <main id="main-content" className="workspace-content" tabIndex={-1}>
          {children}
        </main>
        <footer className="workspace-footnote">
          <span>Fyura · A little more room for you.</span>
          <span>Personal workspace</span>
        </footer>
      </div>
      <Dialog
        open={mobile}
        onClose={() => setMobile(false)}
        title="Your workspace"
        className="mobile-navigation"
      >
        {navContent(true)}
      </Dialog>
      <MobileBottomBar />
      {search && <SearchDialog open onClose={() => setSearch(false)} />}
      <Dialog
        open={panel !== null}
        onClose={() => setPanel(null)}
        title={
          panel === "notifications"
            ? "Your updates"
            : panel === "signout"
              ? "Ready to step away?"
              : "A few useful shortcuts"
        }
      >
        {panel === "help" && (
          <>
            <p className="dialog-subtitle">A quicker way around your workspace.</p>
            <ShortcutList />
          </>
        )}
        {panel === "notifications" && (
          <div className="empty-state">
            <span className="empty-icon">
              <Bell size={25} />
            </span>
            <h3>Updates, in their own time.</h3>
            <p>
              A notification center is coming in a later batch. Your workspace is ready to explore.
            </p>
            <Button variant="secondary" onClick={() => setPanel(null)}>
              Got it
            </Button>
          </div>
        )}
        {panel === "signout" && (
          <>
            <p className="dialog-subtitle">
              You can come back with your Google account whenever you’re ready. Save any edits you
              want to keep first.
            </p>
            <div className="dialog-actions">
              <Button variant="secondary" onClick={() => setPanel(null)}>
                Stay here
              </Button>
              <Button onClick={() => void signOut({ redirectTo: "/login" })}>Sign out</Button>
            </div>
          </>
        )}
      </Dialog>
    </div>
  );
}
