/* Escena 3D: la sede de SysConex, abierta, con sus cuatro áreas, y la ciudad que conecta ("Nosotros").
   En computadora es un edificio de 2 x 2 ambientes; en celular, una torre de 4 pisos (formato vertical).
   Todo se construye por código. app.js avisa qué área está activa (evento "area"). */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

const MOV = document.documentElement.classList.contains("mov");
const lienzo = document.getElementById("lienzo");
const liviano = matchMedia("(pointer:coarse)").matches;
const FONDO = 0x07120f;

const render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: "high-performance" });
// En celular la calidad solo cambia de nitidez: no hay que rehacer materiales a mitad de una animación (eso la congelaba).
const NITIDEZ = [1.4, 1.15, 0.95, 0.8]; let nivel = 0;
// El iPhone en ahorro de batería dibuja a 30 por decisión propia: ahí bajar más la nitidez no ayuda.
const PISO = liviano && /iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 1 : 3;
if (liviano) try { nivel = Math.min(PISO, Number(sessionStorage.getItem("nivel")) || 0); } catch {}
const nitidez = () => Math.min(devicePixelRatio, liviano ? NITIDEZ[nivel] : 1.75);
render.setPixelRatio(nitidez());
render.toneMapping = THREE.ACESFilmicToneMapping;
render.toneMappingExposure = 1.12;
render.shadowMap.enabled = true;
render.shadowMap.type = THREE.PCFShadowMap;
render.shadowMap.autoUpdate = false;

const escena = new THREE.Scene();
escena.background = new THREE.Color(FONDO);
escena.fog = new THREE.Fog(FONDO, 34, 78);
const pm = new THREE.PMREMGenerator(render);
escena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
escena.environmentIntensity = 0.2;
const camara = new THREE.PerspectiveCamera(30, 1, 0.5, 140);

/* ---------- Materiales y ayudas ---------- */
const M = (color, rough = 0.7, metal = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...extra });
const luz = (color, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) });
const mat = {
  muro: M(0xdfe6dc, 0.92), fachada: M(0x27433a, 0.6, 0.1), losa: M(0x35564a, 0.55, 0.1), canto: M(0xe9f0e6, 0.5),
  madera: M(0xb57f4f, 0.55), madera2: M(0x8a5c38, 0.6), piso: M(0x9a7650, 0.62), pisoGris: M(0x596b64, 0.45, 0.1), alfombra: M(0x47705a, 1),
  negro: M(0x151b1a, 0.45, 0.3), grafito: M(0x2c3534, 0.5, 0.35), blanco: M(0xf3f5f1, 0.4), metal: M(0xaab5b0, 0.32, 0.75),
  verde: M(0x5b9a62, 0.55), hoja: M(0x3f8350, 0.85), hoja2: M(0x2f6b45, 0.85), terracota: M(0xc4703f, 0.8), tela: M(0x36584b, 0.95), azul: M(0x2f6fb3, 0.5), rojo: M(0xc94b3c, 0.5), amarillo: M(0xe0ad3a, 0.5),
  vidrio: new THREE.MeshPhysicalMaterial({ color: 0xbfe3d2, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16 }),
};
function malla(geo, m, p, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  o.castShadow = o.receiveShadow = !(m.isMeshBasicMaterial || m.transparent);
  p.add(o);
  return o;
}
// y es la base de la caja
const caja = (p, m, w, h, d, x, y, z, r = 0.03) => malla(r ? new RoundedBoxGeometry(w, h, d, Math.max(w, h, d) > 0.9 && r > 0.03 ? 3 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), m, p, x, y + h / 2, z);
const cil = (p, m, r1, r2, h, x, y, z, s = 24) => malla(new THREE.CylinderGeometry(r1, r2, h, s), m, p, x, y + h / 2, z);
const esf = (p, m, r, x, y, z) => malla(new THREE.SphereGeometry(r, 24, 18), m, p, x, y, z);
function textura(w, h, dibujar) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  dibujar(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const deCable = {};
function cable(p, pts, color, r = 0.018) {
  const c = new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v)));
  return malla(new THREE.TubeGeometry(c, 20, r, 5), (deCable[color] ??= M(color, 0.5)), p);
}

/* ---------- Edificio ---------- */
const AN = 5.2, AL = 3, PR = 4, G = 0.22; // ancho, alto y fondo de cada ambiente; grosor
const edificio = new THREE.Group();
escena.add(edificio);
const TORRE = innerWidth < 700, y2 = AL + G, PISOS = TORRE ? 4 : 2;
const T = TORRE ? AN + G * 2 : AN * 2 + G * 3, X2 = T / 2 - G / 2, yTecho = PISOS * y2 - G; // ancho total, eje del muro exterior, altura interior
caja(edificio, mat.losa, T, G, PR + G, 0, -G, 0, 0.02);
for (let k = 1; k < PISOS; k++) caja(edificio, mat.losa, T, G, PR + G, 0, k * y2 - G, 0, 0.02);
caja(edificio, mat.losa, T + 0.24, G, PR + G + 0.24, 0, yTecho, 0, 0.03);
caja(edificio, mat.fachada, T, yTecho, G, 0, 0, -PR / 2, 0);
for (const x of TORRE ? [-X2, X2] : [-X2, 0, X2]) caja(edificio, x ? mat.fachada : mat.losa, G, yTecho, PR, x, 0, 0.05, 0.015);
// ventanas de la fachada lateral derecha
for (let k = 0; k < PISOS; k++) for (const z of [-0.95, 0.55]) {
  const y = k * y2 + 0.95;
  caja(edificio, mat.canto, 0.05, 1.25, 1.05, X2 + 0.12, y - 0.06, z, 0.01);
  caja(edificio, luz(0xffd49a, 0.85), 0.05, 1.1, 0.9, X2 + 0.135, y + 0.015, z, 0);
  caja(edificio, mat.canto, 0.06, 1.1, 0.04, X2 + 0.145, y + 0.015, z, 0);
}

const areas = [];
function ambiente(i, x, y, { piso, pared, color, fuerza, tono }) {
  const g = new THREE.Group();
  g.position.set(x, y, 0);
  edificio.add(g);
  caja(g, piso, AN, 0.05, PR - 0.1, 0, 0, 0.05, 0);
  const pd = pared || mat.muro;
  caja(g, pd, AN, AL, 0.04, 0, 0, -PR / 2 + G / 2 + 0.02, 0);
  caja(g, pd, 0.03, AL, PR - 0.12, -AN / 2 + 0.015, 0, 0.05, 0);
  caja(g, pd, 0.03, AL, PR - 0.12, AN / 2 - 0.015, 0, 0.05, 0);
  caja(g, mat.canto, AN, 0.1, 0.03, 0, 0.05, -PR / 2 + G / 2 + 0.05, 0);
  const encendidos = [];
  const panel = luz(tono, 1.5);
  encendidos.push(panel);
  for (const px of [-1.2, 1.2]) caja(g, panel, 1.3, 0.05, 0.28, px, AL - 0.08, 0.1, 0);
  const s = new THREE.SpotLight(color, fuerza, 7.5, 1.28, 0.7, 1.3);
  s.position.set(0, AL - 0.12, 0.5); s.target.position.set(0, 0, -0.25);
  s.castShadow = true; s.shadow.mapSize.setScalar(liviano ? 512 : 1024); s.shadow.bias = -0.002; s.shadow.normalBias = 0.03; s.shadow.camera.near = 0.1;
  g.add(s, s.target);
  const a = { g, s, fuerza, encendidos, nivel: 0, meta: 1, centro: new THREE.Vector3(x, y + 1.42, 0), ancla: new THREE.Vector3(x - (TORRE ? 1.5 : 0.7), y + 0.2, PR / 2) };
  encendidos.base = [];
  areas[i] = a;
  a.pantalla = (p, map, w, h, px, py, pz, ry = 0, rx = 0) => {
    const m = new THREE.MeshBasicMaterial({ map });
    encendidos.push(m);
    const o = malla(new THREE.PlaneGeometry(w, h), m, p, px, py, pz);
    o.rotation.set(rx, ry, 0);
    return o;
  };
  a.brillo = (c, k) => { const m = luz(c, k); encendidos.push(m); return m; };
  return a;
}
function monitor(a, map, w, h, x, y, z, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; a.g.add(g);
  caja(g, mat.negro, w + 0.07, h + 0.07, 0.05, 0, 0.24, 0, 0.02);
  a.pantalla(g, map, w, h, 0, 0.275 + h / 2, 0.027);
  caja(g, mat.metal, 0.07, 0.3, 0.04, 0, 0, -0.05, 0.01);
  caja(g, mat.metal, 0.36, 0.02, 0.22, 0, 0, -0.02, 0.01);
}
function silla(p, x, z, ry, m = mat.tela) {
  const g = new THREE.Group(); g.position.set(x, 0.05, z); g.rotation.y = ry; p.add(g);
  caja(g, m, 0.56, 0.11, 0.54, 0, 0.5, 0, 0.05);
  const r = caja(g, m, 0.52, 0.72, 0.09, 0, 0.68, 0.27, 0.045); r.rotation.x = 0.1;
  cil(g, mat.metal, 0.03, 0.03, 0.42, 0, 0.08, 0, 12);
  for (let i = 0; i < 5; i++) { const b = caja(g, mat.negro, 0.32, 0.04, 0.05, 0, 0.05, 0, 0.015); b.rotation.y = i * 1.2566; b.position.x = Math.cos(i * 1.2566) * 0.15; b.position.z = -Math.sin(i * 1.2566) * 0.15; }
}
function planta(p, x, y, z, k = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(k); p.add(g);
  cil(g, mat.terracota, 0.2, 0.15, 0.34, 0, 0, 0);
  for (let i = 0; i < 11; i++) {
    const h = malla(new THREE.SphereGeometry(0.15, 12, 8), i % 2 ? mat.hoja : mat.hoja2, g), t = i * 2.4;
    h.scale.set(0.42, 1.9, 0.16);
    h.position.set(Math.cos(t) * 0.15, 0.58 + (i % 4) * 0.09, Math.sin(t) * 0.15);
    h.rotation.set(Math.sin(t) * 0.6, -t, -Math.cos(t) * 0.55);
  }
}
function mesa(p, m, w, d, x, z, h = 0.92) {
  caja(p, m, w, 0.07, d, x, h, z, 0.02);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) caja(p, mat.negro, 0.06, h - 0.05, 0.06, x + sx * (w / 2 - 0.1), 0.05, z + sz * (d / 2 - 0.08), 0.01);
}

