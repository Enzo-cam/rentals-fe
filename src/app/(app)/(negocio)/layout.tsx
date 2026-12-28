import type { ReactNode } from "react";

import { AppNavigation, AppSidebar } from "@/features/session";

/**
 * From 1024 px the menu is on the left; below, the bar is at the bottom and `pb-16` is its height, so it never covers
 * the last row or "Ver más".
 */
export default function BusinessLayout({ children }: { children: ReactNode }) {
  return (
    <div className="lg:flex">
      <AppSidebar />
      <div className="min-w-0 pb-16 lg:flex-1 lg:pb-0">{children}</div>
      <AppNavigation />
    </div>
  );
}
