import {
  CalendarDays,
  ClipboardList,
  Package,
  Search,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

import { ROUTES } from "@/lib/routes";

import { NAVIGATION_TEXTS } from "./texts";

export type Section = {
  href: string;
  label: string;
  icon: LucideIcon;
  hiddenForCrew?: boolean;
};

export const SECTIONS = {
  weekendSheet: {
    href: ROUTES.weekendSheet,
    label: NAVIGATION_TEXTS.weekendSheet,
    icon: ClipboardList,
  },
  bookings: {
    href: ROUTES.bookings,
    label: NAVIGATION_TEXTS.bookings,
    icon: CalendarDays,
  },
  availability: {
    href: ROUTES.availability,
    label: NAVIGATION_TEXTS.availability,
    icon: Search,
  },
  items: { href: ROUTES.items, label: NAVIGATION_TEXTS.items, icon: Package },
  customers: {
    href: ROUTES.customers,
    label: NAVIGATION_TEXTS.customers,
    icon: Users,
    hiddenForCrew: true,
  },
  account: {
    href: ROUTES.account,
    label: NAVIGATION_TEXTS.account,
    icon: UserRound,
  },
} satisfies Record<string, Section>;

/** A section is current in its path and under it. */
export function isCurrent(pathname: string, path: string): boolean {
  return pathname === path || pathname.startsWith(`${path}/`);
}
