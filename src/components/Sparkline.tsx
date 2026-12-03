import type { PricePoint } from "@/lib/types";

/** Mini gráfico do histórico de preço. */
export function Sparkline({ points, width = 288, height = 44 }: { points: PricePoint[]; width?: number; height?: number }) {
  if (points.length < 2) {
    return <p className="hint">O gráfico aparece a partir da segunda checagem de preço.</p>;
  }
  const prices = points.map((p) => p.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const pad = 4;
  const coords = prices.map((price, i) => {
    const x = pad + (i / (prices.length - 1)) * (width - pad * 2);
    const y = pad + (1 - (price - min) / range) * (height - pad * 2);
    return [x, y] as const;
  });
  const path = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const falling = prices[prices.length - 1] < prices[0];
  const color = falling ? "var(--down)" : "var(--muted)";
  const [lastX, lastY] = coords[coords.length - 1];

  return (
    <svg width="100%" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Histórico de preço">
      <path d={path} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lastX} cy={lastY} r={3} fill={color} />
    </svg>
  );
}
