import { useEffect, useRef } from "react";
export default function Orb({ state }: { state: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!,
      c = el.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let f = 0,
      last = -100;
    const speed =
      state === "Listening"
        ? 2.1
        : state === "Speaking"
          ? 3
          : state === "Thinking"
            ? 1.5
            : 0.48;
    const grad = c.createLinearGradient(300, 52, 535, 218);
    ["#76fff7", "#13dbff", "#3a86ff", "#855aff", "#dda0ff"].forEach((s, i) =>
      grad.addColorStop(i / 4, s),
    );
    function draw(ms: number) {
      if (!reduced.matches) f = requestAnimationFrame(draw);
      if (
        ms - last < (state === "Idle" ? 58 : 42) ||
        (document.hidden && !reduced.matches)
      )
        return;
      last = ms;
      const t = (ms / 1000) * speed;
      c.setTransform(2, 0, 0, 2, 0, 0);
      c.clearRect(0, 0, 840, 270);
      c.translate(420, 135);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 750; i++) {
        const x = Math.sin(i * 127.3) * 405,
          y = Math.sin(i * 82.71) * Math.sin(i * 74.9) * 112;
        c.fillStyle = x < 0 ? "#4acaff" : "#9774ff";
        c.globalAlpha =
          (1 - Math.abs(x) / 410) * (0.24 + 0.2 * Math.sin(i + t));
        c.fillRect(x, y, i % 7 ? 1 : 2, 1.3);
      }
      for (const side of [-1, 1]) {
        c.fillStyle = side < 0 ? "#32cfff" : "#926aff";
        for (let j = 0; j < 26; j++)
          for (let x = 85; x < 418; x += 3) {
            const k = (418 - x) / 333,
              y =
                k *
                (24 * Math.sin(x * 0.024 + t + j * 0.06) +
                  Math.cos(x * 0.035 - t + j * 0.044) * 16 +
                  (j - 13) * 2.8) *
                (state === "Listening" || state === "Speaking" ? 1.55 : 1);
            c.globalAlpha = 0.35 * k;
            c.fillRect(side * x, y, 1.28, 1.1);
          }
      }
      const glow = c.createRadialGradient(0, 0, 30, 0, 0, 139);
      glow.addColorStop(0, "#142475");
      glow.addColorStop(0.65, "#16336b");
      glow.addColorStop(1, "#07112000");
      c.globalAlpha = 0.8;
      c.fillStyle = glow;
      c.fillRect(-140, -140, 280, 280);
      c.translate(-420, -135);
      c.fillStyle = grad;
      const pulse =
        state === "Speaking" || state === "Listening"
          ? 6 * Math.sin(t * 3)
          : 2 * Math.sin(t);
      const rings = el.clientWidth < 200 ? 34 : 105;
      const steps = rings === 34 ? 140 : 310;
      for (let j = 0; j < rings; j++) {
        const a = (j / rings) * Math.PI * 2;
        c.globalAlpha = 0.19 + 0.36 * (0.5 + 0.5 * Math.cos(a * 4 + t));
        for (let i = 0; i < steps; i++) {
          const b = (i / steps) * 6.283185,
            r =
              93 +
              pulse +
              6 * Math.sin(3 * b + 2 * a + t) +
              4 * Math.cos(5 * b - a - t);
          const x = r * Math.cos(b),
            y = r * Math.sin(b) * Math.cos(a) + 12 * Math.sin(3 * b + t + a);
          const rot = 0.39 + 0.17 * Math.sin(t * 0.45),
            size = (rings === 34 ? 2.7 : 1.1) + 0.45 * Math.cos(a + b);
          c.fillRect(
            420 + x * Math.cos(rot) + y * Math.sin(rot),
            135 + y * Math.cos(rot) - x * Math.sin(rot),
            size,
            size,
          );
        }
      }
      c.globalAlpha = 1;
    }
    draw(0);
    return () => cancelAnimationFrame(f);
  }, [state]);
  return (
    <canvas
      aria-label={"NOVA " + state}
      role="img"
      className="orb"
      width="1680"
      height="540"
      ref={canvas}
    />
  );
}
