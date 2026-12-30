/* Ilustraciones 3D de "Cómo trabajamos" y "Contacto".
   Se dibujan una sola vez, cuando el visitante se acerca, y quedan como imagen (no gastan batería). */
import { THREE, M, luz, mat, malla, caja, cil, esf, textura, rr, camioneta } from "./edificio.js";

const F = "'Hanken Grotesk', sans-serif", V = "#9be28c", TINTA = "#0c1f19";
const icono = new Image(); icono.src = "assets/sysconex-icon.png";

function partir(c, txt, max) { const l = []; let a = ""; for (const p of txt.split(" ")) { if (c.measureText(a + p).width > max && a) { l.push(a.trim()); a = ""; } a += p + " "; } l.push(a.trim()); return l; }
const pChat = (mensajes) => textura(600, 1220, (c, w, h) => {
  rr(c, 0, 0, w, h, 0, "#e7eee3"); rr(c, 0, 0, w, 172, 0, "#17342a");
  c.drawImage(icono, 34, 70, 76, 76); c.fillStyle = "#fff"; c.font = `700 40px ${F}`; c.fillText("SysConex", 132, 106); c.fillStyle = "#a9d8a0"; c.font = `400 28px ${F}`; c.fillText("Soluciones tecnológicas", 132, 142);
  let y = 214;
  mensajes.forEach(([yo, txt]) => {
    c.font = `500 35px ${F}`; const l = partir(c, txt, 390), an = Math.max(...l.map((x) => c.measureText(x).width)) + 56, al = l.length * 45 + 42, x = yo ? w - an - 28 : 28;
    rr(c, x, y, an, al, 28, yo ? "#bfe9b2" : "#fff"); c.fillStyle = TINTA; l.forEach((t, i) => c.fillText(t, x + 28, y + 53 + i * 45)); y += al + 24;
  });
  rr(c, 28, h - 116, w - 150, 84, 42, "#fff"); c.fillStyle = "#7b8c82"; c.font = `400 32px ${F}`; c.fillText("Mensaje", 66, h - 63); c.fillStyle = "#3f6f47"; c.beginPath(); c.arc(w - 70, h - 74, 42, 0, 7); c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 6; c.lineJoin = c.lineCap = "round"; c.stroke(new Path2D(`M${w - 86} ${h - 90}l34 16-34 16 7-16z`));
});
function telefono(p, map, k = 1) {
  const g = new THREE.Group(); g.scale.setScalar(k); p.add(g);
  caja(g, M(0x101917, 0.3, 0.5), 2.3, 4.6, 0.24, 0, 0, 0, 0.12);
  const s = new THREE.Shape(), a = 1.05, b = 2.17, r = 0.2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const geo = new THREE.ShapeGeometry(s, 8), q = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < q.count; i++) u.setXY(i, (q.getX(i) + a) / (2 * a), (q.getY(i) + b) / (2 * b));
  malla(geo, new THREE.MeshBasicMaterial({ map, toneMapped: false }), g, 0, 2.3, 0.125); caja(g, mat.negro, 0.6, 0.13, 0.02, 0, 4.2, 0.125, 0.06);
  return g;
}
const ficha = (txt, color, tinta, listo) => { // etiqueta flotante de servicio
  const an = 170 + txt.length * 27;
  const m = textura(an, 128, (c, w, h) => { rr(c, 0, 0, w, h, 0, color); c.fillStyle = tinta; c.font = `700 50px ${F}`; c.textBaseline = "middle"; c.fillText(txt, 116, h / 2 + 3); c.strokeStyle = tinta; c.lineWidth = 11; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(listo ? "M44 66l18 18 32-38" : "M68 42v44M46 64h44")); });
  const g = new THREE.Group(), w = an / 190; caja(g, new THREE.MeshStandardMaterial({ color, roughness: 0.6 }), w + 0.12, 0.79, 0.2, 0, -0.395, 0, 0.1);
  const o = malla(new THREE.PlaneGeometry(w, 128 / 190), new THREE.MeshBasicMaterial({ map: m, toneMapped: false }), g, 0, 0, 0.104); o.castShadow = false; return g;
};
function camaraCctv(p, x, y, z, ry, rx = 0.3, k = 1) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, 0, "YXZ"); g.scale.setScalar(k); p.add(g); caja(g, mat.blanco, 0.44, 0.4, 1, 0, -0.2, 0, 0.09); caja(g, mat.blanco, 0.54, 0.05, 1.15, 0, 0.22, 0.08, 0.02); const l = cil(g, mat.negro, 0.16, 0.16, 0.06, 0, 0, 0); l.rotation.x = Math.PI / 2; l.position.set(0, 0, 0.51); esf(g, luz(0xff5a48, 1.3), 0.025, 0.13, 0.12, 0.51); return g; }
function router(p, x, y, z, ry) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); caja(g, mat.blanco, 1.5, 0.28, 0.9, 0, 0, 0, 0.1); for (const a of [-0.6, -0.2, 0.2, 0.6]) { const v = cil(g, mat.negro, 0.035, 0.045, 1.05, a, 0.2, -0.38, 10); v.rotation.z = -a * 0.35; } for (let i = 0; i < 4; i++) caja(g, luz(0x6be06f, 1), 0.07, 0.05, 0.02, -0.45 + i * 0.18, 0.12, 0.45, 0); return g; }

