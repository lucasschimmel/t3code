// Import lazily: one chunk avoids lucide-react/dynamic emitting about 1,900 icon chunks.
import * as Lucide from "lucide-react/original";
import type { LucideIcon } from "lucide-react";
import * as InterfaceIcons from "./interfaceIcons";
import { projectPhosphorIcons } from "./projectPhosphorIcons";

const iconExports: Record<string, unknown> = { ...Lucide, ...InterfaceIcons };

// Match Lucide export naming to resolve deprecated aliases saved by older overrides.
function toPascalName(name: string): string {
  return name
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

// Lucide digit names can differ from this inverse; both forms resolve through toPascalName.
function toKebabName(pascalName: string): string {
  return (pascalName.match(/[A-Z][a-z]*|[0-9]+[a-z]*/g) ?? []).join("-").toLowerCase();
}

export const lucideIconNames: ReadonlyArray<string> = Object.keys(Lucide.icons).map(toKebabName);

export function lucideIconByName(name: string): LucideIcon | undefined {
  // Only icons carry the suffix, so this never resolves to another Lucide export.
  const icon = projectPhosphorIcons[name] ?? iconExports[`${toPascalName(name)}Icon`];
  return icon as LucideIcon | undefined;
}
