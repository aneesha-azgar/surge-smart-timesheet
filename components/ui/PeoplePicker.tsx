"use client";

import { useEffect, useId, useState, type KeyboardEvent } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { FieldLabel, FieldMessage, fieldControlClasses, fieldDescribedBy } from "./Input";
import { Avatar } from "./Identity";
import { cn } from "./cn";

export interface PersonOption {
  id: string;
  name: string;
  /** Second line, e.g. job title and department. */
  detail?: string;
  /** Shown but not selectable, e.g. someone already on the project. */
  disabledReason?: string;
}

const MAX_RESULTS = 50;

/**
 * Pick one person by typing part of their name (ARIA 1.2 combobox).
 *
 * Keyboard: type to filter, Up/Down to move, Enter to choose, Escape to close
 * (or clear when already closed). With `name`, a hidden input carries the
 * chosen id, so the picker works inside a plain <form> too.
 *
 *   <PeoplePicker id="member" label="Person" people={options}
 *                 value={employeeId} onChange={setEmployeeId}
 *                 error={fieldErrors.employeeId} />
 */
export function PeoplePicker({
  id,
  label,
  people,
  value,
  onChange,
  name,
  error,
  hint,
  optional,
  placeholder = "Type a name",
  disabled,
}: {
  id: string;
  label: string;
  people: readonly PersonOption[];
  value: string | null;
  onChange: (personId: string | null) => void;
  name?: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  placeholder?: string;
  disabled?: boolean;
}) {
  const listId = useId();
  const selected = people.find((p) => p.id === value) ?? null;
  // null = not typing: the field shows the selected person's name.
  const [query, setQuery] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const needle = (query ?? "").trim().toLowerCase();
  const matches = people
    .filter((p) => needle === "" || p.name.toLowerCase().includes(needle) || p.detail?.toLowerCase().includes(needle))
    .slice(0, MAX_RESULTS);
  const activeIndex = Math.min(active, Math.max(matches.length - 1, 0));
  const optionId = (personId: string) => `${listId}-${personId}`;
  const activeOption = open ? matches[activeIndex] : undefined;
  const activeOptionId = activeOption ? optionId(activeOption.id) : undefined;

  useEffect(() => {
    if (activeOptionId) document.getElementById(activeOptionId)?.scrollIntoView({ block: "nearest" });
  }, [activeOptionId]);

  function choose(person: PersonOption) {
    if (person.disabledReason) return;
    onChange(person.id);
    setQuery(null);
    setOpen(false);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((activeIndex + step + matches.length) % Math.max(matches.length, 1));
    } else if (event.key === "Enter" && open && activeOption) {
      event.preventDefault();
      choose(activeOption);
    } else if (event.key === "Escape") {
      if (open) {
        setOpen(false);
        setQuery(null);
      } else if (value) {
        onChange(null);
      }
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} label={label} optional={optional} />
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeOptionId}
          aria-invalid={error ? true : undefined}
          aria-describedby={fieldDescribedBy(id, error, hint)}
          placeholder={placeholder}
          disabled={disabled}
          value={query ?? selected?.name ?? ""}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
            if (value) onChange(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            setQuery(null);
          }}
          onKeyDown={onKeyDown}
          className={cn("h-12 pr-10", fieldControlClasses)}
        />
        <ChevronsUpDown
          className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-foreground"
          aria-hidden
        />
        {name && <input type="hidden" name={name} value={value ?? ""} />}

        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          hidden={!open}
          className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-control border border-border bg-card py-1 shadow-card"
        >
          {matches.length === 0 ? (
            <li role="option" aria-selected={false} aria-disabled className="px-3 py-2 text-sm text-foreground">
              No one matches &ldquo;{query}&rdquo;
            </li>
          ) : (
            matches.map((person, index) => {
              const isSelected = person.id === value;
              return (
                <li
                  key={person.id}
                  id={optionId(person.id)}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={person.disabledReason ? true : undefined}
                  // Keep focus in the input so blur does not close the list first.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(person)}
                  onMouseMove={() => index !== activeIndex && setActive(index)}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 text-sm text-foreground",
                    person.disabledReason ? "cursor-not-allowed" : "cursor-pointer",
                    index === activeIndex && "bg-accent",
                  )}
                >
                  <Avatar name={person.name} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium text-heading">{person.name}</span>
                    {(person.disabledReason ?? person.detail) && (
                      <span className="block truncate text-xs">{person.disabledReason ?? person.detail}</span>
                    )}
                  </span>
                  {isSelected && <Check className="size-4 shrink-0" aria-hidden />}
                </li>
              );
            })
          )}
        </ul>
      </div>
      <FieldMessage id={id} error={error} hint={hint} />
    </div>
  );
}
