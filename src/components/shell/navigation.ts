import {
  LayoutDashboard,
  LayoutGrid,
  CalendarDays,
  CalendarRange,
  Calendar,
  Columns3,
  BriefcaseBusiness,
  LockKeyhole,
  Mail,
  StickyNote,
  Wallet,
  TrendingUp,
  ArrowLeftRight,
  Table2,
  Settings2,
  UserRound,
  Shapes,
  type LucideIcon,
} from "lucide-react";

export type NavTone = "aqua" | "blue" | "violet" | "pink" | "orange" | "lime";

export type NavItem = {
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  tone?: NavTone;
};

export const productivityPages: NavItem[] = [
  {
    href: "/daily-tracker",
    label: "Daily tracker",
    shortLabel: "Daily",
    icon: CalendarDays,
    tone: "aqua",
  },
  {
    href: "/weekly-scheduler",
    label: "Weekly scheduler",
    shortLabel: "Weekly",
    icon: CalendarRange,
    tone: "lime",
  },
  {
    href: "/projects",
    label: "Project tracker",
    shortLabel: "Projects",
    icon: Columns3,
    tone: "blue",
  },
  {
    href: "/jobs",
    label: "Job tracker",
    shortLabel: "Jobs",
    icon: BriefcaseBusiness,
    tone: "pink",
  },
];

export const financePages: NavItem[] = [
  {
    href: "/finance",
    label: "Executive overview",
    shortLabel: "Overview",
    icon: Wallet,
    tone: "aqua",
  },
  {
    href: "/finance/portfolio",
    label: "Portfolio & markets",
    shortLabel: "Portfolio",
    icon: TrendingUp,
    tone: "blue",
  },
  {
    href: "/finance/cashflow",
    label: "Cashflow & debt",
    shortLabel: "Cashflow",
    icon: ArrowLeftRight,
    tone: "orange",
  },
  {
    href: "/finance/explorer",
    label: "Ledger explorer",
    shortLabel: "Ledger",
    icon: Table2,
    tone: "violet",
  },
];

export const personalPages: NavItem[] = [
  { href: "/notes", label: "Notes", shortLabel: "Notes", icon: StickyNote, tone: "orange" },
  {
    href: "/private-room",
    label: "Private room",
    shortLabel: "Private",
    icon: LockKeyhole,
    tone: "violet",
  },
];

export const googlePages: NavItem[] = [
  { href: "/email", label: "Email", shortLabel: "Email", icon: Mail, tone: "pink" },
  { href: "/calendar", label: "Calendar", shortLabel: "Calendar", icon: Calendar, tone: "blue" },
];

export const accountPages: NavItem[] = [
  { href: "/profile", label: "Profile", shortLabel: "Profile", icon: UserRound, tone: "aqua" },
  { href: "/settings", label: "Settings", shortLabel: "Settings", icon: Settings2, tone: "violet" },
  {
    href: "/foundation",
    label: "Foundation studio",
    shortLabel: "Studio",
    icon: Shapes,
    tone: "lime",
  },
];

export const mobileBottomPages: NavItem[] = [
  { href: "/home", label: "Home", icon: LayoutGrid },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/daily-tracker", label: "Today", icon: CalendarDays },
  { href: "/finance", label: "Finance", icon: Wallet },
];

export const quickLauncherPages: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    shortLabel: "Reports",
    icon: LayoutDashboard,
    tone: "lime",
  },
  {
    href: "/daily-tracker",
    label: "Daily tracker",
    shortLabel: "Today",
    icon: CalendarDays,
    tone: "aqua",
  },
  {
    href: "/weekly-scheduler",
    label: "Weekly scheduler",
    shortLabel: "Weekly",
    icon: CalendarRange,
    tone: "lime",
  },
  {
    href: "/projects",
    label: "Project tracker",
    shortLabel: "Projects",
    icon: Columns3,
    tone: "blue",
  },
  {
    href: "/jobs",
    label: "Job tracker",
    shortLabel: "Jobs",
    icon: BriefcaseBusiness,
    tone: "pink",
  },
  {
    href: "/finance",
    label: "Executive overview",
    shortLabel: "Finance",
    icon: Wallet,
    tone: "aqua",
  },
  { href: "/notes", label: "Notes", shortLabel: "Notes", icon: StickyNote, tone: "orange" },
  { href: "/calendar", label: "Calendar", shortLabel: "Calendar", icon: Calendar, tone: "blue" },
];

export const launcherGroups: { id: string; title: string; items: NavItem[] }[] = [
  { id: "productivity", title: "Productivity", items: productivityPages },
  { id: "finance", title: "Personal financial", items: financePages },
  { id: "personal", title: "Personal", items: personalPages },
  { id: "google", title: "Google workspace", items: googlePages },
  { id: "account", title: "Account & studio", items: accountPages },
];

export const workspacePages: NavItem[] = [
  { href: "/home", label: "Home", icon: LayoutGrid },
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ...productivityPages,
  ...financePages,
  ...personalPages,
  ...googlePages,
  ...accountPages,
];

export type ProfileSummary = {
  name: string | null;
  email: string;
  timezone?: string;
  photoVersion?: string | null;
} | null;
