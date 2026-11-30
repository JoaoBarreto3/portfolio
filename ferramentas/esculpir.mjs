// Gera modelos/*.bin:  node ferramentas/esculpir.mjs
// Mão esculpida por campo de distância e transformada em malha (surface nets).
// Aponta para +x, costas para +z, polegar para +y.
import * as T from '../vendor/three.module.min.js';
const { min, max, abs, exp, sqrt, hypot } = Math, clamp = (v, a, b) => min(b, max(a, v)), passo = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
const cone = (x, y, z, c) => { const [ax, ay, az, ra, bx, by, bz, rb] = c, dx = bx - ax, dy = by - ay, dz = bz - az, t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz), 0, 1); return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - ra - (rb - ra) * t; };
const LUVA = .045;
const RAIZES = [[1.42, .74, .06], [1.55, .25, .1], [1.46, -.24, .07], [1.25, -.69, .0]];
const OSSOS = [[.82, .52, .4], [.92, .6, .42], [.84, .55, .4], [.66, .42, .36]], GROSS = [.245, .255, .24, .205];
const PALMA = [];
RAIZES.forEach(([x, y, z], i) => PALMA.push([-.95, y * .5, 0, .44, x - .12, y, z - .1, .31 - (i === 3) * .03, .28]));
PALMA.push([-.75, .42, -.2, .42, .25, .78, -.3, .36, .3], [-.8, -.45, -.18, .4, .85, -.68, -.2, .28, .3], [-2.3, .3, -.02, .5, -.9, .34, -.02, .44, .3], [-2.3, -.3, -.02, .5, -.9, -.32, -.02, .44, .3]);
const TENDOES = RAIZES.map(([x, y, z]) => [-.7, y * .45, .3, .06, x - .2, y, z + .2, .1]);

