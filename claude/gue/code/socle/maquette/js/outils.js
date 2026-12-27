// Petits outils communs : hasard, bruit, géométries, textures fabriquées à la volée.
import * as T from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const graine = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
export const borne = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, doux = t => t * t * (3 - 2 * t);
const hz = (x, y) => { const t = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return t - Math.floor(t); };
export const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = doux(x - i), v = doux(y - j); return mix(mix(hz(i, j), hz(i + 1, j), u), mix(hz(i, j + 1), hz(i + 1, j + 1), u), v); };
export const fbm = (x, y, n = 4) => { let s = 0, a = .5; for (let i = 0; i < n; i++, a *= .5, x *= 2.03, y *= 2.03) s += a * bruit(x, y); return s; };
export const couleur = (hex, k = 0, t = 0) => { const c = new T.Color(hex), h = {}; if (k || t) { c.getHSL(h); c.setHSL((h.h + t + 1) % 1, h.s, borne(h.l * (1 + k))); } return c; };

export const bloc = (l, h, p, r = .06, n = 2) => new RoundedBoxGeometry(l, h, p, n, r);
export function roche(al, n = 3, force = .15, rond = .3) {
  const g = new T.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, v = new T.Vector3(), w = new T.Vector3(), deja = new Map();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.toArray().map(a => a.toFixed(2)).join(); let o = deja.get(k); if (!o) deja.set(k, o = [al() - .5, al() - .5, al() - .5]); w.copy(v).normalize().multiplyScalar(.6); v.lerp(w, rond).add(w.set(...o).multiplyScalar(force)); p.setXYZ(i, v.x, v.y, v.z); }
  const h = g.toNonIndexed(); h.computeVertexNormals(); return h;
}
// Une pièce peinte : géométrie placée puis colorée par sommet
const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
export function piece(geo, teinte, { p = [0, 0, 0], r = [0, 0, 0], e = 1 } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal'].includes(a)) g.deleteAttribute(a);
  const s = Array.isArray(e) ? e : [e, e, e]; g.applyMatrix4(M.compose(new T.Vector3(...p), Q.setFromEuler(E.set(...r)), new T.Vector3(...s)));
  if (s[0] * s[1] * s[2] < 0) { const a = g.attributes.position.array, b = g.attributes.normal.array; for (let i = 0; i < a.length; i += 9) for (const t of [a, b]) for (let k = 0; k < 3; k++) { const z = t[i + 3 + k]; t[i + 3 + k] = t[i + 6 + k]; t[i + 6 + k] = z; } }
  const c = new T.Color(teinte), n = g.attributes.position.count, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) t.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new T.BufferAttribute(t, 3)); return g;
}
export const fondre = l => mergeGeometries(l.flat(9).filter(Boolean));
export const lisse = g => { const h = g.clone(); for (const a of Object.keys(h.attributes)) if (a !== 'position') h.deleteAttribute(a); const m = mergeVertices(h, 1e-3); m.computeVertexNormals(); return m; };
export const tour = (pts, n = 20) => new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n);
export const boule = (r = 1, n = 18) => new T.SphereGeometry(r, n, Math.round(n * .7));
export const cone = (r, h, n = 14) => new T.ConeGeometry(r, h, n), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
export const tube = (pts, r, n = 14, f = false) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), f), n, r, 8, f);
export function extrude(pts, h, b = .02) { const s = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 10 }); g.translate(0, 0, -h / 2); return g; }

// Textures : une fonction de hauteur (0..1, répétable) donne le grain et le relief
export function textures(f, taille = 256, force = 2, contraste = .5) {
  const h = new Float32Array(taille * taille); for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) h[y * taille + x] = f(x / taille, y / taille);
  const grain = new Uint8Array(taille * taille * 4), rel = new Uint8Array(taille * taille * 4), v = (x, y) => h[((y + taille) % taille) * taille + (x + taille) % taille];
  for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) { const i = (y * taille + x) * 4, g = borne(1 - contraste + contraste * v(x, y)) * 255, dx = (v(x - 1, y) - v(x + 1, y)) * force, dy = (v(x, y - 1) - v(x, y + 1)) * force, l = Math.hypot(dx, dy, 1); grain.set([g, g, g, 255], i); rel.set([(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255, 255], i); }
  return [grain, rel].map(d => { const t = new T.DataTexture(d, taille, taille); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; });
}
export const repete = (f, e) => (u, v) => { const a = f(u * e, v * e), b = f(u * e - e, v * e), c = f(u * e, v * e - e), d = f(u * e - e, v * e - e), s = doux(u), t = doux(v); return mix(mix(a, b, s), mix(c, d, s), t); };

// Lots d'instances : on empile les poses, on fabrique le maillage à la fin
export class Lot {
  constructor(geo, mat, ombre = true) { this.geo = geo; this.mat = mat; this.m = []; this.c = []; this.ombre = ombre; }
  pose(p, r, e, c) { const s = Array.isArray(e) ? e : [e, e, e]; this.m.push(new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromEuler(new T.Euler(...(r || [0, 0, 0]))), new T.Vector3(...s))); this.c.push(c || new T.Color(1, 1, 1)); }
  faire(parent) { if (!this.m.length) return null; const i = new T.InstancedMesh(this.geo, this.mat, this.m.length); this.m.forEach((m, k) => { i.setMatrixAt(k, m); i.setColorAt(k, this.c[k]); }); i.castShadow = i.receiveShadow = this.ombre; i.frustumCulled = false; parent.add(i); return i; }
}
