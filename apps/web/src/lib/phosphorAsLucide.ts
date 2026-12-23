import type { Icon, IconWeight } from "@phosphor-icons/react";
import { createElement, forwardRef } from "react";
import type { LucideIcon } from "lucide-react/original";

const LUCIDE_SIZE = 24;
const PHOSPHOR_GRID = 256;
const BOLD_STROKE_WIDTH = 2.25;
const CUTOUT_STROKE_WIDTH = 2;

const FILLED = /(?:^|\s)fill-current(?=\s|$)/;
const CUTOUT = /(?:^|\s)fill-background(?=\s|$)/;
const STROKE_WIDTH = /(?:^|\s)(?:stroke-\d+|\[stroke-width:[^\]]+\])(?=\s|$)/g;
const STROKE_COLOR = /(^|\s)stroke-(current|[a-z-]*foreground)(?=\s|$)/g;

const toPhosphorGrid = (strokeWidth: number) => (strokeWidth * PHOSPHOR_GRID) / LUCIDE_SIZE;

/**
 * Phosphor glyphs are filled shapes, Lucide's are strokes: translate the stroke styling that call
 * sites use into a Phosphor weight and a text color.
 */
export function phosphorAsLucide(
  name: string,
  PhosphorIcon: Icon,
  options: { readonly mirrored?: boolean } = {},
): LucideIcon {
  const Component: LucideIcon = forwardRef(
    (
      {
        className = "",
        size = LUCIDE_SIZE,
        color = "currentColor",
        strokeWidth,
        absoluteStrokeWidth: _,
        fill,
        ...props
      },
      ref,
    ) => {
      const cutout = CUTOUT.test(className);
      const filled = cutout || fill === "currentColor" || FILLED.test(className);
      const width = Number(strokeWidth ?? 0);
      const weight: IconWeight = filled ? "fill" : width >= BOLD_STROKE_WIDTH ? "bold" : "regular";
      const labelled =
        props.children || props.role || props["aria-label"] || props["aria-labelledby"];
      const styles = className
        .replace(STROKE_WIDTH, "")
        .replace(STROKE_COLOR, (_match, space: string, color: string) => `${space}text-${color}`);
      return createElement(PhosphorIcon, {
        ...(labelled ? {} : { "aria-hidden": true }),
        ...props,
        ...(cutout ? { stroke: "currentColor" } : {}),
        ...(cutout || width > 0
          ? { strokeWidth: toPhosphorGrid(cutout ? CUTOUT_STROKE_WIDTH : width) }
          : {}),
        ref,
        size,
        color,
        weight,
        mirrored: options.mirrored ?? false,
        className: `lucide lucide-${name} ${styles}`.trim(),
      });
    },
  );
  Component.displayName = name;
  return Component;
}
