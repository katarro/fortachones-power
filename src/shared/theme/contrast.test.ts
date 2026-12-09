import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { MUSCLE_GROUPS } from "@/modules/exercises/domain/MuscleGroup";
import { muscleGroupTextClass } from "./muscleGroupColor";
import { contrastRatio, hexToRgb } from "./contrast";

const css = readFileSync(path.resolve(__dirname, "../../styles/globals.css"), "utf8");

function readTheme(selector: RegExp): Record<string, string> {
  const block = css.match(selector)?.[1];
  if (!block) throw new Error(`Bloque no encontrado: ${selector}`);
  const tokens: Record<string, string> = {};
  for (const m of block.matchAll(/--([\w-]+):\s*([^;]+);/g)) tokens[m[1]] = m[2].trim();
  return tokens;
}

const themes = {
  dark: readTheme(/:root,\s*\[data-theme="dark"\]\s*\{([^}]*)\}/),
  light: readTheme(/\n\[data-theme="light"\]\s*\{([^}]*)\}/),
};

// [primer plano, fondo, minimo]: 4.5 texto normal, 3 componentes UI / series de grafico
const TEXT = 4.5;
const UI = 3;
const PAIRS: [string, string, number][] = [
  ["fg", "bg", TEXT],
  ["fg", "surface", TEXT],
  ["fg", "surface-2", TEXT],
  ["muted-fg", "bg", TEXT],
  ["muted-fg", "surface", TEXT],
  ["muted-fg", "surface-2", TEXT],
  ["accent-fg", "accent", TEXT],
  ["accent", "bg", TEXT],
  ["accent", "surface", TEXT],
  ["danger-fg", "danger", TEXT],
  ["danger", "bg", TEXT],
  ["danger", "surface", TEXT],
  ["success", "bg", TEXT],
  ["success", "surface", TEXT],
  ["border", "bg", UI],
  ["border", "surface", UI],
  ["border", "surface-2", UI],
  ["focus", "bg", UI],
  ["focus", "surface", UI],
  ["chart-1", "bg", UI],
  ["chart-1", "surface", UI],
  ["chart-2", "bg", UI],
  ["chart-2", "surface", UI],
];

const muscleToken = (group: string) => `muscle-${group.toLowerCase()}`;

/** Distancia CIE76 entre dos colores hex (suficiente para comprobar que no se confunden). */
function deltaE(a: string, b: string): number {
  const lab = (hex: string) => {
    const [r, g, bl] = hexToRgb(hex).map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const x = (0.4124 * r + 0.3576 * g + 0.1805 * bl) / 0.95047;
    const y = 0.2126 * r + 0.7152 * g + 0.0722 * bl;
    const z = (0.0193 * r + 0.1192 * g + 0.9505 * bl) / 1.08883;
    return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
  };
  const [la, lb] = [lab(a), lab(b)];
  return Math.hypot(la[0] - lb[0], la[1] - lb[1], la[2] - lb[2]);
}

const MIN_DISTINCT = 15;

describe("tokens de tema", () => {
  it("claro y oscuro declaran los mismos tokens", () => {
    expect(Object.keys(themes.light).sort()).toEqual(Object.keys(themes.dark).sort());
  });

  it("usa los colores de marca acordados", () => {
    expect(themes.dark).toMatchObject({ bg: "#0d0d0d", fg: "#f2f2f2", accent: "#c6ff00" });
    expect(themes.light).toMatchObject({ bg: "#edeae0", fg: "#111111", accent: "#c81e1e" });
  });

  for (const [name, tokens] of Object.entries(themes)) {
    describe(`tema ${name}`, () => {
      it.each(PAIRS)("%s sobre %s >= %s:1", (fgKey, bgKey, min) => {
        const ratio = contrastRatio(tokens[fgKey], tokens[bgKey]);
        expect(ratio, `${fgKey} ${tokens[fgKey]} / ${bgKey} ${tokens[bgKey]} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
      });
    });
  }

  describe("colores de grupo muscular", () => {
    it("hay un token por grupo y la clase del mapa apunta a el", () => {
      expect(MUSCLE_GROUPS).toHaveLength(13);
      for (const group of MUSCLE_GROUPS) {
        expect(muscleGroupTextClass(group)).toBe(`text-${muscleToken(group)}`);
        for (const tokens of Object.values(themes)) expect(tokens[muscleToken(group)], group).toBeDefined();
      }
      expect(muscleGroupTextClass("Desconocido")).toBe("text-muscle-otro");
    });

    for (const [name, tokens] of Object.entries(themes)) {
      describe(`tema ${name}`, () => {
        const pairs = MUSCLE_GROUPS.flatMap((g) => ["bg", "surface", "surface-2"].map((bg) => [g, bg] as const));
        it.each(pairs)("%s como texto sobre %s >= 4.5:1", (group, bgKey) => {
          const ratio = contrastRatio(tokens[muscleToken(group)], tokens[bgKey]);
          expect(ratio, `${group} ${tokens[muscleToken(group)]} / ${bgKey} = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(TEXT);
        });

        it("los 13 colores son distinguibles entre si", () => {
          for (let i = 0; i < MUSCLE_GROUPS.length; i++) {
            for (let j = i + 1; j < MUSCLE_GROUPS.length; j++) {
              const [a, b] = [MUSCLE_GROUPS[i], MUSCLE_GROUPS[j]];
              const d = deltaE(tokens[muscleToken(a)], tokens[muscleToken(b)]);
              expect(d, `${a} / ${b} = ${d.toFixed(1)}`).toBeGreaterThanOrEqual(MIN_DISTINCT);
            }
          }
        });
      });
    }
  });
});
