"use client";

import { useId, type KeyboardEvent } from "react";
import { cn } from "./cn";

/**
 * Segmented filter (ARIA radio group with roving focus). Arrow keys move
 * between options.
 */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
}: {
  options: { value: T; label: string; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
  const id = useId();
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (index + (e.key === "ArrowRight" ? 1 : options.length - 1)) % options.length;
    onChange(options[next]!.value);
    document.getElementById(`${id}-${next}`)?.focus();
  };
  return (
    <div role="radiogroup" aria-label={label} className={cn("inline-flex max-w-full overflow-x-auto rounded-control bg-accent p-0.5 surge-scroll", className)}>
      {options.map((option, index) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            id={`${id}-${index}`}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[6px] px-3 text-sm font-medium whitespace-nowrap transition-[background-color,color,box-shadow] duration-200",
              active ? "bg-card text-heading shadow-card" : "text-foreground hover:text-heading",
            )}
          >
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  "min-w-5 rounded-pill px-1.5 text-center text-xs leading-5 transition-colors duration-200",
                  active ? "bg-panel text-panel-foreground" : "bg-card text-foreground",
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
