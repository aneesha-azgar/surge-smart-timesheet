import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button";

type ButtonLinkProps = ComponentProps<typeof Link> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Optional icon shown before the label. */
  icon?: ReactNode;
};

/** A navigation link that looks like a <Button>. Use for actions that change page. */
export function ButtonLink({ variant = "outline", size = "md", icon, className = "", children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClasses(variant, size, className, { forLink: true })} {...rest}>
      {icon}
      {children}
    </Link>
  );
}
