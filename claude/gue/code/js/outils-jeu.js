// L'horloge du jeu et quelques raccourcis. Toute la mise en scene attend sur cette horloge : on peut la geler, la ralentir, l'accelerer, ou la faire tourner sans image pour les essais.
import * as T from 'three';
import { borne, C as COURBES, hasard } from '/mouvement/js/outils.js';
export { borne, COURBES, hasard, T };
export const V = (...a) => new T.Vector3(...a), mix = (a, b, k) => a + (b - a) * k, X = p => p % 9, Y = p => Math.floor(p / 9), dist = (a, b) => Math.abs(X(a) - X(b)) + Math.abs(Y(a) - Y(b));
export const angle = (a, b) => { let d = (b - a) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
export class Horloge {
  constructor() { this.t = 0; this.vitesse = 1; this.gel = 0; this.lent = 0; this.file = []; }
  // Abandonner une scene : ce qui attendait n'arrivera jamais, rien ne continue dans le dos du joueur
  vider() { this.file = []; this.gel = this.lent = 0; }
  attendre(d) { return new Promise(ok => this.file.push({ fin: this.t + d, ok })); }
  // f(k) est appelee a chaque image, k de 0 a 1, puis une derniere fois avec 1
  anime(d, f, courbe = 'lin') { return new Promise(ok => this.file.push({ debut: this.t, d, f, c: COURBES[courbe], fin: this.t + d, ok })); }
  // Arret sur image au moment du choc, et ralenti pour les K.-O. (durees en secondes reelles)
  choc(d = .06) { this.gel = Math.max(this.gel, d); }
  ralenti(d = .5) { this.lent = Math.max(this.lent, d); }
  tic(dtr) { dtr = Math.max(0, dtr);
    let k = this.vitesse; if (this.gel > 0) { this.gel -= dtr * this.vitesse; k *= .04; } else if (this.lent > 0) { this.lent -= dtr * this.vitesse; k *= .28; }
    const dt = dtr * k; this.t += dt; const finis = [], L = this.file; this.file = []; const restent = L.filter(e => { if (e.f) e.f(e.c(borne((this.t - e.debut) / e.d))); if (this.t >= e.fin) { finis.push(e.ok); return false; } return true; }); this.file = restent.concat(this.file); finis.forEach(ok => ok()); return dt;
  }
}
export const toile = (l, h, f) => { const c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