const OBRAS = {
  // 1. El cliente cuenta lo que necesita
  cuentanos(g) {
    const t = telefono(g, pChat([[1, "Hola, necesito cámaras para mi local"], [0, "Claro. ¿Cuántos ambientes quieres cubrir?"], [1, "Cuatro, y también Wi-Fi"], [0, "Perfecto, lo anotamos"]])); t.position.set(-0.5, 0, 0); t.rotation.set(-0.08, 0.1, 0);
    [["Cámaras IP", V, TINTA, 1, 1.75, 3.7, 0.75], ["Red Wi-Fi", V, TINTA, 1, 2.1, 2.6, 0.45], ["Dominio", "#f1f7ee", TINTA, 0, 1.6, 1.55, 0.9]].forEach(([x, c, k, l, X, Y, Z]) => { const f = ficha(x, c, k, l); f.position.set(X, Y, Z); f.rotation.y = -0.1; g.add(f); });
    router(g, -2.6, 0, 1.2, 0.5); cil(g, mat.blanco, 0.3, 0.42, 0.14, 1.9, 0, 1.2); cil(g, mat.metal, 0.08, 0.08, 0.5, 1.9, 0.1, 1.2); camaraCctv(g, 1.9, 0.75, 1.35, -0.35, 0.1, 0.95);
    return { mira: [0.1, 2.15, 0], alto: 5.5, ancho: 7.2, dir: [0.12, 0.2, 1] };
  },
  // 2. Se revisa el lugar
  evaluamos(g) {
    const m = M(0xeef3ea, 0.8), s = M(0x35584b, 0.8), h = 1.15, muro = (w, d, x, z) => caja(g, m, w, h, d, x, 0, z, 0.02);
    caja(g, M(0x27443a, 0.7), 9, 0.3, 6.6, 0, -0.3, 0, 0.12); caja(g, mat.piso, 4.9, 0.03, 6, -1.85, 0, 0, 0); caja(g, s, 3.6, 0.03, 2.9, 2.5, 0, -1.55, 0); caja(g, mat.pisoGris, 3.6, 0.03, 2.95, 2.5, 0, 1.5, 0);
    muro(8.8, 0.18, 0, -3.1); muro(0.18, 6.2, -4.35, 0); muro(0.18, 6.2, 4.35, 0); muro(4.2, 0.18, -2.3, 3.1); muro(2.6, 0.18, 3.1, 3.1); muro(0.18, 3.6, 0.65, -1.3); muro(2.4, 0.18, 3.1, 0);
    const mesa = (x, z, r = 0) => { const q = new THREE.Group(); q.position.set(x, 0, z); q.rotation.y = r; g.add(q); caja(q, mat.madera, 1.35, 0.08, 0.7, 0, 0.5, 0, 0.02); for (const a of [-0.6, 0.6]) caja(q, mat.negro, 0.06, 0.5, 0.6, a, 0, 0, 0); caja(q, mat.negro, 0.66, 0.42, 0.05, 0, 0.64, -0.12, 0.02); caja(q, luz(0x8fe39a, 0.8), 0.6, 0.35, 0.01, 0, 0.675, -0.09, 0); caja(q, mat.tela, 0.42, 0.4, 0.4, 0, 0, 0.72, 0.06); caja(q, mat.tela, 0.42, 0.45, 0.08, 0, 0.35, 0.92, 0.03); };
    mesa(-2.9, -1.6); mesa(-1, -1.6); mesa(-2.9, 0.7); mesa(-1, 0.7); mesa(2.7, 1.35);
    for (let i = 0; i < 2; i++) { caja(g, mat.negro, 0.75, 1.5, 0.8, 1.5 + i * 0.85, 0, -2.5, 0.03); for (let j = 0; j < 6; j++) caja(g, luz(j % 3 ? 0x6be06f : 0x59a9ff, 1), 0.5, 0.04, 0.02, 1.5 + i * 0.85, 0.25 + j * 0.2, -2.09, 0); }
    const cono = (x, z, r, a) => { const q = new THREE.Mesh(new THREE.CircleGeometry(3.1, 40, -a / 2, a), new THREE.MeshBasicMaterial({ color: 0x9be28c, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide })); q.rotation.set(-Math.PI / 2, 0, r); q.position.set(x, 0.06, z); g.add(q); };
    cono(-4.15, -2.9, -0.8, 1); cono(4.15, 2.9, 2.45, 0.95); camaraCctv(g, -4.1, 1.45, -2.85, 0.8, 0.45, 0.85); camaraCctv(g, 4.1, 1.45, 2.85, -2.3, 0.45, 0.85);
    const f = luz(0x9be28c, 1.05), tubo = (pts) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]].map((q) => new THREE.Vector3(q[0], h + 0.05, q[1])); malla(new THREE.TubeGeometry(new THREE.LineCurve3(a, b), 1, 0.055, 8), f, g); esf(g, f, 0.075, b.x, b.y, b.z); } };
    tubo([[1.9, -3.1], [-4.35, -3.1]]); tubo([[1.9, -3.1], [4.35, -3.1], [4.35, 3.1]]); tubo([[0.65, -3.1], [0.65, 0.3]]);
    const o = new THREE.Group(); o.position.set(0.65, h + 0.1, 0.3); g.add(o); cil(o, mat.blanco, 0.32, 0.32, 0.12, 0, 0, 0); for (let i = 0; i < 3; i++) { const a = malla(new THREE.TorusGeometry(0.4 + i * 0.3, 0.05, 8, 26, 1.6), f, o, 0, 0.35, 0); a.rotation.z = 0.77; }
    return { mira: [0, 0.35, 0], alto: 7.4, ancho: 10.6, dir: [0.5, 1.05, 1] };
  },
  // 3. Propuesta por escrito
  cotizamos(g) {
    const hoja = textura(760, 1000, (c, w, h) => {
      rr(c, 0, 0, w, h, 0, "#fffefb"); c.drawImage(icono, 54, 54, 92, 92); c.fillStyle = TINTA; c.font = "700 58px Saira, sans-serif"; c.fillText("Cotización", 172, 122); rr(c, 54, 180, w - 108, 5, 0, TINTA);
      ["Alcance del trabajo", "Equipos y materiales", "Instalación", "Configuración y pruebas"].forEach((t, i) => { const y = 252 + i * 122; rr(c, 54, y - 14, 46, 46, 12, V); c.strokeStyle = TINTA; c.lineWidth = 7; c.lineCap = c.lineJoin = "round"; c.stroke(new Path2D(`M65 ${y + 9}l9 10 15-19`)); c.fillStyle = TINTA; c.font = `600 36px ${F}`; c.fillText(t, 126, y + 22); rr(c, 126, y + 44, [330, 390, 260, 420][i], 13, 6, "#d3ddd0"); });
      rr(c, 54, 770, w - 108, 150, 20, "#e2efdc"); c.fillStyle = TINTA; c.font = "700 48px Saira, sans-serif"; c.fillText("Total", 92, 862); rr(c, 430, 828, 230, 34, 12, "#3f6f47");
    });
    const t = new THREE.Group(); t.position.set(-0.5, 0.1, 0); t.rotation.set(-0.2, 0.12, 0); g.add(t);
    caja(t, mat.madera, 3.9, 5, 0.16, 0, 0, 0, 0.1); const q = malla(new THREE.PlaneGeometry(3.45, 4.54), new THREE.MeshBasicMaterial({ map: hoja, toneMapped: false }), t, 0, 2.38, 0.095); q.castShadow = false;
    caja(t, mat.metal, 1.4, 0.34, 0.2, 0, 4.66, 0.08, 0.06); caja(t, mat.grafito, 0.8, 0.26, 0.24, 0, 4.9, 0.08, 0.08);
    const l = new THREE.Group(); l.position.set(1.75, 1.1, 1); l.rotation.set(0.3, 0, -0.5); g.add(l); cil(l, mat.verde, 0.11, 0.11, 2.3, 0, 0, 0); cil(l, mat.blanco, 0.115, 0.115, 0.3, 0, 0.35, 0); const p = cil(l, mat.negro, 0.11, 0.015, 0.34, 0, -0.34, 0); p.castShadow = true;
    caja(g, mat.rojo, 2, 0.85, 1.05, 2.55, 0, 0.7, 0.1); caja(g, mat.negro, 2.06, 0.1, 1.1, 2.55, 0.78, 0.7, 0.04); const a = malla(new THREE.TorusGeometry(0.42, 0.07, 10, 24, Math.PI), mat.negro, g, 2.55, 0.86, 0.7); a.castShadow = true; for (const x of [2, 3.1]) caja(g, mat.metal, 0.2, 0.26, 0.06, x, 0.58, 1.23, 0.02);
    [mat.azul, mat.blanco].forEach((m, i) => { const r = malla(new THREE.TorusGeometry(0.62, 0.15, 14, 40), m, g, -2.9, 0.16 + i * 0.29, 1.15); r.rotation.x = Math.PI / 2; });
    return { mira: [0, 2.35, 0.2], alto: 6, ancho: 7.7, dir: [0.16, 0.3, 1] };
  },
  // Contacto: WhatsApp y visita técnica
  contacto(g) {
    const t = telefono(g, pChat([[1, "Hola, quiero una cotización"], [0, "Con gusto. ¿Qué necesitas?"], [1, "Una página web y soporte para 6 equipos"], [0, "Coordinemos una visita"]]), 1.12); t.position.set(-2.2, 0, 0); t.rotation.set(-0.06, 0.2, 0);
    const v = camioneta.clone(); v.visible = true; v.position.set(1.35, 0.03, 1.1); v.rotation.y = -0.22; v.scale.setScalar(1.55); v.traverse((o) => { if (o.material?.blending === THREE.AdditiveBlending) o.visible = false; }); g.add(v);
    for (const [x, z, k] of [[3, -1.2, 1.7], [0.6, -1.5, 1.35]]) { const a = new THREE.Group(); a.position.set(x, 0, z); a.scale.setScalar(k); g.add(a); cil(a, mat.madera2, 0.07, 0.1, 0.9, 0, 0, 0, 10); [[0, 1.3, 0, 0.6], [0.32, 1.05, 0.14, 0.42], [-0.32, 1.12, 0.05, 0.44], [0.05, 1.75, -0.04, 0.42]].forEach(([q, b, c, r], i) => malla(new THREE.IcosahedronGeometry(r, 3), i % 2 ? mat.hoja : mat.hoja2, a, q, b, c)); }
    return { mira: [0.15, 2.3, 0], alto: 5.9, ancho: 8.2, dir: [0.1, 0.2, 1] };
  },
};

