/* Escenas 3D: "Cómo trabajamos" (una oficina que se prepara al desplazar), "Contacto" (chat y camioneta)
   y "Proyectos" (un estudio con las páginas en pantalla).
   Comparten un solo motor de dibujo y solo trabajan mientras están a la vista. */
import { THREE, M, luz, mat, malla, caja, cil, esf, textura, rr, fusionar, modesta, liviano, nitidez, PISO, logo, nombre } from "./edificio.js?v=15";

const MOV = document.documentElement.classList.contains("mov"), F = "'Hanken Grotesk', sans-serif", V = "#9be28c", TINTA = "#0c1f19";
const lim = (x, a = 0, b = 1) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const suave = (x) => x * x * (3 - 2 * x), frena = (x) => 1 - Math.pow(1 - x, 3);
const salta = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2)); // entra con un pequeño rebote
const icono = new Image(); icono.src = "assets/sysconex-icon.png";
const grupo = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };
const escala = (g, k) => { g.visible = k > 0.001; if (g.visible) g.scale.setScalar(k); };
const cartel = (p, w, h, map, x = 0, y = 0, z = 0) => { const o = malla(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false, transparent: true }), p, x, y, z); o.castShadow = o.receiveShadow = false; return o; };
function partir(c, txt, max) { const l = []; let a = ""; for (const p of txt.split(" ")) { if (c.measureText(a + p).width > max && a) { l.push(a.trim()); a = ""; } a += p + " "; } l.push(a.trim()); return l; }

/* ---------- Piezas repetidas para los fondos (un solo dibujo por tipo) ---------- */
const azar = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const O = new THREE.Object3D(), COL = new THREE.Color();
// lista: [x, y, z, ancho, alto, fondo, color, giro]; y es el centro de la pieza
function muchos(p, geo, lista, basico = false) {
  const m = new THREE.InstancedMesh(geo, basico ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial({ flatShading: true }), lista.length);
  lista.forEach(([x, y, z, w, h, d, c, g = 0], i) => { O.position.set(x, y, z); O.rotation.set(0, g, 0); O.scale.set(w, h, d); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, COL.set(c)); });
  m.frustumCulled = false; p.add(m); return m;
}
const CUBO = new THREE.BoxGeometry(1, 1, 1), HOJA = new THREE.IcosahedronGeometry(0.5, 1), PLANO = new THREE.PlaneGeometry(1, 1), TRONCO = new THREE.CylinderGeometry(0.5, 0.6, 1, 7);

// Barrio en maqueta alrededor de la oficina: manzanas, calles, árboles, faroles y autos
function maqueta(g) {
  const r = azar(29), PX = 13.4, PZ = 11, y0 = -0.36, casas = [], vent = [], hojas = [], troncos = [], placas = [], rayas = [], postes = [], focos = [];
  const arbol = (x, z, k) => { troncos.push([x, y0 + 0.35 * k, z, 0.14 * k, 0.7 * k, 0.14 * k, 0x6b4a30]); hojas.push([x, y0 + 1.05 * k, z, 1.05 * k, 1.15 * k, 1.05 * k, r() < 0.5 ? 0x2f7550 : 0x3a8a5a, r() * 6], [x + 0.06, y0 + 1.7 * k, z, 0.7 * k, 0.8 * k, 0.7 * k, 0x449a64, r() * 6]); };
  for (let i = -5; i <= 4; i++) for (let j = -6; j <= 2; j++) {
    const cx = i * PX, cz = j * PZ;
    if (i || j) {
      placas.push([cx, y0 - 0.06, cz, 10.2, 0.24, 7.9, 0x24503e]);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const x = cx + a * 2.5, z = cz + b * 1.95, t = r();
        if (t < 0.24) { for (let k = 0; k < 4; k++) arbol(x + (r() - 0.5) * 3.4, z + (r() - 0.5) * 2.4, 0.8 + r() * 0.5); continue; }
        const w = 3 + r() * 1.3, d = 2.3 + r() * 0.9, h = j > 0 ? 0.7 + r() * 0.8 : 1.1 + r() * (j < -1 ? 4.6 : 2.6), l = 0.085 + r() * 0.04;
        COL.setHSL(0.43, 0.42, l); casas.push([x, y0 + h / 2, z, w, h, d, COL.getHex()]);
        COL.setHSL(0.42, 0.36, l + 0.035); const te = COL.getHex(); casas.push([x, y0 + h + 0.04, z, w + 0.12, 0.09, d + 0.12, te]); if (r() < 0.6) casas.push([x + (r() - 0.5) * 1.4, y0 + h + 0.22, z - 0.3, 0.8, 0.34, 0.6, te]);
        const luzV = () => (r() < 0.42 ? 0xffd28a : r() < 0.4 ? 0x4c8a72 : 0x14372b);
        for (let y = 0.5; y < h - 0.25; y += 0.72) {
          for (let q = -w / 2 + 0.4; q < w / 2 - 0.2; q += 0.62) vent.push([x + q, y0 + y, z + d / 2 + 0.012, 0.32, 0.4, 1, luzV()]);
          for (const s of [-1, 1]) for (let q = -d / 2 + 0.4; q < d / 2 - 0.2; q += 0.62) vent.push([x + s * (w / 2 + 0.012), y0 + y, z + q, 0.32, 0.4, 1, luzV(), s * Math.PI / 2]);
        }
      }
    }
    for (let k = -3; k <= 3; k++) { rayas.push([cx + k * 1.9, y0 - 0.17, cz + PZ / 2, 0.8, 0.02, 0.07, 0x7fb298]); if (Math.abs(k) < 3) rayas.push([cx + PX / 2, y0 - 0.17, cz + k * 1.7, 0.07, 0.02, 0.8, 0x7fb298]); }
    for (const a of [-1, 1]) { const x = cx + a * 3.6, z = cz + 3.75; if (i || j) { postes.push([x, y0 + 0.65, z, 0.06, 1.3, 0.06, 0x12261f]); focos.push([x, y0 + 1.36, z, 0.2, 0.2, 0.2, 0xffe3ad]); } }
  }
  // calzada, y árboles junto a la vereda de la oficina
  muchos(g, CUBO, [[-4, y0 - 0.28, -14, 170, 0.2, 130, 0x1b4031]]);
  muchos(g, CUBO, placas); muchos(g, CUBO, casas); muchos(g, PLANO, vent, true); muchos(g, HOJA, hojas); muchos(g, TRONCO, troncos); muchos(g, CUBO, rayas, true); muchos(g, CUBO, postes); muchos(g, HOJA, focos, true);
  // autos: [eje, calle, sentido, velocidad, inicio, color]
  const autos = [["x", 5.5 - 0.62, -1, 2.6, 4, 0xf2f5ef], ["x", 5.5 + 0.62, 1, 2.2, -9, 0x9be28c], ["x", -5.5 + 0.62, 1, 3, -16, 0xff9a70], ["x", -16.5 - 0.62, -1, 2.4, 10, 0xf2f5ef], ["z", 6.7 + 0.62, -1, 2.4, 6, 0xffd27a], ["z", -6.7 - 0.62, 1, 2.1, -20, 0xf2f5ef], ["z", 6.7 - 0.62, 1, 2.6, -28, 0x9be28c]];
  const nada = (c) => autos.map((a) => [0, 0, 0, 1, 1, 1, c ?? a[5]]), chasis = muchos(g, CUBO, nada()), cab = muchos(g, CUBO, nada(0x17322a)), faro = muchos(g, CUBO, nada(0xfff0c2), true);
  return (t) => autos.forEach(([eje, c, s, v, ini], i) => {
    const u = ((((ini + s * v * t + 32) % 64) + 64) % 64) - 32, x = eje === "x" ? u : c, z = eje === "x" ? c : u - 8, giro = eje === "x" ? (s > 0 ? 0 : Math.PI) : s > 0 ? -Math.PI / 2 : Math.PI / 2, fx = eje === "x" ? s : 0, fz = eje === "x" ? 0 : s;
    const pon = (m, a, y, w, h, d) => { O.position.set(x + fx * a, y, z + fz * a); O.rotation.set(0, giro, 0); O.scale.set(w, h, d); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
    pon(chasis, 0, y0 + 0.12, 1.3, 0.3, 0.62); pon(cab, -0.08, y0 + 0.36, 0.7, 0.24, 0.54); pon(faro, 0.65, y0 + 0.13, 0.05, 0.09, 0.5);
  });
}

