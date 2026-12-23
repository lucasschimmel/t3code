import type { EnvironmentId } from "@t3tools/contracts";
import type {
  SidebarActivityWindow,
  SidebarGroupBy,
  SidebarSortBy,
} from "@t3tools/contracts/settings";
import type { EnvironmentThreadShell } from "./models.ts";
import { resolveProjectFolderDot } from "./threadListLayout.ts";
import {
  getThreadSortTimestamp,
  resolveThreadActivityTimestamp,
  toSortableTimestamp,
} from "./threadSort.ts";

const DAY_MS = 24 * 60 * 60 * 1000;

const ACTIVITY_WINDOW_DAYS = { "1d": 1, "3d": 3, "7d": 7, "30d": 30 } as const;

const THREAD_STATUS_BUCKETS = ["attention", "failed", "working", "unread", "idle"] as const;
export type ThreadStatusBucket = (typeof THREAD_STATUS_BUCKETS)[number];

const THREAD_DATE_BUCKETS = ["today", "yesterday", "week", "month", "older"] as const;
export type ThreadDateBucket = (typeof THREAD_DATE_BUCKETS)[number];

export type ThreadBucketId =
  | { readonly kind: "status"; readonly id: ThreadStatusBucket }
  | { readonly kind: "date"; readonly id: ThreadDateBucket }
  | { readonly kind: "environment"; readonly id: EnvironmentId }
  | { readonly kind: "none"; readonly id: "all" };

export interface ThreadBucket<T> {
  readonly bucket: ThreadBucketId;
  readonly threads: readonly T[];
}

function resolveThreadStatusBucket(
  thread: EnvironmentThreadShell,
  lastVisitedAt = thread.lastVisitedAt ?? undefined,
): ThreadStatusBucket {
  return resolveProjectFolderDot([{ ...thread, lastVisitedAt }]) ?? "idle";
}

function startOfLocalDay(nowMs: number, daysAgo: number) {
  // oxlint-disable-next-line effecttsgo/global-date -- the device's local calendar, outside any Effect.
  const day = new Date(nowMs);
  // Calendar days, not 24-hour steps, so a daylight saving change cannot shift a boundary.
  day.setHours(0, 0, 0, 0);
  day.setDate(day.getDate() - daysAgo);
  return day.getTime();
}

/** When the date buckets of `nowMs` stop being right. */
export function nextLocalDay(nowMs: number) {
  return startOfLocalDay(nowMs, -1);
}

function resolveThreadDateBucket(timestampMs: number, nowMs: number): ThreadDateBucket {
  if (timestampMs >= startOfLocalDay(nowMs, 0)) return "today";
  if (timestampMs >= startOfLocalDay(nowMs, 1)) return "yesterday";
  if (timestampMs >= startOfLocalDay(nowMs, 7)) return "week";
  if (timestampMs >= startOfLocalDay(nowMs, 30)) return "month";
  return "older";
}

/** Hides threads idle for longer than the window. Work that runs or needs the user always stays. */
export function filterThreadsByActivity<T extends EnvironmentThreadShell>(
  threads: readonly T[],
  window: SidebarActivityWindow,
  nowMs: number,
  keep: (thread: T) => boolean,
): readonly T[] {
  if (window === "all") return threads;
  const cutoffMs = nowMs - ACTIVITY_WINDOW_DAYS[window] * DAY_MS;
  return threads.filter((thread) => {
    if (keep(thread)) return true;
    const activeAt = toSortableTimestamp(resolveThreadActivityTimestamp(thread) ?? undefined);
    if (activeAt === null || activeAt >= cutoffMs) return true;
    const status = resolveThreadStatusBucket(thread);
    return status === "attention" || status === "working";
  });
}

/** `threads` arrive newest message first, the order "updated_at" keeps. */
export function sortArrangedThreads<T extends EnvironmentThreadShell>(
  threads: readonly T[],
  sortBy: SidebarSortBy,
): readonly T[] {
  if (sortBy === "title") {
    return [...threads].sort((left, right) =>
      left.title.localeCompare(right.title, undefined, { numeric: true, sensitivity: "base" }),
    );
  }
  if (sortBy !== "created_at") return threads;
  return [...threads].sort(
    (left, right) =>
      getThreadSortTimestamp(right, "created_at") - getThreadSortTimestamp(left, "created_at"),
  );
}

/** Splits sorted threads for a grouping other than by project. Empty buckets are left out. */
export function bucketThreads<T extends EnvironmentThreadShell>(input: {
  readonly threads: readonly T[];
  readonly groupBy: Exclude<SidebarGroupBy, "project">;
  readonly sortBy: SidebarSortBy;
  readonly environmentIds: readonly EnvironmentId[];
  readonly nowMs: number;
  /** The client's own read time, which can be ahead of the one the server sent. */
  readonly lastVisitedAtOf: (thread: T) => string | undefined;
}): ThreadBucket<T>[] {
  const { threads, groupBy, nowMs } = input;
  const collect = <Id extends string>(
    ids: readonly Id[],
    idOf: (thread: T) => Id,
    bucketOf: (id: Id) => ThreadBucketId,
  ) => {
    const byId = new Map<Id, T[]>(ids.map((id) => [id, []]));
    for (const thread of threads) {
      const id = idOf(thread);
      const listed = byId.get(id);
      if (listed) listed.push(thread);
      else byId.set(id, [thread]);
    }
    return [...byId]
      .filter(([, listed]) => listed.length > 0)
      .map(([id, listed]) => ({ bucket: bucketOf(id), threads: listed }));
  };
  switch (groupBy) {
    case "status":
      return collect(
        THREAD_STATUS_BUCKETS,
        (thread) => resolveThreadStatusBucket(thread, input.lastVisitedAtOf(thread)),
        (id) => ({ kind: "status", id }),
      );
    case "date": {
      const timestamp = input.sortBy === "created_at" ? "created_at" : "updated_at";
      return collect(
        THREAD_DATE_BUCKETS,
        (thread) => resolveThreadDateBucket(getThreadSortTimestamp(thread, timestamp), nowMs),
        (id) => ({ kind: "date", id }),
      );
    }
    case "environment":
      return collect(
        input.environmentIds,
        (thread) => thread.environmentId,
        (id) => ({ kind: "environment", id }),
      );
    case "none":
      return threads.length === 0 ? [] : [{ bucket: { kind: "none", id: "all" }, threads }];
  }
}
