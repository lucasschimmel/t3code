import type { ReactNode } from "react";

import { cn } from "../lib/utils";
import { THREAD_DETAILS_PANEL_LABEL_CLASS } from "./chat/threadDetailsPanelStyles";

export function ComposerContextLabel({
  children,
  displayMode = "toolbar",
  keepWhenCompact = false,
}: {
  children: ReactNode;
  displayMode?: "toolbar" | "panel";
  /** Truncates instead of collapsing to the icon; "wide" still collapses in a phone-width composer. */
  keepWhenCompact?: boolean | "wide";
}) {
  const collapses = displayMode === "toolbar" && keepWhenCompact === false;
  const collapsesWhenNarrow = displayMode === "toolbar" && keepWhenCompact === "wide";
  return (
    <span
      data-composer-label
      className={cn(
        "min-w-0",
        displayMode === "panel"
          ? "flex-1 overflow-x-clip overflow-y-visible text-left"
          : "max-w-[9rem]",
        collapses && "group-data-[compact]/composer-context:max-w-0",
        collapsesWhenNarrow &&
          "@max-xl/composer-surface:group-data-[compact]/composer-context:invisible @max-xl/composer-surface:group-data-[compact]/composer-context:max-w-0",
      )}
    >
      <span
        data-composer-label-motion
        className={cn(
          "block w-full min-w-0 truncate",
          THREAD_DETAILS_PANEL_LABEL_CLASS,
          displayMode === "toolbar" && "max-w-[9rem]",
          collapses &&
            "transition-opacity duration-180 ease-drawer group-data-[compact]/composer-context:opacity-0 motion-reduce:transition-none",
        )}
      >
        {children}
      </span>
    </span>
  );
}