// Barrio de día para "Conversemos": cielo, cerros, ciudad lejana, casas, veredas y nubes
function deDia(g) {
  const r = azar(17), lamina = (map, w, h, x, y, z, o) => { const m = cartel(g, w, h, map, x, y, z); m.renderOrder = o; m.material.depthWrite = false; return m; };
  lamina(textura(1024, 512, (c, w, h) => { const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#8fdc93"); d.addColorStop(0.5, "#b4edaa"); d.addColorStop(0.75, "#d3f7c4"); d.addColorStop(1, "#c4f1b4"); c.fillStyle = d; c.fillRect(0, 0, w, h); }), 190, 60, 0, 8, -62, -10);
  const sol = lamina(textura(256, 256, (c) => { const d = c.createRadialGradient(128, 128, 20, 128, 128, 128); d.addColorStop(0, "rgba(255,252,226,1)"); d.addColorStop(0.36, "rgba(255,250,214,.95)"); d.addColorStop(0.38, "rgba(250,255,220,.42)"); d.addColorStop(1, "rgba(240,255,215,0)"); c.fillStyle = d; c.fillRect(0, 0, 256, 256); }), 12, 12, 17, 8.6, -60, -9);
  const cerros = (color, base, amp, f) => textura(2048, 512, (c, w, h) => { c.clearRect(0, 0, w, h); const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, color); d.addColorStop(1, "#b9ecaa"); c.fillStyle = d; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, h * (1 - base) - (Math.sin(x * f) + Math.sin(x * f * 2.3 + 1.7) * 0.5 + Math.sin(x * f * 5.1) * 0.12) * amp); c.lineTo(w, h); c.fill(); });
  lamina(cerros("#93d68d", 0.62, 62, 0.0062), 110, 13, 0, 5.2, -54, -8); lamina(cerros("#83cb80", 0.42, 48, 0.0088), 110, 13, 6, 3.6, -48, -7);
  lamina(textura(2048, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let x = 0; x < w - 30;) { const b = 46 + r() * 70, a = h * (0.2 + r() * r() * 0.62); c.fillStyle = ["#7fc981", "#8bd189", "#76c17b"][(r() * 3) | 0]; c.fillRect(x, h - a, b, a); if (r() < 0.35) c.fillRect(x + b * 0.3, h - a - 14, b * 0.35, 14); c.fillStyle = "rgba(222,250,208,.75)"; for (let y = h - a + 14; y < h - 14; y += 19) for (let q = x + 9; q < x + b - 12; q += 15) if (r() < 0.6) c.fillRect(q, y, 7, 10); x += b + r() * 16; }
  }), 74, 7.6, 0, 3.6, -40, -6);
  const nubes = [[-19, 9.6, 6], [-3, 8.6, 4.2], [9, 10, 6.5], [24, 8.8, 5]].map(([x, y, w]) => lamina(textura(256, 96, (c) => { c.fillStyle = "rgba(255,255,255,.88)"; for (const [a, b, q] of [[60, 62, 26], [100, 44, 36], [146, 50, 32], [190, 64, 24]]) { c.beginPath(); c.arc(a, b, q, 0, 7); c.fill(); } c.beginPath(); c.roundRect(34, 58, 180, 32, 16); c.fill(); }), w, w * 0.375, x, y, -36, -5));
  // suelo: jardín, vereda, sardinel y vereda de este lado
  const piso = [], casas = [], techos = [], luces = [], hojas = [], troncos = [];
  piso.push([0, -0.32, -14, 150, 0.6, 60, 0x8ed582], [0, -0.32, 22, 150, 0.6, 36, 0x7fc975], [0, 0.0, 0.05, 150, 0.06, 0.95, 0xdcefd2], [0, 0.0, 4, 150, 0.06, 1.05, 0xdcefd2]);
  for (let i = -26; i < 27; i++) piso.push([i * 1.6, 0.034, 0.05, 0.03, 0.01, 0.95, 0xb5d6ab], [i * 1.6, 0.034, 4, 0.03, 0.01, 1.05, 0xb5d6ab]);
  // casas y tiendas detrás de los árboles
  const cuerpo = [0xf6f3e6, 0xe9f4e2, 0xfbe9d3, 0xdff0e6], tapa = [0x3f8a5c, 0xd97b52, 0x2f6d51, 0x4a9a68];
  [[-1.2, 3.4], [2.4, 2.7], [6, 3.8], [9.9, 2.8], [13.8, 3.5], [17.8, 2.9]].forEach(([x, h], i) => {
    const w = 3.5, z = -7.2 - (i % 2) * 0.7, c = cuerpo[i % 4], t = tapa[i % 4], f = z + 1.4; casas.push([x, h / 2, z, w, h, 2.8, c], [x, h + 0.08, z, w + 0.3, 0.18, 3.1, t], [x + 0.8, h + 0.4, z - 0.4, 0.8, 0.5, 0.7, c]);
    for (let y = 1.95; y < h - 0.5; y += 1) for (const q of [-1.1, 0, 1.1]) { casas.push([x + q, y + 0.3, f, 0.72, 0.68, 0.06, 0xffffff]); luces.push([x + q, y + 0.3, f + 0.04, 0.56, 0.52, 0.02, 0x4f9a86]); }
    casas.push([x - 1.05, 0.62, f, 0.8, 1.25, 0.08, t]); luces.push([x + 0.5, 0.75, f + 0.03, 1.7, 0.85, 0.04, 0x5fa893]);
    for (let k = 0; k < 6; k++) techos.push([x - 0.45 + k * 0.38, 1.42, f + 0.3, 0.38, 0.1, 0.7, k % 2 ? 0xffffff : t]);
  });
  const arbol = (x, z, k) => { troncos.push([x, 0.4 * k, z, 0.16 * k, 0.8 * k, 0.16 * k, 0x8a5c38]); hojas.push([x, 1.2 * k, z, 1.3 * k, 1.3 * k, 1.3 * k, r() < 0.5 ? 0x4fae62 : 0x44a05a, r() * 6], [x + 0.05, 1.95 * k, z, 0.9 * k, 0.95 * k, 0.9 * k, 0x5dba6c, r() * 6]); };
  for (const [x, z, k] of [[7.6, -2.2, 1.7], [9.9, -2.6, 1.3], [12.3, -2, 1.6], [15, -2.4, 1.4]]) arbol(x, z, k);
  // arboleda lejana, al pie de la ciudad
  for (let x = -36; x < 36; x += 1.5) { const k = 1 + r() * 0.7; hojas.push([x + r(), 0.5 * k, -31 - r() * 4, 1.9 * k, 1.5 * k, 1.5 * k, r() < 0.5 ? 0x79c27c : 0x86cc86, r() * 6]); }
  // setos y flores bajos: acompañan la vereda sin tapar el texto
  for (let x = -26; x < 24; x += 0.62) if (Math.abs(x + 2.4) > 1.9) hojas.push([x, 0.16, -0.72 + Math.sin(x) * 0.05, 0.74, 0.5 + r() * 0.16, 0.6, r() < 0.5 ? 0x4aa85e : 0x58b568, r() * 6]);
  for (let i = 0; i < 90; i++) { const x = -26 + r() * 50; hojas.push([x, 0.05, -1.35 - r() * 2.6, 0.12, 0.14, 0.12, [0xffffff, 0xffe07a, 0xff9d7a][(r() * 3) | 0]]); }
  muchos(g, CUBO, piso); muchos(g, CUBO, casas); muchos(g, CUBO, techos); muchos(g, CUBO, luces, true); muchos(g, HOJA, hojas); muchos(g, TRONCO, troncos);
  const x0 = nubes.map((n) => n.position.x);
  return (t) => { nubes.forEach((n, i) => { n.position.x = ((x0[i] + t * (0.12 + i * 0.03) + 40) % 80) - 40; }); sol.scale.setScalar(1 + Math.sin(t * 0.6) * 0.03); };
}

