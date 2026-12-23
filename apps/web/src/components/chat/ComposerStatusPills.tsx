import { useAtomValue } from "@effect/atom-react";
import type { ContextWindowSnapshot } from "@t3tools/client-runtime/state/context-window";
import { resolveProvidersForCwd } from "@t3tools/client-runtime/providerSkills";
import type { EnvironmentId } from "@t3tools/contracts";
import { limitsNotice } from "@t3tools/shared/usageLimitsCopy";
import { Link } from "@tanstack/react-router";
import { useGT, useMessages } from "gt-react";
import { ArrowDownIcon, ArrowUpIcon, DatabaseIcon, FileDiffIcon, GaugeIcon } from "lucide-react";
import type { ReactNode } from "react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useClientSettings } from "../../hooks/useSettings";
import { useFormattingLocale } from "../../i18n/I18nProvider";
import { formatContextWindowTokens } from "../../lib/contextWindow";
import { cn } from "../../lib/utils";
import { EMPTY_SERVER_PROVIDERS, serverEnvironment } from "../../state/server";
import { useEnvironmentQuery } from "../../state/query";
import { vcsEnvironment } from "../../state/vcs";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { limitReading, openUsageLimits, type ThreadDetailsUsageInput } from "./ThreadDetailsUsage";
import { resolveThreadDetailsLimits } from "./ThreadDetailsUsage.logic";

const TONES = {
  green: "bg-emerald-200 text-emerald-950 dark:bg-emerald-300",
  teal: "bg-teal-200 text-teal-950 dark:bg-teal-300",
  mauve: "bg-violet-200 text-violet-950 dark:bg-violet-300",
  blue: "bg-sky-200 text-sky-950 dark:bg-sky-300",
  amber: "bg-amber-200 text-amber-950 dark:bg-amber-300",
  red: "bg-red-200 text-red-950 dark:bg-red-300",
  grey: "bg-neutral-200 text-neutral-900 dark:bg-neutral-300",
} as const;

const PILL_CLASS =
  "inline-flex h-5 shrink-0 items-stretch overflow-hidden rounded-full text-2xs font-medium whitespace-nowrap tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

function Segment({
  tone,
  children,
}: {
  readonly tone: keyof typeof TONES;
  readonly children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-1.5 first:ps-2 last:pe-2 [&_svg]:size-3",
        TONES[tone],
      )}
    >
      {children}
    </span>
  );
}

function ContextPill({ usage }: { readonly usage: ContextWindowSnapshot }) {
  const gt = useGT();
  const locale = useFormattingLocale();
  const max = usage.maxTokens != null && usage.maxTokens > 0 ? usage.maxTokens : null;
  const used =
    max !== null && usage.usedPercentage !== null
      ? Math.round(Math.max(0, Math.min(100, usage.usedPercentage)))
      : null;
  const usedTokens = formatContextWindowTokens(usage.usedTokens, locale);
  const input = usage.inputTokens ?? 0;
  const cached = usage.cachedInputTokens ?? 0;
  const cachePercent =
    cached > 0 && cached <= input ? Math.min(100, Math.round((cached / input) * 100)) : null;
  const title =
    used !== null ? gt`Context: ${{ used }}% used` : gt`Context: ${{ usedTokens }} tokens used`;
  const cacheDetail =
    cachePercent !== null
      ? gt`Input: ${{ tokens: input.toLocaleString(locale) }}, ${{ cached: cached.toLocaleString(locale) }} cached`
      : null;
  return (
    <SharedTooltipTrigger
      render={
        <span
          role="img"
          aria-label={cacheDetail ? `${title}. ${cacheDetail}` : title}
          className={PILL_CLASS}
        />
      }
      label={
        <div className="flex flex-col gap-0.5">
          <span>{title}</span>
          {cacheDetail ? <span className="text-muted-foreground">{cacheDetail}</span> : null}
        </div>
      }
    >
      <Segment tone={used === null || used < 80 ? "green" : used < 90 ? "amber" : "red"}>
        <GaugeIcon aria-hidden />
        {used !== null ? <span className="font-semibold">{used}%</span> : null}
        <span className={cn(used !== null && "opacity-70")}>
          {max !== null ? `${usedTokens}/${formatContextWindowTokens(max, locale)}` : usedTokens}
        </span>
      </Segment>
      {cachePercent !== null ? (
        <Segment tone="teal">
          <DatabaseIcon aria-hidden />
          {cachePercent}%
        </Segment>
      ) : null}
    </SharedTooltipTrigger>
  );
}

