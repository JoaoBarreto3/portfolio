// Braço em primeira pessoa, mão que aperta o botão e céu da abertura. Tudo por código.
import * as T from 'three';
import { mao } from './mao.js';

function tecido(base, risco) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, n, n);
  for (let i = 0; i < n; i += 4) { x.fillStyle = `rgba(0,0,0,${.06 + Math.random() * .1})`; x.fillRect(i, 0, 2, n); x.fillStyle = risco; x.fillRect(0, i, n, 1.5); }
  for (let i = 0; i < 60; i++) { const px = Math.random() * n, py = Math.random() * n, r = 20 + Math.random() * 70, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(12,9,5,${Math.random() * .16})`); g.addColorStop(1, 'rgba(12,9,5,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, 2 * r, 2 * r); }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 6); t.colorSpace = T.SRGBColorSpace; return t;
}
const mangaTex = tecido('#5a4630', 'rgba(255,230,190,.05)');
const manga = new T.MeshStandardMaterial({ map: mangaTex, bumpMap: mangaTex, bumpScale: 2, roughness: .95 });
const correia = new T.MeshStandardMaterial({ color: '#1d150e', roughness: .7 }), fivela = new T.MeshStandardMaterial({ color: '#9a9484', metalness: 1, roughness: .4 });
const põe = (g, m, pai, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; };

// tubo de manga ao longo de x, com dobras
function tubo(x0, r0, x1, r1, dobras = .16) {
  const N = 90, pts = []; for (let i = 0; i <= N; i++) { const k = i / N; pts.push(new T.Vector2(r0 + (r1 - r0) * k + dobras * (Math.sin(k * 47) * .5 + Math.sin(k * 23 + 1) * .6), x0 + (x1 - x0) * k)); }
  const g = new T.LatheGeometry(pts, 56), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .022 * Math.sin(a * 3 + p.getY(i) * 1.9) + .016 * Math.sin(a * 5 - p.getY(i) * 1.1); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
  g.rotateZ(-Math.PI / 2); g.computeVertexNormals(); return g;
}
function luvaPulso(g) { // tira e fivela no pulso
  const t = new T.Mesh(new T.CylinderGeometry(.9, .86, .34, 48, 1, true).rotateZ(-Math.PI / 2).scale(1, 1, .62), correia); t.position.x = -1.12; t.castShadow = t.receiveShadow = true; g.add(t);
  põe(new T.BoxGeometry(.3, .36, .06), fivela, g, -1.12, .12, .55); põe(new T.BoxGeometry(.18, .22, .07), correia, g, -1.12, .12, .56);
}
// braço esquerdo, preso atrás do aparelho (mesmas unidades)
export function braco(X, Y, metal) {
  const g = new T.Group(), R = Y * 1.24, ez = .6, z = -.12 - R * ez; // o cilindro encosta atrás da placa da tela
  const lathe = (p, m) => põe(new T.LatheGeometry(p.map(v => new T.Vector2(v[0], v[1])), 96).rotateZ(-Math.PI / 2).scale(1, 1, ez), m, g, 0, 0, z);
  const casca = metal.clone(); casca.side = T.DoubleSide;
  // casca: boca larga no antebraço, barriga, boca estreita no pulso, com nervuras
  const p = [[R * .84, -X * 1.05], [R * .9, -X * 1.07], [R * .95, -X * 1.06], [R * .96, -X * .98], [R * .9, -X * .96], [R * .92, -X * .9], [R, -X * .8]];
  for (let k = -6; k <= 6; k++) { const x = k * X * .105; p.push([R, x - X * .03], [R * 1.018, x - X * .024], [R * 1.018, x + X * .024], [R, x + X * .03]); }
  p.push([R, X * .72], [R * .93, X * .86], [R * .8, X * .95], [R * .77, X * .96], [R * .79, X * .98], [R * .79, X * 1.04], [R * .75, X * 1.06], [R * .68, X * 1.05]);
  const c = lathe(p, casca), uv = c.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 30, uv.getY(k) * 18);
  // forro acolchoado nas duas bocas
  for (const [x, r, t] of [[-X * 1.04, R * .83, .3], [X * 1.03, R * .68, .26]]) põe(new T.TorusGeometry(r, t, 18, 80).rotateY(Math.PI / 2).scale(1, 1, ez), correia, g, x, 0, z);
  // cintas de aço e parafusos
  for (const x of [-X * .735, X * .7]) { põe(new T.TorusGeometry(R * 1.012, .09, 12, 96).rotateY(Math.PI / 2).scale(1, 1, ez), fivela, g, x, 0, z); for (const s of [-1, 1]) põe(new T.SphereGeometry(.14, 18, 12), fivela, g, x, s * R * .99, z + R * ez * .2); }
  // braço atravessando, e mão
  const r0 = R * .8, r1 = R * .6; põe(tubo(-X - 16, r0 * 1.2, -X * .8, r0, .13).scale(1, 1, ez * .97), manga, g, 0, 0, z); põe(tubo(X * .7, r1, X * 1.13, r1 * .95, .05).scale(1, 1, ez), manga, g, 0, 0, z);
  põe(new T.TorusGeometry(r1 * .96, .2, 14, 64).rotateY(Math.PI / 2).scale(1, 1, ez), manga, g, X * 1.13, 0, z);
  const e = r1 / 1.0 * .8, m = mao('esquerda').g; luvaPulso(m); m.scale.set(e, -e, e); m.position.set(X * 1.13 + e * 1.35, 0, z + .1); g.add(m);
  return g;
}
// mão direita: a origem do grupo é a ponta do indicador
export function maoDireita() {
  const g = new T.Group(), m = mao('direita'); luvaPulso(m.g);
  põe(tubo(-11, 1.75, -1.6, 1.12, .1), manga, m.g); põe(new T.TorusGeometry(1.12, .13, 12, 40).rotateY(Math.PI / 2), manga, m.g, -1.6);
  const d = new T.Vector3(-.5, .7, -.5).normalize(), z = new T.Vector3(.1, .5, 1); z.addScaledVector(d, -z.dot(d)).normalize(); const y = new T.Vector3().crossVectors(z, d);
  m.g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(d, y, z)); g.add(m.g); g.updateMatrixWorld(true);
  m.g.position.sub(m.ponta.getWorldPosition(new T.Vector3())); return g;
}
export function ceu() {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 900; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 900);
  [[0, '#14171c'], [.3, '#33322c'], [.52, '#80613a'], [.64, '#c98f48'], [.7, '#8a6236']].forEach(v => g.addColorStop(...v)); x.fillStyle = g; x.fillRect(0, 0, 1600, 900);
  const s = x.createRadialGradient(1120, 560, 0, 1120, 560, 420); s.addColorStop(0, 'rgba(255,226,160,.85)'); s.addColorStop(.12, 'rgba(255,205,125,.4)'); s.addColorStop(1, 'rgba(255,190,110,0)'); x.fillStyle = s; x.fillRect(0, 0, 1600, 900);
  x.filter = 'blur(16px)'; for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(${Math.random() < .5 ? '25,22,18' : '215,165,100'},.07)`; x.beginPath(); x.ellipse(Math.random() * 1600, 60 + Math.random() * 430, 120 + Math.random() * 260, 8 + Math.random() * 24, 0, 0, 7); x.fill(); } x.filter = 'blur(1px)';
  [['#5d472c', 590, 46, 2.1], ['#3a2e1f', 640, 60, 1.3], ['#1f1a12', 705, 50, .8]].forEach(([cor, b, a, f], k) => { x.fillStyle = cor; x.beginPath(); x.moveTo(0, 900); for (let i = 0; i <= 1600; i += 8) x.lineTo(i, b - a * (Math.sin(i / 170 * f + k * 2) * .6 + Math.sin(i / 71 * f + k) * .25 + .3)); x.lineTo(1600, 900); x.fill(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
