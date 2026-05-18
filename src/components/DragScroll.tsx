"use client";

import { useRef, useState, ReactNode, WheelEvent } from "react";

interface DragScrollProps {
  children: ReactNode;
  className?: string;
}

export function DragScroll({ children, className = "" }: DragScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const startX = useRef(0);
  const scrollLeft = useRef(0);
  const velocity = useRef(0);
  const lastX = useRef(0);
  const lastTime = useRef(0);
  const rafId = useRef<number>(0);
  const [dragging, setDragging] = useState(false);

  const onMouseDown = (e: React.MouseEvent) => {
    if (!ref.current) return;
    isDragging.current = true;
    startX.current = e.pageX - ref.current.offsetLeft;
    scrollLeft.current = ref.current.scrollLeft;
    lastX.current = e.pageX;
    lastTime.current = performance.now();
    velocity.current = 0;
    cancelAnimationFrame(rafId.current);
    setDragging(true);
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging.current || !ref.current) return;
    e.preventDefault();
    const x = e.pageX - ref.current.offsetLeft;
    const walk = x - startX.current;
    ref.current.scrollLeft = scrollLeft.current - walk;

    const now = performance.now();
    const dt = now - lastTime.current;
    if (dt > 0) velocity.current = (e.pageX - lastX.current) / dt;
    lastX.current = e.pageX;
    lastTime.current = now;
  };

  const stopDrag = () => {
    if (!isDragging.current || !ref.current) return;
    isDragging.current = false;
    setDragging(false);

    // momentum scroll
    let v = -velocity.current * 12;
    const el = ref.current;
    const momentum = () => {
      v *= 0.92;
      if (Math.abs(v) < 0.5) return;
      el.scrollLeft += v;
      rafId.current = requestAnimationFrame(momentum);
    };
    rafId.current = requestAnimationFrame(momentum);
  };

  const onWheel = (e: WheelEvent) => {
    if (!ref.current) return;
    e.preventDefault();
    ref.current.scrollLeft += e.deltaY + e.deltaX;
  };

  return (
    <div
      ref={ref}
      className={`drag-scroll ${dragging ? "drag-scroll--active" : ""} ${className}`}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={stopDrag}
      onMouseLeave={stopDrag}
      onWheel={onWheel}
    >
      {children}
    </div>
  );
}