function LimitPill({
  reading,
  showUsed,
}: {
  readonly reading: ReturnType<typeof limitReading>;
  readonly showUsed: boolean;
}) {
  const gt = useGT();
  const { window, displayed, left, timeLeft, tone } = reading;
  const title = showUsed
    ? gt`${{ label: window.label }}: ${{ used: displayed }}% used`
    : gt`${{ label: window.label }}: ${{ left }}% left`;
  const windowLeft = timeLeft === null ? null : gt`${{ timeLeft }}% of the window left`;
  // Positive when more of the allowance is left than of the window it has to last.
  const margin = timeLeft === null ? 0 : Math.round(left - timeLeft);
  return (
    <SharedTooltipTrigger
      render={
        <Link
          to="/usage"
          onClick={openUsageLimits}
          aria-label={windowLeft ? `${title}. ${windowLeft}` : title}
          className={PILL_CLASS}
        />
      }
      label={
        <div className="flex flex-col gap-0.5">
          <span>{title}</span>
          {windowLeft ? <span className="text-muted-foreground">{windowLeft}</span> : null}
          <span className="text-muted-foreground">{gt`Open usage`}</span>
        </div>
      }
    >
      <Segment
        tone={
          tone === "error"
            ? "red"
            : tone === "warning"
              ? "amber"
              : window.kind === "session"
                ? "blue"
                : "mauve"
        }
      >
        <span className="max-w-20 truncate opacity-70">{window.label}</span>
        <span className="font-semibold">{displayed}%</span>
      </Segment>
      {margin !== 0 ? (
        <Segment tone={margin > 0 ? "green" : "amber"}>
          {margin > 0 ? <ArrowUpIcon aria-hidden /> : <ArrowDownIcon aria-hidden />}
          {Math.abs(margin)}
        </Segment>
      ) : null}
    </SharedTooltipTrigger>
  );
}

/** The live numbers under the composer: context, plan limits and uncommitted lines. */
export function ComposerStatusPills({
  environmentId,
  cwd,
  usage,
  statusCwd,
  onOpenChanges,
}: {
  readonly environmentId: EnvironmentId;
  readonly cwd: string | null;
  readonly usage: ThreadDetailsUsageInput;
  /** The Git checkout whose uncommitted lines to count; null hides them. */
  readonly statusCwd: string | null;
  readonly onOpenChanges: () => void;
}) {
  const gt = useGT();
  const m = useMessages();
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const providers = resolveProvidersForCwd(
    useAtomValue(serverEnvironment.providersValueAtom(environmentId)) ?? EMPTY_SERVER_PROVIDERS,
    cwd,
  );
  const now = Date.parse(`${useNowMinute()}:00Z`);
  const limits = resolveThreadDetailsLimits(
    usage.providerInstanceId,
    usage.model,
    providers,
    usage.sources,
    now,
  );
  const windows =
    limits === null
      ? []
      : limits.kind === "pool"
        ? limits.windows
        : limitsNotice(limits.limits, m)
          ? []
          : limits.limits.windows;
  // One pill per kind; the details panel lists the model-specific windows.
  const shown = [
    windows.find((window) => window.kind === "session"),
    windows.find((window) => window.kind === "weekly") ??
      windows.find((window) => window.kind === "monthly"),
  ].filter((window) => window !== undefined);
  const changes =
    useEnvironmentQuery(
      statusCwd === null
        ? null
        : vcsEnvironment.status({ environmentId, input: { cwd: statusCwd } }),
    ).data?.workingTree ?? null;
  const hasChanges = changes !== null && changes.insertions + changes.deletions > 0;
  if (usage.contextWindow === null && shown.length === 0 && !hasChanges) return null;

  return (
    <div data-composer-status-pills className="flex flex-wrap items-center gap-1 px-2.5 pb-2">
      {usage.contextWindow ? <ContextPill usage={usage.contextWindow} /> : null}
      {shown.map((window) => (
        <LimitPill
          key={`${window.kind}:${window.id}`}
          reading={limitReading(window, now, showUsed)}
          showUsed={showUsed}
        />
      ))}
      {hasChanges ? (
        <SharedTooltipTrigger
          render={
            <button
              type="button"
              onClick={onOpenChanges}
              aria-label={`${gt`Uncommitted`}: +${changes.insertions} −${changes.deletions}`}
              className={cn(PILL_CLASS, "cursor-pointer")}
            />
          }
          label={gt`Uncommitted`}
        >
          <Segment tone="grey">
            <FileDiffIcon aria-hidden />
            <span className="font-semibold">+{changes.insertions}</span>
            <span className="opacity-70">−{changes.deletions}</span>
          </Segment>
        </SharedTooltipTrigger>
      ) : null}
    </div>
  );
}
