// Aparelho em Three.js. O HTML continua mandando; aqui só se desenha e se repassa o clique.
import * as T from 'three';
import { CSS3DRenderer, CSS3DObject } from './vendor/CSS3DRenderer.js';
import { braco, maoDireita, ceu } from './abertura.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
const grande = matchMedia('(min-width:1000px) and (min-height:600px)');
let ativo = false;

function iniciar() {
  let gl;
  try { gl = new T.WebGLRenderer({ antialias: true }); } catch { document.documentElement.classList.remove('carrega'); return; }
  ativo = true;
  gl.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.25;
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.domElement.className = 'gl'; gl.domElement.setAttribute('aria-hidden', 'true');
  const css = new CSS3DRenderer(); css.domElement.className = 'css3d';
  document.body.append(gl.domElement, css.domElement);
  const cena = new T.Scene(); cena.background = ceu();
  const pm = new T.PMREMGenerator(gl); cena.environment = pm.fromScene(new RoomEnvironment(), .04).texture; cena.environmentIntensity = .38;
  const cam = new T.PerspectiveCamera(26, 1, .1, 200);
  const chave = new T.DirectionalLight('#fff0dc', 2.7); chave.castShadow = true; chave.shadow.mapSize.set(1536, 1536); chave.shadow.bias = -.0006; chave.shadow.normalBias = .02; chave.shadow.radius = 5;
  const contra = new T.DirectionalLight('#7fa2b8', .7); contra.position.set(9, -3, 8);
  cena.add(chave, chave.target, contra);

  // ---------- texturas ----------
  let semente = 11; const rnd = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  function metal() {
    const n = 1024, mk = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    const cor = mk(), rel = mk(), rug = mk(), a = cor.getContext('2d'), b = rel.getContext('2d'), r = rug.getContext('2d');
    a.fillStyle = '#4c4c43'; b.fillStyle = '#808080'; r.fillStyle = '#a0a0a0'; for (const x of [a, b, r]) x.fillRect(0, 0, n, n);
    const mancha = (x, px, py, R, c) => { for (const ox of [-n, 0, n]) for (const oy of [-n, 0, n]) { if (px + ox + R < 0 || px + ox - R > n || py + oy + R < 0 || py + oy - R > n) continue; const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, R); g.addColorStop(0, c); g.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(px + ox - R, py + oy - R, 2 * R, 2 * R); } };
    for (let i = 0; i < 90; i++) { const x = rnd() * n, y = rnd() * n, R = 40 + rnd() * 150; mancha(a, x, y, R, rnd() < .6 ? `rgba(18,17,10,${.12 + rnd() * .25})` : `rgba(118,118,104,${.05 + rnd() * .1})`); mancha(r, x, y, R, `rgba(220,220,220,${rnd() * .25})`); }
    for (let i = 0; i < 26; i++) mancha(a, rnd() * n, rnd() * n, 15 + rnd() * 60, `rgba(104,52,18,${.2 + rnd() * .3})`);
    const im = b.getImageData(0, 0, n, n), ia = a.getImageData(0, 0, n, n);
    for (let i = 0; i < im.data.length; i += 4) { const k = (rnd() - .5) * 34; for (let c = 0; c < 3; c++) { im.data[i + c] += k; ia.data[i + c] += k * .35; } }
    b.putImageData(im, 0, 0); a.putImageData(ia, 0, 0);
    for (let i = 0; i < 120; i++) { // lascas
      const x = rnd() * n, y = rnd() * n, R = 1.5 + rnd() ** 3 * 13, q = 5 + (rnd() * 5 | 0), p = []; for (let k = 0; k < q; k++) { const t = k / q * 6.283, d = R * (.5 + rnd() * .7); p.push([x + Math.cos(t) * d * 1.5, y + Math.sin(t) * d]); }
      for (const [c, f] of [[a, '#85898a'], [b, '#4c4c4c'], [r, '#5c5c5c']]) { c.fillStyle = f; c.beginPath(); p.forEach((v, k) => k ? c.lineTo(...v) : c.moveTo(...v)); c.fill(); }
    }
    for (let i = 0; i < 70; i++) { const x = rnd() * n, y = rnd() * n, t = rnd() * 6.28, d = 10 + rnd() * 90; for (const [c, f] of [[a, 'rgba(160,160,140,.22)'], [b, 'rgba(50,50,50,.6)']]) { c.strokeStyle = f; c.lineWidth = .8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(t) * d, y + Math.sin(t) * d); c.stroke(); } }
    const tx = (c, s) => { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.21, .21); t.anisotropy = 8; if (s) t.colorSpace = T.SRGBColorSpace; return t; };
    return { map: tx(cor, 1), bumpMap: tx(rel), roughnessMap: tx(rug) };
  }
  const tex = metal();
  const M = (cor, metalness, roughness, extra) => new T.MeshStandardMaterial({ color: cor, metalness, roughness, ...extra });
  const mat = {
    casco: M('#b9b7a4', .55, .95, { ...tex, bumpScale: 1.6 }), moldura: M('#8b8a7a', .62, .85, { ...tex, bumpScale: 1.4 }), placa: M('#d0ceb9', .55, .9, { ...tex, bumpScale: 1.5 }),
    borracha: M('#0c0c0a', .1, .72), preto: M('#090908', .3, .6), aco: M('#a9aaa4', 1, .34), latao: M('#b07a2c', 1, .38), escuro: M('#2c2c26', .85, .45), cabo: M('#14140f', .05, .6), caboB: M('#6b2710', .05, .6)
  };
  const texto = (t, w, h, o = {}) => {
    const c = document.createElement('canvas'), k = 220; c.width = w * k; c.height = h * k; const x = c.getContext('2d', { willReadFrequently: true });
    if (o.fundo) { x.fillStyle = o.fundo; x.fillRect(0, 0, c.width, c.height); }
    x.fillStyle = o.cor || '#dcc88a'; x.textAlign = 'center'; x.textBaseline = 'middle';
    t.split('\n').forEach((l, i, v) => { x.font = `${i ? 400 : 700} ${(o.px || .16) * k * (i ? .55 : 1)}px ui-monospace,"DejaVu Sans Mono",monospace`; x.fillText(l, c.width / 2, c.height * (v.length > 1 ? (i ? .74 : .38) : .52)); });
    if (o.antes) o.antes(x, c.width, c.height);
    const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; m.anisotropy = 8;
    return new T.Mesh(new T.PlaneGeometry(w, h), o.fundo ? M('#b8b8b8', .1, .7, { map: m }) : new T.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false }));
  };

  // ---------- geometria ----------
  const forma = p => new T.Shape(p.map(v => new T.Vector2(...v)));
  const octo = (x0, y0, x1, y1, c) => [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  function redondo(x0, y0, x1, y1, r) { const s = new T.Path(); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }
  const tela = $('.tela'), casa = tela.parentNode; const telaObj = new CSS3DObject(tela); telaObj.scale.setScalar(.01);
  let raiz, partes, clicaveis;
  function malha(g, m, x = 0, y = 0, z = 0, pai = raiz) { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; pai.add(o); return o; }
  const extr = (s, prof, b = .05, seg = 3) => new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: seg, curveSegments: 10 });
  // polígono com cantos curvos e extrusão abaulada
  const curva = (p, r) => { const s = new T.Shape(), n = p.length, ate = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.min(r, d * .48) / d; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }; p.forEach((v, i) => { const e = ate(v, p[(i + n - 1) % n]), f = ate(v, p[(i + 1) % n]); i ? s.lineTo(...e) : s.moveTo(...e); s.quadraticCurveTo(...v, ...f); }); s.closePath(); return s; };
  const abaul = (s, prof, b) => new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 8, curveSegments: 18 });
  const quadro2 = (f, r, x0, y0, x1, y1) => new T.Shape(redondo(x0 - f, y0 - f, x1 + f, y1 + f, r).getPoints(18));
  const caixa = (w, h, d, b = .03) => { const g = extr(forma([[-w / 2 + b, -h / 2 + b], [w / 2 - b, -h / 2 + b], [w / 2 - b, h / 2 - b], [-w / 2 + b, h / 2 - b]]), d - 2 * b, b, 2); g.translate(0, 0, b); return g; };
  const cil = (r, r2, h, n = 40) => new T.CylinderGeometry(r, r2, h, n).rotateX(Math.PI / 2);
  function parafuso(x, y, z, r = .13) {
    malha(new T.TorusGeometry(r * 1.2, r * .16, 10, 32), mat.escuro, x, y, z + .01); const g = new T.Group(); g.position.set(x, y, z); g.rotation.z = rnd() * 3; raiz.add(g);
    const d = new T.SphereGeometry(r, 28, 12, 0, 6.283, 0, 1.57).rotateX(Math.PI / 2).scale(1, 1, .45); malha(d, mat.aco, 0, 0, 0, g);
    malha(new T.BoxGeometry(r * 1.1, r * .2, .03), mat.preto, 0, 0, r * .42, g); malha(new T.BoxGeometry(r * .2, r * 1.1, .03), mat.preto, 0, 0, r * .42, g);
  }
  const clicavel = (o, acao, el) => { o.traverse(x => { x.userData.acao = acao; }); clicaveis.push(o); if (el) partes.foco.push([el, o]); return o; };
  const tubo = (pts, r, m) => malha(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 60, r, 10), m);

  function montar() {
    if (raiz) { cena.remove(raiz); raiz.traverse(o => { o.geometry?.dispose(); }); raiz.remove(telaObj); }
    raiz = new T.Group(); cena.add(raiz); clicaveis = []; partes = { lamp: [], leds: [], cores: [], foco: [] }; semente = 77;
    const W = innerWidth / 100, H = innerHeight / 100, X = W / 2, Y = H / 2;
    gl.setSize(innerWidth, innerHeight); css.setSize(innerWidth, innerHeight);
    cam.aspect = W / H; cam.position.set(0, 0, Y / Math.tan(13 * Math.PI / 180) + .7); cam.updateProjectionMatrix();
    chave.position.set(-X * .9, Y * 1.5, 9); Object.assign(chave.shadow.camera, { left: -X * 1.3, right: X * 1.3, top: Y * 1.7, bottom: -Y * 1.7, near: 1, far: 40 }); chave.shadow.camera.updateProjectionMatrix();
    const sx0 = -X + 2.62, sx1 = X - 1.12, sy0 = -Y + 1.56, sy1 = Y - .86; // vidro
    // casco
    const corpo = curva([[-X + .1, -Y - .3], [X - .34, -Y - .3], [X - .34, -Y + .9], [X - .1, -Y + 1.2], [X - .1, Y - 1.0], [X - .6, Y - .42], [X * .62, Y - .42], [X * .58, Y - .14], [X * .12, Y - .14], [X * .08, Y - .42], [-X + 2.2, Y - .42], [-X + 1.95, Y - .2], [-X + .32, Y - .2], [-X + .1, Y - .7]], .5);
    corpo.holes.push(redondo(sx0 - .05, sy0 - .05, sx1 + .05, sy1 + .05, .6)); malha(abaul(corpo, .14, .3), mat.casco, 0, 0, -.42);
    partes.braco = braco(X, Y, mat.casco); raiz.add(partes.braco);
    malha(new T.CapsuleGeometry(.11, X * .32, 8, 20).rotateZ(Math.PI / 2), mat.escuro, X * .35, Y - .38, .02);
    // moldura em dois degraus
    const anel = quadro2(.42, 1.15, sx0, sy0, sx1, sy1); anel.holes.push(redondo(sx0 + .04, sy0 + .04, sx1 - .04, sy1 - .04, .74)); malha(abaul(anel, .04, .18), mat.moldura, 0, 0, .1);
    const in2 = quadro2(.2, .98, sx0, sy0, sx1, sy1); in2.holes.push(redondo(sx0 + .02, sy0 + .02, sx1 - .02, sy1 - .02, .76)); malha(abaul(in2, .03, .09), mat.escuro, 0, 0, .27);
    const bor = new T.Shape(redondo(sx0 - .04, sy0 - .04, sx1 + .04, sy1 + .04, .82).getPoints(18)); bor.holes.push(redondo(sx0 + .1, sy0 + .1, sx1 - .1, sy1 - .1, .72)); malha(extr(bor, .1, .05), mat.borracha, 0, 0, .3);
    malha(new T.PlaneGeometry(sx1 - sx0, sy1 - sy0), mat.preto, (sx0 + sx1) / 2, (sy0 + sy1) / 2, .1);
    tela.style.width = (sx1 - sx0 - .14) * 100 + 'px'; tela.style.height = (sy1 - sy0 - .14) * 100 + 'px';
    telaObj.position.set((sx0 + sx1) / 2, (sy0 + sy1) / 2, .4); raiz.add(telaObj);
    partes.brilho = new T.PointLight('#fff', 5, 9, 1.6); partes.brilho.position.set((sx0 + sx1) / 2, sy0 + .4, 1.4); raiz.add(partes.brilho);
    for (const [a, b] of [[sx0 - .2, sy0 - .2], [sx1 + .2, sy0 - .2], [sx0 - .2, sy1 + .2], [sx1 + .2, sy1 + .2]]) parafuso(a + (a < 0 ? .25 : -.25), b + (b < 0 ? .25 : -.25), .33, .06);
    for (const y of [sy0 + .9, sy1 - .9]) for (let k = -1; k < 2; k++) malha(new T.CylinderGeometry(.1, .1, .23, 24), k ? mat.escuro : mat.aco, sx1 + .46, y + k * .25, .22);
    // lateral direita
    for (let y = sy0 + .3; y < sy1 - .2; y += .24) { if (Math.abs(y - sy0 - .9) < .42 || Math.abs(y - sy1 + .9) < .42) continue; malha(new T.CapsuleGeometry(.075, .24, 8, 18).rotateZ(Math.PI / 2), mat.moldura, X - .4, y, .02); }
    parafuso(X - .56, sy1 - .02, .03); parafuso(X - .7, sy0 - .42, .03);
    // módulo esquerdo
    const mx0 = -X + .26, mx1 = -X + 2.0, my0 = -Y + .16, my1 = Y - .36, mc = (mx0 + mx1) / 2, mw = mx1 - mx0, mz = .3;
    malha(abaul(curva([[(mx0 - .13), my0], [(mx1 + .06) - .4, my0], [(mx1 + .06), my0 + .5], [(mx1 + .06), my1 - .25], [(mx1 + .06) - .25, my1], [(mx0 - .13) + .1, my1], [(mx0 - .13), my1 - .1]], .42), .08, .14), mat.placa, 0, 0, .06);
    for (const [a, b] of [[mx0 + .22, my1 - .28], [mx1 - .32, my1 - .28], [mx0 + .22, my0 + .24], [mx1 - .62, my0 + .24]]) parafuso(a, b, mz);
    let y = my1 - .72; const passo = h => { const v = y - h / 2; y -= h; return v; };
    let c = passo(.42); malha(caixa(mw - .16, .42, .08, .02), mat.aco, mc, c, mz - .02); const nome = texto('J. BARRETO\nSISTEMAS BACKEND', mw - .26, .36, { fundo: '#b1ad96', cor: '#1c1a12', px: .17 }); nome.position.set(mc, c, mz + .07); raiz.add(nome);
    for (const k of [-1, 1]) malha(new T.SphereGeometry(.035, 12, 8), mat.escuro, mc + k * (mw / 2 - .12), c, mz + .06);
    y -= .18; c = passo(.86); malha(caixa(mw - .14, .9, .14, .04), mat.escuro, mc, c, mz - .02);
    const mostr = texto('', mw - .34, .58, { fundo: '#d9c898', antes: (x, w, h) => { x.strokeStyle = '#2c2414'; x.lineWidth = 5; x.beginPath(); x.arc(w / 2, h * 1.02, h * .72, 3.5, 5.92); x.stroke(); for (let k = 0; k < 4; k++) { const t = 4.712 + (k * 26 - 39) * Math.PI / 180; x.beginPath(); x.moveTo(w / 2 + Math.cos(t) * h * .64, h * 1.02 + Math.sin(t) * h * .64); x.lineTo(w / 2 + Math.cos(t) * h * .86, h * 1.02 + Math.sin(t) * h * .86); x.stroke(); } x.fillStyle = '#2c2414'; x.textAlign = 'center'; x.font = `700 ${h * .13}px monospace`; x.fillText('SEÇÃO', w / 2, h * .62); } });
    mostr.position.set(mc, c + .1, mz + .125); raiz.add(mostr);
    const ag = partes.agulha = new T.Group(); ag.position.set(mc, c - .19, mz + .15); raiz.add(ag); malha(new T.BoxGeometry(.018, .44, .012), M('#a3200c', .1, .5), 0, .22, 0, ag); malha(cil(.06, .06, .06, 20), mat.preto, 0, 0, 0, ag);
    const vidro = new T.Mesh(new T.PlaneGeometry(mw - .34, .58), new T.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: .06, roughness: .05, metalness: 0, clearcoat: 1 })); vidro.position.set(mc, c + .1, mz + .2); raiz.add(vidro);
    for (let k = 0; k < 10; k++) { const w = (mw - .4) / 10; partes.leds.push(malha(caixa(w - .03, .1, .05, .01), M('#111', .1, .4, { emissive: '#000' }), mc - (mw - .4) / 2 + w * (k + .5), c - .32, mz + .1)); }
    // rolagem e aletas
    y -= .22; const resto = y - (my0 + 2.25), alt = Math.max(.6, Math.min(3, resto)); c = y - resto / 2; const rx = mx0 + .34;
    malha(caixa(.34, alt, .06, .02), mat.escuro, rx, c, mz - .02); malha(new T.BoxGeometry(.06, alt - .2, .02), mat.preto, rx, c, mz + .04);
    const pino = malha(caixa(.26, .34, .2, .05), mat.latao, rx, c, mz + .03); partes.pino = { o: pino, topo: c + alt / 2 - .28, base: c - alt / 2 + .28 }; clicavel(pino, 'rolar', $('#rolar')); const trilho = new T.Mesh(new T.BoxGeometry(.5, alt + .2, .5), new T.MeshBasicMaterial({ visible: false })); trilho.position.set(rx, c, mz + .1); raiz.add(trilho); clicavel(trilho, 'rolar');
    for (let k = -2; k < 3; k++) malha(new T.BoxGeometry(.2, .012, .02), mat.preto, 0, k * .045, .2, pino);
    for (let v = c - alt / 2 + .12; v < c + alt / 2 - .05; v += .26) { const f = malha(caixa(mw - .86, .11, .14, .03), mat.casco, mx0 + .62 + (mw - .86) / 2, v, mz - .01); f.rotation.z = .14; f.rotation.x = -.35; }
    const rot = (t, x, yy, w = .8) => { const o = texto(t, w, .17, { px: .115 }); o.position.set(x, yy, mz + .05); o.renderOrder = 2; raiz.add(o); };
    // seletor, chave, cores
    y = my0 + 1.62; const kx = mx0 + .46, tx = mx1 - .46;
    const kn = partes.knob = new T.Group(); kn.position.set(kx, y, mz); raiz.add(kn); malha(cil(.36, .4, .08), mat.aco, 0, 0, .02, kn); malha(cil(.27, .31, .28, 14), mat.preto, 0, 0, .18, kn); partes.risco = malha(new T.BoxGeometry(.035, .2, .02), M('#111', 0, .5, { emissive: '#fff', emissiveIntensity: .7 }), 0, .14, .325, kn); clicavel(kn, () => $('#knob').click(), $('#knob')); rot('SEÇÃO', kx, y - .5);
    malha(caixa(.36, .6, .06, .02), mat.escuro, tx, y, mz - .01); malha(cil(.12, .15, .08, 6), mat.aco, tx, y, mz + .07); const al = partes.alav = new T.Group(); al.position.set(tx, y, mz + .08); raiz.add(al); malha(new T.CylinderGeometry(.07, .04, .34, 18), mat.aco, 0, .17, 0, al); malha(new T.SphereGeometry(.075, 18, 12), mat.aco, 0, .34, 0, al);
    const alvo = new T.Mesh(new T.BoxGeometry(.5, .7, .4), new T.MeshBasicMaterial({ visible: false })); alvo.position.set(tx, y, mz + .2); raiz.add(alvo); clicavel(alvo, () => $('#chave').click(), $('#chave')); rot('TELA', tx, y - .5);
    $$('[data-c]').forEach((b, k) => { const x = mc + (k - 1) * .38, cor = b.style.getPropertyValue('--k'); malha(new T.TorusGeometry(.125, .035, 10, 28), mat.aco, x, my0 + .72, mz + .02); const l = malha(new T.SphereGeometry(.12, 24, 12, 0, 6.283, 0, 1.57).rotateX(Math.PI / 2), M('#222', 0, .3, { emissive: cor }), x, my0 + .72, mz); partes.cores.push([b, l]); clicavel(l, () => b.click(), b); });
    rot('FÓSFORO', mc, my0 + .46);
    // cabos
    const vx = (mx1 + sx0 - .38) / 2; tubo([[mx1 - .05, 1.6, .2], [vx + .05, 1.2, .42], [vx - .02, .2, .36], [vx + .08, -.9, .4], [mx1 - .06, -1.5, .2]], .055, mat.cabo); tubo([[mx1 - .05, 1.25, .2], [vx + .1, .8, .5], [vx + .06, -.2, .42], [vx, -.9, .45], [mx1 - .06, -1.2, .2]], .035, mat.caboB);
    // console
    const cx = (sx0 + sx1) / 2, cw = Math.min((sx1 - sx0) * .44, 4.6), ct = -Y + 1.12;
    malha(abaul(curva([[cx - cw - .3, -Y - .3], [cx + cw + .3, -Y - .3], [cx + cw - .1, ct], [cx - cw + .1, ct]], .4), .08, .16), mat.placa, 0, 0, .08);
    parafuso(cx - cw + .25, -Y + .45, .34); parafuso(cx + cw - .25, -Y + .45, .34);
    const abas = $$('[role=tab]'), dist = Math.min(1.75, cw * 2 / 5.2);
    abas.forEach((b, k) => {
      const x = cx + (k - (abas.length - 1) / 2) * dist, g = new T.Group(); g.position.set(x, -Y + .42, .32); raiz.add(g); const hex = (r, r2, h) => cil(r, r2, h, 6);
      malha(hex(.42, .47, .1), mat.aco, 0, 0, .04, g); malha(new T.TorusGeometry(.33, .055, 14, 44), mat.aco, 0, 0, .1, g); malha(cil(.33, .33, .02), mat.preto, 0, 0, .1, g);
      const l = malha(new T.SphereGeometry(.3, 36, 18, 0, 6.283, 0, 1.57).rotateX(Math.PI / 2).scale(1, 1, .6), M('#4a1f0c', .25, .35, { emissive: '#000' }), 0, 0, .17, g); const t = texto(b.textContent, 1.4, .24, { px: .17 }); t.position.set(x, -Y + .94, .37); raiz.add(t);
      partes.lamp.push({ b, l, t, v: 0, antes: false, quando: -9 }); clicavel(g, () => b.click(), b);
    });
    partes.luz = new T.PointLight('#fff', 0, 3, 1.8); partes.luz.position.set(cx, -Y + .5, 1); raiz.add(partes.luz); juntar();
  }

  // peças fixas do mesmo material viram uma só malha (mesma imagem, menos chamadas)
  function juntar() {
    raiz.updateMatrixWorld(true); const vivos = new Set([...clicaveis, partes.agulha, partes.knob, partes.alav, ...partes.leds, ...partes.lamp.map(x => x.t)]), inv = raiz.matrixWorld.clone().invert(), grupos = new Map();
    const anda = o => { if (vivos.has(o) || o === telaObj) return; if (o.isMesh && !o.material.transparent && o.material.visible) { if (!grupos.has(o.material)) grupos.set(o.material, []); grupos.get(o.material).push(o); } o.children.forEach(anda); }; anda(raiz);
    for (const [m, l] of grupos) {
      if (l.length < 2) continue;
      const gs = l.map(o => { const g = new T.BufferGeometry(); for (const a of ['position', 'normal', 'uv']) g.setAttribute(a, o.geometry.attributes[a].clone()); const n = g.attributes.position.count; g.setIndex(o.geometry.index ? Array.from(o.geometry.index.array) : Array.from({ length: n }, (_, i) => i)); const mm = o.matrixWorld.clone().premultiply(inv); if (mm.determinant() < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const x = q[i]; q[i] = q[i + 1]; q[i + 1] = x; } } return g.applyMatrix4(mm); });
      const u = new T.Mesh(mergeGeometries(gs), m); u.castShadow = u.receiveShadow = true; raiz.add(u); l.forEach(o => { o.removeFromParent(); o.geometry.dispose(); });
    }
  }

  // ---------- abertura ----------
  const mao = maoDireita(); mao.visible = false; mao.scale.setScalar(1.02); cena.add(mao);
  let acesa = calmo; const ligaTela = () => { if (acesa) return; acesa = true; tela.classList.remove('dorme'); tela.classList.add('liga'); };
  let fase = calmo ? 'pronto' : 'espera', ini = 0, aceso = calmo, aviso;
  const suave = (a, b, v) => T.MathUtils.smootherstep(v, a, b);
  function pronta() { fase = 'pronto'; acorda(); aceso = true; mao.visible = false; aviso?.remove(); removeEventListener('keydown', tecla, true); ligaTela(); }
  function acionar() { if (fase === 'espera') { fase = 'anim'; ini = performance.now() / 1000; aviso.classList.add('vai'); } else if (fase === 'anim') pronta(); }
  function tecla(e) { if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || ['Shift', 'Control', 'Alt', 'Meta', 'AltGraph', 'CapsLock'].includes(e.key) || /^F\d+$/.test(e.key)) return; e.preventDefault(); e.stopImmediatePropagation(); acionar(); }
  if (fase === 'espera') { tela.classList.add('dorme'); tela.classList.remove('liga'); aviso = document.createElement('button'); aviso.className = 'aviso'; aviso.textContent = 'PRESSIONE QUALQUER TECLA'; aviso.onclick = acionar; document.body.append(aviso); addEventListener('keydown', tecla, true); }
  // pose: x, y, z, giro x, giro y, giro z, escala
  function pose(t, k) {
    const Y = innerHeight / 200, A = [-.6 * innerWidth / 1500, -Y * .8, -2, -.8, .3, .2, .5], B = [-.3, .1, -1, -.16, .12, .05, .55], C = [-.12, .02, 0, 0, 0, 0, .84];
    const d = fase === 'espera' ? 0 : fase === 'anim' ? t - ini : 9, u = suave(0, 1.2, d), v = suave(2.2, 3.4, d), r = 1 - v;
    const q = A.map((a, i) => { const b = a + (B[i] - a) * u; return b + (C[i] - b) * v; });
    if (r > 0 && !calmo) { q[1] += (Math.sin(t * 1.5) * .07 + Math.abs(Math.sin(t * .75)) * .03) * r; q[0] += Math.sin(t * .8) * .06 * r; q[5] += Math.sin(t * .9) * .012 * r; }
    raiz.position.set(q[0], q[1], q[2]); raiz.scale.setScalar(q[6]); gx += (alvoG.y * .025 - gx) * k * .4; gy += (alvoG.x * .035 - gy) * k * .4; raiz.rotation.set(q[3] + gx, q[4] + gy, q[5]);
    cena.backgroundIntensity = 1 - .5 * v; cena.backgroundBlurriness = 0;
    if (fase !== 'anim') return;
    const n = Math.max(0, partes.lamp.findIndex(x => x.b.getAttribute('aria-selected') === 'true')), alvo = partes.lamp[n].l.getWorldPosition(new T.Vector3()); alvo.z += .12;
    const perto = suave(.85, 1.55, d) * (1 - suave(1.95, 2.6, d)), toque = Math.sin(Math.PI * T.MathUtils.clamp((d - 1.55) / .4, 0, 1)); mao.visible = perto > .001;
    mao.position.set(alvo.x + 6 * (1 - perto), alvo.y - 9 * (1 - perto), alvo.z + 1.6 * (1 - perto) + .22 * (1 - toque) - .05);
    if (d > 1.72) aceso = true; if (d > 3.25) ligaTela(); if (d > 3.45) pronta();
  }
  let gx = 0, gy = 0;

  // ---------- interação ----------
  const raio = new T.Raycaster(), pt = new T.Vector2(), alvoG = new T.Vector2(); let arr = false, sobre = null;
  const acha = e => { pt.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); raio.setFromCamera(pt, cam); if (fase !== 'pronto') return; return raio.intersectObjects(clicaveis, true)[0]?.object; };
  const rola = e => { const r = $('#rolar'); if (r.disabled) return; const p = new T.Vector3(); raio.ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), -.4), p); raiz.worldToLocal(p); const { topo, base } = partes.pino; r.value = T.MathUtils.clamp((topo - p.y) / (topo - base), 0, 1) * 100; r.dispatchEvent(new Event('input')); };
  addEventListener('pointermove', e => { if (!calmo) alvoG.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); if (arr) { acha(e); rola(e); } else if (e.target === gl.domElement) { sobre = acha(e); gl.domElement.style.cursor = sobre ? 'pointer' : ''; } });
  gl.domElement.addEventListener('pointerdown', e => { if (fase !== 'pronto') return acionar(); const a = acha(e)?.userData.acao; if (a === 'rolar') { arr = true; gl.domElement.setPointerCapture(e.pointerId); rola(e); } else if (a) a(); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { arr = false; });

  // ---------- quadro ----------
  const cor = new T.Color(), cobre = new T.Color('#3a1406'); let ant = 0, parar = false, mexeu = 0, peca = 0, conta = 0, sR = null; const sM = new T.Matrix4(), mInv = new T.Matrix4(); gl.shadowMap.autoUpdate = false;
  const acorda = e => { mexeu = performance.now() / 1000; if (e?.type !== 'pointermove' || arr) peca = mexeu; }; for (const n of ['pointermove', 'pointerdown', 'keydown', 'keyup', 'click', 'focusin', 'scroll', 'resize']) addEventListener(n, acorda, { capture: true, passive: true });
  function quadro(ms) {
    if (parar) return; requestAnimationFrame(quadro);
    const t = ms / 1000, dt = Math.min(.05, t - ant), k = calmo ? 1 : 1 - Math.exp(-dt * 10); ant = t;
    if (fase !== 'pronto') mexeu = t; if (t - mexeu > 1.5) return; // parado, não gasta nada
    cor.set(getComputedStyle(document.documentElement).getPropertyValue('--c').trim());
    pose(t, k);
    const n = partes.lamp.findIndex(x => x.b.getAttribute('aria-selected') === 'true'), ligada = acesa && $('#chave').getAttribute('aria-checked') === 'true';
    if (!aceso) partes.luz.intensity = 0;
    partes.lamp.forEach((x, i) => { const on = aceso && i === n; if (on && !x.antes) x.quando = t; x.antes = on; const d = t - x.quando, pisca = on && !calmo && d < .45 && (d * 9 | 0) % 2 ? .15 : 1; x.l.material.emissive.copy(on ? cor : cobre); x.l.material.emissiveIntensity = on ? .95 * pisca : .35; x.l.position.z += ((on ? .06 : .1) - x.l.position.z) * k; x.t.material.color.copy(on ? cor : cor.clone().set('#ffffff')); if (on) { partes.luz.position.x = x.t.position.x; partes.luz.color.copy(cor); partes.luz.intensity = 3 * pisca; } });
    partes.agulha.rotation.z += ((39 - n * 26) * Math.PI / 180 - partes.agulha.rotation.z) * k * .6; partes.knob.rotation.z += ((100 - n * 50) * Math.PI / 180 - partes.knob.rotation.z) * k;
    partes.alav.rotation.x += (($('#chave').getAttribute('aria-checked') === 'true' ? .75 : 2.4) - partes.alav.rotation.x) * k; partes.risco.material.emissive.copy(cor);
    partes.brilho.color.copy(cor); partes.brilho.intensity += ((ligada ? 5 : 0) - partes.brilho.intensity) * k;
    const leds = $$('#leds b'); partes.leds.forEach((l, i) => { const on = aceso && leds[i]?.classList.contains('on'); l.material.emissive.copy(cor); l.material.emissiveIntensity = on ? .7 : .03; });
    partes.cores.forEach(([b, l]) => { l.material.emissiveIntensity = b.getAttribute('aria-pressed') === 'true' ? .85 : .22; });
    const r = $('#rolar'), p = partes.pino; p.o.position.y = p.topo + (p.base - p.topo) * r.value / 100;
    partes.foco.forEach(([el, o]) => { o.scale.setScalar(document.activeElement === el && el.matches(':focus-visible') ? 1.14 : 1); });
    // sombras: só recalcula quando alguma peça se move; senão acompanha o aparelho
    raiz.updateMatrixWorld(); const nova = !sR || (fase !== 'pronto' ? ++conta % 2 === 0 : t - peca < 1.3);
    gl.shadowMap.needsUpdate = nova; if (!nova) chave.shadow.matrix.copy(sM).multiply(sR).multiply(mInv.copy(raiz.matrixWorld).invert());
    gl.render(cena, cam); css.render(cena, cam); if (nova) { sM.copy(chave.shadow.matrix); (sR ||= new T.Matrix4()).copy(raiz.matrixWorld); }
  }
  document.documentElement.classList.remove('carrega'); document.body.classList.add('tres'); montar(); acorda(); css.render(cena, cam); requestAnimationFrame(quadro);
  let espera; const medir = () => { clearTimeout(espera); espera = setTimeout(() => { if (grande.matches) { sR = null; montar(); acorda(); } else fim(); }, 120); }; addEventListener('resize', medir);
  function fim() { parar = true; ativo = false; removeEventListener('resize', medir); document.body.classList.remove('tres'); pronta(); raiz.remove(telaObj); tela.removeAttribute('style'); casa.append(tela); gl.domElement.remove(); css.domElement.remove(); gl.dispose(); }
  gl.domElement.addEventListener('webglcontextlost', fim);
}
if (grande.matches) iniciar();
grande.addEventListener('change', () => { if (grande.matches && !ativo) iniciar(); });