async function dibujar() {
  await Promise.all([icono.decode().catch(() => {}), document.fonts.load("700 50px 'Hanken Grotesk'"), document.fonts.load("700 50px Saira")]);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  for (const c of document.querySelectorAll("canvas[data-obra]")) {
    const w = Math.round(c.clientWidth * Math.min(2, devicePixelRatio + 0.5)), h = Math.round((w * c.clientHeight) / c.clientWidth);
    if (!w) continue;
    const s = new THREE.Scene(), g = new THREE.Group(); s.add(g);
    const { mira, alto, ancho, dir } = OBRAS[c.dataset.obra](g);
    s.add(new THREE.HemisphereLight(0xffffff, 0x9fb8a5, 1.9));
    const l = new THREE.DirectionalLight(0xfff1dc, 3); l.position.set(-5, 11, 8); l.castShadow = true; l.shadow.mapSize.setScalar(2048); l.shadow.radius = 5; l.shadow.normalBias = 0.03; l.shadow.bias = -0.0005; Object.assign(l.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 32 }); s.add(l);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.24 })); p.rotation.x = -Math.PI / 2; p.position.y = c.dataset.obra === "evaluamos" ? -0.31 : 0; p.receiveShadow = true; s.add(p);
    const k = new THREE.PerspectiveCamera(20, w / h, 1, 120), tg = Math.tan(Math.PI / 18) * 2, m = new THREE.Vector3(...mira);
    k.position.copy(m).addScaledVector(new THREE.Vector3(...dir).normalize(), Math.max(alto / tg, ancho / (tg * (w / h))) + 1); k.lookAt(m);
    r.setSize(w, h, false); r.render(s, k);
    c.width = w; c.height = h; c.getContext("2d").drawImage(r.domElement, 0, 0); c.classList.add("listo");
    await new Promise((f) => setTimeout(f, 30)); // deja respirar a la página entre dibujos
  }
  r.dispose(); r.forceContextLoss();
}
let ancho = innerWidth, pend;
new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); dibujar(); addEventListener("resize", () => { if (innerWidth === ancho) return; ancho = innerWidth; clearTimeout(pend); pend = setTimeout(dibujar, 400); }); } }, { rootMargin: "1200px" }).observe(document.getElementById("proceso"));
