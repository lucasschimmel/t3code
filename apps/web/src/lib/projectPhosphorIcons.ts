// Phosphor versions of the project icons the picker suggests and the interface does not use.
import * as Phosphor from "@phosphor-icons/react";
import type { LucideIcon } from "lucide-react";
import { phosphorAsLucide } from "./phosphorAsLucide";

export const projectPhosphorIcons: Readonly<Record<string, LucideIcon>> = {
  briefcase: phosphorAsLucide("briefcase", Phosphor.BriefcaseIcon),
  kanban: phosphorAsLucide("kanban", Phosphor.KanbanIcon),
  "clipboard-list": phosphorAsLucide("clipboard-list", Phosphor.ClipboardTextIcon),
  flag: phosphorAsLucide("flag", Phosphor.FlagIcon),
  trophy: phosphorAsLucide("trophy", Phosphor.TrophyIcon),
  "chart-line": phosphorAsLucide("chart-line", Phosphor.ChartLineIcon),
  "chart-pie": phosphorAsLucide("chart-pie", Phosphor.ChartPieSliceIcon),
  megaphone: phosphorAsLucide("megaphone", Phosphor.MegaphoneIcon),
  handshake: phosphorAsLucide("handshake", Phosphor.HandshakeIcon),
  braces: phosphorAsLucide("braces", Phosphor.BracketsCurlyIcon),
  "git-pull-request": phosphorAsLucide("git-pull-request", Phosphor.GitPullRequestIcon),
  // oxlint-disable-next-line t3code/no-sparkles-icon -- A project icon the user picks, not a control.
  sparkles: phosphorAsLucide("sparkles", Phosphor.SparkleIcon),
  puzzle: phosphorAsLucide("puzzle", Phosphor.PuzzlePieceIcon),
  "cloud-cog": phosphorAsLucide("cloud-cog", Phosphor.CloudCheckIcon),
  "file-code": phosphorAsLucide("file-code", Phosphor.FileCodeIcon),
  "notebook-pen": phosphorAsLucide("notebook-pen", Phosphor.NotebookIcon),
  flame: phosphorAsLucide("flame", Phosphor.FlameIcon),
  heart: phosphorAsLucide("heart", Phosphor.HeartIcon),
  bell: phosphorAsLucide("bell", Phosphor.BellIcon),
  rocket: phosphorAsLucide("rocket", Phosphor.RocketIcon),
  cog: phosphorAsLucide("cog", Phosphor.GearIcon),
  key: phosphorAsLucide("key", Phosphor.KeyIcon),
  "pen-tool": phosphorAsLucide("pen-tool", Phosphor.PenNibIcon),
  music: phosphorAsLucide("music", Phosphor.MusicNotesIcon),
  "gamepad-2": phosphorAsLucide("gamepad-2", Phosphor.GameControllerIcon),
  gift: phosphorAsLucide("gift", Phosphor.GiftIcon),
  coffee: phosphorAsLucide("coffee", Phosphor.CoffeeIcon),
  "shopping-bag": phosphorAsLucide("shopping-bag", Phosphor.ShoppingBagIcon),
  "layers-3": phosphorAsLucide("layers-3", Phosphor.StackIcon),
  house: phosphorAsLucide("house", Phosphor.HouseIcon),
  map: phosphorAsLucide("map", Phosphor.MapTrifoldIcon),
  compass: phosphorAsLucide("compass", Phosphor.CompassIcon),
  plane: phosphorAsLucide("plane", Phosphor.AirplaneIcon),
  leaf: phosphorAsLucide("leaf", Phosphor.LeafIcon),
};
