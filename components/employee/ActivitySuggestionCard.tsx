"use client";

import { useId, useState, useTransition } from "react";
import {
  Check,
  ChevronDown,
  CircleDashed,
  CopyCheck,
  Pencil,
  ShieldCheck,
  TriangleExclamationPoint,
  Undo2,
  X,
} from "lucide-react";
import type { SuggestionView } from "@/lib/queries/views";
import type { Confidence, SuggestionStatus } from "@/lib/domain/types";
import { formatShortDate, formatTime } from "@/lib/domain/dates";
import { formatHours } from "@/lib/domain/format";
import {
  acceptSuggestionAction,
  markSuggestionCoveredAction,
  rejectSuggestionAction,
  undoSuggestionAction,
} from "@/lib/server/actions/timesheet";
import { Button } from "@/components/ui/Button";
import { Callout } from "@/components/ui/Feedback";
import { ProjectLabel, SOURCE_META, SourceIcon } from "@/components/ui/Identity";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/components/ui/cn";
import { useEmployeeActions } from "./EmployeeActions";

const CONFIDENCE: Record<Confidence, { label: string; tone: "success" | "neutral" | "warning"; icon: typeof Check }> = {
  high: { label: "High confidence", tone: "success", icon: Check },
  medium: { label: "Needs your time", tone: "neutral", icon: CircleDashed },
  low: { label: "Check before adding", tone: "warning", icon: TriangleExclamationPoint },
};

const RESOLVED_COPY: Record<Exclude<SuggestionStatus, "pending">, string> = {
  accepted: "Added",
  edited: "Edited and added",
  rejected: "Dismissed",
  duplicate: "Marked as already covered",
};

