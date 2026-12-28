import { Search } from "lucide-react";
import type { ComponentProps } from "react";

import { Input } from "./input";

/** A search field with its line icon. */
export function SearchInput(props: ComponentProps<typeof Input>) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input {...props} className="pl-9" />
    </div>
  );
}
