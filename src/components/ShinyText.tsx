"use client";

import { CSSProperties } from "react";

interface ShinyTextProps {
  text: string;
  disabled?: boolean;
  speed?: number;
  className?: string;
  style?: CSSProperties;
}

export function ShinyText({
  text,
  disabled = false,
  speed = 5,
  className = "",
  style,
}: ShinyTextProps) {
  const animDuration = `${speed}s`;

  return (
    <span
      className={`shiny-text ${disabled ? "disabled" : ""} ${className}`}
      style={
        {
          "--shiny-duration": animDuration,
          ...style,
        } as CSSProperties
      }
    >
      {text}
    </span>
  );
}
