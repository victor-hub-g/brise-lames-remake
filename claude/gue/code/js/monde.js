// Rendu, ciel, lumieres et camera. Repris de la v2.0, avec une finesse qui baisse seule sur une machine lente et quelques reglages pour les coups.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { BRUIT } from '/decor/monde.js';
const coul = h => new T.Color(h), V = (...a) => new T.Vector3(...a), PLEIN = 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
// 3 : tout. 2 : un pixel par point. 1 : sans ombres de contact. 0 : le strict minimum
export const FINESSES = [{ nom: 'Légère', px: .7, lisse: 0, ao: false, lueur: false, ombre: 1024 }, { nom: 'Moyenne', px: 1, lisse: 2, ao: false, lueur: true, ombre: 2048 }, { nom: 'Belle', px: 1, lisse: 4, ao: true, lueur: true, ombre: 2048 }, { nom: 'Maximum', px: 2, lisse: 4, ao: true, lueur: true, ombre: 4096 }];

export function creerMonde(toile) {
  const r = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance' }); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .5, 260); scene.fog = new T.Fog('#ffffff', 30, 95);
  const soleil = new T.DirectionalLight('#fff', 3); soleil.castShadow = true; Object.assign(soleil.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 2, far: 70 }); soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .03; soleil.shadow.radius = 3; soleil.target.position.set(4, 0, 4); scene.add(soleil, soleil.target);
  const hemi = new T.HemisphereLight('#fff', '#888', 1), contre = new T.DirectionalLight('#fff', 1); contre.position.set(16, 9, -14); scene.add(hemi, contre);
  const uC = { t: { value: 0 }, a: { value: coul('#fff') }, b: { value: coul('#fff') }, c: { value: coul('#fff') }, n: { value: coul('#fff') } };
  const ciel = new T.Mesh(new T.SphereGeometry(200, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uC, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 d; uniform float t; uniform vec3 a,b,c,n; ${BRUIT} void main(){ vec3 e=normalize(d); float y=e.y; vec3 k=mix(c,b,smoothstep(-.02,.16,y)); k=mix(k,a,smoothstep(.12,.55,y)); vec2 p=e.xz/(abs(y)+.22); float q=smoothstep(.50,.72,fb(p*1.35+vec2(t*.006,0.))); k=mix(k,n,q*.92*smoothstep(-.02,.08,y)); gl_FragColor=vec4(k,1.); }` })); ciel.userData.sansAO = true; scene.add(ciel);
  const caches = [], cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 4 }), comp = new EffectComposer(r, cible), ao = new GTAOPass(scene, cam, 4, 4), lueur = new UnrealBloomPass(new T.Vector2(4, 4), .4, .6, .92);
  ao.updateGtaoMaterial({ radius: .42, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 16 }); ao.blendIntensity = .9;
  for (const k of ['overrideVisibility', '_overrideVisibility']) if (typeof ao[k] === 'function') { const v = ao[k].bind(ao); ao[k] = () => { v(); caches.length = 0; scene.traverse(o => { if (o.userData.sansAO && o.visible) { o.visible = false; caches.push(o); } }); }; }
  for (const k of ['restoreVisibility', '_restoreVisibility']) if (typeof ao[k] === 'function') { const v = ao[k].bind(ao); ao[k] = () => { v(); caches.forEach(o => (o.visible = true)); }; }
  const propre = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: PLEIN, fragmentShader: 'varying vec2 v; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,v); bvec3 n=isnan(c.rgb), i=isinf(c.rgb); if(any(n)||any(i)) c=vec4(.5,.5,.5,1.); gl_FragColor=vec4(clamp(c.rgb,0.,40.),1.); }' });
  // Finition : flou en haut et en bas (maquette), vignette, et l'eclair blanc des gros coups
  const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, px: { value: new T.Vector2() }, flou: { value: 1 }, vig: { value: .26 }, eclat: { value: 0 }, teinte: { value: coul('#ffffff') }, ko: { value: 0 } }, vertexShader: PLEIN,
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 px; uniform float flou,vig,eclat,ko; uniform vec3 teinte; void main(){ float k=(smoothstep(.80,1.06,v.y)+smoothstep(.09,-.06,v.y)*.6)*flou*2.4; vec3 c=vec3(0.); if(k<.02) c=texture2D(tDiffuse,v).rgb; else { float s=0.; for(int i=-3;i<=3;i++)for(int j=-2;j<=2;j++){ float w=exp(-float(i*i+j*j)*.18); c+=texture2D(tDiffuse,v+vec2(float(i),float(j))*px*k).rgb*w; s+=w; } c/=s; } float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.10-ko*.75); float b=length((v-.5)*vec2(1.05,1.15))*1.25; c*=1.-(vig+ko*.5)*smoothstep(.45,1.05,b); c=mix(c,teinte,eclat*(.55+.45*smoothstep(.2,.9,b))); gl_FragColor=vec4(c,1.); }` });
  [new RenderPass(scene, cam), ao, propre, lueur, new OutputPass(), fin].forEach(p => comp.addPass(p));
  const vue = { az: .785, el: .6, d: 24, c: V(4, .2, 4), fov: 27, roulis: 0 }; let L = 1, H = 1, n = 3, brume = null; // la brume recule avec la camera : sur un ecran etroit, elle voilait le plateau
  const o = V();
  function taille() { L = innerWidth; H = innerHeight; const F = FINESSES[n], p = F.px <= 1 ? F.px : Math.min(devicePixelRatio, F.px); r.setPixelRatio(p); r.setSize(L, H, false); comp.setPixelRatio(p); comp.setSize(L, H); fin.uniforms.px.value.set(1 / (L * p), 1 / (H * p)); cam.aspect = L / H; M.surTaille?.(); }
  function placer() { if (brume) { const r = Math.max(0, vue.d - 32); scene.fog.near = brume[0] + r; scene.fog.far = brume[1] + r; } cam.fov = vue.fov; cam.aspect = L / H; cam.updateProjectionMatrix(); cam.position.set(vue.c.x + Math.cos(vue.el) * Math.sin(vue.az) * vue.d, vue.c.y + Math.sin(vue.el) * vue.d, vue.c.z + Math.cos(vue.el) * Math.cos(vue.az) * vue.d); cam.up.set(0, 1, 0); cam.lookAt(vue.c); if (vue.roulis) cam.rotateZ(vue.roulis); cam.updateMatrixWorld(); }
  const M = { r, scene, cam, vue, ao, lueur, fin, soleil, hemi, contre, ciel, comp, placer, taille, get finesse() { return n; }, get L() { return L; }, get H() { return H; },
    regler(k) { n = Math.max(0, Math.min(3, k)); const F = FINESSES[n]; ao.enabled = F.ao; lueur.enabled = F.lueur; for (const c of [comp.renderTarget1, comp.renderTarget2]) if (c.samples !== F.lisse) { c.samples = F.lisse; c.dispose(); } if (soleil.shadow.mapSize.x !== F.ombre) { soleil.shadow.mapSize.set(F.ombre, F.ombre); soleil.shadow.map?.dispose(); soleil.shadow.map = null; } taille(); },
    ambiance(t) { uC.a.value.set(t.ciel[0]); uC.b.value.set(t.ciel[1]); uC.c.value.set(t.ciel[2]); uC.n.value.set(t.nuage); scene.fog.color.set(t.brume[0]); brume = [t.brume[1], t.brume[2]]; scene.fog.near = brume[0]; scene.fog.far = brume[1]; soleil.color.set(t.soleil[0]); soleil.intensity = t.soleil[1]; soleil.position.set(...t.soleil[2]).normalize().multiplyScalar(34).add(V(4, 0, 4)); hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; contre.color.set(t.contre[0]); contre.intensity = t.contre[1]; r.toneMappingExposure = t.expo; [lueur.strength, lueur.radius, lueur.threshold] = t.lueur; },
    ecran(p) { o.copy(p).project(cam); return [(o.x * .5 + .5) * L, (-o.y * .5 + .5) * H, o.z]; }, rendre(t) { uC.t.value = t; placer(); comp.render(.016); } };
  M.regler(3); addEventListener('resize', taille); return M;
}
