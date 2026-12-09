"use client";

import { useSyncExternalStore } from "react";
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ChartSeries = {
  key: string;
  label: string;
  kind: "line" | "bar";
  /** Token semantico definido en globals.css (sin el prefijo "--"). */
  token: "chart-1" | "chart-2";
  unit?: string;
};

export interface ChartProps {
  data: Record<string, string | number | null>[];
  xKey: string;
  series: ChartSeries[];
  height?: number;
  /** Descripcion accesible del grafico. */
  label: string;
}

const TOKENS = ["chart-1", "chart-2", "chart-grid", "fg", "muted-fg", "surface", "border"] as const;

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme", "style"],
  });
  return () => observer.disconnect();
}

/** Snapshot estable (string) con los valores resueltos de los tokens del tema activo. */
function readTokens(): string {
  const cs = getComputedStyle(document.documentElement);
  return TOKENS.map((t) => cs.getPropertyValue(`--${t}`).trim()).join("|");
}

/**
 * Recharts pinta SVG; var() no es fiable en atributos SVG, asi que se resuelven
 * los tokens con getComputedStyle y se vuelve a renderizar cuando cambia data-theme.
 */
function useThemeColors(): Record<(typeof TOKENS)[number], string> | null {
  const snapshot = useSyncExternalStore(subscribeToTheme, readTokens, () => "");
  if (!snapshot) return null;
  const values = snapshot.split("|");
  return Object.fromEntries(TOKENS.map((t, i) => [t, values[i]])) as Record<
    (typeof TOKENS)[number],
    string
  >;
}

export function Chart({ data, xKey, series, height = 280, label }: ChartProps) {
  const colors = useThemeColors();

  if (!colors) {
    return <div style={{ height }} role="img" aria-label={label} />;
  }

  const tick = { fill: colors["muted-fg"], fontSize: 12 };

  return (
    <div style={{ height }} role="img" aria-label={label}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={colors["chart-grid"]} strokeDasharray="2 4" vertical={false} />
          <XAxis dataKey={xKey} tick={tick} stroke={colors.border} tickLine={false} />
          <YAxis tick={tick} stroke={colors.border} tickLine={false} />
          <Tooltip
            formatter={(value, name) => {
              const unit = series.find((s) => s.label === name)?.unit;
              return [unit ? `${value} ${unit}` : value, name];
            }}
            cursor={{ fill: colors["chart-grid"], opacity: 0.4 }}
            contentStyle={{
              background: colors.surface,
              border: `3px solid ${colors.border}`,
              borderRadius: 0,
              color: colors.fg,
            }}
            labelStyle={{ color: colors.fg, fontWeight: 700 }}
          />
          <Legend wrapperStyle={{ color: colors.fg, fontSize: 13 }} />
          {series.map((s) =>
            s.kind === "bar" ? (
              <Bar
                key={s.key}
                dataKey={s.key}
                name={s.label}
                fill={colors[s.token]}
                stroke={colors.border}
                strokeWidth={2}
                isAnimationActive={false}
              />
            ) : (
              <Line
                key={s.key}
                dataKey={s.key}
                name={s.label}
                type="linear"
                stroke={colors[s.token]}
                strokeWidth={4}
                strokeDasharray="10 4"
                dot={{ r: 5, fill: colors.surface, stroke: colors[s.token], strokeWidth: 3 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            ),
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