/* ---------- Pantallas dibujadas ---------- */
const rr = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
const pDiag = textura(640, 380, (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#0d2019"); rr(c, 24, 24, 250, 22, 6, "#dff0da");
  [0.92, 0.64, 0.78, 0.45].forEach((v, i) => { rr(c, 24, 82 + i * 46, 340, 18, 9, "#1f4034"); rr(c, 24, 82 + i * 46, 340 * v, 18, 9, i === 3 ? "#f2b44c" : "#86d67c"); });
  c.strokeStyle = "#86d67c"; c.lineWidth = 16; c.beginPath(); c.arc(500, 160, 74, -1.57, 3.2); c.stroke(); c.strokeStyle = "#1f4034"; c.beginPath(); c.arc(500, 160, 74, 3.2, 4.71); c.stroke();
  rr(c, 24, 292, 592, 62, 10, "#17342a"); c.strokeStyle = "#b7ecae"; c.lineWidth = 4; c.beginPath();
  for (let i = 0; i < 70; i++) c.lineTo(36 + i * 8.2, 324 - Math.sin(i * 0.6) * 12 * Math.sin(i * 0.17)); c.stroke();
});
const pWeb = textura(1280, 560, (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#f6f3ea"); rr(c, 0, 0, w, 40, 0, "#dcd8cb"); ["#e36a55", "#eab64d", "#6bb46b"].forEach((f, i) => { c.fillStyle = f; c.beginPath(); c.arc(26 + i * 26, 20, 8, 0, 7); c.fill(); });
  rr(c, 60, 74, 110, 20, 10, "#19352b"); [0, 1, 2].forEach((i) => rr(c, 900 + i * 100, 78, 64, 12, 6, "#a9b3a4"));
  c.fillStyle = "#19352b"; c.font = "700 84px Saira, sans-serif"; c.fillText("Tu negocio", 60, 236); c.fillText("en internet", 60, 326);
  rr(c, 60, 366, 420, 14, 7, "#a9b3a4"); rr(c, 60, 392, 340, 14, 7, "#a9b3a4"); rr(c, 60, 440, 210, 60, 12, "#e2703a");
  rr(c, 690, 130, 530, 370, 26, "#e2703a"); c.fillStyle = "#f6c667"; c.beginPath(); c.arc(960, 315, 130, 0, 7); c.fill(); c.fillStyle = "#19352b"; c.beginPath(); c.arc(1030, 350, 96, 0, 7); c.fill(); c.fillStyle = "#f6f3ea"; c.beginPath(); c.arc(885, 385, 64, 0, 7); c.fill();
});
const pCod = textura(360, 560, (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#101b22"); const col = ["#8fd3ff", "#9ee29a", "#f3c06b", "#e5e9e6", "#d88ab5"];
  for (let i = 0; i < 24; i++) { let x = 24 + [0, 1, 2, 2, 1, 2, 3, 1][i % 8] * 22; for (let j = 0; j < 1 + ((i * 7) % 3); j++) { const l = 34 + ((i * 37 + j * 53) % 76); rr(c, x, 24 + i * 22, l, 9, 4, col[(i + j * 2) % 5]); x += l + 10; } }
});
const pAzulejo = textura(900, 460, (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#f0f3ec");
  const p = [["#5b9a62", 0], ["#e2703a", 1], ["#2f6fb3", 2]];
  p.forEach(([f, i]) => { const x = 40 + i * 284; rr(c, x, 40, 250, 380, 18, "#fff"); rr(c, x + 18, 58, 214, 150, 12, f); rr(c, x + 18, 228, 160, 18, 6, "#22372f"); rr(c, x + 18, 262, 214, 10, 5, "#c6cec5"); rr(c, x + 18, 282, 180, 10, 5, "#c6cec5"); rr(c, x + 18, 326, 100, 36, 9, f); });
});
const pCam = (n) => textura(480, 270, (c, w, h) => {
  const k = [[0.5, 0.42], [0.3, 0.4], [0.7, 0.45], [0.45, 0.35], [0.6, 0.4], [0.35, 0.46]][n], X = w * k[0], Y = h * k[1];
  const q = (p, f) => { c.fillStyle = f; c.beginPath(); p.forEach((v) => c.lineTo(...v)); c.fill(); };
  const e = 46, f = 30;
  q([[0, 0], [w, 0], [X + e, Y - f], [X - e, Y - f]], "#7f9c96"); q([[0, h], [w, h], [X + e, Y + f], [X - e, Y + f]], "#3e5753");
  q([[0, 0], [0, h], [X - e, Y + f], [X - e, Y - f]], "#5d7b75"); q([[w, 0], [w, h], [X + e, Y + f], [X + e, Y - f]], "#6d8b85"); q([[X - e, Y - f], [X + e, Y - f], [X + e, Y + f], [X - e, Y + f]], "#c6ddd4");
  for (let i = 0; i < 3; i++) { const t = 0.2 + i * 0.22, u = 0.2 + i * 0.22 + 0.13, L = (a, b, s) => a + (b - a) * s; q([[L(0, X - e, t), L(h * 0.2, Y - f * 0.4, t)], [L(0, X - e, u), L(h * 0.2, Y - f * 0.4, u)], [L(0, X - e, u), L(h, Y + f, u)], [L(0, X - e, t), L(h, Y + f, t)]], n % 2 ? "#2d4541" : "#a9c5bb"); }
  if (n === 1 || n === 4) { const x = w * 0.62, y = h * 0.42; c.fillStyle = "#172825"; c.beginPath(); c.arc(x, y, 13, 0, 7); c.fill(); rr(c, x - 17, y + 15, 34, 64, 12, "#172825"); rr(c, x - 13, y + 70, 10, 48, 4, "#172825"); rr(c, x + 3, y + 70, 10, 48, 4, "#172825"); c.strokeStyle = "#9df08e"; c.lineWidth = 4; c.strokeRect(x - 34, y - 26, 68, 154); }
  c.fillStyle = "#eafff0"; c.font = "600 22px Saira, sans-serif"; c.fillText("CAM 0" + (n + 1), 16, 32); c.fillStyle = "#ff5a48"; c.beginPath(); c.arc(w - 26, 25, 8, 0, 7); c.fill();
});

