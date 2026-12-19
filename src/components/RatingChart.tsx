"use client";

interface Point {
  at: string;
  after: number;
}

/** Small dependency-free SVG line chart of training-rating history. */
export function RatingChart({ points, label, color }: { points: Point[]; label: string; color: string }) {
  if (points.length < 2) {
    return <p className="text-sm text-zinc-500">אין עדיין מספיק נתונים לגרף ({label}).</p>;
  }
  const W = 560;
  const H = 180;
  const P = 32;
  const values = points.map((p) => p.after);
  const min = Math.floor((Math.min(...values) - 20) / 50) * 50;
  const max = Math.ceil((Math.max(...values) + 20) / 50) * 50;
  const x = (i: number) => P + (i * (W - 2 * P)) / (points.length - 1);
  const y = (v: number) => H - P + ((min - v) * (H - 2 * P)) / (max - min || 1);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.after).toFixed(1)}`).join(" ");
  const ticks = [min, Math.round((min + max) / 2), max];
  return (
    <figure dir="ltr">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${label}: מ-${Math.round(values[0])} ל-${Math.round(values.at(-1)!)}, ${points.length} נקודות`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={P} x2={W - P} y1={y(t)} y2={y(t)} className="stroke-zinc-200 dark:stroke-zinc-800" />
            <text x={P - 4} y={y(t) + 4} textAnchor="end" className="fill-zinc-500 text-[10px]">{t}</text>
          </g>
        ))}
        <path d={d} fill="none" stroke={color} strokeWidth={2.5} strokeLinejoin="round" />
        <circle cx={x(points.length - 1)} cy={y(values.at(-1)!)} r={4} fill={color} />
      </svg>
      <figcaption className="sr-only">{label}</figcaption>
    </figure>
  );
}
