// Separe un maillage en ilots (morceaux qui ne se touchent pas), puis range chaque ilot dans la piece dont il est le plus proche.
import * as T from 'three';
export function plat(racine) { // un seul maillage, positions en metres, sans quantification
  let m; racine.updateMatrixWorld(true); racine.traverse(o => { if (o.isMesh && !m) m = o; }); const g = m.geometry, n = g.attributes.position.count, sortie = new T.BufferGeometry(), v = new T.Vector3(), N = new T.Matrix3().getNormalMatrix(m.matrixWorld), p = new Float32Array(n * 3), q = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(p, i * 3); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(N).normalize().toArray(q, i * 3); uv[i * 2] = g.attributes.uv.getX(i); uv[i * 2 + 1] = g.attributes.uv.getY(i); }
  sortie.setAttribute('position', new T.BufferAttribute(p, 3)); sortie.setAttribute('normal', new T.BufferAttribute(q, 3)); sortie.setAttribute('uv', new T.BufferAttribute(uv, 2)); sortie.setIndex(g.index ? Array.from(g.index.array) : [...Array(n).keys()]); return { g: sortie, mat: m.material };
}
export function ilots(g, grain = 1e-4) {
  const p = g.attributes.position.array, n = p.length / 3, pere = new Int32Array(n).map((_, i) => i), chef = i => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; }, lie = (a, b) => { a = chef(a); b = chef(b); if (a !== b) pere[a] = b; }, vus = new Map(), ix = g.index.array;
  for (let i = 0; i < n; i++) { const k = Math.round(p[i * 3] / grain) + '_' + Math.round(p[i * 3 + 1] / grain) + '_' + Math.round(p[i * 3 + 2] / grain); if (vus.has(k)) lie(i, vus.get(k)); else vus.set(k, i); }
  for (let i = 0; i < ix.length; i += 3) { lie(ix[i], ix[i + 1]); lie(ix[i], ix[i + 2]); }
  const l = new Map(); for (let i = 0; i < ix.length; i += 3) { const c = chef(ix[i]); if (!l.has(c)) l.set(c, { tris: [], b: new T.Box3() }); const e = l.get(c); e.tris.push(i); for (let k = 0; k < 3; k++) e.b.expandByPoint(new T.Vector3(...p.subarray(ix[i + k] * 3, ix[i + k] * 3 + 3))); }
  return [...l.values()].sort((a, b) => b.tris.length - a.tris.length);
}
// Une geometrie a partir d'une liste d'ilots, recentree sur son pivot
export function extraire(g, liste, pivot) {
  const ix = g.index.array, s = new Map(), P = [], N = [], U = [], I = [], a = g.attributes;
  for (const e of liste) for (const t of e.tris) for (let k = 0; k < 3; k++) { const i = ix[t + k]; let j = s.get(i); if (j === undefined) { j = P.length / 3; s.set(i, j); P.push(a.position.getX(i) - pivot.x, a.position.getY(i) - pivot.y, a.position.getZ(i) - pivot.z); N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i)); U.push(a.uv.getX(i), a.uv.getY(i)); } I.push(j); }
  const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); o.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); o.setIndex(I); return o;
}
