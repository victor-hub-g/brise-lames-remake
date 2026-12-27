// Petits outils d'animation : courbes, pistes de cles, ressorts.
export const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const C = {
  lin: x => x, lisse: x => x * x * (3 - 2 * x), in2: x => x * x, in3: x => x * x * x, in5: x => x ** 5, out2: x => 1 - (1 - x) ** 2, out3: x => 1 - (1 - x) ** 3, out5: x => 1 - (1 - x) ** 5,
  back: x => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2, coupe: x => (x < 1 ? 0 : 1),
  rebond: x => { const n = 7.5625, d = 2.75; if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + .75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + .9375; return n * (x -= 2.625 / d) * x + .984375; }
};
// cles : [[instant, valeur (nombre ou tableau), courbe d'arrivee], ...]
export function piste(cles, t) {
  if (t <= cles[0][0]) return cles[0][1]; const n = cles.length; if (t >= cles[n - 1][0]) return cles[n - 1][1];
  let i = 1; while (cles[i][0] < t) i++; const [a, u] = cles[i - 1], [b, v, c = 'lisse'] = cles[i], k = C[c]((t - a) / (b - a));
  return Array.isArray(v) ? v.map((x, j) => u[j] + (x - u[j]) * k) : u + (v - u) * k;
}
// Ressort amorti sur un tableau de nombres : f en Hz, z amortissement (1 = sans rebond)
export class Ressort {
  constructor(n, f, z) { this.x = new Float64Array(n); this.v = new Float64Array(n); this.f = f; this.z = z; this.neuf = true; }
  pose(c) { for (let i = 0; i < c.length; i++) { this.x[i] = c[i]; this.v[i] = 0; } this.neuf = false; }
  va(c, dt) { if (this.neuf) this.pose(c); const w = 2 * Math.PI * this.f, k = Math.ceil(dt * w / .25), h = dt / k; for (let q = 0; q < k; q++) for (let i = 0; i < c.length; i++) { this.v[i] += h * (w * w * (c[i] - this.x[i]) - 2 * this.z * w * this.v[i]); this.x[i] += h * this.v[i]; } return this.x; }
}
// Hasard qui se repete
export const hasard = g => () => { g |= 0; g = g + 0x6D2B79F5 | 0; let t = Math.imul(g ^ g >>> 15, 1 | g); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
