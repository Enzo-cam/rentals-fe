"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { ROUTES } from "@/lib/routes";

import { useMe } from "../hooks/use-me";
import { isCurrent, SECTIONS, type Section } from "./sections";
import { NAVIGATION_TEXTS } from "./texts";

const BAR: Section[] = [
  SECTIONS.items,
  SECTIONS.customers,
  SECTIONS.bookings,
  SECTIONS.weekendSheet,
  SECTIONS.account,
];

/**
 * The sections of the app below 1024 px, fixed to the bottom of the screen where the thumb is; from there on
 * `AppSidebar` takes its place. The bar has no room for the availability, so Reservas also covers it, which is how a
 * booking starts. The crew does not get Clientes because the API answers 403 to them on the customers; until `GET /me`
 * answers, it is shown. Whoever uses it leaves room for it with `pb-16`, the height of the bar. Five sections only fit
 * centered at 360 px with `px-1` in the links and no gap: the text size is the brand's (`docs/brand.md`), so the width
 * is gained in the padding.
 */
export function AppNavigation() {
  const pathname = usePathname();
  const me = useMe(true);
  const isCrew = me.data?.role === "crew";

  return (
    <nav
      aria-label={NAVIGATION_TEXTS.label}
      className="fixed inset-x-0 bottom-0 z-10 h-16 border-t border-border bg-background lg:hidden"
    >
      <ul className="mx-auto flex h-full max-w-md items-center gap-0 px-2">
        {BAR.filter((section) => !(isCrew && section.hiddenForCrew)).map(
          ({ href, label, icon: Icon }) => {
            const current =
              isCurrent(pathname, href) ||
              (href === ROUTES.bookings &&
                isCurrent(pathname, ROUTES.availability));
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-sm ${
                    current
                      ? "bg-secondary font-semibold text-secondary-foreground"
                      : "text-muted-foreground"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-5" />
                  {label}
                </Link>
              </li>
            );
          },
        )}
      </ul>
    </nav>
  );
}