/* ---------- Soporte técnico (arriba, izquierda) ---------- */
const xI = -AN / 2 - G / 2, xD = AN / 2 + G / 2;
const lugar = (i) => TORRE ? [0, (3 - i) * y2] : [[xI, y2], [xI, 0], [xD, y2], [xD, 0]][i];
{
  const a = ambiente(0, ...lugar(0), { piso: mat.piso, color: 0xffd2a0, fuerza: 34, tono: 0xffe3bf }), g = a.g;
  mesa(g, mat.madera, 3.5, 1.05, -0.35, -1.05);
  monitor(a, pDiag, 1.12, 0.66, -0.55, 0.99, -1.32, 0.08);
  caja(g, mat.grafito, 0.8, 0.03, 0.26, -0.5, 0.99, -0.82, 0.01);
  // torre abierta
  const t = new THREE.Group(); t.position.set(0.72, 0.99, -1.05); t.rotation.y = -0.32; g.add(t);
  caja(t, mat.negro, 0.86, 0.05, 0.5, 0, 0, 0, 0.01); caja(t, mat.negro, 0.86, 0.05, 0.5, 0, 0.95, 0, 0.01);
  caja(t, mat.negro, 0.04, 0.95, 0.5, -0.41, 0.03, 0, 0.01); caja(t, mat.negro, 0.04, 0.95, 0.5, 0.41, 0.03, 0, 0.01); caja(t, mat.grafito, 0.82, 0.92, 0.03, 0, 0.04, -0.23, 0);
  caja(t, M(0x1f5a3c, 0.5), 0.52, 0.66, 0.03, -0.1, 0.22, -0.2, 0); caja(t, mat.metal, 0.5, 0.1, 0.2, -0.1, 0.36, -0.06, 0.02); caja(t, mat.metal, 0.17, 0.17, 0.12, -0.12, 0.6, -0.13, 0.02);
  for (let i = 0; i < 4; i++) caja(t, mat.blanco, 0.02, 0.24, 0.05, 0.03 + i * 0.035, 0.58, -0.16, 0);
  a.giran = [];
  for (let i = 0; i < 3; i++) {
    const f = new THREE.Group(); f.position.set(0.29, 0.2 + i * 0.28, 0.06); t.add(f);
    malla(new THREE.TorusGeometry(0.115, 0.014, 10, 32), a.brillo([0x7dff8a, 0x6fe8ff, 0xffb04f][i], 1.7), f);
    const as = new THREE.Group(); f.add(as); a.giran.push(as);
    for (let j = 0; j < 7; j++) { const b = caja(as, mat.grafito, 0.035, 0.09, 0.01, 0, 0, 0, 0); b.position.set(Math.cos(j * 0.898) * 0.055, Math.sin(j * 0.898) * 0.055, 0); b.rotation.z = j * 0.898 - 1.2; }
  }
  // laptop en reparación
  const l = new THREE.Group(); l.position.set(-1.6, 0.99, -0.95); l.rotation.y = 0.35; g.add(l);
  caja(l, mat.metal, 0.72, 0.035, 0.48, 0, 0, 0, 0.012); caja(l, mat.negro, 0.62, 0.008, 0.24, 0, 0.034, -0.06, 0);
  const tp = new THREE.Group(); tp.position.set(0, 0.03, -0.24); tp.rotation.x = -0.28; l.add(tp);
  caja(tp, mat.metal, 0.72, 0.48, 0.025, 0, 0, 0, 0.01); a.pantalla(tp, pDiag, 0.66, 0.41, 0, 0.245, 0.015);
  // tablero de herramientas y repisas
  caja(g, mat.madera2, 1.75, 1.05, 0.05, -1.4, 1.75, -1.82, 0.02);
  [[mat.rojo, 0.5], [mat.amarillo, 0.42], [mat.azul, 0.54], [mat.rojo, 0.36], [mat.verde, 0.46]].forEach(([m, h], i) => { caja(g, m, 0.09, h * 0.42, 0.06, -2.02 + i * 0.3, 2.5 - h * 0.42, -1.75, 0.02); caja(g, mat.metal, 0.03, h * 0.6, 0.03, -2.02 + i * 0.3, 2.5 - h, -1.75, 0); });
  for (const y of [1.55, 2.1]) { caja(g, mat.madera, 1.9, 0.05, 0.36, 1.35, y, -1.66, 0.01); [[mat.blanco, 0.4], [mat.verde, 0.3], [mat.madera2, 0.36], [mat.grafito, 0.28]].forEach(([m, w], i) => caja(g, m, w, 0.22 + ((i * 3) % 4) * 0.045, 0.26, 0.68 + i * 0.44, y + 0.05, -1.65, 0.015)); }
  silla(g, -0.4, 0.15, 0.25);
  caja(g, mat.madera2, 0.7, 0.42, 0.55, 1.95, 0.05, 0.7, 0.02); caja(g, mat.grafito, 0.36, 0.5, 0.5, 2.05, 0.47, 0.7, 0.02); caja(g, mat.madera2, 0.55, 0.36, 0.5, 1.75, 0.05, 1.3, 0.02);
  planta(g, -2.2, 0.05, 0.9, 1.15);
}
/* ---------- Páginas web (arriba, derecha) ---------- */
{
  const a = ambiente(2, ...lugar(2), { piso: mat.piso, pared: M(0xe8d9c4, 0.92), color: 0xffdcb6, fuerza: 34, tono: 0xffead0 }), g = a.g;
  caja(g, mat.alfombra, 3.6, 0.02, 2, -0.1, 0.05, 0.35, 0);
  mesa(g, mat.blanco, 3.1, 1, -0.45, -1.1);
  monitor(a, pWeb, 1.68, 0.74, -0.6, 0.99, -1.3);
  monitor(a, pCod, 0.5, 0.78, 0.68, 0.99, -1.2, -0.35);
  caja(g, mat.blanco, 0.75, 0.03, 0.24, -0.65, 0.99, -0.82, 0.01); caja(g, mat.negro, 0.09, 0.03, 0.14, -0.1, 0.99, -0.8, 0.01);
  cil(g, mat.terracota, 0.055, 0.05, 0.13, -1.75, 0.99, -0.95);
  caja(g, mat.negro, 1.75, 0.92, 0.05, -0.5, 1.98, -1.83, 0.02); a.pantalla(g, pAzulejo, 1.68, 0.86, -0.5, 2.44, -1.795);
  silla(g, -0.55, 0.1, -0.2, mat.terracota);
  // estante y sofá
  for (let i = 0; i < 4; i++) { caja(g, mat.madera, 1.05, 0.05, 0.36, 1.9, 0.05 + i * 0.62, -1.62, 0.01); if (i < 3) for (let j = 0; j < 6; j++) caja(g, [mat.verde, mat.terracota, mat.blanco, mat.azul, mat.amarillo, mat.tela][(i * 2 + j) % 6], 0.08, 0.32 + ((i + j * 5) % 4) * 0.04, 0.24, 1.55 + j * 0.105, 0.1 + i * 0.62, -1.62, 0.008); }
  for (const x of [1.39, 2.41]) caja(g, mat.madera, 0.05, 1.96, 0.36, x, 0.05, -1.62, 0.01);
  caja(g, mat.tela, 1, 0.36, 1.7, 1.95, 0.12, 0.55, 0.1); caja(g, mat.tela, 0.28, 0.85, 1.7, 2.35, 0.12, 0.55, 0.1); caja(g, mat.amarillo, 0.16, 0.38, 0.4, 2.12, 0.5, 0.2, 0.07);
  planta(g, -2.2, 0.05, -1.35, 1.5); planta(g, 1.9, 1.96, -1.62, 0.6);
}
/* ---------- Cámaras de seguridad (abajo, izquierda) ---------- */
{
  const a = ambiente(1, ...lugar(1), { piso: mat.pisoGris, pared: M(0x5f7d77, 0.9), color: 0xb9f2e6, fuerza: 40, tono: 0xc9fff2 }), g = a.g;
  caja(g, mat.negro, 3.5, 1.5, 0.08, -0.3, 1.2, -1.8, 0.02);
  for (let i = 0; i < 6; i++) a.pantalla(g, pCam(i), 1.08, 0.66, -1.42 + (i % 3) * 1.12, 2.3 - Math.floor(i / 3) * 0.71, -1.75);
  mesa(g, mat.grafito, 3.3, 0.85, -0.3, -0.75, 0.86);
  monitor(a, pCam(1), 0.72, 0.42, -1.1, 0.93, -0.92, 0.2); monitor(a, pCam(4), 0.72, 0.42, 0.35, 0.93, -0.92, -0.2);
  caja(g, mat.negro, 0.62, 0.03, 0.2, -0.38, 0.93, -0.52, 0.01);
  caja(g, mat.negro, 0.62, 0.13, 0.46, 1.05, 0.93, -0.8, 0.02); for (let i = 0; i < 4; i++) caja(g, a.brillo(0x7dff8a, 1.6), 0.03, 0.03, 0.01, 0.85 + i * 0.07, 0.98, -0.565, 0);
  silla(g, -0.45, 0.25, 0.15, mat.negro);
  // domo del techo con haz
  cil(g, mat.blanco, 0.2, 0.22, 0.1, 1.55, 2.86, 0.6); esf(g, mat.negro, 0.16, 1.55, 2.84, 0.6);
  const cono = malla(new THREE.ConeGeometry(1.05, 2.6, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x9dffce, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }), g, 1.55, 1.42, 0.6); a.cono = cono;
  caja(g, mat.madera2, 0.9, 1.9, 0.07, 2, 0.05, -1.83, 0.01); esf(g, mat.metal, 0.05, 1.68, 1, -1.77);
  planta(g, -2.2, 0.05, 0.95, 1.1);
}
/* ---------- Redes (abajo, derecha) ---------- */
let leds;
{
  const a = ambiente(3, ...lugar(3), { piso: mat.pisoGris, pared: M(0x8ea79c, 0.9), color: 0xcdf5da, fuerza: 38, tono: 0xdcffe8 }), g = a.g;
  const pos = [];
  for (let k = 0; k < 4; k++) {
    const x = -1.95 + k * 0.86;
    caja(g, mat.negro, 0.8, 2.15, 0.85, x, 0.05, -1.2, 0.02); caja(g, mat.grafito, 0.68, 2, 0.02, x, 0.12, -0.775, 0);
    for (let u = 0; u < 14; u++) {
      const y = 0.17 + u * 0.138, sw = (u + k) % 5 === 1;
      caja(g, sw ? mat.azul : mat.negro, 0.64, 0.11, 0.03, x, y, -0.765, 0.006);
      for (let j = 0; j < (sw ? 10 : 4); j++) pos.push([x - 0.27 + j * (sw ? 0.056 : 0.045), y + 0.055, -0.746]);
      if (!sw) caja(g, mat.metal, 0.2, 0.05, 0.01, x + 0.18, y + 0.03, -0.75, 0);
    }
    for (let j = 0; j < 4; j++) cable(g, [[x - 0.2 + j * 0.1, 0.36 + ((1 - k + 5) % 5) * 0.138, -0.74], [x - 0.3 + j * 0.07, 0.8 + j * 0.1, -0.58], [x + 0.3, 1.4 + j * 0.1, -0.62], [x + 0.34, 2.2, -0.78], [x + 0.3 - j * 0.03, 2.5, -1]], [0xf0f3ee, 0x3f8fe0, 0xf2b44c, 0x6cc46f][(j + k) % 4], 0.016);
  }
  leds = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.022, 0.012), new THREE.MeshBasicMaterial(), pos.length);
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  pos.forEach((p, i) => { leds.setMatrixAt(i, m4.setPosition(...p)); leds.setColorAt(i, c.setHex(i % 9 ? 0x74ff86 : 0xffb347).multiplyScalar(1.6)); });
  g.add(leds); a.encendidos.push(leds.material);
  // bandeja de cables
  caja(g, mat.metal, 4.9, 0.03, 0.42, 0, 2.5, -1.05, 0); for (const z of [-1.26, -0.84]) caja(g, mat.metal, 4.9, 0.1, 0.02, 0, 2.5, z, 0);
  for (let j = 0; j < 7; j++) cable(g, [[-2.5, 2.56, -1.2 + j * 0.05], [-1, 2.57, -1.17 + j * 0.045], [1, 2.56, -1.2 + j * 0.05], [2.5, 2.57, -1.2 + j * 0.05]], [0x3f8fe0, 0xf0f3ee, 0x6cc46f][j % 3], 0.022);
  // punto wifi, mesa de trabajo
  caja(g, mat.blanco, 0.34, 0.05, 0.34, 1.6, 2.88, 0.7, 0.02); malla(new THREE.TorusGeometry(0.09, 0.012, 8, 28), a.brillo(0x7dffb0, 1.7), g, 1.6, 2.87, 0.7).rotation.x = Math.PI / 2;
  mesa(g, mat.madera, 0.95, 0.75, 2, -0.35, 0.9); monitor(a, pDiag, 0.62, 0.37, 2, 0.97, -0.5, -0.35);
  for (let i = 0; i < 3; i++) { const r = malla(new THREE.TorusGeometry(0.2, 0.06, 10, 28), [mat.azul, mat.blanco, mat.verde][i], g, 2.05 - i * 0.03, 0.12 + i * 0.12, 0.75); r.rotation.x = Math.PI / 2; }
  // escalera de técnico
  const e = new THREE.Group(); e.position.set(0.35, 0.05, 0.55); e.rotation.y = 0.45; g.add(e);
  for (const s of [-1, 1]) for (const x of [-0.24, 0.24]) { const b = caja(e, s > 0 ? mat.amarillo : mat.metal, 0.05, 1.55, 0.05, x, 0, s * 0.26, 0.01); b.rotation.x = -s * 0.3; b.position.z = s * 0.24; }
  for (let i = 0; i < 4; i++) caja(e, mat.amarillo, 0.5, 0.035, 0.13, 0, 0.25 + i * 0.34, 0.42 - i * 0.105, 0.01);
}

