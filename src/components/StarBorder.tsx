"use client";

import { CSSProperties, ReactNode, ElementType, ComponentPropsWithoutRef } from "react";

type StarBorderProps<T extends ElementType = "button"> = {
  as?: T;
  children: ReactNode;
  color?: string;
  speed?: string;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "children" | "color" | "speed" | "className">;

export function StarBorder<T extends ElementType = "button">({
  as,
  children,
  color = "#6c5ce7",
  speed = "4s",
  className = "",
  ...rest
}: StarBorderProps<T>) {
  const Tag = (as ?? "button") as ElementType;

  return (
    <Tag className={`star-border-wrapper ${className}`} {...rest}>
      <span
        className="star-border-track top"
        style={{ "--star-color": color, "--speed": speed } as CSSProperties}
      />
      <span
        className="star-border-track bottom"
        style={{ "--star-color": color, "--speed": speed } as CSSProperties}
      />
      <span className="star-border-inner">{children}</span>
    </Tag>
  );
}
