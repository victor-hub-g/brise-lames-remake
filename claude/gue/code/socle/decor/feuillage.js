// Un buisson : une boule couverte de petites touffes rondes, claires au sommet, sombres dans les creux.
import * as T from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export function feuillage(al, { touffes = 60, rayon = .60, plat = .82 } = {}) {
  const L = []; for (let i = 0; i < touffes; i++) { const y = 1 - 2 * (i + .5) / touffes, r = Math.sqrt(1 - y * y), a = i * 2.39996 + al() * .7; L.push([new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), .82 + .36 * al()]); }
  let g = new T.IcosahedronGeometry(1, 9); for (const k of ['normal', 'uv']) g.deleteAttribute(k); g = mergeVertices(g, 1e-4); const p = g.attributes.position, v = new T.Vector3(), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); let h = 0; for (const [q, e] of L) { const d = Math.acos(Math.min(1, v.dot(q))) / (.36 * e); if (d < 1) h = Math.max(h, Math.sqrt(1 - d * d) * e); } const r = rayon * (.80 + .27 * h), o = (.42 + .62 * Math.min(1, h)) * (.80 + .30 * (v.y * .5 + .5)); p.setXYZ(i, v.x * r, v.y * r * plat, v.z * r); c.set([o, o * 1.02, o * .96], i * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