/* ---------- Azotea ---------- */
const yT = yTecho + G;
const nombre = textura(1400, 300, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = "700 235px Saira, sans-serif"; c.textBaseline = "middle"; c.textAlign = "center"; c.fillText("SysConex", w / 2, h / 2 + 12); });
const logo = new THREE.TextureLoader().load("assets/sysconex-icon.png", () => pintarLetrero()); logo.colorSpace = THREE.SRGBColorSpace;
// Letrero: un panel compacto con marco encendido, apoyado en la azotea
const tLetrero = textura(1024, 272, () => {});
function pintarLetrero() {
  const c = tLetrero.image.getContext("2d");
  c.clearRect(0, 0, 1024, 272); c.fillStyle = "#0a1c16"; c.fillRect(0, 0, 1024, 272);
  c.strokeStyle = "#9be28c"; c.lineWidth = 9; c.beginPath(); c.roundRect(16, 16, 992, 240, 34); c.stroke();
  if (logo.image) { c.save(); c.beginPath(); c.roundRect(52, 52, 168, 168, 30); c.clip(); c.drawImage(logo.image, 52, 52, 168, 168); c.restore(); }
  c.fillStyle = "#f1f7ee"; c.font = "600 150px Saira, sans-serif"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText("SysConex", 258, 145, 710);
  tLetrero.needsUpdate = true;
}
pintarLetrero();
const letreroM = new THREE.MeshBasicMaterial({ map: tLetrero, color: 0x000000 });
const wL = TORRE ? 2.5 : 3.3, hL = wL * 0.2656, xL = TORRE ? -1.2 : -2.7, yL = yT + 0.34;
caja(edificio, mat.negro, wL + 0.1, hL + 0.1, 0.16, xL, yL - 0.05, 1.3, 0.05); malla(new THREE.PlaneGeometry(wL, hL), letreroM, edificio, xL, yL + hL / 2, 1.386);
for (const s of [-1, 1]) { caja(edificio, mat.metal, 0.07, 0.4, 0.07, xL + s * wL * 0.36, yT, 1.3, 0); const r = caja(edificio, mat.metal, 0.05, 0.95, 0.05, xL + s * wL * 0.36, yT - 0.05, 0.95, 0); r.rotation.x = 0.75; }
// equipos: climatización, paneles solares, parabólica y antena
for (const x of TORRE ? [0.75] : [2.2, 3.7]) { caja(edificio, mat.blanco, 1.15, 0.75, 0.9, x, yT, -0.9, 0.04); cil(edificio, mat.grafito, 0.32, 0.32, 0.05, x, yT + 0.74, -0.9, 32); }
for (let i = 0; i < (TORRE ? 2 : 3); i++) { const x = (TORRE ? -1.9 : -4.3) + i * 1.4, p = caja(edificio, M(0x17406b, 0.2, 0.5), 1.25, 0.05, 0.95, x, yT + 0.3, -1, 0.01); p.rotation.x = 0.42; caja(edificio, mat.metal, 0.05, 0.3, 0.05, x, yT, -1.1, 0); }
const parabolica = new THREE.Group(); parabolica.position.set(TORRE ? 0.95 : 1.1, yT, 0.75); escena.add(parabolica);
{
  const g = parabolica; cil(g, mat.metal, 0.05, 0.08, 0.5, 0, 0, 0, 12); cil(g, mat.grafito, 0.2, 0.24, 0.08, 0, 0, 0, 20);
  const p = new THREE.Group(); p.position.y = 0.62; p.rotation.x = -0.75; g.add(p);
  const d = malla(new THREE.SphereGeometry(0.72, 28, 10, 0, Math.PI * 2, 0, 0.72), M(0xf3f5f1, 0.4, 0, { side: THREE.DoubleSide }), p, 0, 0, 0.6); d.rotation.x = -Math.PI / 2;
  const b = cil(p, mat.metal, 0.012, 0.012, 0.5, 0, 0, 0, 6); b.rotation.x = Math.PI / 2; b.position.set(0, 0, 0.14); esf(p, luz(0x9dff8f, 1.6), 0.05, 0, 0, 0.42);
}
const xA = X2 - 0.47, hA = 2.3;
cil(edificio, mat.metal, 0.025, 0.05, hA, xA, yT, 0.6, 10); for (const y of [1, 1.45, 1.85]) caja(edificio, mat.metal, 0.6 - y * 0.14, 0.03, 0.03, xA, yT + y, 0.6, 0);
const baliza = luz(0xff5a48, 2); esf(edificio, baliza, 0.06, xA, yT + hA + 0.05, 0.6);
// jardineras y guirnalda de luces al borde
for (const x of TORRE ? [0.5, 1.5] : [0.3, 1.9, 3.5]) { caja(edificio, mat.madera2, 0.95, 0.24, 0.3, x, yT, 1.72, 0.03); for (let i = 0; i < 5; i++) malla(new THREE.IcosahedronGeometry(0.17 + (i % 2) * 0.05, 1), i % 2 ? mat.hoja : mat.hoja2, edificio, x - 0.36 + i * 0.18, yT + 0.33 + (i % 3) * 0.03, 1.72); }
{
  const x0 = xL + wL / 2 + 0.15, x1 = X2 - 0.05, n = TORRE ? 9 : 17, foquito = luz(0xffd68f, 1.5), cz = 1.95;
  for (const x of [x0, x1]) cil(edificio, mat.negro, 0.022, 0.022, 1, x, yT, cz, 8);
  const y = (k) => yT + 1 - Math.sin(k * Math.PI) * 0.26;
  cable(edificio, Array.from({ length: 9 }, (_, i) => [x0 + (x1 - x0) * i / 8, y(i / 8), cz]), 0x1a2623, 0.01);
  for (let i = 1; i < n; i++) esf(edificio, foquito, 0.038, x0 + (x1 - x0) * i / n, y(i / n) - 0.05, cz);
}
// ondas de señal que salen de la antena
const ondas = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(256, 256, (c) => { c.strokeStyle = "#a9f5a0"; c.lineWidth = 5; c.beginPath(); c.arc(128, 128, 120, 0, 7); c.stroke(); }), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.position.set(xA, yT + hA + 0.05, 0.6); escena.add(s); return s; });
// dron de inspección que recorre el costado del edificio
const dron = new THREE.Group(), helices = []; escena.add(dron);
{
  const g = dron, aspa = new THREE.MeshBasicMaterial({ color: 0xd8f5e2, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  g.scale.setScalar(TORRE ? 1.45 : 1.5);
  caja(g, M(0xf3f5f1, 0.4, 0, { emissive: 0x6f8a80, emissiveIntensity: 0.6 }), 0.5, 0.15, 0.32, 0, 0, 0, 0.07); caja(g, mat.verde, 0.51, 0.035, 0.33, 0, 0.05, 0, 0.015);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const b = caja(g, mat.grafito, 0.36, 0.035, 0.05, x * 0.28, 0.07, z * 0.2, 0.01); b.rotation.y = -Math.atan2(z * 0.2, x * 0.28);
    cil(g, mat.negro, 0.035, 0.035, 0.09, x * 0.42, 0.06, z * 0.3, 10);
    const d = malla(new THREE.CircleGeometry(0.21, 24), aspa, g, x * 0.42, 0.165, z * 0.3); d.rotation.x = -Math.PI / 2;
    const h = caja(g, mat.negro, 0.4, 0.008, 0.025, x * 0.42, 0.155, z * 0.3, 0); helices.push(h);
    esf(g, luz(z > 0 ? 0x86ff7d : 0xff5a48, 1.8), 0.022, x * 0.42, 0.05, z * 0.3);
  }
  esf(g, mat.negro, 0.085, 0, -0.04, 0.1); esf(g, luz(0xc9fff0, 2), 0.028, 0, -0.06, 0.18);
  const cono = malla(new THREE.ConeGeometry(0.62, 1.9, 28, 1, true).translate(0, -0.95, 0), new THREE.MeshBasicMaterial({ color: 0xa8ffdc, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false, fog: false }), g, 0, -0.05, 0.1); cono.rotation.z = -0.5;
}

/* ---------- Cielo y ciudad al fondo de la portada (planos pintados: casi no cuestan) ---------- */
const horizonte = new THREE.Group(); escena.add(horizonte);
{
  let n = 11; const az = () => (n = (n * 16807) % 2147483647) / 2147483647;
  const plano = (map, w, h, x, y, z, o) => { const m = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false }), horizonte, x, y, z); m.renderOrder = o; return m; };
  const base = TORRE ? 13 : 6.5; // altura de la azotea: el resplandor nace detrás de ella
  plano(textura(2048, 646, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#07120f"); g.addColorStop(0.3, "#0a201d"); g.addColorStop(0.52, "#143a37"); g.addColorStop(0.68, "#23544c"); g.addColorStop(1, "#0a1d18"); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const y = az() * h * 0.5; c.fillStyle = `rgba(226,255,240,${0.15 + az() * 0.6 * (1 - y / h)})`; c.beginPath(); c.arc(az() * w, y, 0.5 + az() * 0.9, 0, 7); c.fill(); }
  }), 190, 60, -14, base + 2, -40, -10);
  const ciudadela = (alto0, alto1, cuerpo, borde, k) => textura(2048, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let x = 0; x < w - 40;) {
      const b = Math.min(w - x, 74 + az() * 110), a = h * (alto0 + az() * az() * (alto1 - alto0)), y0 = h - a;
      const g = c.createLinearGradient(0, y0, 0, h); g.addColorStop(0, borde); g.addColorStop(0.5, cuerpo); g.addColorStop(1, "#081511"); c.fillStyle = g; c.fillRect(x, y0, b - 6, a);
      if (az() < 0.5) c.fillRect(x + b * 0.25, y0 - 16, b * 0.4, 16);
      if (az() < 0.3) { c.fillRect(x + b * 0.5, y0 - 62, 3, 62); c.fillStyle = "#ff6a55"; c.beginPath(); c.arc(x + b * 0.5 + 1.5, y0 - 63, 4, 0, 7); c.fill(); }
      const f = az() < 0.6 ? "255,205,140" : "160,236,214";
      for (let y = y0 + 16; y < h - 20; y += 23) for (let q = x + 10; q < x + b - 22; q += 18) if (az() < 0.36) { c.fillStyle = `rgba(${f},${(0.25 + az() * 0.6) * k})`; c.fillRect(q, y, 9, 12); }
      x += b + (az() < 0.25 ? az() * 26 : 0);
    }
  });
  const capa = (map, h, z, o) => { const w = h * 2; for (let i = -2; i <= 2; i++) plano(map, w, h, -8 + i * w, -0.6 + h / 2, z, o); };
  const e = TORRE ? 24 : 16;
  capa(ciudadela(0.46, 0.92, "#12302d", "#1e4541", 0.5), e, -27, -9);
  capa(ciudadela(0.26, 0.72, "#0c221e", "#16382f", 0.85), e, -14, -8);
}
// cámara exterior
{
  const g = new THREE.Group(); g.position.set(X2 + 0.16, yTecho - 0.72, 1.55); edificio.add(g);
  caja(g, mat.blanco, 0.08, 0.3, 0.3, 0, -0.15, 0, 0.02); caja(g, mat.metal, 0.3, 0.07, 0.07, 0.15, -0.03, 0, 0.02);
  const c = new THREE.Group(); c.position.set(0.36, -0.06, 0.1); c.rotation.set(0.35, 0.35, 0); g.add(c);
  caja(c, mat.blanco, 0.26, 0.24, 0.62, 0, -0.12, 0.1, 0.05); caja(c, mat.blanco, 0.32, 0.03, 0.74, 0, 0.13, 0.16, 0.01);
  const o = cil(c, mat.negro, 0.09, 0.09, 0.04, 0, -0.02, 0.42); o.rotation.x = Math.PI / 2; esf(c, luz(0xff5a48, 1.8), 0.014, 0.08, 0.07, 0.42);
}

