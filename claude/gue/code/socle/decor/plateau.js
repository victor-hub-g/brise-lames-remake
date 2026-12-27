// Le plateau : les 81 cases de Clement (niveaux, obstacles, courants lus dans combat.js), taillees dans la coquille de Bernard.
import * as T from 'three';
import { Lot, bloc, roche, graine, textures, repete, fbm, bruit, borne, piece, fondre, tour, boule, cone, cyl, tube, extrude } from '/maquette/js/outils.js';
import { BRUIT } from './monde.js';
import { feuillage } from './feuillage.js';
import { NIV } from './themes.js';
const PI = Math.PI;
let TX = null; const grains = () => (TX ??= textures(repete((u, v) => fbm(u, v, 5), 9), 256, 2.6, .30));

// Pierre rayee creme et brique. Les rayures suivent la coquille : elles passent d'une case a l'autre et descendent sur les cotes.
export function coquille(clair, fonce, { centre = null, large = 1.9, veine = 1, rug = .74, doux = 0 } = {}) {
  const [g, n] = grains(), m = new T.MeshStandardMaterial({ map: g, normalMap: n, roughness: rug, metalness: 0 }); m.normalScale.setScalar(.7);
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cA: { value: new T.Color(clair) }, cB: { value: new T.Color(fonce) }, ce: { value: centre || new T.Vector3() } });
    s.vertexShader = 'varying vec3 vMo;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 mo=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n mo=instanceMatrix*mo;\n#endif\n vMo=(modelMatrix*mo).xyz;');
    const motif = centre ? 'float an=atan(q.z-ce.z,q.x-ce.x), ra=length(q.xz-ce.xz); float b=an*15.+ra*.42+(fb(q.xz*.35)-.5)*2.4;' : `float e=q.x-q.z,f=q.x+q.z-8.; float b=(e+.028*f*f)*${(PI / large).toFixed(3)}+(fb(q.xz*.8+7.)-.5)*1.5;`;
    s.fragmentShader = `varying vec3 vMo; uniform vec3 cA,cB,ce; ${BRUIT}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 q=vMo; ${motif} float t=smoothstep(-.16,.16,sin(b)); vec3 c=mix(cA,cB,t); vec2 z=q.xz+q.y*vec2(.7,.4);
        float ec=smoothstep(.80,.86,nb(z*9.))*t; c=mix(c,cA,ec*${doux ? '.16' : '.62'}); float ve=1.-smoothstep(0.,.045,abs(fb(z*1.7)-.5)); c=mix(c,c*vec3(.80,.72,.70),ve*(1.-t*.6)*${veine.toFixed(2)}*.55); c*=.93+.14*fb(z*.6);${doux ? ' c=mix(c,mix(cA,cB,.42),.34);' : ''}
        diffuseColor.rgb*=c; }`);
  }; m.customProgramCacheKey = () => 'coq' + (centre ? 1 : 0) + large + veine + doux; return m;
}

// L'eau des courants, ou la lave : chevrons dans le sens du courant, ecume au bord.
function flot(th, sens = 1) {
  return new T.ShaderMaterial({ uniforms: { t: { value: 0 }, cA: { value: new T.Color(th.eau[0]) }, cB: { value: new T.Color(th.eau[1]) }, cE: { value: new T.Color(th.eau[2]) }, sens: { value: sens }, lave: { value: th.lave } }, side: T.DoubleSide,
    vertexShader: 'varying vec3 w; varying vec2 u2; void main(){ u2=uv; vec4 m=modelMatrix*vec4(position,1.); w=m.xyz; gl_Position=projectionMatrix*viewMatrix*m; }',
    fragmentShader: `varying vec3 w; varying vec2 u2; uniform float t,sens,lave; uniform vec3 cA,cB,cE; ${BRUIT}
      void main(){ float x=abs(u2.x-.5)*2., l=w.z*.9-w.y*1.2-t*sens*.5; float n=fb(vec2(w.x*2.4,l*1.5)), m=nb(vec2(w.x*7.,l*4.)); vec3 c;
        if(lave>.5){ float cr=smoothstep(.40,.62,n+(m-.5)*.14); c=mix(cE*1.15,cB*1.05,smoothstep(.26,.46,n)); c=mix(c,cA*1.3+cB*.16,cr*.82); c+=cE*.8*(1.-smoothstep(0.,.035,abs(n-.46))); c=mix(c,cE*1.25,smoothstep(.84,.98,x)*.7); }
        else { c=mix(cA,cB,smoothstep(.30,.72,n)); float ch=fract(l*.8+x*.34*sens); c+=cE*.17*smoothstep(0.,.05,ch)*smoothstep(.20,.12,ch)*smoothstep(.95,.7,x); float ri=1.-smoothstep(0.,.035,abs(fb(vec2(w.x*3.,l*2.2)+4.)-.5)); c=mix(c,cE,ri*.42); float ec=smoothstep(.74,.92,x+(m-.5)*.30); c=mix(c,cE,ec*.85); float to=smoothstep(-.15,-.8,w.y); c=mix(c,cE,to*smoothstep(.35,.75,nb(vec2(w.x*14.,l*3.)))*.8); }
        gl_FragColor=vec4(c,1.); }` });
}

