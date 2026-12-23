import type {
  ClientSettings,
  SidebarActivityWindow,
  SidebarGroupBy,
  SidebarProjectSortOrder,
  SidebarRowDensity,
  SidebarSortBy,
} from "@t3tools/contracts/settings";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import { useNavigate } from "@tanstack/react-router";
import { msg, T, useGT, useMessages } from "gt-react";
import { CheckIcon, SlidersHorizontalIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { useShallow } from "zustand/react/shallow";

import { updateClientSettings, useClientSettings } from "~/hooks/useSettings";
import {
  Menu,
  MenuItem,
  MenuItemDetail,
  MenuPopup,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubPopup,
  MenuSubTrigger,
  MenuTrigger,
} from "../ui/menu";
import { SidebarHeaderIconButton } from "./SidebarThreadHeader";

type Label = Parameters<ReturnType<typeof useMessages>>[0];
type Options<Value extends string> = ReadonlyArray<{
  readonly value: Value;
  readonly label: Label;
}>;

export const SIDEBAR_GROUP_BY_OPTIONS: Options<SidebarGroupBy> = [
  { value: "project", label: msg({ context: "group sidebar threads by" })`Folder` },
  { value: "status", label: msg({ context: "group sidebar threads by" })`Status` },
  { value: "environment", label: msg({ context: "group sidebar threads by" })`Environment` },
  { value: "date", label: msg({ context: "group sidebar threads by" })`Date` },
  { value: "none", label: msg({ context: "group sidebar threads by: no groups" })`None` },
];

const SORT_BY_OPTIONS: Options<SidebarSortBy> = [
  { value: "updated_at", label: msg({ context: "sort sidebar threads by" })`Last message` },
  { value: "created_at", label: msg({ context: "sort sidebar threads by" })`Date created` },
  { value: "title", label: msg({ context: "sort sidebar threads by" })`Title` },
  { value: "manual", label: msg({ context: "sort sidebar threads by: drag order" })`Manual` },
];

const PROJECT_ORDER_OPTIONS: Options<SidebarProjectSortOrder> = [
  { value: "updated_at", label: msg({ context: "sort sidebar threads by" })`Last message` },
  { value: "created_at", label: msg({ context: "sort sidebar threads by" })`Date created` },
  { value: "manual", label: msg({ context: "sort sidebar threads by: drag order" })`Manual` },
];

export const SIDEBAR_ACTIVITY_OPTIONS: Options<SidebarActivityWindow> = [
  { value: "all", label: msg({ context: "sidebar activity filter" })`All time` },
  { value: "1d", label: msg({ context: "sidebar activity filter" })`Last 24 hours` },
  { value: "3d", label: msg({ context: "sidebar activity filter" })`Last 3 days` },
  { value: "7d", label: msg({ context: "sidebar activity filter" })`Last 7 days` },
  { value: "30d", label: msg({ context: "sidebar activity filter" })`Last 30 days` },
];

const DENSITY_OPTIONS: Options<SidebarRowDensity> = [
  { value: "compact", label: msg({ context: "sidebar row size" })`One line` },
  { value: "detailed", label: msg({ context: "sidebar row size" })`Detailed` },
];

const selectView = (settings: ClientSettings) => ({
  sidebarGroupBy: settings.sidebarGroupBy,
  sidebarSortBy: settings.sidebarSortBy,
  sidebarActivityWindow: settings.sidebarActivityWindow,
  sidebarRowDensity: settings.sidebarRowDensity,
  sidebarProjectSortOrder: settings.sidebarProjectSortOrder,
});

const DEFAULT_VIEW = selectView(DEFAULT_CLIENT_SETTINGS);

/** Only an ungrouped list has a drag order; a grouped one falls back to the default sort. */
export function resolveSidebarSortBy(
  settings: Pick<ClientSettings, "sidebarGroupBy" | "sidebarSortBy">,
): SidebarSortBy {
  return settings.sidebarSortBy === "manual" && settings.sidebarGroupBy !== "none"
    ? "updated_at"
    : settings.sidebarSortBy;
}

function ViewSubmenu<Value extends string>(props: {
  label: string;
  value: Value;
  options: Options<Value>;
  onChange: (value: Value) => void;
}) {
  const m = useMessages();
  const current = props.options.find((option) => option.value === props.value);
  return (
    <MenuSub>
      <MenuSubTrigger>
        <span className="flex min-w-0 flex-1 items-center">
          {props.label}
          <MenuItemDetail>{current ? m(current.label) : null}</MenuItemDetail>
        </span>
      </MenuSubTrigger>
      <MenuSubPopup>
        <MenuRadioGroup value={props.value} onValueChange={props.onChange}>
          {props.options.map((option) => (
            <MenuRadioItem key={option.value} value={option.value}>
              <span className="flex items-center gap-4">
                <span className="flex-1">{m(option.label)}</span>
                {option.value === props.value ? <CheckIcon aria-hidden /> : null}
              </span>
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
      </MenuSubPopup>
    </MenuSub>
  );
}

export function SidebarViewMenu(props: {
  onSetAllExpanded: ((expanded: boolean) => void) | null;
  onOpenChange?: ComponentProps<typeof Menu>["onOpenChange"];
}) {
  const gt = useGT();
  const navigate = useNavigate();
  const view = useClientSettings(useShallow(selectView));
  const isDefault = (Object.keys(DEFAULT_VIEW) as (keyof typeof DEFAULT_VIEW)[]).every(
    (key) => view[key] === DEFAULT_VIEW[key],
  );
  const { onSetAllExpanded } = props;
  return (
    <Menu onOpenChange={props.onOpenChange}>
      <MenuTrigger render={<SidebarHeaderIconButton label={gt`View options`} />}>
        <SlidersHorizontalIcon />
      </MenuTrigger>
      <MenuPopup align="start" className="min-w-64">
        <ViewSubmenu
          label={gt`Group by`}
          value={view.sidebarGroupBy}
          options={SIDEBAR_GROUP_BY_OPTIONS}
          onChange={(sidebarGroupBy) => updateClientSettings({ sidebarGroupBy })}
        />
        <ViewSubmenu
          label={gt`Sort by`}
          value={resolveSidebarSortBy(view)}
          options={
            view.sidebarGroupBy === "none"
              ? SORT_BY_OPTIONS
              : SORT_BY_OPTIONS.filter((option) => option.value !== "manual")
          }
          onChange={(sidebarSortBy) => updateClientSettings({ sidebarSortBy })}
        />
        {view.sidebarGroupBy === "project" ? (
          <ViewSubmenu
            label={gt`Folder order`}
            value={view.sidebarProjectSortOrder}
            options={PROJECT_ORDER_OPTIONS}
            onChange={(sidebarProjectSortOrder) =>
              updateClientSettings({ sidebarProjectSortOrder })
            }
          />
        ) : null}
        {resolveSidebarSortBy(view) === "manual" ? null : (
          <ViewSubmenu
            label={gt`Last activity`}
            value={view.sidebarActivityWindow}
            options={SIDEBAR_ACTIVITY_OPTIONS}
            onChange={(sidebarActivityWindow) => updateClientSettings({ sidebarActivityWindow })}
          />
        )}
        <ViewSubmenu
          label={gt`Rows`}
          value={view.sidebarRowDensity}
          options={DENSITY_OPTIONS}
          onChange={(sidebarRowDensity) => updateClientSettings({ sidebarRowDensity })}
        />
        <MenuSeparator />
        {onSetAllExpanded ? (
          <>
            <MenuItem onClick={() => onSetAllExpanded(true)}>
              <T>Expand all</T>
            </MenuItem>
            <MenuItem onClick={() => onSetAllExpanded(false)}>
              <T>Collapse all</T>
            </MenuItem>
            <MenuSeparator />
          </>
        ) : null}
        <MenuItem onClick={() => void navigate({ to: "/settings/archived" })}>
          <T>Archived threads</T>
        </MenuItem>
        <MenuItem disabled={isDefault} onClick={() => updateClientSettings(DEFAULT_VIEW)}>
          <T>Reset to default</T>
        </MenuItem>
      </MenuPopup>
    </Menu>
  );
}