// Charco de luz pintado: se ve como un farol sin el costo de una luz real
const mCharco = new THREE.MeshBasicMaterial({ map: textura(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, "rgba(255,206,140,.6)"); g.addColorStop(0.45, "rgba(255,196,124,.2)"); g.addColorStop(1, "rgba(255,190,110,0)"); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
function charco(p, x, y, z, w, h) { malla(new THREE.PlaneGeometry(w, h), mCharco, p, x, y, z).rotation.x = -Math.PI / 2; }

/* ---------- Calle ---------- */
const suelo = malla(new THREE.CircleGeometry(90, 64), M(0x0a1613, 0.95), escena, 0, -0.62, 0); suelo.rotation.x = -Math.PI / 2; suelo.castShadow = false;
caja(edificio, M(0x3c5a4f, 0.85), T + (TORRE ? 4.4 : 3.4), 0.4, PR + 5, 0.3, -0.62, 1.1, 0.12);
caja(edificio, M(0x6d8a7a, 0.9), T + 0.8, 0.05, 1.15, 0, -0.235, 2.75, 0.02);
function arbol(x, z, k) { const g = new THREE.Group(); g.position.set(x, -0.22, z); g.scale.setScalar(k); edificio.add(g); cil(g, mat.madera2, 0.07, 0.1, 0.9, 0, 0, 0, 10); [[0, 1.3, 0, 0.6], [0.32, 1.05, 0.14, 0.42], [-0.32, 1.12, 0.05, 0.44], [0.05, 1.75, -0.04, 0.42]].forEach(([a, b, c, r], i) => malla(new THREE.IcosahedronGeometry(r, 2), i % 2 ? mat.hoja : mat.hoja2, g, a, b, c)); }
const xT = T / 2 + 0.85;
arbol(-xT, 1.5, 1.15); arbol(-xT - 0.1, 3.5, 0.8); arbol(xT + 0.2, -0.6, 1.1); arbol(xT + 0.1, 3.8, 0.75);
const camioneta = new THREE.Group(), xVan = TORRE ? 1.3 : 2.9;
{ // camioneta de visitas técnicas: sale de escena al entrar a los servicios
  const g = camioneta; g.position.set(xVan, -0.2, 3.95); g.rotation.y = -0.06; edificio.add(g);
  const b = M(0xf1f5ee, 0.28, 0.05);
  caja(g, b, 2.05, 1.12, 1.05, 0.3, 0.2, 0, 0.12); caja(g, b, 1, 0.62, 1.03, -1, 0.2, 0, 0.12);
  const cab = caja(g, mat.negro, 0.72, 0.56, 0.96, -0.72, 0.68, 0, 0.12); cab.rotation.z = 0.12;
  caja(g, mat.verde, 3, 0.13, 1.07, -0.1, 0.36, 0, 0.02);
  const l = malla(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshStandardMaterial({ map: logo, roughness: 0.4 }), g, 0.98, 0.87, 0.532); l.castShadow = false;
  const n = malla(new THREE.PlaneGeometry(1.2, 0.257), new THREE.MeshBasicMaterial({ map: nombre, transparent: true, color: 0x2f5c39 }), g, 0.1, 0.88, 0.533); n.renderOrder = 2;
  for (const x of [-0.95, 0.75]) for (const z of [-0.5, 0.5]) { const r = cil(g, mat.negro, 0.25, 0.25, 0.16, x, -0.03, z, 28); r.rotation.x = Math.PI / 2; r.position.y = 0.2; const t = cil(g, mat.metal, 0.12, 0.12, 0.17, x, 0, z, 20); t.rotation.x = Math.PI / 2; t.position.y = 0.2; }
  for (const z of [-0.36, 0.36]) esf(g, luz(0xfff0c8, 2), 0.075, -1.49, 0.52, z);
  charco(g, -2.7, 0.03, 0, 2.8, 1.3);
}
for (const x of TORRE ? [-2.2] : [-4.9, -1.5]) { cil(edificio, mat.negro, 0.035, 0.05, 1.7, x, -0.2, 3.7, 12); esf(edificio, luz(0xffdca6, 1.7), 0.14, x, 1.6, 3.7); charco(edificio, x, -0.19, 3.75, 3.4, 2.6); }

/* ---------- Fibra que conecta todo ---------- */
const fibraM = new THREE.ShaderMaterial({
  uniforms: { t: { value: 0 }, k: { value: 0 } },
  vertexShader: "varying float u;void main(){u=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: "uniform float t,k;varying float u;void main(){if(u>k*1.02)discard;float p=fract(u*2.-t);float g=pow(p,9.)*2.6+.42;gl_FragColor=vec4(vec3(.36,1.,.46)*g*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
});
const zF = PR / 2 + 0.16;
const xF = TORRE ? -X2 : 0; // columna por donde sube la fibra
const fibras = [
  [[-6.6, -0.18, 4.6], [xF - 0.35, -0.18, 4.6], [xF, -0.18, 4.2], [xF, -0.18, zF + 0.1], [xF, 0.1, zF], [xF, yT + 0.1, zF], [xF, yT + 0.3, zF - 0.4]],
];
for (let k = 1; k <= PISOS; k++) for (const s of TORRE ? [1] : [-1, 1]) {
  const y = k * y2 - G, fin = TORRE ? X2 - 0.1 : s * 5.05;
  fibras.push([[xF, y - 0.5, zF], [xF, y + G / 2 - 0.1, zF], [xF + s * 0.12, y + G / 2, zF], [fin - s * 0.15, y + G / 2, zF], [fin, y + G / 2 - 0.1, zF], [fin, y - 0.3, zF]]);
}
for (const f of fibras) {
  const c = new THREE.CurvePath(), v = f.map((p) => new THREE.Vector3(...p));
  for (let i = 1; i < v.length; i++) c.add(new THREE.LineCurve3(v[i - 1], v[i]));
  const m = malla(new THREE.TubeGeometry(c, 160, 0.035, 8), fibraM, edificio); m.castShadow = m.receiveShadow = false;
}

/* ---------- Luz general ---------- */
const cielo = new THREE.HemisphereLight(0x9fd0c4, 0x10201a, 0.55); escena.add(cielo);
const luna = new THREE.DirectionalLight(0xb5d9ff, 1.25);
luna.position.set(13, 17, 13); luna.castShadow = true; luna.shadow.mapSize.setScalar(2048); luna.shadow.bias = -0.0006; luna.shadow.normalBias = 0.03;
Object.assign(luna.shadow.camera, { left: -13, right: 13, top: 13, bottom: -9, near: 2, far: 50 });
if (TORRE) { luna.position.y = 23; luna.target.position.y = 6; luna.shadow.mapSize.setScalar(1024); }
escena.add(luna, luna.target);
areas.forEach((a) => { a.encendidos.colores = a.encendidos.map((m) => m.color.clone()); });

/* ---------- Fusión: une las piezas fijas por material (cientos de objetos pasan a unas decenas) ---------- */
function fusionar(grupo, moviles, destino) {
  grupo.updateMatrixWorld(true);
  const grupos = new Map();
  (function ver(o) {
    if (moviles.has(o)) return;
    if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && !o.material.isShaderMaterial) {
      const k = o.material.uuid + o.castShadow;
      if (!grupos.has(k)) grupos.set(k, []);
      grupos.get(k).push(o);
    }
    o.children.forEach(ver);
  })(grupo);
  for (const g of grupos.values()) {
    const geo = mergeGeometries(g.map((o) => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return q.applyMatrix4(o.matrixWorld); }));
    const u = new THREE.Mesh(geo, g[0].material); u.castShadow = u.receiveShadow = g[0].castShadow;
    destino.add(u); g.forEach((o) => o.removeFromParent());
  }
}
fusionar(edificio, new Set([camioneta, areas[1].cono, leds, ...areas[0].giran]), escena);

/* ---------- Ciudad de "Nosotros": la fibra sale de la sede y conecta cuatro negocios ---------- */
const barrio = new THREE.Group(); escena.add(barrio);
const ciudad = new THREE.Group(); ciudad.visible = false; escena.add(ciudad);
const eC = TORRE ? 1 : 1.42, SUELO = -0.6;
const clientes = [[-8.6, -6.5], [8.6, -3.2], [-7.8, 7.2], [8.2, 9]].map(([x, z]) => ({ x: x * eC, z: z * eC, luces: [], n: 0 }));
{
  const pared = M(0xe4ebe1, 0.85), techo = M(0x35564a, 0.7), oscuro = M(0x22352f, 0.7), toldo = M(0xd9694a, 0.8);
  const nuevo = (i, giro) => { const c = clientes[i], g = new THREE.Group(); g.position.set(c.x, SUELO, c.z); g.rotation.y = giro; ciudad.add(g); c.g = g; caja(g, M(0x31493f, 0.9), 7, 0.14, 6.4, 0, 0, 0, 0.05); return [c, g]; };
  const luzDe = (c, color, k = 1) => { const m = luz(color, k); c.luces.push([m, m.color.clone()]); return m; };
  { // oficinas: soporte técnico
    const [c, g] = nuevo(0, 0.12), v = luzDe(c, 0xffd9a0, 1.05);
    caja(g, pared, 4.6, 5.6, 3.8, 0, 0.14, 0, 0.06); caja(g, techo, 4.9, 0.24, 4.1, 0, 5.74, 0, 0.05); caja(g, mat.blanco, 1.1, 0.7, 0.9, 1, 5.98, -0.5, 0.05);
    for (let p = 0; p < 3; p++) for (let i = 0; i < 4; i++) { if (p || i !== 1) caja(g, v, 0.78, 1, 0.06, -1.62 + i * 1.08, 0.75 + p * 1.75, 1.91, 0); if (i < 3) caja(g, v, 0.06, 1, 0.78, 2.31, 0.75 + p * 1.75, -1.2 + i * 1.2, 0); }
    caja(g, oscuro, 0.86, 1.5, 0.08, -0.54, 0.14, 1.92, 0.02);
  }
  { // taller: conectividad
    const [c, g] = nuevo(1, -0.1), v = luzDe(c, 0xffe2b0, 1);
    caja(g, pared, 5.4, 2.7, 4, 0, 0.14, 0, 0.05);
    for (const s of [-1, 1]) { const t = caja(g, techo, 3.1, 0.18, 4.4, s * 1.36, 3.2, 0, 0.03); t.rotation.z = -s * 0.36; }
    const f = new THREE.Shape([[-2.7, 0], [2.7, 0], [0, 1.02]].map((a) => new THREE.Vector2(...a))), t = malla(new THREE.ExtrudeGeometry(f, { depth: 3.9, bevelEnabled: false }), pared, g, 0, 2.84, -1.95); t.castShadow = true;
    caja(g, v, 2.3, 1.9, 0.06, -0.9, 0.14, 2.01, 0); for (let i = 1; i < 5; i++) caja(g, mat.metal, 2.3, 0.04, 0.08, -0.9, 0.14 + i * 0.38, 2.02, 0); caja(g, v, 1.2, 0.9, 0.06, 1.6, 1.1, 2.01, 0);
    cil(g, mat.metal, 0.05, 0.06, 2.2, 1.6, 3, -0.8, 10); const o = luzDe(c, 0x7dff9a, 1.5);
    for (let i = 0; i < 3; i++) { const a = malla(new THREE.TorusGeometry(0.35 + i * 0.34, 0.05, 6, 24, 1.5), o, g, 1.6, 5.1, -0.8); a.rotation.z = 0.82; }
  }
  { // almacén: cámaras
    const [c, g] = nuevo(2, 0.1), v = luzDe(c, 0xd5fff0, 1);
    caja(g, M(0x7f9c92, 0.8), 5.6, 2.9, 4, 0, 0.14, 0, 0.05); caja(g, techo, 5.9, 0.22, 4.3, 0, 3.04, 0, 0.05);
    for (const x of [-1.5, 0.75]) { caja(g, oscuro, 1.8, 2, 0.08, x, 0.14, 2, 0); for (let i = 1; i < 5; i++) caja(g, mat.metal, 1.8, 0.035, 0.1, x, 0.14 + i * 0.4, 2.01, 0); }
    caja(g, v, 4.9, 0.12, 0.08, 0, 2.62, 2.03, 0); caja(g, v, 0.7, 0.7, 0.06, 2.25, 1.3, 2.01, 0);
    for (const [x, y] of [[-2.7, 0.5], [2.7, -0.5]]) {
      const k = new THREE.Group(); k.position.set(x, 3.15, 2.2); k.rotation.set(0.45, y, 0); g.add(k); caja(k, mat.blanco, 0.42, 0.36, 0.95, 0, 0, 0, 0.08);
      const m = new THREE.MeshBasicMaterial({ color: 0x7dffb8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }), q = malla(new THREE.ConeGeometry(1.25, 3.4, 28, 1, true), m, k, 0, 0.1, 2.1); q.rotation.x = -Math.PI / 2; (c.conos ??= []).push(m);
    }
  }
  { // tienda: página web
    const [c, g] = nuevo(3, -0.12), v = luzDe(c, 0xffdca8, 1.05);
    caja(g, pared, 5, 3, 3.6, 0, 0.14, 0, 0.05); caja(g, techo, 5.25, 0.22, 3.85, 0, 3.14, 0, 0.05);
    caja(g, v, 2.9, 1.5, 0.06, -0.75, 0.6, 1.81, 0); caja(g, v, 0.95, 1.95, 0.06, 1.65, 0.14, 1.81, 0);
    for (let i = 0; i < 8; i++) { const t = caja(g, i % 2 ? mat.blanco : toldo, 0.6, 0.07, 1.05, -2.1 + i * 0.6, 2.2, 2.2, 0.01); t.rotation.x = 0.42; }
    const m = new THREE.MeshBasicMaterial({ map: pWeb }); c.luces.push([m, new THREE.Color(1, 1, 1)]);
    caja(g, mat.negro, 4.5, 2.1, 0.16, 0, 3.6, 0.6, 0.06); malla(new THREE.PlaneGeometry(4.3, 1.88), m, g, 0, 4.65, 0.69); for (const x of [-1.4, 1.4]) caja(g, mat.metal, 0.1, 0.4, 0.1, x, 3.3, 0.6, 0);
  }
  // rótulo con ícono que aparece cuando llega la conexión
  const dib = ["M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM8 20h8M12 16v4", "M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4M6 16v-4h12v4", "M3 9l13-5 3 7-13 5zM7 16v4H3M16 12.500l4 1.500", "M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 9h18M7 13h5M7 16h8"];
  clientes.forEach((c, i) => {
    const m = textura(192, 192, (x) => { x.fillStyle = "#9be28c"; x.beginPath(); x.roundRect(8, 8, 176, 176, 48); x.fill(); x.translate(42, 42); x.scale(4.5, 4.5); x.strokeStyle = "#0c1f19"; x.lineWidth = 1.9; x.lineCap = x.lineJoin = "round"; x.stroke(new Path2D(dib[i])); });
    c.icono = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, depthTest: false, transparent: true, fog: false })); c.icono.position.set(c.x, 8.2, c.z); c.icono.renderOrder = 5; c.icono.scale.setScalar(0); ciudad.add(c.icono);
    // fibra por la calle: sale de la sede, sigue la avenida y dobla hasta el negocio
    const s = Math.sign(c.x), ruta = new THREE.CurvePath(), v = [[s * (T / 2 - 0.3), 1.2], [c.x - s * 0.7, 1.2], [c.x, 1.2 + Math.sign(c.z) * 0.7], [c.x, c.z]].map(([x, z]) => new THREE.Vector3(x, SUELO + 0.2, z));
    for (let j = 1; j < v.length; j++) ruta.add(new THREE.LineCurve3(v[j - 1], v[j]));
    c.fibra = fibraM.clone(); malla(new THREE.TubeGeometry(ruta, 120, TORRE ? 0.13 : 0.15, 6), c.fibra, ciudad).castShadow = false;
  });
  fusionar(ciudad, new Set(), ciudad);
  // edificios vecinos y sus ventanas (instanciados: dos dibujos para toda la ciudad)
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
  const cajas = [], vent = [], libre = (x, z) => (Math.abs(x) > T / 2 + 4.6 || Math.abs(z - 1) > 7.5) && Math.abs(z - 1.2) > 3 && clientes.every((c) => (Math.abs(x - c.x) > 6.2 || Math.abs(z - c.z) > 6) && !(Math.abs(x - c.x) < 3 && z * c.z > 0 && Math.abs(z) < Math.abs(c.z)));
  for (let i = -8; i <= 8; i++) for (let j = -9; j <= 4; j++) {
    const x = i * 5.4 + (az() - 0.5), z = j * 5.4 + (az() - 0.5), w = 3 + az() * 1.2, d = 3 + az() * 1.2, h = z > 6 ? 1.4 + az() * 1.4 : 2.2 + az() * az() * 9;
    if (!libre(x, z)) continue;
    cajas.push([x, z, w, h, d]);
    for (let y = 0.7; y < h - 0.5; y += 1.05) {
      for (let q = -w / 2 + 0.55; q < w / 2 - 0.3; q += 0.85) if (az() < 0.36) vent.push([x + q, y, z + d / 2 + 0.02, 0, az()]);
      for (let q = -d / 2 + 0.55; q < d / 2 - 0.3; q += 0.85) if (az() < 0.36) vent.push([x + w / 2 + 0.02, y, z + q, Math.PI / 2, az()]);
    }
  }
  const o = new THREE.Object3D(), col = new THREE.Color();
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), cajas.length);
  cajas.forEach(([x, z, w, h, d], i) => { o.position.set(x, SUELO + h / 2, z); o.rotation.set(0, 0, 0); o.scale.set(w, h, d); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, col.setHSL(0.42, 0.28, 0.1 + ((i * 7) % 5) * 0.012)); });
  const iv = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.55), new THREE.MeshBasicMaterial(), vent.length);
  vent.forEach(([x, y, z, g, k], i) => { o.position.set(x, SUELO + y, z); o.rotation.set(0, g, 0); o.scale.setScalar(1); o.updateMatrix(); iv.setMatrixAt(i, o.matrix); iv.setColorAt(i, col.setHex(k < 0.7 ? 0xffc98a : 0x9fe8d2).multiplyScalar(0.22 + k * 0.4)); });
  ciudad.add(im, iv);
  // En computadora los mismos vecinos rodean la sede desde la portada: los costados no quedan vacíos
  if (!TORRE) {
    const copia = (de, lista, sirve) => {
      const ids = lista.map((v, i) => i).filter((i) => sirve(lista[i])), n = new THREE.InstancedMesh(de.geometry, de.material, ids.length), m = new THREE.Matrix4(), c = new THREE.Color();
      ids.forEach((i, k) => { de.getMatrixAt(i, m); n.setMatrixAt(k, m); de.getColorAt(i, c); n.setColorAt(k, c); }); barrio.add(n);
    };
    const cerca = (x, z) => z < 5 || (x < -14 && z < 19);
    // calle iluminada que llega desde la izquierda hasta la sede
    const zC = 5.6, n = 26, rayas = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.02, 0.1), luz(0x9fc4b0, 0.5), n), mR = new THREE.Matrix4();
    for (let i = 0; i < n; i++) rayas.setMatrixAt(i, mR.setPosition(-10.5 - i * 2.2, SUELO + 0.05, zC)); barrio.add(rayas);
    caja(barrio, M(0x14231f, 0.95), 62, 0.04, 3, -40.2, SUELO, zC, 0).castShadow = false;
    for (let i = 0; i < 6; i++) { const x = -11.5 - i * 5.5, z = zC - 1.9; cil(barrio, mat.negro, 0.04, 0.06, 2.1, x, SUELO, z, 8).castShadow = false; esf(barrio, luz(0xffdca6, 1.5), 0.15, x, SUELO + 2.2, z); charco(barrio, x, SUELO + 0.07, z + 0.9, 6, 4.6); }
    copia(im, cajas, ([x, z]) => cerca(x, z)); copia(iv, vent, ([x, , z]) => cerca(x, z - 2));
  }
}