/* ---------- Cómo trabajamos ---------- */
function proceso(g) {
  const fijo = grupo(g), h = 1.15, m = M(0xeef3ea, 0.8), muro = (w, d, x, z) => caja(fijo, m, w, h, d, x, 0, z, 0.02);
  caja(fijo, M(0x244237, 0.7), 9.4, 0.36, 7, 0, -0.36, 0, 0.14); caja(fijo, mat.piso, 4.9, 0.03, 6, -1.85, 0, 0, 0); caja(fijo, M(0x35584b, 0.8), 3.6, 0.03, 2.9, 2.5, 0, -1.55, 0); caja(fijo, mat.pisoGris, 3.6, 0.03, 2.95, 2.5, 0, 1.5, 0);
  muro(8.8, 0.18, 0, -3.1); muro(0.18, 6.2, -4.35, 0); muro(0.18, 6.2, 4.35, 0); muro(4.2, 0.18, -2.3, 3.1); muro(2.6, 0.18, 3.1, 3.1); muro(0.18, 3.6, 0.65, -1.3); muro(2.4, 0.18, 3.1, 0);
  const pantalla = luz(0x9ff0a4, 1), off = new THREE.Color(0x26332f), on = new THREE.Color(0xa8f5b0), planta = (x, z, k = 1) => { cil(fijo, mat.terracota, 0.2 * k, 0.15 * k, 0.34 * k, x, 0, z, 14); for (let i = 0; i < 6; i++) { const o = malla(new THREE.SphereGeometry(0.17 * k, 10, 8), i % 2 ? mat.hoja : mat.hoja2, fijo, x + Math.cos(i * 1.05) * 0.13 * k, (0.5 + (i % 3) * 0.13) * k, z + Math.sin(i * 1.05) * 0.13 * k); o.scale.y = 1.5; } };
  const mesa = (x, z) => { caja(fijo, mat.madera, 1.35, 0.08, 0.7, x, 0.5, z, 0.02); for (const a of [-0.6, 0.6]) caja(fijo, mat.negro, 0.06, 0.5, 0.6, x + a, 0, z, 0); caja(fijo, mat.negro, 0.7, 0.44, 0.05, x, 0.64, z - 0.12, 0.02); caja(fijo, pantalla, 0.63, 0.37, 0.01, x, 0.675, z - 0.09, 0); caja(fijo, mat.tela, 0.42, 0.4, 0.4, x, 0, z + 0.72, 0.06); caja(fijo, mat.tela, 0.42, 0.45, 0.08, x, 0.35, z + 0.92, 0.03); caja(fijo, mat.blanco, 0.42, 0.02, 0.15, x, 0.58, z + 0.18, 0); };
  mesa(-2.9, -1.6); mesa(-1, -1.6); mesa(-2.9, 0.7); mesa(-1, 0.7); mesa(2.7, 1.45);
  planta(-3.9, -2.65); planta(-3.9, 2.6, 1.15); planta(0.2, -2.7); planta(3.9, 0.5);
  fusionar(fijo, new Set(), g);

  // 1. Lo que cuenta el cliente
  const dichos = [["Necesito cámaras", -2.7, 2.6, 1.5], ["El Wi-Fi no llega", 2.3, 2.9, 0.4], ["Las PC están lentas", -1.5, 3.9, -1.7]].map(([t, x, y, z], i) => {
    const an = 90 + t.length * 27, q = grupo(g, x, y, z), w = an / 140;
    cartel(q, w, 1.12, textura(an, 157, (c) => { c.fillStyle = i === 1 ? V : "#fff"; c.beginPath(); c.roundRect(3, 3, an - 6, 112, 44); c.fill(); c.beginPath(); c.moveTo(an * 0.3, 110); c.lineTo(an * 0.3 + 8, 154); c.lineTo(an * 0.3 + 52, 110); c.fill(); c.fillStyle = TINTA; c.font = `650 50px ${F}`; c.textAlign = "center"; c.fillText(t, an / 2, 76); }), 0, 0.5, 0).material.depthTest = false;
    q.children[0].renderOrder = 8 + i; return q;
  });
  // 2. Se mide el lugar y se marca dónde va cada equipo
  const barre = malla(new THREE.PlaneGeometry(6.4, 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, map: textura(8, 128, (c, w, a) => { const d = c.createLinearGradient(0, 0, 0, a); d.addColorStop(0, "rgba(155,226,140,0)"); d.addColorStop(1, "rgba(180,255,165,.85)"); c.fillStyle = d; c.fillRect(0, 0, w, a); }) }), g, 0, 1, 0); barre.rotation.y = Math.PI / 2;
  const red = new THREE.MeshBasicMaterial({ color: 0xbdf7b0, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }), lineas = grupo(g);
  for (let i = -4; i <= 4; i++) malla(new THREE.PlaneGeometry(0.03, 6), red, lineas, i, 0.05, 0).rotation.x = -Math.PI / 2;
  for (let i = -3; i <= 3; i++) malla(new THREE.PlaneGeometry(8.5, 0.03), red, lineas, 0, 0.05, i * 0.95).rotation.x = -Math.PI / 2;
  const cota = grupo(g), lz = luz(0x9be28c, 1.05); caja(cota, lz, 8.8, 0.05, 0.05, 0, 0, 3.95, 0); caja(cota, lz, 0.05, 0.05, 6.2, -5.05, 0, 0, 0); for (const x of [-4.4, 4.4]) caja(cota, lz, 0.05, 0.05, 0.4, x, 0, 3.95, 0); for (const z of [-3.1, 3.1]) caja(cota, lz, 0.4, 0.05, 0.05, -5.05, 0, z, 0);
  const sitios = [[-4.1, -2.85], [0.65, 0.3], [2, -2.4], [4.1, 2.85], [2.7, 1.45]];
  const rojo = M(0xff8a5c, 0.45), pines = sitios.map(([x, z]) => { const q = grupo(g, x, 1.2, z); esf(q, rojo, 0.3, 0, 0.75, 0); const c = cil(q, rojo, 0.26, 0.01, 0.6, 0, 0, 0, 20); c.castShadow = true; esf(q, mat.blanco, 0.12, 0, 0.78, 0.23); return q; });
  // 3. La propuesta: los equipos ocupan su sitio y se detalla la cotización
  const cam = (x, z, ry) => { const q = grupo(g, x, 1.5, z), b = grupo(q); b.rotation.set(0.42, ry, 0, "YXZ"); caja(b, mat.blanco, 0.42, 0.38, 0.95, 0, -0.2, 0, 0.09); caja(b, mat.blanco, 0.52, 0.05, 1.08, 0, 0.2, 0.08, 0.02); const l = cil(b, mat.negro, 0.15, 0.15, 0.06, 0, 0, 0); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.49); return q; };
  const ap = grupo(g, 0.65, 1.2, 0.3); cil(ap, mat.blanco, 0.36, 0.36, 0.13, 0, 0, 0);
  const ondas = [0, 1, 2].map((i) => { const q = grupo(ap, 0, 0.32, 0), a = malla(new THREE.TorusGeometry(0.42 + i * 0.32, 0.055, 8, 26, 1.6), new THREE.MeshBasicMaterial({ color: 0x9be28c, transparent: true, toneMapped: false }), q); a.rotation.z = 0.77; return q; });
  const rack = grupo(g, 2, 0.03, -2.45); for (let i = 0; i < 2; i++) { caja(rack, mat.negro, 0.78, 1.6, 0.8, -0.42 + i * 0.85, 0, 0, 0.03); for (let j = 0; j < 6; j++) caja(rack, luz(j % 3 ? 0x6be06f : 0x59a9ff, 1), 0.54, 0.05, 0.02, -0.42 + i * 0.85, 0.25 + j * 0.21, 0.41, 0); }
  const equipos = [cam(-4.1, -2.85, 0.8), ap, rack, cam(4.1, 2.85, -2.3)];
  const conos = [[-4.15, -2.9, -0.8, 1], [4.15, 2.9, 2.45, 0.95]].map(([x, z, r, a]) => { const q = malla(new THREE.CircleGeometry(3.2, 40, -a / 2, a), new THREE.MeshBasicMaterial({ color: 0x9be28c, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }), g, x, 0.07, z); q.rotation.set(-Math.PI / 2, 0, r); return q; });
  const fibra = luz(0x9be28c, 1.05), tubos = [[2, -3.1, -4.35, -3.1], [2, -3.1, 4.35, -3.1], [4.35, -3.1, 4.35, 3.1], [0.65, -3.1, 0.65, 0.3]].map(([a, b, c, d]) => { const q = grupo(g, a, h + 0.04, b), l = Math.hypot(c - a, d - b), o = cil(q, fibra, 0.055, 0.055, l, 0, 0, 0, 8); o.position.set(0, 0, l / 2); o.rotation.x = Math.PI / 2; q.rotation.y = Math.atan2(c - a, d - b); return q; });
  let marcadas = -1;
  const pintaHoja = (n) => (c, w, a) => {
    c.clearRect(0, 0, w, a); c.fillStyle = "#fffefb"; c.beginPath(); c.roundRect(0, 0, w, a, 34); c.fill(); c.drawImage(icono, 50, 46, 84, 84); c.fillStyle = TINTA; c.font = "700 60px Saira, sans-serif"; c.fillText("Cotización", 160, 110); rr(c, 50, 160, w - 100, 5, 0, TINTA);
    ["Cámaras", "Red Wi-Fi", "Cableado", "Soporte"].forEach((t, i) => { const y = 216 + i * 96, si = i < n; rr(c, 50, y - 12, 50, 50, 13, si ? V : "#dfe7dc"); if (si) { c.strokeStyle = TINTA; c.lineWidth = 8; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(`M62 ${y + 13}l10 11 16-21`)); } c.fillStyle = si ? TINTA : "#8b9c91"; c.font = `600 42px ${F}`; c.fillText(t, 126, y + 28); rr(c, 430, y + 4, [170, 130, 150, 110][i], 16, 8, si ? "#9fb5a0" : "#e6ece3"); });
    rr(c, 50, 616, w - 100, 100, 20, "#e2efdc"); c.fillStyle = TINTA; c.font = "700 48px Saira, sans-serif"; c.fillText("Total", 82, 683); rr(c, 400, 650, 180, 32, 12, n > 3 ? "#3f6f47" : "#c9d8c5");
  };
  const papel = textura(650, 760, pintaHoja(0)), hoja = grupo(g, -2.3, 1.4, -3.6); cartel(hoja, 3.7, 4.33, papel, 0, 2.3, 0.02); caja(hoja, mat.madera, 3.9, 4.55, 0.12, 0, 0.02, -0.07, 0.08); caja(hoja, mat.metal, 1.2, 0.3, 0.16, 0, 4.36, 0.02, 0.05);

  const lis = [...document.querySelectorAll(".paso")], sec = document.getElementById("proceso"), barra = document.getElementById("avancePasos");
  let q = null; const barrio = maqueta(g);
  return {
    niebla: 0x17382c,
    mira: [-0.1, 1.95, 0], alto: 10.3, ancho: 11.1,
    mover(t, dt, k) {
      barrio(MOV ? t : 3);
      const p = MOV ? (scrollY - sec.offsetTop) / Math.max(1, sec.offsetHeight - innerHeight) : 1;
      q = q === null || !MOV ? p : q + (p - q) * (1 - Math.exp(-dt * 7));
      const paso = p < 0.33 ? 0 : p < 0.68 ? 1 : 2; lis.forEach((l, i) => l.classList.toggle("activa", i === paso)); if (barra) barra.style.scale = `${lim(p)} 1`;
      dichos.forEach((d, i) => { escala(d, salta(lim(q, -0.16 + i * 0.08, -0.04 + i * 0.08)) * (1 - suave(lim(q, 0.27 + i * 0.02, 0.34 + i * 0.02)))); d.quaternion.copy(k.quaternion); d.position.y += (([2.6, 2.9, 3.9][i] + Math.sin(t * 1.4 + i * 2) * 0.09) - d.position.y) * 0.5; });
      const b = lim(q, 0.33, 0.56); barre.visible = b > 0 && b < 1; barre.position.x = -4.4 + b * 8.8; barre.material.opacity = Math.sin(b * Math.PI) ** 0.5;
      red.opacity = 0.5 * lim(q, 0.34, 0.42) * (1 - lim(q, 0.7, 0.8)); lineas.visible = red.opacity > 0.01; escala(cota, frena(lim(q, 0.34, 0.46)) * (1 - suave(lim(q, 0.68, 0.76)))); 
      pines.forEach((o, i) => { const e = lim(q, 0.4 + i * 0.03, 0.5 + i * 0.03), s = 1 - suave(lim(q, 0.68 + i * 0.015, 0.73 + i * 0.015)); escala(o, Math.min(1, e * 3) * s); o.position.y = 1.2 + (1 - frena(e)) * 3 + Math.sin(t * 2.4 + i) * 0.05; });
      equipos.forEach((o, i) => escala(o, salta(lim(q, 0.71 + i * 0.03, 0.8 + i * 0.03))));
      tubos.forEach((o, i) => { const e = suave(lim(q, 0.76 + (i > 1 ? 0.05 : 0), 0.84 + (i > 1 ? 0.05 : 0))); o.visible = e > 0.002; o.scale.z = Math.max(0.002, e); });
      conos.forEach((o, i) => { o.material.opacity = 0.4 * lim(q, 0.84, 0.92); o.visible = o.material.opacity > 0.01; o.rotation.z = [-0.8, 2.45][i] + (MOV ? Math.sin(t * 0.7 + i) * 0.16 : 0); });
      ondas.forEach((o, i) => { o.children[0].material.opacity = MOV ? 0.35 + 0.65 * Math.max(0, Math.sin(t * 3 - i * 0.9)) : 1; o.quaternion.copy(ap.quaternion).invert().multiply(k.quaternion); });
      pantalla.color.lerpColors(off, on, lim(q, 0.78, 0.86));
      const e = lim(q, 0.68, 0.8); escala(hoja, salta(e) * 0.86); hoja.position.y = 0.2 + frena(e) * 1.1;
      const n = Math.floor(lim(q, 0.78, 0.94) * 4.001); if (n !== marcadas) { marcadas = n; pintaHoja(n)(papel.image.getContext("2d"), 650, 760); papel.needsUpdate = true; }
      const a = -0.62 + lim(q, -0.1, 1) * 0.98 + (MOV ? Math.sin(t * 0.35) * 0.03 : 0); return [Math.sin(a), 0.82 - lim(q, 0.62, 0.85) * 0.2, Math.cos(a)];
    },
  };
}

