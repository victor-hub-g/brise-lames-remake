// Un petit ciel (sol chaud, horizon clair, soleil) dont l'image se reflete dans l'acier des armures.
import * as T from 'three';
export function creerReflets(rendu, force = .55) {
  const pmrem = new T.PMREMGenerator(rendu), sc = new T.Scene(), ciel = new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 d; void main(){ vec3 e=normalize(d); vec3 c=mix(vec3(.62,.50,.38),vec3(.80,.90,.96),smoothstep(-.15,.12,e.y)); c=mix(c,vec3(.22,.50,.78),smoothstep(.15,.9,e.y)); c+=vec3(5.,4.2,3.)*smoothstep(.965,.99,dot(e,normalize(vec3(-.5,.6,.62)))); c+=vec3(1.1,1.3,1.5)*smoothstep(.86,.97,dot(e,normalize(vec3(.8,.35,-.4)))); gl_FragColor=vec4(c,1.); }' })); sc.add(ciel); const env = pmrem.fromScene(sc, .02).texture;
  return o => o.traverse(m => { if (m.isMesh && m.material.isMeshStandardMaterial) { m.material.envMap = env; m.material.envMapIntensity = force; } });
}
