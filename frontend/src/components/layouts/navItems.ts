import {
  LayoutDashboard,
  CreditCard,
  ChartNoAxesColumn,
  Settings,
} from "lucide-react";

// Each page's content width. The header reads it too, so the page title lines up with
// the content below it on every page.
const NARROW = "max-w-2xl";
const MEDIUM = "max-w-4xl 2xl:max-w-5xl";
const WIDE = "max-w-5xl 2xl:max-w-6xl";

export const navItems = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, width: MEDIUM },
  { label: "Subscriptions", path: "/subscriptions", icon: CreditCard, width: MEDIUM },
  { label: "Analytics", path: "/analytics", icon: ChartNoAxesColumn, width: WIDE },
  { label: "Settings", path: "/settings", icon: Settings, width: NARROW },
];

export const pageWidth = (path: string) =>
  navItems.find((item) => item.path === path)?.width ?? MEDIUM;