function esculpir(curvas) {
  const dedos = [];
  const dedo = (base, giro, rolo, desvio, L, r, c) => {
    const o = new T.Object3D(); o.position.set(...base); o.rotation.order = 'ZYX'; o.rotation.set(rolo, desvio, giro); let pai = o; const seg = []; let s = 0;
    L.forEach((l, i) => { const j = new T.Object3D(); j.position.x = i ? L[i - 1] : 0; j.rotation.y = c[i]; pai.add(j); pai = j; seg.push({ j, l, s }); s += l; });
    o.updateMatrixWorld(true); seg.forEach((g, i) => { g.m = new T.Matrix4().copy(g.j.matrixWorld); g.e = new T.Matrix4().copy(g.m).invert().elements; g.ra = r * (1.02 - i * .1); g.rb = r * (.94 - i * .1) * (i === 2 ? .88 : 1); });
    dedos.push({ seg, corte: L[0] + L[1] * .42, r });
  };
  RAIZES.forEach((b, i) => dedo([b[0] - .14, b[1], b[2] - .06], (1.3 - i) * .05, 0, 0, OSSOS[i].map((l, k) => l + (k ? 0 : .12)), GROSS[i], curvas[i]));
  dedo([.1, .74, -.3], .72, -.95, .18, [.66, .52, .42], .29, curvas[4]);

  // distância a um dedo; devolve também dados para pintar
  const inf = { d: 0, s: 0, i: 0, x: 0, y: 0, z: 0 };
  function fDedo(f, px, py, pz, pinta) {
    let d = 9; inf.d = 9;
    f.seg.forEach((g, i) => {
      const e = g.e, x = e[0] * px + e[4] * py + e[8] * pz + e[12], y = e[1] * px + e[5] * py + e[9] * pz + e[13], z = e[2] * px + e[6] * py + e[10] * pz + e[14];
      const t = clamp(x / g.l, 0, 1), zz = z * (i === 2 ? 1.14 : 1.04); let v = hypot(x - t * g.l, y, zz) - g.ra - (g.rb - g.ra) * t;
      v -= .022 * exp(-((x / .13) ** 2)) * (z > 0 ? 1 : .4) + .03 * exp(-(((x - g.l * .5) / (g.l * .32)) ** 2)) * (z < 0 ? 1 : 0);
      if (z > -.05 && i) for (const q of [-.07, 0, .07]) v += .011 * exp(-(((x - q) / .022) ** 2)); // rugas
      const s = g.s + x, l = 1 - passo(f.corte - .02, f.corte + .02, s); v -= LUVA * l + .03 * exp(-(((s - f.corte + .04) / .05) ** 2));
      if (i === 2 && z > 0) { const u = (x - g.l * .86) / .17, w = y / (f.r * .58), n = u * u * u * u + w * w * w * w; v += .014 * exp(-(((n - 1) / .4) ** 2)) - (n < 1 ? .008 : 0); }
      if (pinta && v < inf.d) Object.assign(inf, { d: v, s, i, x, y, z, l: g.l, r: f.r, corte: f.corte });
      d = smin(d, v, .07);
    });
    return d;
  }
  function fPalma(x, y, z) {
    let d = 9; for (const c of PALMA) d = smin(d, cone(x, y, z * 1.12, c), c[8]);
    for (const c of TENDOES) d = smin(d, cone(x, y, z, c), .16);
    for (const [a, b, c] of RAIZES) d = smin(d, hypot(x - a + .12, y - b, (z - c - .12) * 1.1) - .2, .12); // nós
    return d - LUVA;
  }
  function sdf(x, y, z) {
    const p = fPalma(x, y, z); let d = p; dedos.forEach((f, i) => { d = min(d, smin(p, fDedo(f, x, y, z), i === 4 ? .22 : .13)); });
    return d;
  }
  // grade com salto de blocos vazios
  const cx = new T.Box3(new T.Vector3(-2.2, -1.5, -1), new T.Vector3(1.8, 1.3, .85)); dedos.forEach(f => f.seg.forEach(g => { for (const t of [0, g.l + .2]) cx.expandByPoint(new T.Vector3(t, 0, 0).applyMatrix4(g.m)); })); cx.expandByScalar(.45);
  const h = .04, B = 5, nx = B * Math.ceil((cx.max.x - cx.min.x) / h / B) + 1, ny = B * Math.ceil((cx.max.y - cx.min.y) / h / B) + 1, nz = B * Math.ceil((cx.max.z - cx.min.z) / h / B) + 1, o = cx.min, D = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), raio = h * B * .87 + .12;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const m = sdf(o.x + (i + B / 2) * h, o.y + (j + B / 2) * h, o.z + (k + B / 2) * h), perto = abs(m) < raio;
    for (let c = k; c <= k + B; c++) for (let b = j; b <= j + B; b++) for (let a = i; a <= i + B; a++) { const q = id(a, b, c); if (!perto) { if (D[q] === 9) D[q] = m > 0 ? 8 : -8; } else if (abs(D[q]) >= 8) D[q] = sdf(o.x + a * h, o.y + b * h, o.z + c * h); }
  }
  const pos = [], idx = [], V = new Int32Array(nx * ny * nz).fill(-1);
  const cant = [0, 1, 2, 3, 4, 5, 6, 7].map(c => [c & 1, c >> 1 & 1, c >> 2]), ar = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) ar.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const v = cant.map(c => D[id(i + c[0], j + c[1], k + c[2])]); let neg = 0; for (const q of v) neg += q < 0; if (!neg || neg === 8) continue;
    let X = 0, Y = 0, Z = 0, n = 0; for (const [a, b] of ar) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]), A = cant[a], Bc = cant[b]; X += A[0] + (Bc[0] - A[0]) * t; Y += A[1] + (Bc[1] - A[1]) * t; Z += A[2] + (Bc[2] - A[2]) * t; n++; }
    V[id(i, j, k)] = pos.length / 3; pos.push(o.x + (i + X / n) * h, o.y + (j + Y / n) * h, o.z + (k + Z / n) * h);
  }
  const face = (a, b, c, d, inv) => { if (min(a, b, c, d) < 0) return; inv ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) face(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) face(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) face(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !s);
  }
  // normais, cor, rugosidade e sombra de contato
  const N = pos.length / 3, nor = new Float32Array(N * 3), cor = new Float32Array(N * 3), mt = new Float32Array(N * 2), E = .018, A = new T.Color(), pele = new T.Color('#b07a56'), rosa = new T.Color('#b8664c'), unha = new T.Color('#cf9d85'), couro = new T.Color('#3d2a1b'), bainha = new T.Color('#23180f');
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let a = sdf(x + E, y, z) - sdf(x - E, y, z), b = sdf(x, y + E, z) - sdf(x, y - E, z), c = sdf(x, y, z + E) - sdf(x, y, z - E); const q = hypot(a, b, c) || 1; a /= q; b /= q; c /= q; nor.set([a, b, c], v * 3);
    let ao = 1; for (const [r, w] of [[.08, .3], [.2, .3], [.42, .28]]) ao -= w * clamp(1 - sdf(x + a * r, y + b * r, z + c * r) / r, 0, 1);
    let melhor = null, md = 9; const p = fPalma(x, y, z); for (const f of dedos) { fDedo(f, x, y, z, true); if (inf.d < md) { md = inf.d; melhor = { ...inf }; } }
    let nu = 0, nl = 0, hm = 0; if (md < p + .03) { const m = melhor; nu = passo(m.corte - .01, m.corte + .03, m.s); hm = exp(-(((m.s - m.corte + .05) / .05) ** 2)) * (1 - nu); if (m.i === 2 && m.z > 0) { const u = (m.x - m.l * .86) / .17, w = m.y / (m.r * .58), n = u ** 4 + w ** 4; nl = 1 - passo(.75, 1.1, n); } A.copy(pele).lerp(rosa, (m.i === 2 ? .35 : 0) + .35 * exp(-((m.x / .16) ** 2)) * (m.z > 0 ? 1 : .3)).lerp(unha, nl); }
    if (nu < 1) A.lerp(couro.clone().lerp(bainha, hm), nu ? 1 - nu : 1); A.multiplyScalar(.3 + .7 * clamp(ao, 0, 1)); cor.set([A.r, A.g, A.b], v * 3); mt.set([nu, nl], v * 2);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(cor, 3)); g.setAttribute('mt', new T.BufferAttribute(mt, 2)); g.setIndex(idx);
  const f = dedos[0].seg[2]; return { g, ponta: new T.Vector3(f.l + f.rb, 0, -.05).applyMatrix4(f.m) };
}


