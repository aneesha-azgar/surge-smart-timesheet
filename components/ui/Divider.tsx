type DividerProps = {
  /** Optional text in the middle of the line, e.g. "or sign in with email". */
  label?: string;
};

/** A thin horizontal line, optionally with text in the middle. */
export function Divider({ label }: DividerProps) {
  if (!label) {
    return <hr className="border-border" />;
  }

  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
      <span>{label}</span>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}
