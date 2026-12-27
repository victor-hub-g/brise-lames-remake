// Deux corps pour les memes gestes. creerMorceaux : six pieces qui flottent. creerArticule : un corps d'un seul tenant, plie par un squelette.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { plat, ilots, extraire } from './ilots.js';
import { PIECES } from './gestes.js';
import { Ressort, borne } from './outils.js';
const V = (...a) => new T.Vector3(...a), charge = u => new GLTFLoader().loadAsync(u), EUL = 'YXZ';
const matiere = m => { const n = new T.MeshStandardMaterial({ map: m.map || m.emissiveMap, normalMap: m.normalMap, roughnessMap: m.roughnessMap, metalnessMap: m.metalnessMap, metalness: m.metalnessMap ? .85 : 0, roughness: m.roughnessMap ? 1 : .55 }); for (const k of ['map', 'normalMap', 'roughnessMap']) if (n[k]) n[k].anisotropy = 8; if (n.map) n.map.colorSpace = T.SRGBColorSpace; return n; };
// frequence et amortissement des ressorts de chaque piece : c'est la trainee qui donne la vie
// une main ancree a un point precis : on calcule le deplacement equivalent avant le ressort
const ancre = (p, R) => { const l = new T.Quaternion().setFromEuler(new T.Euler(0, -p.corps.r[1] * .8, 0)), o = { ...p }; for (const m of ['mainD', 'mainG']) if (p[m].la) { const v = V(...p[m].a).sub(V(...p.corps.p)).applyQuaternion(l).sub(R[m]); o[m] = { ...p[m], p: p[m].p.map((x, i) => x + (v.getComponent(i) - x) * p[m].la) }; } return o; };
const SOUPLE = { corps: [13, .72], tete: [7.5, .48], mainD: [15, .62], mainG: [8.5, .50], piedD: [16, .9], piedG: [16, .9] };
function suiveur() { const r = Object.fromEntries(PIECES.map(k => [k, new Ressort(9, ...SOUPLE[k])])); return { va(pose, dt) { const o = {}; for (const k of PIECES) { const x = r[k].va([...pose[k].p, ...pose[k].r, ...pose[k].s], dt); o[k] = { p: V(x[0], x[1], x[2]), q: new T.Quaternion().setFromEuler(new T.Euler(x[3], x[4], x[5], EUL)), s: V(x[6], x[7], x[8]) }; } return o; }, net() { for (const k of PIECES) r[k].neuf = true; } }; }

export async function creerPoisson(url, taille = .62) { const { g, mat } = plat((await charge(url)).scene); g.computeBoundingBox(); const b = g.boundingBox, h = b.max.y - b.min.y, e = taille / h, prise = b.min.y + h * .17; g.translate(-(b.min.x + b.max.x) / 2, -prise, -(b.min.z + b.max.z) / 2).scale(e, e, e); const m = matiere(mat); m.roughness = .38; m.metalness = .12; const o = new T.Mesh(g, m); o.castShadow = true; o.userData = { bout: (b.max.y - prise) * e, base: h * .20 * e }; return o; }

