// Mãos da abertura: carrega as malhas prontas (geradas por ferramentas/esculpir.mjs).
import * as T from 'three';

export const matMao = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .6, sheen: .25, sheenColor: new T.Color('#c98a68'), sheenRoughness: .6 });
matMao.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 mt; varying vec2 vMt; varying vec3 vO, vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMt=mt; vO=position; vN0=normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vMt; varying vec3 vO, vN0;
float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1)),f.x),f.y),f.z);}
float costura(){float y=abs(abs(vO.y-.02)-.47)-.0; return (1.-smoothstep(.008,.02,y))*step(-.75,vO.x)*step(vO.x,1.05)*smoothstep(.4,.7,vN0.z)*(1.-vMt.x);}`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float cs=costura(); float n1=ns(vO*5.), n2=ns(vO*26.);
diffuseColor.rgb*=mix(.72+.42*n1+.22*n2,.9+.14*n1+.1*n2,vMt.x);
diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.02,.012,.008),vec3(.2,.14,.08),step(.38,fract(vO.x*9.))),cs*.85);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.5+.25*n2,.58,vMt.x),.24,vMt.y);')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{float hh=mix(.007*ns(vO*62.)+.004*ns(vO*130.)-.02*cs,.0022*ns(vO*70.),vMt.x)*(1.-vMt.y);
vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);
normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2));}`);
};
async function carregar(nome) {
  const r = await fetch(new URL(`./modelos/mao-${nome}.bin.gz`, import.meta.url)); if (!r.ok) throw Error('mão ' + nome);
  let b = await r.arrayBuffer(); const z = new Uint8Array(b, 0, 2); if (z[0] === 31 && z[1] === 139) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  // planos em delta, com byte baixo e alto separados
  const [N, I] = new Uint32Array(b, 0, 2), u = new Uint8Array(b); let o = 20;
  const d16 = n => { const s = new Uint16Array(n); let a = 0; for (let i = 0; i < n; i++) s[i] = a = (a + u[o + i] + (u[o + n + i] << 8)) & 65535; o += n * 2; return s; };
  const d8 = c => { const s = new Uint8Array(N * c); for (let k = 0; k < c; k++) { let a = 0; for (let i = 0; i < N; i++) s[i * c + k] = a = (a + u[o++]) & 255; } return s; };
  const eixos = [d16(N), d16(N), d16(N)].map(e => new Int16Array(e.buffer)), nor = new Int8Array(d8(3).buffer), K = d8(3), mt = d8(2), ind = d16(I), g = new T.BufferGeometry(), pos = new Float32Array(N * 3), cor = new Float32Array(N * 3);
  for (let v = 0; v < N; v++) for (let a = 0; a < 3; a++) { pos[v * 3 + a] = eixos[a][v] / 6000; cor[v * 3 + a] = (K[v * 3 + a] / 255) ** 2; }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(nor, v => v / 127), 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('mt', new T.BufferAttribute(mt, 2, true)); g.setIndex(new T.BufferAttribute(ind, 1));
  return { g, ponta: new T.Vector3(...new Float32Array(b, 8, 3)) };
}
const prontas = Object.fromEntries(await Promise.all(['direita', 'esquerda'].map(async n => [n, await carregar(n)])));
export function mao(nome) {
  const { g, ponta } = prontas[nome], grupo = new T.Group(), m = new T.Mesh(g.clone(), matMao); m.castShadow = m.receiveShadow = true; grupo.add(m);
  const p = new T.Object3D(); p.position.copy(ponta); grupo.add(p); return { g: grupo, ponta: p };
}
