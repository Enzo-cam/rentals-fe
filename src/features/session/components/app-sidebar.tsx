"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useMe } from "../hooks/use-me";
import { isCurrent, SECTIONS, type Section } from "./sections";
import { NAVIGATION_TEXTS } from "./texts";

const GROUPS: { id: string; label: string; sections: Section[] }[] = [
  {
    id: "menu-operation",
    label: NAVIGATION_TEXTS.operation,
    sections: [SECTIONS.weekendSheet, SECTIONS.bookings, SECTIONS.availability],
  },
  {
    id: "menu-catalog",
    label: NAVIGATION_TEXTS.catalog,
    sections: [SECTIONS.items, SECTIONS.customers],
  },
];

/** The border is there in every link, so the current one does not move the text. */
function linkClass(current: boolean): string {
  return `flex min-h-11 items-center gap-2.5 border-r-[3px] pr-3 pl-5 text-sm ${
    current
      ? "border-highlight bg-linear-to-r from-transparent to-highlight/26 font-bold text-sidebar-active [&_svg]:text-highlight"
      : "border-transparent text-sidebar-foreground/80 hover:text-sidebar-active"
  }`;
}

/**
 * The menu on the left from 1024 px, with the same sections by role as `AppNavigation`; the account is the name of the
 * user at the foot.
 * @see docs/diseno/2026-12-04-web-escritorio.md
 */
export function AppSidebar() {
  const pathname = usePathname();
  const me = useMe(true);
  const isCrew = me.data?.role === "crew";
  const account = SECTIONS.account;
  const onAccount = isCurrent(pathname, account.href);

  return (
    <nav
      aria-label={NAVIGATION_TEXTS.label}
      className="sticky top-0 hidden h-dvh w-56 shrink-0 flex-col overflow-y-auto bg-sidebar py-5 text-sidebar-foreground lg:flex"
    >
      <div className="px-5 pb-2">
        <p className="leading-tight font-bold break-words">
          {me.data?.business.name}
        </p>
        <p className="text-xs opacity-60">{NAVIGATION_TEXTS.product}</p>
      </div>
      {GROUPS.map((group) => (
        <div key={group.id}>
          <p
            id={group.id}
            className="px-5 pt-4 pb-1 text-xs tracking-widest uppercase opacity-50"
          >
            {group.label}
          </p>
          <ul aria-labelledby={group.id}>
            {group.sections
              .filter((section) => !(isCrew && section.hiddenForCrew))
              .map(({ href, label, icon: Icon }) => {
                const current = isCurrent(pathname, href);
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      aria-current={current ? "page" : undefined}
                      className={linkClass(current)}
                    >
                      <Icon aria-hidden="true" className="size-4" />
                      {label}
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
      <div className="mt-auto border-t border-sidebar-foreground/10 pt-2">
        <Link
          href={account.href}
          aria-current={onAccount ? "page" : undefined}
          className={linkClass(onAccount)}
        >
          <account.icon aria-hidden="true" className="size-4" />
          <span className="min-w-0 break-words">
            {me.data?.user.name ?? account.label}
          </span>
        </Link>
      </div>
    </nav>
  );
}
