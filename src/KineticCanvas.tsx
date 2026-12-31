import { useEffect, useRef } from "react";
import type { RefObject } from "react";
import { asset, sceneProjects } from "./content";
import type { Motion } from "./Scene";

type Props = {
  motion: RefObject<Motion>;
  selected?: number;
  active: boolean;
  still: boolean;
  showScreens?: boolean;
  variant?: "hero" | "footer";
};

/** Canvas is the visual layer even on devices that cannot create a WebGL context. */
export default function KineticCanvas({
  motion,
  selected = 0,
  active,
  still,
  showScreens = true,
  variant = "hero",
}: Props) {
  const node = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ selected, active, still, showScreens });
  const repaint = useRef(true);
  useEffect(() => {
    latest.current = { selected, active, still, showScreens };
    repaint.current = true;
  }, [selected, active, still, showScreens]);
  useEffect(() => {
    const canvas = node.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const images = sceneProjects.map((project) => {
      const image = new Image();
      image.src = asset(project.image!);
      return image;
    });
    let width = 0,
      height = 0,
      ratio = 1,
      frame = 0,
      last = 0,
      t = 0;
    let px = 0,
      py = 0;
    const positions = sceneProjects.map((_, i) => ({
      slot:
        i === latest.current.selected
          ? 0
          : i === (latest.current.selected + 1) % 3
            ? 1
            : -1,
    }));
    const footer = variant === "footer";
    function resize() {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      ratio = Math.min(window.devicePixelRatio || 1, 1.8);
      canvas.width = Math.max(1, Math.round(width * ratio));
      canvas.height = Math.max(1, Math.round(height * ratio));
      draw(0);
    }
    function draw(dt: number) {
      if (!ctx || width < 1 || height < 1) return;
      const state = latest.current;
      const d = state.still ? 1 : 1 - Math.exp(-dt * 5.4);
      if (state.active && !state.still) t += dt;
      px += ((state.still ? 0 : motion.current.x) - px) * d;
      py += ((state.still ? 0 : motion.current.y) - py) * d;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const cx = width * (footer ? 0.68 : 0.52) + px * 16;
      const cy = height * 0.49 + py * 12;
      const radius = Math.min(width * (footer ? 0.52 : 0.49), height * 0.48);
      // Precisely spaced contour lines form a living, rotating orbital field.
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.28 + Math.sin(t * 0.16) * 0.1 + px * 0.13);
      for (let line = 0; line < 12; line++) {
        const f = 0.36 + line * 0.065;
        ctx.beginPath();
        for (let i = 0; i <= 128; i++) {
          const a = (i / 128) * Math.PI * 2;
          const wave =
            1 +
            0.035 * Math.sin(a * 5 + t * 0.75 + line * 0.37) +
            0.024 * Math.cos(a * 3 - t * 0.45);
          const x = Math.cos(a) * radius * f * 1.13 * wave;
          const y = Math.sin(a) * radius * f * 0.71 * wave;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          line % 4 === 0 ? "rgba(214,255,86,.40)" : "rgba(173,187,159,.13)";
        ctx.lineWidth = line % 4 === 0 ? 1.1 : 0.75;
        ctx.stroke();
      }
      for (let i = 0; i < 140; i++) {
        const a = i * 2.399963 + t * (0.14 + (i % 5) * 0.012);
        const r = radius * (0.36 + (i % 23) / 28);
        const x = Math.cos(a) * r * 1.19,
          y = Math.sin(a) * r * 0.85;
        const strength =
          0.27 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.2 + i * 1.79));
        ctx.fillStyle =
          i % 6 === 0
            ? `rgba(215,255,84,${strength})`
            : `rgba(203,214,193,${strength * 0.45})`;
        ctx.beginPath();
        ctx.arc(x, y, i % 6 === 0 ? 1.8 : 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      const angle = t * 0.34;
      for (let i = 0; i < 3; i++) {
        const a = angle + (i * Math.PI * 2) / 3;
        const x = Math.cos(a) * radius * 1.18,
          y = Math.sin(a) * radius * 0.79;
        ctx.fillStyle = "#d9ff52";
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(217,255,82,.52)";
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (footer || !state.showScreens) return;
      const focalW = Math.min(width * 0.68, height * 0.86),
        focalH = focalW * 0.6;
      positions.forEach((p, i) => {
        const target =
          i === state.selected ? 0 : i === (state.selected + 1) % 3 ? 1 : -1;
        p.slot += (target - p.slot) * (state.still ? 1 : 1 - Math.exp(-dt * 5));
      });
      const ordered = positions
        .map((p, i) => ({ i, slot: p.slot }))
        .sort((a, b) => Math.abs(b.slot) - Math.abs(a.slot));
      for (const { i, slot } of ordered) {
        const depth = Math.min(1, Math.abs(slot));
        const scale = 1 - depth * 0.31;
        const w = focalW * scale,
          h = focalH * scale;
        const x = cx + slot * width * 0.23 + px * (16 + depth * 12);
        const y =
          cy +
          depth * height * 0.055 +
          Math.sin(t * 0.94 + i * 1.9) * (state.still ? 0 : 10) +
          py * 16;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(slot * 0.12 + Math.sin(t * 0.49 + i) * 0.027 + px * 0.035);
        ctx.transform(1, py * 0.045, slot * -0.075 + px * 0.048, 1, 0, 0);
        ctx.globalAlpha = 1 - depth * 0.28;
        ctx.shadowColor = "rgba(4,7,5,.85)";
        ctx.shadowBlur = 26;
        ctx.shadowOffsetY = 15;
        ctx.fillStyle = "#171e1a";
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, 10);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;
        ctx.strokeStyle = depth > 0.5 ? "#63705d" : "#b9d37d";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 6);
        ctx.clip();
        ctx.fillStyle = "#0e1511";
        ctx.fillRect(-w / 2, -h / 2, w, h);
        const img = images[i];
        if (img.complete && img.naturalWidth) {
          const fit = Math.min(
            (w - 10) / img.naturalWidth,
            (h - 10) / img.naturalHeight,
          );
          const iw = img.naturalWidth * fit,
            ih = img.naturalHeight * fit;
          ctx.drawImage(img, -iw / 2, -ih / 2, iw, ih);
        }
        ctx.restore();
        ctx.fillStyle = sceneProjects[i].color;
        ctx.fillRect(-w * 0.1, h / 2 - 2, w * 0.2, 2);
        ctx.restore();
      }
    }
    function tick(now: number) {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      if (
        latest.current.active &&
        !document.hidden &&
        (!latest.current.still || repaint.current)
      ) {
        draw(dt);
        repaint.current = false;
      }
    }
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    frame = requestAnimationFrame(tick);
    const refresh = () => draw(0);
    images.forEach((image) => image.addEventListener("load", refresh));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      images.forEach((image) => image.removeEventListener("load", refresh));
    };
  }, [variant, motion]);
  return (
    <canvas
      ref={node}
      className="kinetic-canvas"
      aria-hidden="true"
      data-renderer="canvas-2d"
    />
  );
}
