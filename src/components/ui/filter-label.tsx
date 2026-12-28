import type { ComponentProps } from "react";

import { Label } from "./label";

/** The small label above a filter; the labels of the forms stay as `Label`. */
export function FilterLabel(props: ComponentProps<typeof Label>) {
  return (
    <Label className="text-xs font-semibold text-muted-foreground" {...props} />
  );
}