import { writeFileSync } from 'node:fs';
const POSES = { direita: [[.14, .2, .14], [1.2, 1.45, .8], [1.25, 1.5, .8], [1.3, 1.45, .8], [.3, .5, .5]], esquerda: [[.5, .75, .45], [.6, .8, .5], [.68, .85, .5], [.75, .85, .5], [.1, .3, .25]] };
for (const [nome, c] of Object.entries(POSES)) {
  const { g, ponta } = esculpir(c), p = g.attributes.position.array, n = g.attributes.normal.array, k = g.attributes.color.array, t = g.attributes.mt.array, N = p.length / 3, ix = g.index.array; if (N > 65535) throw Error('malha grande: ' + N);
  // cabeçalho: N, índices, ponta(3) | posição int16/6000 | normal int8 | cor uint8 (raiz) | mt uint8 | índices uint16
  const buf = new ArrayBuffer(20 + N * 16 + ix.length * 2); new Uint32Array(buf, 0, 2).set([N, ix.length]); new Float32Array(buf, 8, 3).set([ponta.x, ponta.y, ponta.z]);
  const P = new Int16Array(buf, 20, N * 4), Q = new Int8Array(buf, 20 + N * 8, N * 3), K = new Uint8Array(buf, 20 + N * 11, N * 3), Mt = new Uint8Array(buf, 20 + N * 14, N * 2); for (let v = 0; v < N; v++) { for (let a = 0; a < 3; a++) { P[v * 4 + a] = p[v * 3 + a] * 6000; Q[v * 3 + a] = n[v * 3 + a] * 127; K[v * 3 + a] = Math.sqrt(k[v * 3 + a]) * 255; } Mt[v * 2] = t[v * 2] * 255; Mt[v * 2 + 1] = t[v * 2 + 1] * 255; }
  new Uint16Array(buf, 20 + N * 16, ix.length).set(ix); writeFileSync(new URL(`../modelos/mao-${nome}.bin`, import.meta.url), new Uint8Array(buf)); console.log(nome, N, 'vértices', buf.byteLength, 'bytes', Math.max(...p.map(Math.abs)).toFixed(2));
}
