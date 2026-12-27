// Le Gue : le plateau de la v2.0, taille d'apres la carte de Clement, qui reagit maintenant. Dalles qui rebondissent, tonneaux qui tremblent, courant qui suit la maree, traces de coups.
import { T, V, X, Y, borne, toile, hasard } from './outils-jeu.js';
import { creerPlateau } from '/decor/plateau.js';
import { creerAlentours } from '/decor/alentours.js';
import { THEMES } from '/decor/themes.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const PI = Math.PI;
export async function creerTerrain(monde, C, k = 0) {
  const S = monde.scene, th = THEMES[k], m = C.maps[k], carte = { nom: m.name, niveaux: m.levels, murs: m.walls, canaux: m.channels }; monde.ambiance(th);
  const pl = creerPlateau(S, carte, th); let al;
  // Le monde de Codex, s'il a depose monde/bernard.glb ; sinon notre decor simple
  // Reperes attendus : cloche (pivot en haut), poste (ou se tient le gardien), lampe_1, lampe_2...
  if (window.MONDE_CODEX) { const g = (await new GLTFLoader().loadAsync(window.MONDE_CODEX)).scene, lampes = []; S.add(g); g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !/^sol|^coquille/i.test(o.name); } if (/^lampe/i.test(o.name)) { const p = o.getWorldPosition(V()); lampes.push([p.x, p.y, p.z, 1]); } }); al = { g, lampes, cloche: g.getObjectByName('cloche'), poste: g.getObjectByName('poste')?.getWorldPosition(V()), tic() {} }; } else al = creerAlentours(S, th);
  for (const [x, y, z, f] of [...(pl.lampes || []), ...(al.lampes || [])]) { const l = new T.PointLight(th.vitre[0], f * 9, 7, 1.6); l.position.set(x, y, z); S.add(l); }
  const mur = p => m.walls.includes(p), eau = p => m.channels.includes(X(p)) && !mur(p);

  // ---- les dalles : le premier lot d'instances du plateau, une par case seche, rangees de haut en bas
  const dalles = pl.g.children.find(o => o.isInstancedMesh), rang = new Map(), base = [], M = new T.Matrix4(); let n = 0; for (let p = 0; p < 81; p++) if (!eau(p)) rang.set(p, n++); for (let i = 0; i < n; i++) { const a = new T.Matrix4(); dalles.getMatrixAt(i, a); base.push(a); }
  dalles.instanceMatrix.setUsage(T.DynamicDrawUsage); const ondes = [], h = new Float32Array(81); let vivant = false;
  const decale = p => h[p] || 0;

  // ---- le courant : meme shader, avec la force et le sens de la maree
  const flots = []; pl.g.traverse(o => { const u = o.material?.uniforms; if (u?.sens && !flots.some(f => f.m === o.material)) { const q = o.material, c = Math.round(o.position.x); u.force = { value: 0 }; u.ph = { value: 0 }; u.sens.value = 1;
    q.fragmentShader = q.fragmentShader.replace('uniform float t,sens,lave;', 'uniform float t,sens,lave,force,ph;').replace('l=w.z*.9-w.y*1.2-t*sens*.5;', 'l=w.z*.9-w.y*1.2-ph;').replace('vec3 c;', 'vec3 c; float cw=u2.x-.5;').replace('float ch=fract(l*.8+x*.34*sens); c+=cE*.17*smoothstep(0.,.05,ch)*smoothstep(.20,.12,ch)*smoothstep(.95,.7,x);', 'float ch=fract(l*1.15+x*.52*sens); c=mix(c,cE*1.15,force*.78*smoothstep(0.,.05,ch)*smoothstep(.24,.17,ch)*smoothstep(.70,.60,x));'); q.needsUpdate = true; flots.push({ m: q, u, c, sens: 0, ph: 0, vit: .12 }); } });
  let elan = 0;

  // ---- tonneaux
  const tonneaux = new Map(); m.walls.forEach((p, i) => { const o = pl.obstacles[i]; if (o) tonneaux.set(p, { o, x: o.position.x, y: o.position.y, z: o.position.z, r: o.rotation.y, t: 9, dx: 0, dz: 0 }); });

  // ---- traces : brulures, fissures, flaques, fleches plantees. Pour les yeux seulement, aucune regle
  const tache = (f, l = 256) => toile(l, l, f), al2 = hasard(31), etoile = (x, l, n2, a, b) => { x.beginPath(); for (let i = 0; i <= n2 * 2; i++) { const r = (i % 2 ? a : b) * l * (.75 + .5 * al2()), t = i * PI / n2; x.lineTo(l / 2 + Math.cos(t) * r, l / 2 + Math.sin(t) * r); } x.closePath(); };
  const TR = { brule: tache((x, l) => { const g = x.createRadialGradient(l / 2, l / 2, 4, l / 2, l / 2, l * .46); g.addColorStop(0, 'rgba(16,8,6,.92)'); g.addColorStop(.55, 'rgba(30,14,8,.70)'); g.addColorStop(1, 'rgba(40,18,8,0)'); x.fillStyle = g; etoile(x, l, 13, .30, .47); x.fill(); }), fissure: tache((x, l) => { x.strokeStyle = 'rgba(30,12,10,.85)'; x.lineCap = 'round'; for (let k = 0; k < 9; k++) { let a = k * 6.283 / 9 + al2() * .5, r = 6, px = l / 2, py = l / 2; for (let s = 0; s < 6; s++) { const e = 10 + al2() * 14; a += (al2() - .5) * .8; const qx = px + Math.cos(a) * e, qy = py + Math.sin(a) * e; x.lineWidth = Math.max(1, 6 - s); x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke(); px = qx; py = qy; r += e; } } }), flaque: tache((x, l) => { x.fillStyle = 'rgba(70,150,190,.42)'; etoile(x, l, 9, .34, .44); x.fill(); x.fillStyle = 'rgba(220,245,255,.35)'; x.beginPath(); x.ellipse(l * .42, l * .40, l * .14, l * .05, -.5, 0, 7); x.fill(); }) };
  const traces = [], plan = new T.PlaneGeometry(1, 1).rotateX(-PI / 2);
  function trace(sorte, p, e = 1.15) { if (eau(p) || mur(p)) return; const q = new T.Mesh(plan, new T.MeshStandardMaterial({ map: TR[sorte], transparent: true, depthWrite: false, roughness: sorte === 'flaque' ? .12 : .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); q.position.copy(pl.lieu(p, .006 + traces.length % 7 * .0006)); q.rotation.y = al2() * 6.28; q.scale.setScalar(Math.min(.98, e)); q.renderOrder = 1; q.userData.sansAO = true; q.receiveShadow = true; S.add(q); traces.push({ q, p, t: 0, fin: sorte === 'flaque' ? 14 : 1e9 }); if (traces.length > 34) { const v = traces.shift(); S.remove(v.q); v.q.material.dispose(); } }
  const plantees = []; function planter(o, p, fin = 60) { S.add(o); plantees.push({ o, p, t: 0, fin, y: o.position.y }); if (plantees.length > 46) S.remove(plantees.shift().o); }

  // ---- la cloche du portique : elle sonne a chaque manche
  let cloche = al.cloche || null; if (!cloche) al.g?.traverse?.(o => { if (o.isMesh && o.material?.metalness === .72 && o.geometry.type === 'LatheGeometry') cloche = o; }); if (!cloche) S.traverse(o => { if (o.isMesh && o.material?.metalness === .72 && o.geometry.type === 'LatheGeometry') cloche = o; }); let volee = 0, tc = 0; const penche = cloche?.rotation.z || 0;

  const G = { S, th, carte, m, plateau: pl, alentours: al, eau, mur, decale, trace, planter, cloche, tonneaux,
    haut: p => pl.haut(p) + (h[p] || 0), lieu: (p, dy = 0) => pl.lieu(p, dy + (h[p] || 0)), sonne() { volee = 1; tc = 0; },
    // La pierre encaisse : une onde part d'une case. force en cases, vitesse en cases par seconde
    onde(p, force = .10, rayon = 3) { ondes.push({ p, force, rayon, t: 0 }); vivant = true; }, cogne(p, dx, dz, f = 1) { const b = tonneaux.get(p); if (b) { b.t = 0; b.dx = dx * f; b.dz = dz * f; } },
    maree(v) { for (const f of flots) f.sens = v * (f.c < 4 ? 1 : -1); }, pousse(f = 1) { elan = Math.max(elan, f); },
    net() { for (const t of traces) S.remove(t.q); traces.length = 0; for (const p of plantees) S.remove(p.o); plantees.length = 0; },
    tic(dt, t) {
      if (vivant) { h.fill(0); for (const o of ondes) { o.t += dt; for (let p = 0; p < 81; p++) { const d = Math.hypot(X(p) - X(o.p), Y(p) - Y(o.p)); if (d > o.rayon) continue; const q = o.t - d * .055; if (q > 0) h[p] -= o.force * (1 - d / (o.rayon + .6)) * Math.sin(q * 21) * Math.exp(-q * 8.5); } } for (let i = ondes.length; i--;) if (ondes[i].t > 1.1) ondes.splice(i, 1); vivant = ondes.length > 0; if (!vivant) h.fill(0); for (const [p, i] of rang) { M.copy(base[i]); M.elements[13] += h[p]; dalles.setMatrixAt(i, M); } dalles.instanceMatrix.needsUpdate = true; }
      elan *= Math.exp(-dt * 1.1); for (const f of flots) { const v = f.sens * (.42 + 2.6 * elan) || .10 * Math.sin(t * .4); f.vit += (v - f.vit) * Math.min(1, dt * 3); f.ph += f.vit * dt; f.u.ph.value = f.ph; f.u.t.value = t; f.u.force.value += ((f.sens ? 1 : 0) - f.u.force.value) * Math.min(1, dt * 2.5); if (f.sens) f.u.sens.value = f.sens; }
      for (const b of tonneaux.values()) if (b.t < 1.2) { b.t += dt; const k = Math.exp(-b.t * 5.5) * Math.sin(b.t * 30), a = b.t >= 1.2 ? 0 : 1; b.o.position.set(b.x + b.dx * .10 * k * a, b.y + Math.abs(k) * .05 * a, b.z + b.dz * .10 * k * a); b.o.rotation.set(b.dz * .26 * k * a, b.r, -b.dx * .26 * k * a); }
      for (let i = traces.length; i--;) { const c = traces[i]; c.t += dt; c.q.material.opacity = borne(c.t * 6) * borne((c.fin - c.t) / 3); if (c.t > c.fin) { S.remove(c.q); traces.splice(i, 1); } }
      for (let i = plantees.length; i--;) { const c = plantees[i]; c.t += dt; c.o.position.y = c.y + (h[c.p] || 0) - Math.max(0, c.t - c.fin) * .5; if (c.t > c.fin + 1.5) { S.remove(c.o); plantees.splice(i, 1); } }
      if (volee > .002 && cloche) { tc += dt; volee *= Math.exp(-dt * .75); cloche.rotation.z = penche + Math.sin(tc * 5.2) * .62 * volee; }
      al.tic?.(t); } };
  return G;
}