/* ---------- Posproceso ---------- */
let comp = null;
// Las gráficas integradas antiguas empiezan directamente en modo ligero.
const info = render.getContext().getExtension("WEBGL_debug_renderer_info");
const modesta = info && /Intel.*(HD|UHD) Graphics|SwiftShader|Basic Render/i.test(render.getContext().getParameter(info.UNMASKED_RENDERER_WEBGL));
// Materiales y sombras económicos: en una Intel HD 4600 bajan el costo por cuadro a menos de la tercera parte.
let ligera = false;
function aligerar() {
  if (ligera) return; ligera = true;
  const nuevos = new Map();
  escena.traverse((o) => {
    const s = o.material;
    if (!o.isMesh || !s.isMeshStandardMaterial) return;
    if (!nuevos.has(s)) nuevos.set(s, new THREE.MeshLambertMaterial({ color: s.color, map: s.map, emissive: s.emissive, emissiveIntensity: s.emissiveIntensity, transparent: s.transparent, opacity: s.opacity, side: s.side }));
    o.material = nuevos.get(s);
  });
  cielo.intensity = 1.5; luna.shadow.intensity = 0.7; areas.forEach((a) => { a.s.shadow.intensity = 0.6; });
  render.shadowMap.type = THREE.BasicShadowMap; render.shadowMap.needsUpdate = true;
}
if (modesta && !liviano) render.setPixelRatio(1);
if (modesta || liviano) aligerar();
if (!liviano && !modesta) {
  comp = new EffectComposer(render, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
  comp.addPass(new RenderPass(escena, camara));
  comp.addPass(new UnrealBloomPass(new THREE.Vector2(4, 4), 0.32, 0.55, 0.92));
  comp.addPass(new OutputPass());
}

/* ---------- Cámara ---------- */
// Página principal: portada y "Nosotros". Páginas de servicio (<body data-area>): la cámara entra al ambiente.
const PAGINA = document.body.hasAttribute("data-area");
const servicios = document.getElementById("servicios"), marcas = [...document.querySelectorAll(".marca3d")], nosotros = document.getElementById("nosotros"), frases = [...document.querySelectorAll("#frases li")];
let t = 0, W = 0, H = 0, activa = Number(document.body.dataset.area || 0), estrecho = false;
const V3 = (...a) => new THREE.Vector3(...a);
const vista = { pos: V3(), mira: V3(), ox: 0, oy: 0 }, meta = { pos: V3(), mira: V3(), ox: 0, oy: 0 }, A = { pos: V3(), mira: V3() }, B = { pos: V3(), mira: V3(), ox: 0, oy: 0 }, C = { pos: V3(), mira: V3() };
let limite = 1e9, subida = 0;
const tg = Math.tan((camara.fov * Math.PI) / 360) * 2;
const dist = (w, h, fx, fy) => Math.max(w / (tg * (W / H) * fx), h / (tg * fy));
const caja0 = document.getElementById("inicio"), titular = caja0?.querySelector("h1"), selector = document.getElementById("detalle"), titulo = document.getElementById("titulo");
const alto = (e, base) => { const a = e.getBoundingClientRect(), b = base.getBoundingClientRect(); return [a.top - b.top, a.bottom - b.top]; };
// En celular y tablet, el ambiente elegido siempre entra completo en el hueco libre entre la cabecera (o el título) y las pestañas,
// aunque la persona se haya desplazado un poco.
const hueco = { a: 0, b: 200, d: V3(0, 0, 1) }, barra = document.getElementById("cabecera");
function encajar() {
  const s = scrollY - servicios.offsetTop, b = hueco.b - s, a = Math.min(b - 96, Math.max(barra.offsetHeight + 6, hueco.a - s)), h = b - a;
  B.pos.copy(B.mira).addScaledVector(hueco.d, dist(5.5, 3.3, 1, Math.min(0.7, h / H)) + 1.9);
  B.ox = 0; B.oy = 0.5 - (a + h / 2) / H;
}
function encuadres() {
  const sup = titular ? alto(titular, caja0)[1] : barra.offsetHeight, inf = H;
  // A: portada
  if (TORRE) { // la torre arranca justo bajo el titular y baja hasta el borde de la pantalla
    const pxu = (W * 0.63) / T, d = H / (tg * pxu);
    A.mira.set(0.25, yT + 2.35 - (H / 2 - sup - 14) / pxu, 0.6);
    A.pos.copy(A.mira).addScaledVector(V3(0.46, 0.07, 1).normalize(), d + 1.5);
    A.ox = A.oy = 0; limite = inf - 60; subida = Math.max(0, A.mira.y - 2.2);
  } else {
    const dA = V3(0.5, 0.2, 1).normalize(), desde = sup + 30, libre = Math.max(180, H - desde - 36);
    A.mira.set(0.2, 3.55, 0.6);
    A.pos.copy(A.mira).addScaledVector(dA, estrecho ? dist(14.6, 11.6, 1, Math.max(0.3, (libre / H) * 1.2)) : dist(14.8, 11.8, 0.6, 0.94));
    A.ox = estrecho ? 0 : -0.2; A.oy = estrecho ? 0.5 - (desde + libre / 2) / H : -0.025;
  }
  // B: ambiente activo, centrado en el hueco que deja el tablero
  const c = areas[activa].centro, dB = V3(c.x < 0 ? 0.2 : 0.3, 0.1, 1).normalize();
  B.mira.copy(c);
  if (!PAGINA) { /* solo en las páginas de servicio */ }
  else if (estrecho) {
    hueco.a = alto(titulo, servicios)[1] + 8; hueco.b = alto(selector, servicios)[0] + 22; hueco.d = TORRE ? V3(0.14, 0.09, 1).normalize() : dB;
    encajar();
  } else { B.pos.copy(c).addScaledVector(dB, dist(5.8, 3.6, 0.47, 0.7) + 2.4); B.ox = -0.225; B.oy = -0.03; }
  // C: la ciudad
  C.mira.set(0, TORRE ? 3.6 : 2, 1);
  C.pos.copy(C.mira).addScaledVector(V3(0.34, 0.78, 1).normalize(), TORRE ? dist(27, 27, 1, 0.62) : estrecho ? dist(40, 30, 1, 0.7) : dist(40, 27, 0.64, 0.9));
  C.ox = estrecho ? 0 : -0.17; C.oy = TORRE ? 0.02 : 0;
}
function medir() {
  W = lienzo.clientWidth; H = lienzo.clientHeight;
  estrecho = W < 1000;
  // En gráficas modestas se limita la cantidad de puntos por cuadro para que las pantallas grandes sigan fluidas
  if (liviano) render.setPixelRatio(nitidez());
  else if (ligera) render.setPixelRatio(Math.min(nivel >= 3 ? 0.8 : 1, Math.max(0.7, Math.sqrt(1.35e6 / Math.max(1, W * H)))));
  render.setSize(W, H, false);
  comp?.setPixelRatio(render.getPixelRatio()); comp?.setSize(W, H);
  camara.aspect = W / H;
  encuadres();
}
new ResizeObserver(medir).observe(lienzo);
for (const e of [titular, selector]) if (e) new ResizeObserver(encuadres).observe(e);
// Si se agranda o achica la ventana en una computadora, se rearma el edificio que corresponde.
matchMedia("(max-width:699px)").addEventListener("change", () => { if (Math.min(screen.width, screen.height) > 700) location.reload(); });
document.addEventListener("area", (e) => { if (areas[e.detail]) { if (e.detail !== activa) viaje = t; activa = e.detail; foco.hasta = 0; encuadres(); } });

/* Al marcar un servicio, la cámara se acerca al equipo relacionado y lo señala */
const PUNTOS = [
  [[0.72, 1.45, -1], [-0.55, 1.5, -1.3], [-1.6, 1.25, -0.95], [-1.4, 2.2, -1.75], [1.35, 2, -1.6]],
  [[1.55, 2.6, 0.6], [-0.3, 2, -1.7], [1.05, 1.05, -0.75], [-1.1, 1.25, -0.9]],
  [[-0.6, 1.4, -1.25], [-0.5, 2.4, -1.75], [0.68, 1.4, -1.15], [1.9, 1.1, -1.5]],
  [[-1.95, 1.2, -0.7], [-0.3, 1.3, -0.7], [0, 2.4, -1], [1.6, 2.6, 0.7], [2, 1.25, -0.4]],
];
const ORDEN = [[1, 0, 3, 2, 2, 1, 4, 4, 1, 0], [0, 0, 2, 2, 3, 1, 1, 0, 2, 2], [0, 2, 3, 3, 2, 0, 1, 1, 2, 2], [2, 1, 0, 0, 3, 4, 1, 1, 4, 0]];
const foco = { p: V3(), hasta: 0, k: 0, desde: -9 };
const anillo = new THREE.Sprite(new THREE.SpriteMaterial({ map: textura(256, 256, (c) => { c.strokeStyle = "#c9ffbe"; c.lineWidth = 9; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke(); }), transparent: true, depthTest: false, blending: THREE.AdditiveBlending, fog: false }));
anillo.renderOrder = 6; anillo.visible = false; escena.add(anillo);
document.addEventListener("opcion", (e) => {
  const { area, i } = e.detail, l = PUNTOS[area];
  if (!l || !MOV) return;
  const q = l[(ORDEN[area][i] ?? i) % l.length], c = areas[area].centro;
  foco.p.set(c.x + q[0], c.y - 1.42 + q[1], q[2]); foco.desde = t; foco.hasta = t + 1.7; anillo.position.copy(foco.p);
});

let viaje = -9, mx = 0, my = 0, px = 0, py = 0;
if (MOV && matchMedia("(pointer:fine)").matches) addEventListener("pointermove", (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

const suave = (x) => x * x * (3 - 2 * x), lim = (x) => Math.min(1, Math.max(0, x));
const reloj = new THREE.Clock();
let visible = true, ultimo = 0, primero = true;
const orden = TORRE ? [3, 2, 1, 0] : [1, 0, 2, 3], PASO = TORRE ? 0.42 : 0.28; // orden en que se encienden los ambientes

// Si el equipo va lento, baja la resolución y luego los efectos hasta lograr fluidez.
let muestras = [];
function ajustarCalidad(d) {
  if (d > 0.6 || nivel >= PISO) return;
  if (liviano) { // decide en un tercio de segundo y lo recuerda para las demás páginas
    muestras.push(d); if (muestras.length < 14) return;
    const m = muestras.sort((a, b) => a - b)[7]; muestras = [];
    if (m < 0.0215) return;
    nivel = Math.min(PISO, nivel + (m > 0.034 ? 2 : 1)); try { sessionStorage.setItem("nivel", nivel); } catch {}
    medir(); return;
  }
  muestras.push(d);
  if (muestras.length < 24) return;
  const m = muestras.sort((a, b) => a - b)[12]; muestras = [];
  if (m < 0.03) return;
  nivel++;
  if (nivel === 1) comp = null;
  if (nivel === 2) { aligerar(); render.setPixelRatio(Math.min(render.getPixelRatio(), 1)); }
  if (nivel === 3) render.setPixelRatio(0.8);
  medir();
}
function cuadro() {
  if (!visible || document.hidden) return;
  const real = reloj.getDelta(), dt = Math.min(real, 0.12); t += Math.min(real, 0.5);
  ajustarCalidad(real);
  const p = !PAGINA ? 0 : MOV ? suave(lim((t - 0.35) / 1.5)) : 1; // entrada: del edificio completo al ambiente
  if (estrecho && p > 0) encajar();
  meta.pos.lerpVectors(A.pos, B.pos, p); meta.mira.lerpVectors(A.mira, B.mira, p);
  meta.ox = A.ox + (B.ox - A.ox) * p; meta.oy = A.oy + (B.oy - A.oy) * p;
  // acercamiento al equipo elegido
  foco.k += ((t < foco.hasta ? 1 : 0) - foco.k) * (1 - Math.exp(-dt * 4.5));
  const fk = foco.k * p;
  if (fk > 0.002) { const d = V3().subVectors(meta.pos, meta.mira), c = meta.mira.clone().lerp(foco.p, (estrecho ? 0.12 : 0.62) * fk); meta.mira.copy(c); meta.pos.copy(c).addScaledVector(d, 1 - (estrecho ? 0.06 : 0.4) * fk); }
  // hacia la ciudad de "Nosotros"
  const yN = nosotros?.offsetTop, tramo = nosotros ? nosotros.offsetHeight - H : 1;
  let q = !nosotros ? 0 : lim((scrollY - yN + H * 0.95) / (H * 0.95)); q = MOV ? suave(q) : q > 0.5 ? 1 : 0;
  const z = MOV ? q * 0.9 + lim((scrollY - yN) / Math.max(1, tramo)) * 3.5 : 4.4;
  ciudad.visible = q > 0.02;
  if (q) {
    meta.pos.lerp(C.pos, q); meta.mira.lerp(C.mira, q); meta.ox += (C.ox - meta.ox) * q; meta.oy += (C.oy - meta.oy) * q;
    const n = Math.min(3, Math.floor(z)); frases.forEach((e, i) => e.classList.toggle("activa", i === n));
    clientes.forEach((c, i) => {
      const m = q > 0.5 ? lim((z - i) / 0.55) : 0; c.n += (m - c.n) * (MOV ? 1 - Math.exp(-dt * 7) : 1);
      const l = lim((c.n - 0.72) * 4);
      c.fibra.uniforms.k.value = c.n; c.fibra.uniforms.t.value = t * 0.5;
      c.luces.forEach(([mm, b]) => mm.color.copy(b).multiplyScalar(0.07 + l * 0.93)); c.conos?.forEach((x) => { x.opacity = l * 0.16; });
      const g = l * (1 + Math.sin(l * Math.PI) * 0.25) * (i === n ? 1.25 : 0.85) * (TORRE ? 3 : 3.2); c.icono.scale.setScalar(MOV ? c.icono.scale.x + (g - c.icono.scale.x) * (1 - Math.exp(-dt * 9)) : g);
    });
  }
  const k = primero || !MOV ? 1 : 1 - Math.exp(-dt * 5.2);
  vista.pos.lerp(meta.pos, k); vista.mira.lerp(meta.mira, k); vista.ox += (meta.ox - vista.ox) * k; vista.oy += (meta.oy - vista.oy) * (estrecho && p > 0.98 && !q && !primero ? 1 - Math.exp(-dt * 22) : k);
  px += (mx - px) * (1 - Math.exp(-dt * 3)); py += (my - py) * (1 - Math.exp(-dt * 3));
  const giro = MOV ? Math.sin(t * 0.22) * (TORRE ? 0.09 : 0.05) * (1 - p * (1 - q * 0.9)) + px * (0.3 - p * 0.2) : 0, r = V3().subVectors(vista.pos, vista.mira);
  r.applyAxisAngle(V3(0, 1, 0), giro); r.y -= py * (2.4 - p * 1.7);
  // al cambiar de ambiente la cámara se aleja un poco a mitad de camino; al cargar, sube piso por piso
  const vj = lim((t - viaje) / 0.95), sube = MOV ? subida * (1 - suave(lim((t - 0.3) / 2.5))) * (1 - p) * (1 - q) : 0;
  if (MOV) r.multiplyScalar(1 + Math.sin(vj * Math.PI) * 0.16 * p);
  camara.position.addVectors(vista.mira, r); camara.position.y -= sube;
  camara.lookAt(vista.mira.x, vista.mira.y - sube, vista.mira.z);
  const lejos = Math.max(0, r.length() - 24); escena.fog.near = 34 + lejos; escena.fog.far = 78 + lejos;
  camara.setViewOffset(W, H, vista.ox * W, vista.oy * H, W, H);

  // Encendido: la fibra llega y prende cada ambiente
  fibraM.uniforms.k.value = lim(t / 1.3); fibraM.uniforms.t.value = t * 0.42;
  areas.forEach((a, i) => {
    const n = t - 0.5 - orden.indexOf(i) * PASO;
    const intro = n < 0 ? 0 : MOV && n < 0.24 ? (Math.floor(n * 25) % 2 ? 0.75 : 0.15) : lim(n * 4);
    a.nivel += ((p > 0.5 && q < 0.5 && i !== activa ? 0.22 : 1) - a.nivel) * (1 - Math.exp(-dt * 6));
    const v = intro * a.nivel * (i === activa ? 1 + Math.exp(-Math.max(0, t - foco.desde) * 3) * 0.3 : 1);
    a.s.intensity = a.fuerza * v;
    a.encendidos.forEach((m, j) => m.color.copy(a.encendidos.colores[j]).multiplyScalar(0.04 + v * 0.96));
  });
  const s = lim((t - (TORRE ? 2.1 : 1.5)) * 2);
  letreroM.color.setScalar((0.12 + s * 0.98) * (1 - 0.92 * p * (1 - q)));
  barrio.visible = !estrecho && !ciudad.visible;
  horizonte.visible = q < 0.5; if (horizonte.visible) horizonte.children.forEach((m) => { m.material.opacity = 1 - q * 2; });
  // azotea viva: señal, parabólica y dron
  const arriba = p < 0.9; dron.visible = arriba; 
  ondas.forEach((o, i) => { const f = MOV ? (t * 0.36 + i / 3) % 1 : (i + 1) / 4; o.visible = arriba && s > 0; o.scale.setScalar(0.2 + f * 2.1); o.material.opacity = (1 - f) * 0.55 * s * (1 - p); });
  parabolica.rotation.y = MOV ? Math.sin(t * 0.35) * 0.7 : 0.4;
  if (arriba) {
    const f = MOV ? t : 2, llega = MOV ? 1 - Math.pow(1 - lim((t - 1.6) / 2.2), 3) : 1;
    dron.position.set(X2 + (TORRE ? 1.15 : 0.8) + Math.sin(f * 0.5) * 0.22 + (1 - llega) * 5, yTecho + (TORRE ? 1.15 : 1.9) + Math.sin(f * 0.38) * 0.5 + Math.sin(f * 2.1) * 0.04 + (1 - llega) * 2, TORRE ? 0.6 : 1);
    dron.rotation.set(0.06, -0.5 + Math.sin(f * 0.3) * 0.35, -Math.cos(f * 0.5) * 0.09 + (1 - llega) * 0.25);
    if (MOV) helices.forEach((h, i) => { h.rotation.y += dt * (i % 2 ? 31 : -31); });
  }
  baliza.color.setHex(0xff5a48).multiplyScalar(0.5 + Math.max(0, Math.sin(t * 2)) * 2);
  const fuera = p > 0.3 && q < 0.6 ? -12 : xVan;
  if (MOV) camioneta.position.x += (fuera - camioneta.position.x) * (1 - Math.exp(-dt * 2.2)); else camioneta.position.x = fuera;
  camioneta.visible = camioneta.position.x > -11;
  if (MOV) { areas[0].giran.forEach((f, i) => { f.rotation.z -= dt * (7 + i); }); areas[1].cono.rotation.z = Math.sin(t * 0.6) * 0.14; }
  if (t - ultimo > 0.16) {
    ultimo = t; const c = new THREE.Color();
    for (let i = 0; i < 26; i++) { const n = (Math.random() * leds.count) | 0; leds.setColorAt(n, c.setHex(n % 9 ? 0x74ff86 : 0xffb347).multiplyScalar(Math.random() < 0.35 ? 0.15 : 1.6)); }
    leds.instanceColor.needsUpdate = true;
  }
  const ra = (t - foco.desde) / 1.1; anillo.visible = ra < 1 && fk > 0.02;
  if (anillo.visible) { anillo.scale.setScalar(0.35 + (1 - Math.pow(1 - ra, 3)) * 1.15); anillo.material.opacity = (1 - ra) * 0.9; }
  // Etiquetas sobre los ambientes
  const v = V3();
  marcas.forEach((m, i) => {
    v.copy(areas[i].ancla).project(camara);
    m.style.transform = `translate(${((v.x + 1) / 2) * W}px,${((1 - v.y) / 2) * H + scrollY}px) translate(-50%,-50%)`;
    const yp = ((1 - v.y) / 2) * H, o = lim(1 - q * 4) * lim((t - (TORRE ? 2.6 : 1.4)) * 3) * lim((limite - yp) / 20);
    m.style.opacity = o; m.style.visibility = o < 0.05 ? "hidden" : "visible";
  });
  comp ? comp.render(dt) : render.render(escena, camara);
  if (primero) { primero = false; lienzo.classList.add("listo"); }
}
new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) reloj.getDelta(); }).observe(lienzo);

export { THREE, fusionar, modesta, liviano, nitidez, PISO, logo, nombre, M, luz, mat, malla, caja, cil, esf, textura, rr };
document.fonts.load("700 100px Saira").finally(() => {
  // Los textos de pantallas y letreros se redibujan si la fuente llegó después.
  const c = nombre.image.getContext("2d"); c.clearRect(0, 0, 1400, 300); c.fillStyle = "#fff"; c.fillText("SysConex", 700, 162); nombre.needsUpdate = true; pintarLetrero();
  medir();
  // Los focos proyectan sombra desde el primer cuadro aunque empiecen apagados.
  areas.forEach((a) => { a.s.intensity = a.fuerza; });
  render.shadowMap.needsUpdate = true;
  // Los materiales se preparan en segundo plano y la animación empieza cuando ya están listos.
  const empezar = () => { reloj.getDelta(); render.setAnimationLoop(cuadro); };
  render.compileAsync(escena, camara).then(empezar, empezar);
});