/* ---------- Contacto ---------- */
function contacto(g) {
  // celular con la conversación
  const tel = grupo(g, -2.35, 0.02, -0.2); tel.rotation.set(-0.06, 0.24, 0); tel.scale.setScalar(1.16);
  caja(tel, M(0x101917, 0.3, 0.5), 2.3, 4.6, 0.26, 0, 0, 0, 0.12); caja(tel, mat.grafito, 0.05, 0.6, 0.1, 1.16, 2.9, 0, 0.02);
  const W = 480, H = 992, chat = [[1, "Hola, quiero una cotización"], [0, "Con gusto. ¿Qué necesitas?"], [1, "Una página web y soporte para 6 equipos"], [0, "Perfecto, coordinemos una visita"]];
  const pinta = (n, puntos, ent) => (c) => {
    c.clearRect(0, 0, W, H); c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 44); c.clip(); rr(c, 0, 0, W, H, 0, "#e7eee3"); rr(c, 0, 0, W, 142, 0, "#17342a");
    c.drawImage(icono, 26, 58, 62, 62); c.fillStyle = "#fff"; c.font = `700 33px ${F}`; c.fillText("SysConex", 104, 88); c.fillStyle = "#a9d8a0"; c.font = `400 23px ${F}`; c.fillText(puntos >= 0 ? "escribiendo…" : "en línea", 104, 117); c.fillStyle = "#050a08"; c.beginPath(); c.arc(W / 2, 28, 11, 0, 7); c.fill();
    let y = 176;
    chat.slice(0, n).forEach(([yo, txt], i) => {
      c.font = `500 30px ${F}`; const l = partir(c, txt, 310), an = Math.max(...l.map((x) => c.measureText(x).width)) + 48, al = l.length * 38 + 34, x = yo ? W - an - 22 : 22, k = i === n - 1 ? ent : 1;
      c.save(); c.globalAlpha = k; c.translate(yo ? W - 22 : 22, y + al); c.scale(0.7 + k * 0.3, 0.7 + k * 0.3); c.translate(yo ? 22 - W : -22, -y - al);
      rr(c, x, y, an, al, 24, yo ? "#bfe9b2" : "#fff"); c.fillStyle = TINTA; l.forEach((t, j) => c.fillText(t, x + 24, y + 45 + j * 38)); c.restore(); y += al + 20;
    });
    if (puntos >= 0) { rr(c, 22, y, 112, 62, 26, "#fff"); for (let i = 0; i < 3; i++) { c.fillStyle = "#6d8176"; c.beginPath(); c.arc(52 + i * 26, y + 31 - Math.max(0, Math.sin(puntos - i * 0.8)) * 8, 7, 0, 7); c.fill(); } }
    rr(c, 22, H - 96, W - 120, 70, 35, "#fff"); c.fillStyle = "#7b8c82"; c.font = `400 27px ${F}`; c.fillText("Mensaje", 54, H - 52); c.fillStyle = "#3f6f47"; c.beginPath(); c.arc(W - 56, H - 61, 35, 0, 7); c.fill(); c.strokeStyle = "#fff"; c.lineWidth = 5; c.lineJoin = "round"; c.stroke(new Path2D(`M${W - 69} ${H - 74}l28 13-28 13 6-13z`)); c.restore();
  };
  const pant = textura(W, H, pinta(0, -1, 1)); cartel(tel, 2.1, 4.34, pant, 0, 2.3, 0.137);
  // globo de WhatsApp
  const globo = grupo(g, -0.1, 4.75, 0.3), bola = malla(new THREE.CylinderGeometry(0.72, 0.72, 0.26, 40), M(0x1fae57, 0.4), globo); bola.rotation.x = Math.PI / 2;
  cartel(globo, 1.02, 1.02, textura(240, 240, (c) => { c.scale(10, 10); c.strokeStyle = "#fff"; c.lineWidth = 1.7; c.lineCap = c.lineJoin = "round"; document.querySelectorAll("#i-wa path").forEach((p) => c.stroke(new Path2D(p.getAttribute("d")))); }), 0, 0, 0.14);
  // calle
  const suelo = (w, d, x, y, z, color) => { const o = malla(new THREE.PlaneGeometry(w, d), M(color, 1), g, x, y, z); o.rotation.x = -Math.PI / 2; o.castShadow = false; };
  suelo(150, 3, 0, 0.004, 2, 0x5d7f6c); 
  for (let i = -18; i < 18; i++) suelo(0.9, 0.1, i * 2, 0.014, 2.05, 0xdff3d8);
  // árboles facetados
  const verdes = [0x2f7d4b, 0x3b9159].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, flatShading: true })), arboles = [[3.5, -1.5, 1.5], [1.35, -2, 1.1], [5.3, -2.1, 1.2]].map(([x, z, k], i) => { const a = grupo(g, x, 0, z); a.scale.setScalar(k); cil(a, mat.madera2, 0.08, 0.12, 0.9, 0, 0, 0, 7); [[0, 1.35, 0.78], [0.1, 2.15, 0.58], [-0.03, 2.8, 0.36]].forEach(([q, y, r], j) => { const o = malla(new THREE.IcosahedronGeometry(r, 1), verdes[(i + j) % 2], a, q, y, 0); o.rotation.y = j + i; }); return a; });
  // camioneta de visitas
  const van = grupo(g, 1.6, 0, 1.75), cuerpo = grupo(van), b = M(0xf4f7f1, 0.35, 0.05), vidrio = M(0x10211f, 0.15, 0.4); van.scale.setScalar(1.5);
  const perfil = new THREE.Shape(); [[-1.72, 0.26], [-1.74, 0.6], [-1.64, 0.7], [-1.24, 0.8], [-0.8, 1.38], [-0.66, 1.44], [1.5, 1.44], [1.62, 1.3], [1.64, 0.26]].forEach(([x, y], i) => (i ? perfil.lineTo(x, y) : perfil.moveTo(x, y)));
  const chapa = new THREE.ExtrudeGeometry(perfil, { depth: 1, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4 }); chapa.translate(0, 0, -0.5); malla(chapa, b, cuerpo);
  for (const z of [-1, 1]) { const f = new THREE.Shape(); [[-1.08, 0.84], [-0.7, 1.33], [-0.22, 1.33], [-0.22, 0.84]].forEach(([x, y], i) => (i ? f.lineTo(x, y) : f.moveTo(x, y))); const o = malla(new THREE.ShapeGeometry(f), vidrio, cuerpo, 0, 0, z * 0.567); if (z < 0) o.material.side = THREE.DoubleSide; caja(cuerpo, mat.verde, 3.3, 0.13, 0.02, -0.04, 0.42, z * 0.565, 0); caja(cuerpo, mat.grafito, 0.012, 0.86, 0.01, -0.16, 0.45, z * 0.565, 0); caja(cuerpo, mat.negro, 0.12, 0.16, 0.12, -1.02, 0.86, z * 0.63, 0.03); }
  const par = caja(cuerpo, vidrio, 0.62, 0.02, 0.92, 0, 0, 0, 0); par.position.set(-1.075, 1.12, 0); par.rotation.z = 0.92;
  caja(cuerpo, mat.grafito, 0.12, 0.16, 1.1, -1.77, 0.26, 0, 0.04); caja(cuerpo, mat.grafito, 0.12, 0.16, 1.1, 1.67, 0.26, 0, 0.04);
  for (const z of [-0.36, 0.36]) { caja(cuerpo, luz(0xfff3cf, 1.1), 0.05, 0.12, 0.2, -1.79, 0.52, z, 0.02); caja(cuerpo, luz(0xff5a48, 1), 0.04, 0.24, 0.1, 1.7, 0.75, z * 1.25, 0.01); caja(cuerpo, mat.metal, 1.9, 0.04, 0.04, 0.45, 1.56, z * 0.7, 0); }
  for (let i = 0; i < 7; i++) caja(cuerpo, mat.metal, 0.04, 0.03, 0.5, -0.4 + i * 0.28, 1.565, 0, 0);
  const l = malla(new THREE.PlaneGeometry(0.52, 0.52), new THREE.MeshStandardMaterial({ map: logo, roughness: 0.4 }), cuerpo, 1.24, 0.93, 0.568); l.castShadow = false; cartel(cuerpo, 1.05, 0.225, nombre, 0.38, 0.93, 0.569).material.color.set(0x2f5c39);
  const ruedas = []; for (const x of [-1.08, 1.02]) for (const z of [-0.5, 0.5]) { const r = grupo(van, x, 0.27, z); ruedas.push(r); for (const [m, a, d] of [[mat.negro, 0.27, 0.18], [mat.metal, 0.16, 0.2]]) { const o = cil(r, m, a, a, d, 0, 0, 0, 26); o.rotation.x = Math.PI / 2; o.position.y = 0; } for (let i = 0; i < 3; i++) { const o = caja(r, mat.grafito, 0.26, 0.045, 0.215, 0, 0, 0, 0); o.position.y = 0; o.rotation.z = (i * Math.PI) / 3; } }
  // señal de llegada
  const pin = grupo(van, 0.5, 1.95, 0), naranja = M(0xff7a4d, 0.4); esf(pin, naranja, 0.26, 0, 0.55, 0); cil(pin, naranja, 0.225, 0.01, 0.5, 0, 0, 0, 20); esf(pin, mat.blanco, 0.11, 0, 0.58, 0.19);

  let t0 = null, antes = "", vx = 0; const dia = deDia(g);
  return {
    mira: [0.45, 2.4, 0], alto: 6.9, ancho: 9.6,
    reinicia() { t0 = null; },
    mover(t, dt) {
      if (t0 === null) t0 = t;
      dia(MOV ? t : 0);
      const s = MOV ? t - t0 : 99, tiempos = [0.5, 2.5, 3.7, 5.9], n = tiempos.filter((x) => s >= x).length, esc = (s > 1.3 && s < 2.5) || (s > 4.7 && s < 5.9), ent = n ? salta(lim(s - tiempos[n - 1], 0, 0.35)) : 1;
      const clave = `${n}|${esc ? Math.floor(s * 14) : ""}|${ent.toFixed(2)}`; if (clave !== antes) { antes = clave; pinta(n, esc ? s * 7 : -1, ent)(pant.image.getContext("2d")); pant.needsUpdate = true; }
      const a = lim(s, 5.4, 8), x = 1.6 + (1 - frena(a)) * 12, v = (van.position.x - x) / Math.max(dt, 0.001); van.position.x = x; ruedas.forEach((r) => { r.rotation.z = (x - 1.6) / 0.405; });
      vx += (v - vx) * 0.2; cuerpo.rotation.z = MOV ? Math.max(-0.03, Math.min(0.03, Math.sin(lim(s, 7.1, 8.5) * Math.PI) * 0.035)) : 0; cuerpo.position.y = MOV ? Math.sin(t * 26) * 0.004 * (1 + Math.min(2, Math.abs(vx))) : 0; van.visible = s > 5.3;
      escala(pin, salta(lim(s, 8.1, 8.6))); pin.position.y = 1.95 + (MOV ? Math.abs(Math.sin(t * 2.2)) * 0.16 : 0); pin.rotation.y = MOV ? t * 1.1 : 0;
      escala(globo, salta(lim(s, 0.2, 0.75))); globo.position.y = 4.75 + (MOV ? Math.sin(t * 1.6) * 0.12 : 0); globo.rotation.y = MOV ? Math.sin(t * 0.9) * 0.35 : 0;
      tel.rotation.y = 0.24 + (MOV ? Math.sin(t * 0.8) * 0.045 : 0); arboles.forEach((o, i) => { o.rotation.z = MOV ? Math.sin(t * 1.1 + i * 1.7) * 0.022 : 0; });
      return [0.1 + (MOV ? Math.sin(t * 0.3) * 0.05 : 0), 0.145, 1];
    },
  };
}