// ---------- En six morceaux
export async function creerMorceaux(url, { poisson = null, axe = -Math.PI / 2, haut = 1 } = {}) {
  const { g, mat } = plat((await charge(url)).scene); g.rotateY(axe); g.computeBoundingBox(); const b = g.boundingBox, e = 1 / (b.max.y - b.min.y); g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2).scale(e, e, e);
  const L = ilots(g).map(i => ({ ...i, c: i.b.getCenter(V()), t: i.b.getSize(V()) })), gros = L.slice(0, 6), petits = L.slice(6), tri = [...gros].sort((a, b) => b.c.y - a.c.y), tete = tri[0], corps = gros.filter(i => i !== tete).sort((a, b) => b.tris.length - a.tris.length)[0], reste = gros.filter(i => i !== tete && i !== corps).sort((a, b) => a.c.y - b.c.y), pieds = reste.slice(0, 2).sort((a, b) => a.c.x - b.c.x), mains = reste.slice(2).sort((a, b) => a.c.x - b.c.x);
  const P = { corps: [corps], tete: [tete], mainD: [mains[0]], mainG: [mains[1]], piedD: [pieds[0]], piedG: [pieds[1]] };
  for (const i of petits) { let m = null, d = 1e9; for (const [k, l] of Object.entries(P)) { const q = l[0].b.distanceToPoint(i.c); if (q < d) { d = q; m = k; } } P[m].push(i); }
  const pied = i => V(i.c.x, i.b.min.y + .012, i.c.z - i.t.z * .18), poing = i => V(i.c.x + Math.sign(i.c.x) * i.t.x * .12, i.b.min.y + i.t.y * .27, i.c.z + .008);
  const piv = { corps: V(0, corps.b.min.y + corps.t.y * .30, corps.c.z), tete: V(0, tete.b.min.y + tete.t.y * .12, corps.c.z), mainD: poing(mains[0]), mainG: poing(mains[1]), piedD: pied(pieds[0]), piedG: pied(pieds[1]) };
  const groupe = new T.Group(), M = matiere(mat), pc = {}; for (const k of PIECES) { const m = new T.Mesh(extraire(g, P[k], piv[k]), M); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; const n = new T.Group(); n.add(m); groupe.add(n); pc[k] = n; }
  if (poisson) { const s = new T.Group(); s.add(poisson); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.z = .22; pc.mainD.add(s); }
  const dos = { g: V(.115, corps.b.max.y - .030 - piv.corps.y, corps.b.min.z + .022 - piv.corps.z), d: V(-.115, corps.b.max.y - .030 - piv.corps.y, corps.b.min.z + .022 - piv.corps.z) };
  const suit = suiveur(), cq = new T.Quaternion(), y = new T.Euler(); groupe.scale.setScalar(haut); groupe.userData = { sorte: 'morceaux', pieces: pc, poisson, tris: g.index.count / 3 };
  return { g: groupe, morceaux: true, os: 6, poisson, net: () => suit.net(),
    pose(p, dt) { const o = suit.va(ancre(p, piv), dt), c = o.corps; pc.corps.position.copy(piv.corps).add(c.p); pc.corps.quaternion.copy(c.q); pc.corps.scale.copy(c.s);
      // la tete suit le cou ; les mains suivent le buste ; les pieds sont au sol
      const cou = piv.tete.clone().sub(piv.corps).multiply(c.s).applyQuaternion(c.q); pc.tete.position.copy(pc.corps.position).add(cou).add(o.tete.p.clone().applyQuaternion(c.q)); pc.tete.quaternion.copy(c.q).multiply(o.tete.q); pc.tete.scale.copy(o.tete.s);
      if (p.tete.l) { pc.tete.position.lerp(cou.fromArray(p.tete.w), p.tete.l); cq.setFromEuler(new T.Euler(...p.tete.r, EUL)); pc.tete.quaternion.slerp(cq, p.tete.l); }
      y.setFromQuaternion(c.q, EUL); cq.setFromEuler(new T.Euler(0, y.y * .8, 0)); for (const k of ['mainD', 'mainG']) { pc[k].position.copy(piv[k]).add(o[k].p).applyQuaternion(cq).add(c.p); pc[k].quaternion.copy(cq).multiply(o[k].q); pc[k].scale.copy(o[k].s); }
      for (const k of ['piedD', 'piedG']) { pc[k].position.copy(piv[k]).add(o[k].p); pc[k].quaternion.copy(o[k].q); pc[k].scale.copy(o[k].s); } groupe.updateMatrixWorld(true); },
    epaules: () => ['g', 'd'].map(k => pc.corps.localToWorld(dos[k].clone())), buste: () => ({ c: pc.corps.localToWorld(V(0, .06, 0)), r: .155 * haut }), lame: () => poisson && [poisson.localToWorld(V(0, poisson.userData.base, 0)), poisson.localToWorld(V(0, poisson.userData.bout, 0))] };
}

