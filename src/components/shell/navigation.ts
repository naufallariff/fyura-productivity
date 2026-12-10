import {
  LayoutDashboard,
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
} from "lucide-react";

export const productivityPages = [
  { href: "/daily-tracker", label: "Daily tracker", icon: CalendarDays },
  { href: "/weekly-scheduler", label: "Weekly scheduler", icon: CalendarRange },
  { href: "/projects", label: "Project tracker", icon: Columns3 },
  { href: "/jobs", label: "Job tracker", icon: BriefcaseBusiness },
];
export const financePages = [
  { href: "/finance", label: "Executive overview", icon: Wallet },
  { href: "/finance/portfolio", label: "Portfolio & markets", icon: TrendingUp },
  { href: "/finance/cashflow", label: "Cashflow & debt", icon: ArrowLeftRight },
  { href: "/finance/explorer", label: "Ledger explorer", icon: Table2 },
];
export const personalPages = [
  { href: "/notes", label: "Notes", icon: StickyNote },
  { href: "/private-room", label: "Private room", icon: LockKeyhole },
];
export const googlePages = [
  { href: "/email", label: "Email", icon: Mail },
  { href: "/calendar", label: "Calendar", icon: Calendar },
];
export const workspacePages = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ...productivityPages,
  ...financePages,
  ...personalPages,
  ...googlePages,
  { href: "/settings", label: "Settings", icon: Settings2 },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/foundation", label: "Foundation studio", icon: Shapes },
];
export type ProfileSummary = {
  name: string | null;
  email: string;
  timezone?: string;
  photoVersion?: string | null;
} | null;