/* ---------- Proyectos: un estudio de noche con las páginas en el monitor y en el celular ---------- */
function estudio(g) {
  const seccion = document.getElementById("proyectos"), botones = [...seccion.querySelectorAll(".proy")], az = azar(41);
  // pared, ventanal con la ciudad y piso de la mesa
  const pared = M(0x1c3d32, 0.95), marco = M(0x0f241d, 0.6);
  caja(g, pared, 60, 5, 0.3, 0, -3.6, -5.2, 0); caja(g, pared, 60, 5, 0.3, 0, 7.2, -5.2, 0); caja(g, pared, 22, 6, 0.3, -20.5, 1.3, -5.2, 0); caja(g, pared, 22, 6, 0.3, 20.5, 1.3, -5.2, 0);
  const noche = textura(2048, 640, (c, w, h) => {
    const d = c.createLinearGradient(0, 0, 0, h); d.addColorStop(0, "#071a1d"); d.addColorStop(0.65, "#12433f"); d.addColorStop(1, "#2a6a58"); c.fillStyle = d; c.fillRect(0, 0, w, h);
    c.fillStyle = "rgba(230,250,235,.8)"; for (let i = 0; i < 70; i++) c.fillRect(az() * w, az() * h * 0.5, 2, 2);
    c.fillStyle = "#f6f0d6"; c.beginPath(); c.arc(w * 0.77, 118, 40, 0, 7); c.fill();
    for (const [col, alto, on] of [["#14484a", 0.62, 0.16], ["#0d322f", 0.46, 0.3], ["#071f1c", 0.3, 0.42]]) for (let x = 0; x < w;) {
      const b = 50 + az() * 90, a = h * alto * (0.45 + az() * 0.75); c.fillStyle = col; c.fillRect(x, h - a, b, a); if (az() < 0.3) c.fillRect(x + b / 2, h - a - 34, 4, 34);
      for (let y = h - a + 14; y < h; y += 22) for (let q = x + 10; q < x + b - 12; q += 17) if (az() < on) { c.fillStyle = az() < 0.75 ? "#ffd592" : "#9fe3cf"; c.globalAlpha = 0.35 + az() * 0.65; c.fillRect(q, y, 8, 11); c.globalAlpha = 1; }
      x += b + az() * 14;
    }
  });
  const ciudad = cartel(g, 24, 7.5, noche, 0, 4.2, -7.4);
  for (const x of [-9.5, -4.75, 0, 4.75, 9.5]) caja(g, marco, 0.16, 6, 0.24, x, 1.3, -5.05, 0); caja(g, marco, 19.2, 0.16, 0.5, 0, 1.3, -4.95, 0); caja(g, marco, 19.2, 0.14, 0.3, 0, 7.1, -5, 0); caja(g, marco, 19.2, 0.1, 0.2, 0, 5.5, -5.05, 0);
  caja(g, mat.madera, 60, 0.28, 5.4, 0, -0.28, 0.1, 0.04); caja(g, mat.madera2, 60, 0.5, 0.2, 0, -0.8, 2.5, 0);
  caja(g, M(0x23483b, 1), 7.4, 0.03, 2.3, 0.1, 0, 1.15, 0.02);
  // resplandor de la pantalla sobre la mesa y la pared
  const halo = textura(256, 256, (c) => { const d = c.createRadialGradient(128, 128, 0, 128, 128, 128); d.addColorStop(0, "rgba(255,255,255,1)"); d.addColorStop(0.45, "rgba(255,255,255,.35)"); d.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = d; c.fillRect(0, 0, 256, 256); });
  const brillo = (w, h, x, y, z, o, plano) => { const m = cartel(g, w, h, halo, x, y, z); m.material.blending = THREE.AdditiveBlending; m.material.depthWrite = false; m.material.opacity = o; if (plano) m.rotation.x = -Math.PI / 2; return m.material; };
  const brillos = [brillo(9.5, 3.6, -0.3, 0.045, 1.5, 0.34, true), brillo(13, 8.5, -0.3, 2.9, -1.4, 0.3)];
  // monitor
  const mon = grupo(g, -0.45, 0, -0.35), PW = 5.3, PH = PW * 0.625; mon.rotation.y = 0.1;
  caja(mon, mat.metal, 1.7, 0.07, 1.05, 0, 0, -0.1, 0.03); caja(mon, mat.metal, 0.34, 1, 0.12, 0, 0.05, -0.3, 0.03);
  caja(mon, mat.negro, PW + 0.2, PH + 0.2, 0.16, 0, 0.72, 0, 0.07); caja(mon, mat.grafito, PW * 0.6, PH * 0.6, 0.16, 0, 1.3, -0.14, 0.06);
  const lienzo = (w, h, p, pw, ph, y, z) => { const x = textura(w, h, (c) => { c.fillStyle = "#0b1411"; c.fillRect(0, 0, w, h); }); cartel(p, pw, ph, x, 0, y, z); return { x, w, h, c: x.image.getContext("2d") }; };
  const pc = lienzo(1200, 750, mon, PW, PH, 0.82 + PH / 2, 0.085);
  // celular en su base
  const tel = grupo(g, 3.3, 0.1, 0.95); tel.rotation.set(-0.12, -0.24, 0); const TW = 1.13, TH = TW * 2.164;
  caja(tel, mat.negro, TW + 0.12, TH + 0.12, 0.11, 0, 0.06, 0, 0.055); const cel = lienzo(585, 1266, tel, TW, TH, 0.12 + TH / 2, 0.06);
  caja(g, mat.madera2, 1.05, 0.16, 0.75, 3.3, 0, 0.85, 0.05);
  // teclado, mouse, taza, libros, planta y lámpara
  const tec = grupo(g, -0.55, 0.03, 1.55); tec.rotation.y = 0.05; caja(tec, mat.blanco, 2.9, 0.09, 0.95, 0, 0, 0, 0.04); const teclas = []; for (let f = 0; f < 4; f++) for (let i = 0; i < 12; i++) teclas.push([-1.28 + i * 0.233, 0.115, -0.33 + f * 0.22, 0.19, 0.06, 0.17, f === 3 && i === 11 ? 0x9be28c : i % 11 ? 0xdfe7de : 0xa9bdb0]); muchos(tec, CUBO, teclas);
  const raton = malla(new THREE.SphereGeometry(0.2, 20, 14), mat.blanco, g, 1.45, 0.09, 1.6); raton.scale.set(0.85, 0.5, 1.35);
  const taza = grupo(g, -4.05, 0, 1.15); cil(taza, mat.verde, 0.27, 0.24, 0.52, 0, 0, 0); cil(taza, M(0x3a2214, 0.5), 0.23, 0.23, 0.02, 0, 0.505, 0); const asa = malla(new THREE.TorusGeometry(0.15, 0.04, 8, 18), mat.verde, taza, -0.29, 0.27, 0);
  asa.rotation.y = 0.3; const vapor = [0, 1, 2].map((i) => { const v = cartel(taza, 0.34, 0.5, halo, (i - 1) * 0.07, 0.8, 0); v.material.depthWrite = false; return v; });
  const libros = grupo(g, 5.35, 0, -0.7); [[1.5, 0.22, 0xc4703f], [1.35, 0.2, 0xe9f0e6], [1.42, 0.26, 0x3f7a58]].forEach(([w, h, c], i, l) => { const o = caja(libros, M(c, 0.8), w, h, 1, 0, l.slice(0, i).reduce((a, b) => a + b[1], 0), 0, 0.03); o.rotation.y = (i - 1) * 0.12; });
  const planta = grupo(libros, 0, 0.68, 0); cil(planta, mat.blanco, 0.36, 0.27, 0.5, 0, 0, 0); const hojas = []; for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.1 + (i % 4) * 0.13; hojas.push([Math.cos(a) * r, 0.62 + (13 - i) * 0.075, Math.sin(a) * r, 0.5, 0.56, 0.5, i % 2 ? 0x3f8d57 : 0x2f7549, a]); } muchos(planta, HOJA, hojas);
  const lam = grupo(g, -4.75, 0, -0.5), am = M(0xe0a63f, 0.5); cil(lam, am, 0.42, 0.46, 0.09, 0, 0, 0); const b1 = cil(lam, am, 0.045, 0.045, 2, 0, 0.05, 0, 10); b1.rotation.z = 0.2; b1.position.set(-0.2, 1.05, 0); const b2 = cil(lam, am, 0.045, 0.045, 1.6, 0, 0, 0, 10); b2.rotation.z = -1.05; b2.position.set(0.28, 2.42, 0);
  const pant = malla(new THREE.CylinderGeometry(0.14, 0.46, 0.5, 24, 1, true), am, lam, 1.05, 2.7, 0); pant.material.side = THREE.DoubleSide; pant.rotation.z = 0.3; esf(lam, luz(0xffe2a6, 1.5), 0.17, 1.02, 2.52, 0);
  const calida = cartel(g, 5.4, 3, halo, -3.6, 0.04, 0.4); calida.rotation.x = -Math.PI / 2; calida.material.color.set(0xffc777); calida.material.opacity = 0.42; calida.material.blending = THREE.AdditiveBlending; calida.material.depthWrite = false;

  // capturas: se cargan una vez; la nueva entra deslizándose sobre la anterior
  const fotos = botones.map((b) => ["", "-cel"].map((k) => { const i = new Image(); i.src = `assets/proyecto-${b.dataset.id}${k}.jpg`; return i; })), tono = new THREE.Color(botones[0].dataset.luz), meta = new THREE.Color();
  let act = -1, prev = -1, k = 1;
  const lista = (i) => i >= 0 && fotos[i].every((f) => f.complete && f.naturalWidth);
  const pinta = (p, j) => { const q = frena(k); if (prev >= 0 && q < 1) p.c.drawImage(fotos[prev][j], 0, -q * p.h * 0.25, p.w, p.h); p.c.drawImage(fotos[act][j], 0, (1 - q) * p.h, p.w, p.h); p.x.needsUpdate = true; };
  return {
    mira: [0.15, 2.05, 0], alto: 5.7, ancho: 9.4, luz: 1.5,
    mover(t, dt) {
      const n = Number(seccion.dataset.activo);
      if (n !== act && lista(n)) { prev = act; act = n; k = MOV && prev >= 0 ? 0 : 1; if (k) { pinta(pc, 0); pinta(cel, 1); } }
      if (k < 1) { k = Math.min(1, k + dt / 0.7); pinta(pc, 0); pinta(cel, 1); }
      tono.lerp(meta.set(botones[n].dataset.luz), MOV ? Math.min(1, dt * 4) : 1); brillos.forEach((b) => b.color.copy(tono));
      if (MOV) { vapor.forEach((v, i) => { const u = (t * 0.28 + i / 3) % 1; v.position.y = 0.7 + u * 0.9; v.position.x = Math.sin(t + i * 2) * 0.07; v.material.opacity = Math.sin(u * Math.PI) * 0.2; }); tel.rotation.y = -0.24 + Math.sin(t * 0.7) * 0.04; }
      const a = 0.13 + (MOV ? Math.sin(t * 0.24) * 0.07 : 0); ciudad.position.x = a * 5; return [a, 0.17, 1];
    },
  };
}