// ---------- Corps d'un seul tenant, avec squelette
export async function creerArticule(url, { poisson = null, haut = 1 } = {}) {
  const gl = await charge(url), o = gl.scene, os = {}; let peau; o.traverse(m => { if (m.isBone) os[m.name] = m; if (m.isSkinnedMesh) peau = m; }); peau.material = matiere(peau.material); peau.castShadow = peau.receiveShadow = true; peau.frustumCulled = false;
  o.updateMatrixWorld(true); const b = new T.Box3().setFromObject(o), e = 1 / (b.max.y - b.min.y); const cadre = new T.Group(); cadre.add(o); o.scale.multiplyScalar(e); o.position.set(-(b.min.x + b.max.x) / 2 * e, -b.min.y * e, -(b.min.z + b.max.z) / 2 * e); cadre.updateMatrixWorld(true);
  const repos = Object.fromEntries(Object.entries(os).map(([k, n]) => [k, { p: n.position.clone(), q: n.quaternion.clone(), wp: n.getWorldPosition(V()), wq: n.getWorldQuaternion(new T.Quaternion()) }]));
  const groupe = new T.Group(); groupe.add(cadre); groupe.scale.setScalar(haut); let main = null;
  if (poisson) { main = new T.Group(); const s = new T.Group(); s.add(poisson); s.rotation.set(Math.PI / 2, 0, 0); s.rotation.z = .22; main.add(s); groupe.add(main); }
  const suit = suiveur(), Q = () => new T.Quaternion(), a = V(), c = V(), d = V(), q1 = Q(), q2 = Q(), inv = Q();
  // rotation voulue en axes du personnage, posee sur un os
  const monde = (n, wq) => { n.parent.getWorldQuaternion(inv).invert(); groupe.getWorldQuaternion(q2); n.quaternion.copy(inv.multiply(q2).multiply(wq)); n.updateWorldMatrix(false, true); };
  const lieu = n => groupe.worldToLocal(n.getWorldPosition(V())), sens = n => { groupe.getWorldQuaternion(q2).invert(); return q2.clone().multiply(n.getWorldQuaternion(Q())); };
  function membre(A, B, C2, but, pole) { const pa = lieu(A), pb = lieu(B), pc = lieu(C2), l1 = pa.distanceTo(pb), l2 = pb.distanceTo(pc), dir = but.clone().sub(pa); let L = dir.length(); const max = (l1 + l2) * .995; if (L > max) L = max; dir.normalize(); const k = borne((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), v = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize(), nb = pa.clone().addScaledVector(dir, l1 * k).addScaledVector(v, l1 * Math.sqrt(1 - k * k)), nc = pa.clone().addScaledVector(dir, L);
    monde(A, new T.Quaternion().setFromUnitVectors(pb.clone().sub(pa).normalize(), nb.clone().sub(pa).normalize()).multiply(sens(A))); const b2 = lieu(B), c2 = lieu(C2); monde(B, new T.Quaternion().setFromUnitVectors(c2.sub(b2).normalize(), nc.sub(b2).normalize()).multiply(sens(B))); }
  const R = { hanche: repos.Hips.wp, mainD: repos.RightHand.wp, mainG: repos.LeftHand.wp, piedD: repos.RightFoot.wp, piedG: repos.LeftFoot.wp };
  groupe.userData = { sorte: 'articule', os, repos, peau, tris: peau.geometry.index.count / 3 };
  const mixeur = new T.AnimationMixer(o), clip = gl.animations[0];
  const colle = () => { if (!main) return; const h = os.RightHand, doigt = lieu(os.RightHand_End), p = lieu(h); main.position.copy(p).lerp(doigt, .55); };
  return { g: groupe, morceaux: false, os: Object.keys(os).length, poisson, clip, net: () => suit.net(),
    pose(p, dt) { const w = suit.va(ancre(p, R), dt), k = w.corps; for (const [n, r] of Object.entries(repos)) { os[n].position.copy(r.p); os[n].quaternion.copy(r.q); os[n].scale.set(1, 1, 1); }
      // bassin : une part de la rotation ; la colonne prend le reste
      const ce = new T.Euler().setFromQuaternion(k.q, EUL), couche = borne((Math.abs(ce.x) - .55) / .5), part = .38 + .62 * couche, bas = new T.Quaternion().setFromEuler(new T.Euler(ce.x * part, ce.y * (.45 + .55 * couche), ce.z * part, EUL));
      const H = os.Hips; H.position.copy(H.parent.worldToLocal(groupe.localToWorld(R.hanche.clone().add(k.p)))); H.updateWorldMatrix(false, true); monde(H, bas.clone().multiply(repos.Hips.wq)); for (const [n, f] of [['Spine02', .34], ['Spine01', .67], ['Spine', 1]]) monde(os[n], bas.clone().slerp(k.q, f).multiply(repos[n].wq)); H.scale.set(1, 1, 1); peau.parent.scale.y;
      const tq = k.q.clone().multiply(w.tete.q); monde(os.neck, k.q.clone().slerp(tq, .4).multiply(repos.neck.wq)); monde(os.Head, tq.clone().multiply(repos.Head.wq));
      const lacet = new T.Quaternion().setFromEuler(new T.Euler(0, ce.y * .8, 0));
      for (const [m, S, A, B, C2, cote] of [['mainD', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand', -1], ['mainG', 'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 1]]) { const but = couche > .5 ? R[m].clone().sub(R.hanche).applyQuaternion(k.q).add(R.hanche).add(k.p).lerp(R[m].clone().add(w[m].p).add(k.p), .55) : R[m].clone().add(w[m].p).applyQuaternion(lacet).add(k.p); membre(os[A], os[B], os[C2], but, V(cote * .75, -.5, -.65).applyQuaternion(k.q));
        const suivi = sens(os[C2]), voulu = lacet.clone().multiply(w[m].q).multiply(repos[C2].wq), ang = suivi.angleTo(voulu); monde(os[C2], suivi.clone().slerp(voulu, Math.min(1, 1.05 / Math.max(ang, .001)))); }
      for (const [m, A, B, C2, D] of [['piedD', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'], ['piedG', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase']]) { membre(os[A], os[B], os[C2], R[m].clone().add(w[m].p), V(0, .15, 1).applyQuaternion(couche > .5 ? k.q.clone().slerp(new T.Quaternion(), .3) : new T.Quaternion().setFromEuler(new T.Euler(0, new T.Euler().setFromQuaternion(w[m].q, EUL).y, 0)))); monde(os[C2], w[m].q.clone().multiply(repos[C2].wq)); }
      groupe.updateMatrixWorld(true); if (main) { colle(); const mq = sens(os.RightHand).multiply(repos.RightHand.wq.clone().invert()); main.quaternion.copy(mq); groupe.updateMatrixWorld(true); } },
    // le geste tout fait de la bibliotheque, joue tel quel
    joueClip(t) { if (!this.action) { this.action = mixeur.clipAction(clip); this.action.play(); } mixeur.setTime(t % clip.duration); groupe.updateMatrixWorld(true); if (main) { colle(); main.quaternion.copy(sens(os.RightHand).multiply(repos.RightHand.wq.clone().invert())); groupe.updateMatrixWorld(true); } }, arretClip() { if (this.action) { mixeur.stopAllAction(); this.action = null; } suit.net(); },
    main: k => os[k === 'D' ? 'RightHand' : 'LeftHand'].getWorldPosition(V()).lerp(os[k === 'D' ? 'RightHand_End' : 'LeftHand_End'].getWorldPosition(V()), .55), epaules: () => [1, -1].map(s => { const n = os.Spine, l = V(s * .115, .545, -.115).sub(repos.Spine.wp).applyQuaternion(repos.Spine.wq.clone().invert()); return groupe.localToWorld(lieu(n).add(l.applyQuaternion(sens(n)))); }), buste: () => ({ c: os.Spine01.getWorldPosition(V()), r: .150 * haut }), lame: () => poisson && [poisson.localToWorld(V(0, poisson.userData.base, 0)), poisson.localToWorld(V(0, poisson.userData.bout, 0))] };
}
