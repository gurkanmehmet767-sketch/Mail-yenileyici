"use client";

import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  from?: number;
  to: number;
  separator?: string;
  direction?: "up" | "down";
  duration?: number;
  delay?: number;
  className?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export function CountUp({
  from = 0,
  to,
  separator = "",
  direction = "up",
  duration = 2,
  delay = 0,
  className = "",
  onStart,
  onEnd,
}: CountUpProps) {
  const [count, setCount] = useState(direction === "down" ? to : from);
  const ref = useRef<HTMLSpanElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !startedRef.current) {
          startedRef.current = true;
          setTimeout(() => animate(), delay * 1000);
        }
      },
      { threshold: 0.1 }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  const animate = () => {
    onStart?.();
    const start = direction === "down" ? to : from;
    const end = direction === "down" ? from : to;
    const startTime = performance.now();
    const durationMs = duration * 1000;

    const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      const eased = easeOutQuart(progress);
      const current = Math.round(start + (end - start) * eased);
      setCount(current);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        onEnd?.();
      }
    };

    requestAnimationFrame(tick);
  };

  const formatted = separator
    ? count.toLocaleString().replace(/,/g, separator)
    : count.toString();

  return (
    <span ref={ref} className={className}>
      {formatted}
    </span>
  );
}
