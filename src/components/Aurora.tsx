"use client";

import { useEffect, useRef } from "react";

interface AuroraProps {
  colorStops?: string[];
  blend?: number;
  amplitude?: number;
  speed?: number;
}

export function Aurora({
  colorStops = ["#6c5ce7", "#a29bfe", "#cc5de8"],
  blend = 0.5,
  amplitude = 1.0,
  speed = 0.5,
}: AuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<number>(0);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const hexToRgb = (hex: string) => {
      const r = parseInt(hex.slice(1, 3), 16);
      const g = parseInt(hex.slice(3, 5), 16);
      const b = parseInt(hex.slice(5, 7), 16);
      return { r, g, b };
    };

    const colors = colorStops.map(hexToRgb);

    const draw = () => {
      timeRef.current += speed * 0.005;
      const t = timeRef.current;
      const w = canvas.width;
      const h = canvas.height;

      ctx.clearRect(0, 0, w, h);

      const numWaves = colors.length;
      for (let i = 0; i < numWaves; i++) {
        const color = colors[i % colors.length];
        const phase = (i / numWaves) * Math.PI * 2;
        const yBase = h * (0.3 + (i / numWaves) * 0.4);

        const gradient = ctx.createRadialGradient(
          w * (0.3 + 0.4 * Math.sin(t + phase)),
          yBase + amplitude * 60 * Math.sin(t * 0.7 + phase),
          0,
          w * 0.5,
          h * 0.5,
          w * 0.8
        );

        gradient.addColorStop(
          0,
          `rgba(${color.r},${color.g},${color.b},${0.35 * blend})`
        );
        gradient.addColorStop(
          0.5,
          `rgba(${color.r},${color.g},${color.b},${0.15 * blend})`
        );
        gradient.addColorStop(1, "rgba(0,0,0,0)");

        ctx.globalCompositeOperation = i === 0 ? "source-over" : "screen";
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, w, h);
      }

      animRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animRef.current);
      window.removeEventListener("resize", resize);
    };
  }, [colorStops, blend, amplitude, speed]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        inset: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
      }}
    />
  );
}
