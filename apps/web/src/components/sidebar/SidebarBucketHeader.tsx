import type {
  ThreadBucketId,
  ThreadDateBucket,
  ThreadStatusBucket,
} from "@t3tools/client-runtime/state/thread-arrangement";
import type { EnvironmentMachineKind } from "@t3tools/contracts";
import { msg, useMessages } from "gt-react";
import { ChevronDownIcon } from "lucide-react";

import { cn } from "~/lib/utils";
import { textDirection } from "~/textDirection";
import { EnvironmentMachineIcon } from "../EnvironmentMachineIcon";

const STATUS_BUCKETS = {
  attention: {
    label: msg({ context: "sidebar group: threads waiting for the user" })`Needs you`,
    dot: "bg-warning",
  },
  failed: { label: msg({ context: "sidebar group: thread status" })`Failed`, dot: "bg-error" },
  working: { label: msg({ context: "sidebar group: thread status" })`Working`, dot: "bg-info" },
  unread: {
    label: msg({ context: "sidebar group: finished threads the user has not opened" })`Done`,
    dot: "bg-success",
  },
  idle: {
    label: msg({ context: "sidebar group: threads with nothing new" })`Idle`,
    dot: "bg-sidebar-muted-foreground/40",
  },
} as const satisfies Record<ThreadStatusBucket, unknown>;

const DATE_BUCKET_LABELS = {
  today: msg({ context: "sidebar group" })`Today`,
  yesterday: msg({ context: "sidebar group" })`Yesterday`,
  week: msg({ context: "sidebar group" })`Last 7 days`,
  month: msg({ context: "sidebar group" })`Last 30 days`,
  older: msg({ context: "sidebar group" })`Older`,
} as const satisfies Record<ThreadDateBucket, unknown>;

/** The bucket's sidebar tree row; its thread rows name it as their parent. */
export function sidebarBucketRowId(bucket: ThreadBucketId) {
  return `bucket:${bucket.kind}:${bucket.id}`;
}

/** Heads the threads of one status, day range or machine. */
export function SidebarBucketHeader(props: {
  bucket: Exclude<ThreadBucketId, { kind: "none" }>;
  count: number;
  collapsed: boolean;
  environmentLabel: string | null;
  environmentMachine: EnvironmentMachineKind;
  onToggle: () => void;
}) {
  const m = useMessages();
  const { bucket } = props;
  const label =
    bucket.kind === "status"
      ? m(STATUS_BUCKETS[bucket.id].label)
      : bucket.kind === "date"
        ? m(DATE_BUCKET_LABELS[bucket.id])
        : (props.environmentLabel ?? bucket.id);
  return (
    <li data-testid="sidebar-bucket" className="mt-2 list-none first:mt-0">
      <button
        type="button"
        data-sidebar-row={sidebarBucketRowId(bucket)}
        aria-expanded={!props.collapsed}
        onClick={props.onToggle}
        className="flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-(--control-radius) px-(--sidebar-row-content-inset) text-left text-xs font-medium text-sidebar-muted-foreground outline-none hover:bg-sidebar-row-hover hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        {bucket.kind === "status" ? (
          <span aria-hidden className="flex size-4 shrink-0 items-center justify-center">
            <span className={cn("size-1.5 rounded-full", STATUS_BUCKETS[bucket.id].dot)} />
          </span>
        ) : bucket.kind === "environment" ? (
          <EnvironmentMachineIcon
            aria-hidden
            kind={props.environmentMachine}
            className="size-4 shrink-0"
          />
        ) : null}
        <span className="min-w-0 flex-1 truncate" dir={textDirection(label)}>
          {label}
        </span>
        <span className="font-normal tabular-nums">{props.count}</span>
        <ChevronDownIcon
          aria-hidden
          className={cn("size-3 shrink-0 transition-transform", props.collapsed && "-rotate-90")}
        />
      </button>
    </li>
  );
}
