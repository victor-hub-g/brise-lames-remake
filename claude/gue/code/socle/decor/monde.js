// Rendu, ciel, lumieres et camera de l'apercu. Meme chaine d'images que la maquette du 25 decembre, avec une ambiance par carte.
import * as T from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const coul = h => new T.Color(h), V = (...a) => new T.Vector3(...a);
export const BRUIT = `float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nb(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*nb(p);p=p*2.07+3.1;a*=.5;}return s;}`;

export function creerMonde(toile) {
  const r = new T.WebGLRenderer({ canvas: toile, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(27, 1, .5, 260); scene.fog = new T.Fog('#ffffff', 30, 95);
  const soleil = new T.DirectionalLight('#fff', 3); soleil.castShadow = true; soleil.shadow.mapSize.set(4096, 4096); Object.assign(soleil.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 2, far: 70 }); soleil.shadow.bias = -.0004; soleil.shadow.normalBias = .03; soleil.shadow.radius = 3; soleil.target.position.set(4, 0, 4); scene.add(soleil, soleil.target);
  const hemi = new T.HemisphereLight('#fff', '#888', 1), contre = new T.DirectionalLight('#fff', 1); contre.position.set(16, 9, -14); scene.add(hemi, contre);
  const uC = { t: { value: 0 }, a: { value: coul('#fff') }, b: { value: coul('#fff') }, c: { value: coul('#fff') }, n: { value: coul('#fff') }, nuit: { value: 0 }, lave: { value: 0 } };
  const ciel = new T.Mesh(new T.SphereGeometry(200, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: uC, vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 d; uniform float t,nuit,lave; uniform vec3 a,b,c,n; ${BRUIT}
    void main(){ vec3 e=normalize(d); float y=e.y; vec3 k=mix(c,b,smoothstep(-.02,.16,y)); k=mix(k,a,smoothstep(.12,.55,y)); vec2 p=e.xz/(abs(y)+.22);
      float q=smoothstep(.50,.72,fb(p*1.35+vec2(t*.004,0.))); if(lave>.5) q=smoothstep(.36,.80,fb(vec2(p.x*.7+p.y*.7,(p.x-p.y)*2.2)+t*.004)); k=mix(k,n,q*mix(.92,.5,nuit)*smoothstep(-.02,.08,y));
      if(nuit>.6){ k+=step(.9972,h1(floor(e.xz/(y+.35)*210.)))*smoothstep(.02,.3,y)*1.4; float az=atan(e.x,e.z); for(int i=0;i<3;i++){ float f=float(i), l=.20+.07*f+.05*sin(az*3.+f*2.1)+.03*sin(az*9.+f); float r=smoothstep(l-.012,l+.01,y)*smoothstep(l+.20,l,y); float s=.55+.45*nb(vec2(az*34.+f*7.,f*3.)); k+=mix(vec3(.10,.95,.50),vec3(.55,.20,.95),smoothstep(0.,.17,y-l))*r*s*.75; } }
      gl_FragColor=vec4(k,1.); }` })); ciel.userData.sansAO = true; scene.add(ciel);
  const caches = [], cible = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: 8 }), comp = new EffectComposer(r, cible), ao = new GTAOPass(scene, cam, 4, 4), lueur = new UnrealBloomPass(new T.Vector2(4, 4), .4, .6, .92);
  ao.updateGtaoMaterial({ radius: .42, distanceExponent: 1.5, thickness: 1.2, scale: 1.1, samples: 16 }); ao.blendIntensity = .9;
  for (const k of ['overrideVisibility', '_overrideVisibility']) if (typeof ao[k] === 'function') { const v = ao[k].bind(ao); ao[k] = () => { v(); caches.length = 0; scene.traverse(o => { if (o.userData.sansAO && o.visible) { o.visible = false; caches.push(o); } }); }; }
  for (const k of ['restoreVisibility', '_restoreVisibility']) if (typeof ao[k] === 'function') { const v = ao[k].bind(ao); ao[k] = () => { v(); caches.forEach(o => (o.visible = true)); }; }
  const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, px: { value: new T.Vector2() }, flou: { value: 1 }, vig: { value: .26 } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform vec2 px; uniform float flou,vig; void main(){ float k=(smoothstep(.80,1.06,v.y)+smoothstep(.09,-.06,v.y)*.6)*flou*2.4; vec3 c=vec3(0.); float s=0.; for(int i=-3;i<=3;i++)for(int j=-2;j<=2;j++){ float w=exp(-float(i*i+j*j)*.18); c+=texture2D(tDiffuse,v+vec2(float(i),float(j))*px*k).rgb*w; s+=w; } c/=s; float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,1.10); c*=1.-vig*smoothstep(.45,1.05,length((v-.5)*vec2(1.05,1.15))*1.25); gl_FragColor=vec4(c,1.); }` });
  // Un pixel invalide (NaN) suffit a noircir l'image entiere quand la lueur l'etale : on les remplace avant elle
  const propre = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 v; uniform sampler2D tDiffuse; void main(){ vec4 c=texture2D(tDiffuse,v); bvec3 n=isnan(c.rgb), i=isinf(c.rgb); if(any(n)||any(i)) c=vec4(.5,.5,.5,1.); gl_FragColor=vec4(clamp(c.rgb,0.,40.),1.); }' });
  [new RenderPass(scene, cam), ao, propre, lueur, new OutputPass(), fin].forEach(p => comp.addPass(p));
  const vue = { az: .785, el: .6, d: 24, c: V(4, .2, 4), fov: 27, roulis: 0 }; let L = 0, H = 0;
  function taille() { L = innerWidth; H = innerHeight; const p = devicePixelRatio; r.setPixelRatio(p); r.setSize(L, H, false); comp.setPixelRatio(p); comp.setSize(L, H); fin.uniforms.px.value.set(1 / (L * p), 1 / (H * p)); }
  addEventListener('resize', taille); taille(); const o = V();
  return { r, scene, cam, vue, ao, lueur, fin, soleil, hemi, contre, ciel, uC,
    ambiance(t) { uC.a.value.set(t.ciel[0]); uC.b.value.set(t.ciel[1]); uC.c.value.set(t.ciel[2]); uC.n.value.set(t.nuage); uC.nuit.value = t.nuit; uC.lave.value = t.lave; scene.fog.color.set(t.brume[0]); scene.fog.near = t.brume[1]; scene.fog.far = t.brume[2]; soleil.color.set(t.soleil[0]); soleil.intensity = t.soleil[1]; soleil.position.set(...t.soleil[2]).normalize().multiplyScalar(34).add(V(4, 0, 4)); hemi.color.set(t.hemi[0]); hemi.groundColor.set(t.hemi[1]); hemi.intensity = t.hemi[2]; contre.color.set(t.contre[0]); contre.intensity = t.contre[1]; r.toneMappingExposure = t.expo; [lueur.strength, lueur.radius, lueur.threshold] = t.lueur; },
    ecran(p) { o.copy(p).project(cam); return [(o.x * .5 + .5) * L, (-o.y * .5 + .5) * H, o.z]; },
    rendre(t) { uC.t.value = t; cam.fov = vue.fov; cam.aspect = L / H; cam.updateProjectionMatrix(); cam.position.set(vue.c.x + Math.cos(vue.el) * Math.sin(vue.az) * vue.d, vue.c.y + Math.sin(vue.el) * vue.d, vue.c.z + Math.cos(vue.el) * Math.cos(vue.az) * vue.d); cam.lookAt(vue.c); comp.render(.016); } };
}
