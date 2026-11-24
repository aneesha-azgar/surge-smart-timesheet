"use client";

import Link from "next/link";
import { useMemo, useOptimistic, useState } from "react";
import { ArrowRight, CircleCheckBig, EyeOff, ListChecks } from "lucide-react";
import type { ActivitySource, SuggestionStatus } from "@/lib/domain/types";
import { formatLongDate } from "@/lib/domain/dates";
import { formatHours, pluralise } from "@/lib/domain/format";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Feedback";
import { Segmented } from "@/components/ui/Segmented";
import { SOURCE_META } from "@/components/ui/Identity";
import { buttonClasses } from "@/components/ui/Button";
import { cn } from "@/components/ui/cn";
import { ActivitySuggestionCard } from "./ActivitySuggestionCard";
import { useEmployeeActions } from "./EmployeeActions";

type View = "review" | "reviewed";
type SourceFilter = "all" | ActivitySource;

export function ActivityReviewCenter({ limit, standalone = false }: { limit?: number; standalone?: boolean }) {
  const { data, resolvedIds } = useEmployeeActions();
  const [view, setView] = useState<View>("review");
  const [source, setSource] = useState<SourceFilter>("all");
  const [showAll, setShowAll] = useState(false);
  const [overrides, applyOptimistic] = useOptimistic<Record<string, SuggestionStatus>, { id: string; status: SuggestionStatus }>(
    {},
    (state, update) => ({ ...state, [update.id]: update.status }),
  );

  const withStatus = useMemo(
    () => data.suggestions.map((s) => ({ suggestion: s, status: overrides[s.id] ?? s.status })),
    [data.suggestions, overrides],
  );
  const inReview = withStatus.filter(({ suggestion, status }) => status === "pending" || resolvedIds.has(suggestion.id));
  const reviewed = withStatus.filter(({ status }) => status !== "pending");
  const list = (view === "review" ? inReview : reviewed).filter(({ suggestion }) => source === "all" || suggestion.source === source);
  const visible = limit && !showAll ? list.slice(0, limit) : list;
  const hiddenCount = list.length - visible.length;
  const pendingCount = withStatus.filter(({ status }) => status === "pending").length;

  // Group by day in week order (data arrives sorted by date and start time):
  // earlier days are the ones people are most likely to have forgotten.
  const groups = useMemo(() => {
    const map = new Map<string, typeof visible>();
    for (const item of visible) {
      if (!map.has(item.suggestion.date)) map.set(item.suggestion.date, []);
      map.get(item.suggestion.date)!.push(item);
    }
    return [...map.entries()];
  }, [visible]);

  const sources: SourceFilter[] = ["all", "outlook", "jira", "github"];

  return (
    <Card id="activity-review" aria-labelledby="activity-review-title" className="scroll-mt-24">
      <CardHeader
        id="activity-review-title"
        icon={<ListChecks className="size-4" />}
        title="Smart activity review"
        description={
          pendingCount > 0
            ? `${pluralise(pendingCount, "suggestion")} from your connected tools this week. You decide what goes on your timesheet.`
            : "Suggestions from your connected tools. You decide what goes on your timesheet."
        }
        action={
          !standalone && (
            <Link href="/suggestions" className={buttonClasses("ghost", "sm", "", { forLink: true })}>
              Open full view
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          )
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
        <Segmented
          label="Suggestion status"
          value={view}
          onChange={(v) => {
            setView(v);
            setShowAll(false);
          }}
          options={[
            { value: "review", label: "To review", count: pendingCount },
            { value: "reviewed", label: "Reviewed", count: reviewed.length },
          ]}
        />
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by source">
          {sources.map((s) => {
            const active = source === s;
            const Icon = s === "all" ? null : SOURCE_META[s].icon;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                onClick={() => setSource(s)}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-pill border px-3 text-sm font-medium transition-colors duration-150",
                  active ? "border-panel bg-panel text-panel-foreground" : "border-border bg-card text-foreground hover:border-foreground/30 hover:text-heading",
                )}
              >
                {Icon && <Icon className="size-3.5" aria-hidden />}
                {s === "all" ? "All sources" : SOURCE_META[s].short}
              </button>
            );
          })}
        </div>
      </div>

      <div className="px-5 pt-4 pb-5">
        {data.hiddenSourceCount > 0 && view === "review" && (
          <p className="mb-3 flex items-center gap-2 text-sm text-foreground">
            <EyeOff className="size-4" aria-hidden />
            {pluralise(data.hiddenSourceCount, "suggestion")} hidden because you turned a source off.
            <Link href="/settings" className="font-medium text-heading underline underline-offset-2">
              Manage sources
            </Link>
          </p>
        )}

        {groups.length === 0 ? (
          view === "review" ? (
            <EmptyState
              icon={<CircleCheckBig className="size-5" />}
              title="You're all caught up"
              description={
                source === "all"
                  ? "Every suggestion this week has been reviewed. You can still add time manually."
                  : `No ${SOURCE_META[source as ActivitySource].short} suggestions waiting for review.`
              }
            />
          ) : (
            <EmptyState icon={<ListChecks className="size-5" />} title="Nothing reviewed yet" description="Accepted, edited and dismissed suggestions appear here." />
          )
        ) : (
          <div className="flex flex-col gap-5">
            {groups.map(([date, items]) => (
              <section key={date} aria-label={formatLongDate(date)}>
                <h3 className="mb-2 flex items-center gap-2 font-sans text-xs font-medium tracking-wide text-foreground uppercase">
                  {formatLongDate(date).replace(/ \d{4}$/, "")}
                  {date === data.today && (
                    <span className="rounded-pill bg-panel px-2 py-0.5 text-[11px] tracking-normal text-panel-foreground normal-case">Today</span>
                  )}
                </h3>
                <ul className="flex flex-col gap-2.5">
                  {items.map(({ suggestion, status }, i) => (
                    <ActivitySuggestionCard
                      key={suggestion.id}
                      suggestion={suggestion}
                      status={status}
                      editable={data.timesheet.editable}
                      onOptimistic={applyOptimistic}
                      enterDelay={Math.min(i, 6) * 40}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {hiddenCount > 0 && (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className={cn(buttonClasses("outline", "md", "", { forLink: true }), "mt-4 w-full")}
          >
            Show {pluralise(hiddenCount, "more suggestion")}
          </button>
        )}
        {view === "review" && pendingCount > 0 && data.pending.knownMinutes > 0 && (
          <p className="mt-4 text-xs text-muted-foreground">
            Meetings waiting for review add up to {formatHours(data.pending.knownMinutes)}. Jira and GitHub suggestions only count
            once you enter the time you spent.
          </p>
        )}
      </div>
    </Card>
  );
}
