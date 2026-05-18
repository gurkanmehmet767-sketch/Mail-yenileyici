"use client";

import { ReactNode, ButtonHTMLAttributes } from "react";

type Variant = "danger" | "info" | "success" | "accent";

interface ShinyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: Variant;
}

const variantClasses: Record<Variant, string> = {
  danger: "shiny-btn-danger",
  info: "shiny-btn-info",
  success: "shiny-btn-success",
  accent: "shiny-btn-accent",
};

export function ShinyButton({
  children,
  variant = "accent",
  className = "",
  ...rest
}: ShinyButtonProps) {
  return (
    <button className={`shiny-btn ${variantClasses[variant]} ${className}`} {...rest}>
      <span className="shiny-btn-shine" />
      <span className="shiny-btn-content">{children}</span>
    </button>
  );
}
