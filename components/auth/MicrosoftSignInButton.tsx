import { Button } from "@/components/ui/Button";

type MicrosoftSignInButtonProps = {
  onClick: () => void;
  /** This button is the one currently signing in: show the spinner. */
  loading?: boolean;
  /** Another sign-in is in progress: disable this button. */
  disabled?: boolean;
};

/**
 * "Sign in with Microsoft" button, following Microsoft's sign-in branding:
 * white button, thin border, four-square logo on the left, text "Sign in with Microsoft".
 * It is deliberately NOT red: red is reserved for the email "Sign in" button.
 */
export function MicrosoftSignInButton({
  onClick,
  loading = false,
  disabled = false,
}: MicrosoftSignInButtonProps) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      loading={loading}
      loadingText="Connecting to Microsoft…"
      disabled={disabled}
      icon={<MicrosoftLogo />}
    >
      Sign in with Microsoft
    </Button>
  );
}

/**
 * The Microsoft four-square logo.
 * These four colours are fixed by Microsoft's brand rules, so they are the one place
 * we use hex values directly. They must stay the same in light and dark mode.
 */
function MicrosoftLogo() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 21 21"
      aria-hidden="true"
      focusable="false"
      className="shrink-0"
    >
      <rect x="1" y="1" width="9" height="9" fill="#F25022" />
      <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
      <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
      <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
    </svg>
  );
}