/* ---------- Motor compartido ---------- */
const ligera = modesta || liviano; let r, vistas = [], par = 0, lentos = [], tope = 1, corre = false, ultimo = 0, W2 = 0, H2 = 0; const reloj = new THREE.Clock();
function medir() {
  for (const v of vistas) {
    const a = v.c.getBoundingClientRect(), b = v.hueco.getBoundingClientRect();
    if (!a.width || !a.height) { v.w = 0; continue; }
    // En gráficas modestas se limita la cantidad de puntos por cuadro
    const e = liviano ? Math.max(0.9, Math.min(nitidez(), 1.25) * tope) : Math.min(modesta ? Math.min(1, Math.sqrt(1.05e6 / (a.width * a.height))) : 1.5, devicePixelRatio);
    v.w = Math.round(a.width * e); v.h = Math.round(a.height * e); v.c.width = v.w; v.c.height = v.h; v.k.aspect = v.w / v.h;
    // La escena llena la sección, pero lo principal queda centrado en el hueco que deja el texto
    v.fw = Math.min(1, b.width / a.width); v.fh = Math.min(1, b.height / a.height);
    v.k.setViewOffset(v.w, v.h, ((a.left + a.width / 2) - (b.left + b.width / 2)) * e, ((a.top + a.height / 2) - (b.top + b.height / 2)) * e, v.w, v.h);
  }
  W2 = Math.max(...vistas.map((v) => v.w)); H2 = Math.max(...vistas.map((v) => v.h)); if (W2 && H2) r.setSize(W2, H2, false);
  vistas.forEach((v) => { r.shadowMap.needsUpdate = true; dibuja(v, 0.016); });
}
const dir = new THREE.Vector3();
function dibuja(v, dt) {
  if (!v.w || !v.h) return;
  const a = v.o.mover(reloj.elapsedTime, dt, v.k), tg = Math.tan((v.k.fov * Math.PI) / 360) * 2;
  v.k.position.copy(v.mira).addScaledVector(dir.set(...a).normalize(), v.d = Math.max(v.o.alto / (tg * v.fh), v.o.ancho / (tg * v.k.aspect * v.fw))); v.k.lookAt(v.mira);
  if (v.s.fog) { v.s.fog.near = v.d + 5; v.s.fog.far = v.d + 46; }
  r.setViewport(0, H2 - v.h, v.w, v.h); r.setScissor(0, H2 - v.h, v.w, v.h); r.setScissorTest(true); r.clear(); r.render(v.s, v.k);
  v.x.clearRect(0, 0, v.w, v.h); v.x.drawImage(r.domElement, 0, 0, v.w, v.h, 0, 0, v.w, v.h); v.c.classList.add("listo");
}
function ciclo(ms) {
  if (!vistas.some((v) => v.ve)) { corre = false; return; }
  requestAnimationFrame(ciclo);
  if (ms - ultimo < (liviano ? 10 : modesta ? 30 : 15)) return; ultimo = ms;
  const real = reloj.getDelta(), dt = Math.min(0.12, real);
  if (liviano) {
    r.shadowMap.needsUpdate = ++par % 2 === 0; // las sombras se recalculan un cuadro sí y otro no
    if (real < 0.6 && tope > (PISO < 3 ? 0.9 : 0.65)) { lentos.push(real); if (lentos.length > 14) { const m = lentos.sort((a, b) => a - b)[7]; lentos = []; if (m > 0.0215) { tope *= m > 0.034 ? 0.7 : 0.84; medir(); return; } } }
  }
  for (const v of vistas) if (v.ve) dibuja(v, dt);
}
async function iniciar() {
  await Promise.all([icono.decode().catch(() => {}), document.fonts.load("700 50px 'Hanken Grotesk'"), document.fonts.load("700 50px Saira")]);
  r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(1);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = ligera ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
  for (const [id, f] of [["proceso", proceso], ["contacto", contacto], ["estudio", estudio]]) {
    const c = document.querySelector(`[data-obra=${id}]`); if (!c) continue;
    const s = new THREE.Scene(), g = grupo(s), o = f(g);
    s.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a5, o.luz ? 0.95 : 1.9));
    const l = new THREE.DirectionalLight(0xfff1dc, o.luz ?? 3); l.position.set(-5, 11, 8); l.castShadow = true; l.shadow.mapSize.setScalar(ligera ? 1024 : 2048); l.shadow.radius = 4; l.shadow.normalBias = 0.035; l.shadow.bias = -0.0006; Object.assign(l.shadow.camera, { left: -9, right: 10, top: 9, bottom: -9, near: 1, far: 32 }); s.add(l);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.26 })); p.rotation.x = -Math.PI / 2; p.position.y = id === "proceso" ? -0.35 : 0.034; p.receiveShadow = true; if (id !== "estudio") s.add(p);
    if (ligera) { const n = new Map(); s.traverse((q) => { const m = q.material; if (!q.isMesh || !m.isMeshStandardMaterial) return; if (!n.has(m)) n.set(m, new THREE.MeshLambertMaterial({ color: m.color, map: m.map, flatShading: m.flatShading, side: m.side })); q.material = n.get(m); }); }
    const v = { c, s, o, x: c.getContext("2d"), k: new THREE.PerspectiveCamera(20, 1, 2, 220), mira: new THREE.Vector3(...o.mira), ve: false, hueco: c.closest("section").querySelector(".hueco") }; if (o.niebla) { s.fog = new THREE.Fog(o.niebla, 30, 80); s.background = new THREE.Color(o.niebla); }; vistas.push(v);
    if (MOV) new IntersectionObserver(([e]) => { if (v.ve === e.isIntersecting) return; v.ve = e.isIntersecting; if (v.ve) { o.reinicia?.(); if (!corre) { corre = true; reloj.getDelta(); requestAnimationFrame(ciclo); } } }, { threshold: id === "contacto" ? 0.3 : 0 }).observe(c);
    await r.compileAsync(s, v.k).catch(() => {}); await new Promise((q) => setTimeout(q, 30));
  }
  if (liviano) r.shadowMap.autoUpdate = false;
  medir(); let pend; new ResizeObserver(() => { clearTimeout(pend); pend = setTimeout(medir, 120); }).observe(vistas[0].c.closest("section")); addEventListener("resize", () => { clearTimeout(pend); pend = setTimeout(medir, 120); });
}
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); iniciar(); } }, { rootMargin: "1200px" }).observe(document.getElementById("proceso") || document.getElementById("proyectos"));
