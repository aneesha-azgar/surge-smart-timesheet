"use client";

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "./LegacyButton";
import { cn } from "./cn";

/**
 * Accessible modal built on the native <dialog> element:
 * - showModal() traps focus, makes the page inert and handles Escape.
 * - Focus returns to the element that opened it.
 * - Open/close transitions are CSS-only (see .surge-dialog in globals.css).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    return () => {
      // Hidden by a route change (React Activity) - close rather than linger.
      if (dialog.open) dialog.close();
    };
  }, [open]);

  const widths = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl" };

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={() => {
        // A `close` event queued by an effect cleanup (Strict Mode re-run or a
        // route hidden by Activity) can arrive after the dialog was re-opened.
        if (ref.current?.open) return;
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={cn(
        "surge-dialog m-auto w-[calc(100%-2rem)] rounded-panel border border-hairline bg-surface p-0 text-ink-soft shadow-pop backdrop:backdrop-blur-[1px]",
        "max-h-[calc(100dvh-2rem)]",
        widths[size],
      )}
    >
      <div className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <header className="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="font-heading text-lg font-semibold text-ink">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-0.5 text-sm text-text-body">
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="-mr-1 inline-flex size-8 shrink-0 items-center justify-center rounded-btn text-ink-soft hover:bg-tint"
            aria-label="Close dialog"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>
        <div className="surge-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <footer className="flex flex-col-reverse gap-2 border-t border-hairline bg-surface-subtle px-5 py-3 sm:flex-row sm:items-center sm:justify-end">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  );
}

/** Keeps dialog content mounted while it animates closed; `nonce` resets forms. */
export function useDialogState<T>() {
  const [state, setState] = useState<{ open: boolean; payload: T | null; nonce: number }>({
    open: false,
    payload: null,
    nonce: 0,
  });
  const show = useCallback((payload: T) => setState((s) => ({ open: true, payload, nonce: s.nonce + 1 })), []);
  const hide = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  return { ...state, show, hide };
}

export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  tone = "dark",
  pending,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  tone?: "dark" | "danger" | "primary";
  pending?: boolean;
  children?: ReactNode;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button variant={tone} onClick={onConfirm} pending={pending}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
