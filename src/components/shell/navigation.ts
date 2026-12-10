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
  Settings2,
  UserRound,
  Shapes,
} from "lucide-react";

export const productivityPages = [
  { href: "/daily-tracker", label: "Daily tracker", icon: CalendarDays },
  { href: "/weekly-scheduler", label: "Weekly scheduler", icon: CalendarRange },
  { href: "/projects", label: "Project tracker", icon: Columns3 },
  { href: "/jobs", label: "Job tracker", icon: BriefcaseBusiness },
  { href: "/notes", label: "Notes", icon: StickyNote },
];
export const googlePages = [
  { href: "/email", label: "Email", icon: Mail },
  { href: "/calendar", label: "Calendar", icon: Calendar },
];
export const privatePage = {
  href: "/private-room",
  label: "Private room",
  icon: LockKeyhole,
};
export const financePage = {
  href: "/finance",
  label: "Finance",
  icon: Wallet,
};
export const workspacePages = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ...productivityPages,
  ...googlePages,
  financePage,
  privatePage,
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
