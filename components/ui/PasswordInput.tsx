"use client"; // Needs useState to remember whether the password is visible.

import { useState, type ComponentProps } from "react";
import { Input } from "./Input";

// Same props as <Input>, except we control `type` and the right-hand button ourselves.
type PasswordInputProps = Omit<ComponentProps<typeof Input>, "type" | "endAdornment">;

/** A password field with a Show/Hide toggle button inside it. */
export function PasswordInput(props: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Input
      {...props}
      type={visible ? "text" : "password"}
      endAdornment={
        <button
          type="button" // "button" so clicking it doesn't submit the form
          onClick={() => setVisible((isVisible) => !isVisible)}
          aria-controls={props.id}
          aria-label={visible ? "Hide password" : "Show password"}
          className="rounded-control px-3 py-1 text-sm font-medium text-foreground hover:bg-accent"
        >
          {visible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
