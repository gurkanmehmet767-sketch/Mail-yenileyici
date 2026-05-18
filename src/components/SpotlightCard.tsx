"use client";

import { useRef, useState, MouseEvent, CSSProperties, ReactNode } from "react";

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  spotlightColor?: string;
  [key: string]: any;
}

export function SpotlightCard({
  children,
  className = "",
  spotlightColor = "rgba(108, 92, 231, 0.18)",
  ...rest
}: SpotlightCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [visible, setVisible] = useState(false);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={cardRef}
      className={`spotlight-card ${className}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      style={
        {
          "--spotlight-x": `${pos.x}px`,
          "--spotlight-y": `${pos.y}px`,
          "--spotlight-opacity": visible ? 1 : 0,
          "--spotlight-color": spotlightColor,
        } as CSSProperties
      }
      {...rest}
    >
      {children}
    </div>
  );
}