export function ActivitySuggestionCard({
  suggestion,
  status,
  editable,
  onOptimistic,
  enterDelay = 0,
}: {
  suggestion: SuggestionView;
  /** Status including any optimistic update. */
  status: SuggestionStatus;
  editable: boolean;
  onOptimistic: (update: { id: string; status: SuggestionStatus }) => void;
  enterDelay?: number;
}) {
  const { openEntry, markResolved, unmarkResolved } = useEmployeeActions();
  const toast = useToast();
  const [pending, startTransition] = useTransition();
  const [expanded, setExpanded] = useState(false);
  const [hours, setHours] = useState("");
  const [hoursError, setHoursError] = useState<string | null>(null);
  const detailsId = useId();
  const hoursId = useId();
  const meta = SOURCE_META[suggestion.source];
  const confidence = CONFIDENCE[suggestion.confidence];
  const needsDuration = suggestion.suggestedMinutes === null;
  const covered = suggestion.coveredBy;

  const undo = () =>
    startTransition(async () => {
      onOptimistic({ id: suggestion.id, status: "pending" });
      const result = await undoSuggestionAction({ suggestionId: suggestion.id });
      if (result.ok) unmarkResolved(suggestion.id);
      toast.show(result.ok ? result.message : result.error, { tone: result.ok ? "info" : "error" });
    });

  const run = (
    optimisticStatus: SuggestionStatus,
    action: () => Promise<{ ok: true; message: string } | { ok: false; error: string; fieldErrors?: Record<string, string> }>,
  ) =>
    startTransition(async () => {
      onOptimistic({ id: suggestion.id, status: optimisticStatus });
      const result = await action();
      if (result.ok) {
        markResolved(suggestion.id);
        toast.show(result.message, { action: { label: "Undo", onAction: undo } });
      } else if (result.fieldErrors?.minutes) {
        setHoursError(result.fieldErrors.minutes);
      } else {
        toast.show(result.error, { tone: "error" });
      }
    });

  const accept = () => run("accepted", () => acceptSuggestionAction({ suggestionId: suggestion.id }));
  const addWithHours = () => {
    const value = Number(hours);
    if (!hours || !Number.isFinite(value) || value <= 0) {
      setHoursError("Enter the hours you spent, e.g. 1.5");
      return;
    }
    if (Math.round(value * 60) % 15 !== 0) {
      setHoursError("Use 15-minute steps (0.25 h)");
      return;
    }
    setHoursError(null);
    run("edited", () => acceptSuggestionAction({ suggestionId: suggestion.id, edits: { hours } }));
  };
  const dismiss = () => run("rejected", () => rejectSuggestionAction({ suggestionId: suggestion.id, reason: "Not work" }));
  const markCovered = () => run("duplicate", () => markSuggestionCoveredAction({ suggestionId: suggestion.id }));

  /* ---------- Resolved (compact) state ---------- */
  if (status !== "pending") {
    const added = status === "accepted" || status === "edited";
    return (
      <li className="flex items-center gap-3 rounded-card border border-border bg-muted px-4 py-3 animate-fade">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-full",
            added ? "bg-success-tint text-success" : "bg-accent text-foreground",
          )}
          aria-hidden
        >
          {added ? <Check className="size-4" /> : status === "duplicate" ? <CopyCheck className="size-4" /> : <X className="size-4" />}
        </span>
        <p className="min-w-0 flex-1 text-sm text-foreground">
          <span className="font-medium text-heading">{RESOLVED_COPY[status]}</span>
          {added && suggestion.resultingMinutes ? ` · ${formatHours(suggestion.resultingMinutes)}` : ""}
          <span className="text-foreground"> · {suggestion.title}</span>
        </p>
        {editable && (
          <Button variant="ghost" size="sm" icon={<Undo2 className="size-4" aria-hidden />} onClick={undo} loading={pending}>
            Undo
          </Button>
        )}
      </li>
    );
  }

  /* ---------- Pending ---------- */
  return (
    <li
      className={cn(
        "rounded-card border bg-card animate-enter transition-[border-color,box-shadow,opacity] duration-200 hover:shadow-card",
        covered ? "border-warning/30" : "border-border",
        pending && "opacity-70",
      )}
      style={{ animationDelay: `${enterDelay}ms` }}
    >
      <article className="p-4" aria-label={`${meta.short} suggestion: ${suggestion.title}`}>
        <div className="flex gap-3">
          <SourceIcon source={suggestion.source} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <h4 className="min-w-0 font-sans text-[15px] font-medium text-heading">{suggestion.title}</h4>
              <StatusBadge size="sm" tone={confidence.tone} icon={confidence.icon} label={confidence.label} />
            </div>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-foreground">
              <span>{meta.short}</span>
              <span aria-hidden>·</span>
              <span>
                {formatShortDate(suggestion.date)}
                {suggestion.start && `, ${formatTime(suggestion.start)}`}
                {suggestion.end && ` – ${formatTime(suggestion.end)}`}
              </span>
              {suggestion.project && (
                <>
                  <span aria-hidden>·</span>
                  <ProjectLabel project={suggestion.project} />
                </>
              )}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">{suggestion.reason}</p>
          </div>
        </div>

        {covered && (
          <Callout tone="warning" className="mt-3" icon={<CopyCheck className="size-4" />} title="Possibly already logged">
            &ldquo;{covered.taskLabel}&rdquo; · {formatHours(covered.minutes)} on {formatShortDate(covered.date)}. Adding this again
            would count the same work twice.
          </Callout>
        )}

        {editable ? (
          <div className="mt-4 flex flex-wrap items-end gap-2">
            {covered ? (
              <>
                <Button variant="dark" size="sm" onClick={markCovered} loading={pending} icon={<CopyCheck className="size-4" aria-hidden />}>
                  Mark as covered
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openEntry({ mode: "suggestion", suggestion, logSeparately: true })}
                  disabled={pending}
                >
                  Log separately
                </Button>
              </>
            ) : needsDuration ? (
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addWithHours();
                }}
              >
                <div className="flex flex-col gap-1">
                  <label htmlFor={hoursId} className="text-xs font-medium text-foreground">
                    Time you actually spent
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={hoursId}
                      type="number"
                      inputMode="decimal"
                      min={0.25}
                      max={24}
                      step={0.25}
                      placeholder="0.0"
                      value={hours}
                      onChange={(e) => {
                        setHours(e.target.value);
                        setHoursError(null);
                      }}
                      aria-invalid={hoursError ? true : undefined}
                      aria-describedby={hoursError ? `${hoursId}-error` : undefined}
                      className={cn(
                        "h-8 w-20 rounded-control border bg-card px-2 text-sm text-input-foreground focus:outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/10",
                        hoursError ? "border-destructive" : "border-border",
                      )}
                    />
                    <span className="text-sm text-foreground">hours</span>
                    <Button variant="dark" size="sm" type="submit" loading={pending}>
                      Add
                    </Button>
                  </div>
                </div>
              </form>
            ) : (
              <Button variant="dark" size="sm" onClick={accept} loading={pending} icon={<Check className="size-4" aria-hidden />}>
                Accept {formatHours(suggestion.suggestedMinutes!)}
              </Button>
            )}
            {!covered && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => openEntry({ mode: "suggestion", suggestion })}
                disabled={pending}
                icon={<Pencil className="size-3.5" aria-hidden />}
              >
                Edit
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={dismiss} disabled={pending} icon={<X className="size-4" aria-hidden />}>
              Dismiss
            </Button>
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={detailsId}
              onClick={() => setExpanded((v) => !v)}
              className="ml-auto inline-flex h-8 items-center gap-1 rounded-control px-2 text-sm font-medium text-foreground hover:bg-accent hover:text-heading"
            >
              Why this suggestion?
              <ChevronDown className={cn("size-4 transition-transform duration-200", expanded && "rotate-180")} aria-hidden />
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">This week is submitted - suggestions can no longer be added.</p>
        )}
        {hoursError && (
          <p id={`${hoursId}-error`} role="alert" className="mt-1.5 text-xs font-medium text-destructive">
            {hoursError}
          </p>
        )}

        <div id={detailsId} className="surge-collapse" data-open={expanded}>
          <div>
            <div className="mt-4 grid gap-4 rounded-control border border-border bg-muted p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="font-medium text-heading">Signals we found</p>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-foreground">
                  {suggestion.signals.map((signal) => (
                    <li key={signal}>{signal}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2 text-foreground">
                <p>
                  <span className="font-medium text-heading">Duration: </span>
                  {suggestion.durationBasis === "calendar_event"
                    ? "taken from the calendar event's start and end time."
                    : "not known. Jira and GitHub show that activity happened, not how long it took."}
                </p>
                <p>
                  <span className="font-medium text-heading">Reference: </span>
                  {suggestion.sourceRef}
                </p>
                <p className="flex gap-1.5">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>{meta.what}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </article>
    </li>
  );
}