// nu : seulement les cases, l'eau et les obstacles, pour se poser sur un de ses decors peints.
export function creerPlateau(scene, carte, th, { nu = false, marche = NIV, fond: FOND = -1.25 } = {}) {
  const g = new T.Group(); scene.add(g); const al = graine(4000 + th.nom.length), R = (a, b) => a + (b - a) * al(), blanc = v => new T.Color(v, v, v);
  const niv = (x, y) => (x < 0 || y < 0 || x > 8 || y > 8 ? null : carte.niveaux[x + 9 * y]), mur = p => carte.murs.includes(p), canal = x => carte.canaux.includes(x);
  // Une case du courant est creusee, sauf si elle porte un obstacle.
  const creux = (x, y) => canal(x) && !mur(x + 9 * y), haut = (x, y) => creux(x, y) ? -.12 : niv(x, y) * marche;
  const pierre = coquille(th.clair, th.fonce), dalle = new Lot(bloc(1, 1, 1, .055, 3), pierre), pave = new Lot(bloc(1, 1, 1, .07, 2), pierre), coeur = new Lot(new T.BoxGeometry(1, 1, 1), new T.MeshStandardMaterial({ color: '#241a24', roughness: 1 }));
  const teinte = n => blanc((n === 0 ? th.bas : n === 1 ? .96 : 1.05) * R(.95, 1.04));
  for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) {
    const h = haut(x, y), n = niv(x, y), c = creux(x, y); if (!c) dalle.pose([x + R(-.004, .004), h - .10, y + R(-.004, .004)], [R(-.004, .004), R(-.006, .006), R(-.004, .004)], [.982, .20, .982], teinte(n));
    coeur.pose([x, (h - .14 + FOND) / 2, y], null, [.93, h - .14 - FOND, .93], blanc(1));
    for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { const v = niv(x + dx, y + dy), bas = v === null ? FOND : haut(x + dx, y + dy) - .15; if (c && v !== null) continue; const ht = h - (c ? .3 : .19); if (ht - bas < .05) continue; const rang = Math.max(1, Math.round((ht - bas) / .30)), e = (ht - bas) / rang;
      for (let k = 0; k < rang; k++) { const s = (k % 2 ? .12 : -.12) + R(-.04, .04); for (const [a, b] of [[-.496, s], [s, .496]]) { const d = (a + b) / 2, l = b - a - .012, px = x + dx * .452 + (dx ? 0 : d), pz = y + dy * .452 + (dx ? d : 0); pave.pose([px, bas + e * (k + .5), pz], null, [dx ? .088 : l, e * .965, dx ? l : .088], blanc((n === 0 || c ? th.bas * .86 : .78) * R(.90, 1.06))); } } }
  }
  [dalle, pave, coeur].forEach(l => l.faire(g));
  // Les deux courants, et leurs chutes au bord du plateau
  const flots = []; for (const [i, x] of carte.canaux.entries()) { const m = flot(th, i ? -1 : 1); flots.push(m); const s = new T.Mesh(new T.PlaneGeometry(.99, 9).rotateX(-PI / 2), m); s.position.set(x, -.115, 4); s.receiveShadow = true; g.add(s); for (const [z, r] of [[8.5, 0], [-.5, PI]]) { const c = new T.PlaneGeometry(1.0, 1, 6, 18), p = c.attributes.position; for (let k = 0; k < p.count; k++) { const u = .5 - p.getY(k), a = Math.min(1, u * 3.2) * PI / 2, b = Math.max(0, u - .3125) / .6875; p.setXYZ(k, p.getX(k), -.112 - .16 * (1 - Math.cos(a)) - b * (nu ? .30 : .95), -.13 + .20 * Math.sin(a) + .02 * Math.sin(p.getX(k) * 21) * b); } c.computeVertexNormals(); const f = new T.Mesh(c, m); f.position.set(x, 0, z); f.rotation.y = r; g.add(f); } }
  // Obstacles : tonneau au Gue, tonneau sous la neige aux Iles, borne a rune a la Faille
  const uni = new T.MeshStandardMaterial({ vertexColors: true, roughness: .68 }), PROFIL = [[0, 0], [.205, 0], [.262, .14], [.275, .27], [.262, .40], [.205, .54], [0, .54]], douves = tour(PROFIL, 26);
  { const p = douves.attributes.position, q = new T.Vector3(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const a = Math.atan2(q.z, q.x), k = 1 - .022 * Math.pow(Math.abs(Math.cos(a * 6.5)), 14); p.setXYZ(i, q.x * k, q.y, q.z * k); } douves.computeVertexNormals(); }
  const cercle = (y, r2) => piece(new T.TorusGeometry(r2, .024, 7, 30), th.nuit === 1 ? '#7f8fa6' : '#8a8f98', { p: [0, y, 0], r: [PI / 2, 0, 0] });
  const tonneau = () => fondre([piece(douves, th.nuit === 1 ? '#8a5a3e' : '#a9683a'), cercle(.115, .252), cercle(.425, .252), piece(cyl(.192, .192, .02, 22), '#d8a062', { p: [0, .542, 0] }), piece(new T.TorusGeometry(.198, .018, 6, 26), '#8b5630', { p: [0, .545, 0], r: [PI / 2, 0, 0] })]);
  const neige = fondre([piece(boule(.235, 18), '#f4f8ff', { p: [0, .56, 0], e: [1, .42, 1] }), ...[0, 1, 2, 3, 4].map(i => piece(boule(.07, 8), '#eaf1ff', { p: [Math.cos(i * 1.3) * .19, .53, Math.sin(i * 1.3) * .19], e: [1, .9, 1] }))]);
  const lueur = new T.MeshBasicMaterial({ color: new T.Color('#ffb52e').multiplyScalar(2.6) }), pose = (geo, m, x, y, z, r, e) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = r; o.scale.setScalar(e); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  const borneG = fondre([piece(extrude([[-.24, 0], [.24, 0], [.215, .50], [.13, .60], [-.13, .60], [-.215, .50]], .30, .035), '#6a6470'), piece(bloc(.62, .10, .46, .03, 1), '#544e5a', { p: [0, .05, 0] })]);
  const obstacles = []; for (const p of carte.murs) { const x = p % 9, y = Math.floor(p / 9), h = niv(x, y) * marche; if (th.lave) { const o = pose(borneG, uni, x, h, y, PI / 4 + R(-.10, .10), 1.08); obstacles.push(o); const a = new T.Mesh(new T.TorusGeometry(.085, .017, 6, 20, PI * 1.45), lueur); a.position.set(0, .34, .188); a.rotation.z = -.6; const b = new T.Mesh(bloc(.030, .20, .012, .004, 1), lueur); b.position.set(0, .30, .188); o.add(a, b); } else { obstacles.push(pose(tonneau(), uni, x, h, y, al() * 6, 1.14)); if (th.nuit === 1) pose(neige, uni, x, h, y, al() * 6, 1.14); } }

  // Le bord : poutre et coquilles dorees au Gue, echafaudage et lanternes ailleurs
  const Q = [], lampes = [], verre = new T.MeshBasicMaterial({ color: new T.Color(th.vitre[0]).multiplyScalar(2.2) });
  const cote = (f) => { for (const k of [0, 1]) f((d, y, e, geo, c, r = 0, s = 1) => Q.push(piece(geo, c, k ? { p: [8.5 + e, y, d], r: [0, PI / 2 + r, 0], e: s } : { p: [d, y, 8.5 + e], r: [0, r, 0], e: s })), k); };
  cote((met) => {
    const or = th.lave || th.nuit === 1 ? th.pilier : th.dore; met(4.15, -.86, .19, bloc(9.5, .42, .28, .05, 2), th.rambarde); met(4.15, -.665, .335, bloc(9.55, .05, .05, .015, 1), or); met(4.15, -1.055, .335, bloc(9.55, .05, .05, .015, 1), or); met(4.15, -.645, .19, bloc(9.6, .05, .30, .02, 1), th.rambarde);
    if (!th.lave && th.nuit !== 1) for (let i = 0; i < 6; i++) { const d = .55 + i * 1.42; for (let j = -3; j <= 3; j++) met(d + Math.sin(j * .36) * .115, -.90 + Math.cos(j * .36) * .115, .34, cone(.043, .20, 7), th.dore, 0, [1, 1, .5]); met(d, -.955, .345, boule(.055, 10), '#f3c65a', 0, [1.3, .8, .6]); }
    else for (let i = 0; i < 5; i++) { const d = .2 + i * 1.98; met(d, -1.7, .22, bloc(.20, 1.9, .20, .03, 1), th.pilier); if (i < 4) { met(d + .99, -1.75, .20, bloc(2.4, .13, .13, .02, 1), th.pilier); } }
  });
  const poteau = (x, z) => { Q.push(piece(cyl(.15, .17, 1.05, 14), th.lave || th.nuit === 1 ? th.pilier : th.rambarde, { p: [x, -.42, z] })); if (!th.lave && th.nuit !== 1) Q.push(piece(boule(.20, 16), th.dore, { p: [x, .22, z] }), piece(cyl(.19, .19, .07, 16), th.dore, { p: [x, .06, z] })); else Q.push(piece(boule(.22, 12), th.nuit === 1 ? '#f1f6ff' : '#4b4245', { p: [x, .13, z], e: [1, .5, 1] })); }; poteau(8.80, 8.80); poteau(-.72, 8.80); poteau(8.80, -.72);
  if (th.lave || th.nuit === 1) for (const [x, z] of [[2.2, 9.02], [6.2, 9.02], [9.02, 2.2], [9.02, 6.2]]) { Q.push(piece(cyl(.13, .10, .26, 8), '#3a2f2c', { p: [x, -1.32, z] }), piece(cone(.16, .13, 8), '#3a2f2c', { p: [x, -1.13, z] })); const l = new T.Mesh(cyl(.105, .085, .20, 8), verre); l.position.set(x, -1.32, z); l.scale.setScalar(1.12); l.userData.sansAO = true; g.add(l); lampes.push([x + (x > 9 ? .5 : 0), -1.2, z + (z > 9 ? .5 : 0), .9]); }
  // Glacons, ou cendre, sous le bord
  if (th.nuit === 1) for (let i = 0; i < 46; i++) { const k = i % 2, d = R(-.4, 8.6), h = R(.10, .34); Q.push(piece(cone(R(.022, .045), h, 5), '#dff1ff', { p: k ? [8.86, -1.10 - h / 2, d] : [d, -1.10 - h / 2, 8.86], r: [PI, 0, 0] })); }
  // Sous le plateau : les arches du viaduc au Gue
  if (!th.lave && th.nuit !== 1) for (const k of [0, 1]) for (let i = 0; i < 3; i++) { const s = new T.Shape(); s.moveTo(-1.6, -3.4); s.lineTo(-1.6, 0); s.lineTo(1.6, 0); s.lineTo(1.6, -3.4); s.lineTo(1.12, -3.4); s.lineTo(1.12, -1.75); s.absarc(0, -1.75, 1.12, 0, PI, false); s.lineTo(-1.12, -3.4); const e = new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 20 }), d = 1 + i * 3.2; Q.push(piece(e, i % 2 ? '#2c676d' : th.pilier, k ? { p: [8.05, -1.12, d], r: [0, PI / 2, 0] } : { p: [d, -1.12, 8.05] })); }
  const bord = new T.Mesh(fondre(Q), uni); bord.castShadow = bord.receiveShadow = true; g.add(bord); if (nu) { bord.visible = false; for (const o of g.children) if (o.userData.sansAO) o.visible = false; }
  if (!th.lave && th.nuit !== 1) { const o = new T.Mesh(new T.BoxGeometry(8.4, 4.2, 8.4), new T.MeshStandardMaterial({ color: '#153a40', roughness: 1 })); o.position.set(3.7, -3.4, 3.7); if (!nu) g.add(o); }
  // Mousse, sable ou cendre dans les angles : la pierre a vecu
  const brins = new Lot(feuillage(al, { touffes: 26, plat: .8 }), new T.MeshStandardMaterial({ roughness: 1, vertexColors: true })); for (let i = 0; i < 26; i++) { const x = Math.floor(al() * 9), y = Math.floor(al() * 9); if (creux(x, y) || mur(x + 9 * y)) continue; const c = th.nuit === 1 ? '#f7fbff' : th.lave ? '#4a4347' : ['#9cba4a', '#b7cf5c', '#7fa53f'][i % 3], cx = x + (al() > .5 ? .40 : -.40), cz = y + R(-.4, .4); for (let k = 0; k < 3; k++) brins.pose([cx + R(-.05, .05), haut(x, y) + .012, cz + R(-.07, .07)], [0, R(0, 6), 0], [R(.07, .15), .035, R(.06, .12)], new T.Color(c).multiplyScalar(R(.85, 1.1))); } brins.faire(g);
  return { g, haut: p => haut(p % 9, Math.floor(p / 9)), lieu: (p, dy = 0) => new T.Vector3(p % 9, haut(p % 9, Math.floor(p / 9)) + dy, Math.floor(p / 9)), lampes, obstacles, tic(t) { flots.forEach(m => (m.uniforms.t.value = t)); } };
}
