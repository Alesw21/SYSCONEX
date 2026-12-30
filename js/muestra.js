/* Probador de páginas web: arma un sitio completo de ejemplo con el nombre, rubro, estilo y color elegidos.
   Fotos de muestra: Unsplash (licencia libre). Para usar las tuyas, cambia los códigos de RUBROS por rutas locales. */
(() => {
  "use strict";
  const $ = (id) => document.getElementById(id), MOV = document.documentElement.classList.contains("mov");
  const esc = (v) => String(v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const COLORES = [["Terracota", "#c0492a"], ["Verde", "#1f7a52"], ["Azul", "#2456c7"], ["Ciruela", "#8a2c5f"], ["Grafito", "#2b3138"]];
  const ESTILOS = [["elegante", "Elegante"], ["moderno", "Moderno"], ["audaz", "Audaz"]];
  const foto = (id, w, h) => id.includes("/") ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&q=70&w=${w}&h=${h}`;
  const RUBROS = [
    { n: "Restaurante", ej: "Casa Lucía", hero: "1414235077428-338989a2e8c0", t: "Cocina de casa, servida hoy", p: "Platos del día, carta completa y reservas en un solo lugar.", b: "Reservar mesa", m: ["Carta", "Reservas", "Nosotros", "Ubicación"],
      s: "De la carta", i: [["1504674900247-0877df9cc836", "Lomo a la parrilla", "Con ensalada fresca y salsa de la casa"], ["1467003909585-2f8a72700288", "Salmón sellado", "Verduras salteadas y salsa criolla"], ["1565299624946-b28f40a0ae38", "Pizza artesanal", "Masa reposada y horno a leña"]],
      a: ["1555396273-367ea4eb4db5", "Un salón para quedarse", "Mesas amplias, música tranquila y un equipo que ya conoce a sus vecinos."] },
    { n: "Tienda", ej: "Tienda Alba", hero: "1490481651871-ab68de25d43d", t: "Lo nuevo ya está en tienda", p: "Mira el catálogo, elige tu talla y haz tu pedido en línea.", b: "Ver catálogo", m: ["Novedades", "Catálogo", "Ofertas", "Envíos"],
      s: "Recién llegados", i: [["1590874103328-eac38a683ce7", "Bolso tejido", "Cuero y fibra natural"], ["1523275335684-37898b6baf30", "Reloj blanco", "Correa intercambiable"], ["1483985988355-763728e1935b", "Abrigo de temporada", "Corte recto, tallas S a XL"]],
      a: ["1445205170230-053b83016050", "Compra en línea, recoge en tienda", "Separa tus prendas desde el celular y pruébatelas cuando vengas."] },
    { n: "Consultorio", ej: "Dental Sur", hero: "1598256989800-fe5f95da9787", t: "Tu próxima cita, sin esperas", p: "Elige el especialista, el día y la hora desde tu celular.", b: "Agendar cita", m: ["Especialidades", "Doctores", "Sede", "Citas"],
      s: "Especialidades", i: [["1606811971618-4486d14f3f99", "Limpieza dental", "Control y profilaxis"], ["1609840114035-3c981b782dfe", "Ortodoncia", "Alineadores y brackets"], ["1606811841689-23dfddce3e95", "Implantes", "Evaluación con el especialista"]],
      a: ["1629909613654-28e377c37b09", "Un consultorio cómodo y claro", "Te explicamos cada paso del tratamiento antes de empezar."] },
    { n: "Taller", ej: "Motor Norte", hero: "1619642751034-765dfdf7c58e", t: "Tu auto listo para la ruta", p: "Mantenimiento, frenos y afinamiento con cita previa.", b: "Pedir cita", m: ["Servicios", "Repuestos", "Taller", "Contacto"],
      s: "Servicios del taller", i: [["1625047509248-ec889cbff17f", "Mantenimiento", "Aceite, filtros y revisión general"], ["1486262715619-67b85e0b08d3", "Motor y fajas", "Diagnóstico y cambio de piezas"], ["1487754180451-c456f719a1fc", "Escáner", "Lectura de fallas electrónicas"]],
      a: ["1492144534655-ae79c964c9d7", "Sabes qué se le hizo a tu auto", "Recibes el detalle del trabajo y las piezas cambiadas."] },
  ];
  let r = RUBROS[0], e = ESTILOS[0], c = COLORES[0];
  const WA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><use href="#i-wa"/></svg>';
  const tinta = (h) => { const [R, G, B] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * R + 0.7152 * G + 0.0722 * B > 0.3 ? "#14110f" : "#fff"; };
  const marcos = [...document.querySelectorAll("[data-sitio]")], pistas = new Map();

  function pintar() {
    const nombre = $("mNombre").value.trim() || r.ej, N = esc(nombre);
    const img = (id, w, h, k = "") => `<img src="${foto(id, w, h)}" alt="" ${k}>`;
    marcos.forEach((m) => {
      const cel = m.dataset.sitio === "cel";
      let s = m.firstElementChild;
      if (!s) { s = document.createElement("div"); m.append(s); }
      s.className = `w w-${e[0]}`; s.style.setProperty("--c", c[1]); s.style.setProperty("--ct", tinta(c[1]));
      s.innerHTML = `
        <div class="w-cab"><b>${N}</b><nav>${r.m.map((x) => `<span>${x}</span>`).join("")}</nav><i class="w-b">${r.b}</i><i class="w-menu"></i></div>
        <div class="w-hero"><div class="w-foto">${img(r.hero, cel ? 780 : 1400, cel ? 1000 : 900)}</div><div class="w-txt"><strong>${r.t}</strong><p>${r.p}</p><i class="w-b">${r.b}</i></div></div>
        <div class="w-sec"><h4>${r.s}</h4><div class="w-items">${r.i.map(([f, t, d]) => `<div>${img(f, 640, 560)}<b>${t}</b><p>${d}</p></div>`).join("")}</div></div>
        <div class="w-nos"><div>${img(r.a[0], 900, 760)}</div><div><h4>${r.a[1]}</h4><p>${r.a[2]}</p><i class="w-b">${r.b}</i></div></div>
        <div class="w-pie"><b>${N}</b><span>${r.m.join("<br>")}</span><span>Lunes a sábado<br>Pedidos por WhatsApp</span></div>`;
      m.querySelectorAll("img").forEach((x) => { x.onerror = () => x.remove(); });
    });
    $("mandos").style.setProperty("--c", c[1]); // el fondo del visor toma el color elegido
    document.querySelectorAll(".mWa").forEach((x) => { x.innerHTML = WA; });
    $("mUrl").textContent = (nombre.normalize("NFD").replace(/[^a-z0-9]/gi, "").toLowerCase() || "tunegocio") + ".pe";
    $("mPedir").href = `https://wa.me/${window.ALEX_CONFIG.whatsapp}?text=${encodeURIComponent(`Hola, probé el simulador de SysConex y quiero cotizar una página web.\n\nNegocio: ${$("mNombre").value.trim() || "por definir"}\nRubro: ${r.n}\nEstilo: ${e[1]}\nColor: ${c[0]}`)}`;
    ajustar();
  }

  // El sitio se arma a tamaño real y se reduce hasta caber en su marco; luego se recorre solo.
  let ver = false;
  function ajustar() {
    marcos.forEach((m) => {
      const s = m.firstElementChild, w = m.dataset.sitio === "cel" ? 390 : 1180;
      pistas.get(m)?.cancel(); pistas.delete(m);
      if (!m.clientWidth || !s) return;
      const k = m.clientWidth / w, d = s.offsetHeight * k - m.clientHeight;
      s.style.scale = k;
      if (!MOV || d < 10) return;
      const a = s.animate([{ translate: "0 0", easing: "cubic-bezier(.6,0,.3,1)" }, { translate: "0 0", offset: 0.16, easing: "cubic-bezier(.5,0,.3,1)" }, { translate: `0 ${-d * 0.5}px`, offset: 0.38 }, { translate: `0 ${-d * 0.5}px`, offset: 0.5, easing: "cubic-bezier(.5,0,.3,1)" }, { translate: `0 ${-d}px`, offset: 0.7 }, { translate: `0 ${-d}px`, offset: 0.82, easing: "cubic-bezier(.6,0,.2,1)" }, { translate: "0 0" }], { duration: 13000, iterations: Infinity });
      if (!ver) a.pause();
      pistas.set(m, a);
    });
  }
  new ResizeObserver(ajustar).observe($("mVisor"));
  new IntersectionObserver(([x]) => { ver = x.isIntersecting; pistas.forEach((a) => (ver ? a.play() : a.pause())); }).observe($("mVisor"));

  const radios = (lista, grupo, f) => lista.map((x, i) => `<label class="${grupo}"><input type="radio" name="${grupo}" value="${i}" ${i ? "" : "checked"}>${f(x)}</label>`).join("");
  $("mRubros").innerHTML = radios(RUBROS, "rubro", (x) => `<span><img src="${foto(x.hero, 200, 150)}" alt="" loading="lazy">${x.n}</span>`);
  $("mEstilos").innerHTML = radios(ESTILOS, "estilo", (x) => `<span><b class="w-${x[0]}">Aa</b>${x[1]}</span>`);
  $("mColores").innerHTML = radios(COLORES, "color", (x) => `<span style="background:${x[1]}"></span><em>${x[0]}</em>`) + '<label class="color color--libre"><input type="color" id="mLibre" value="#0e7c86" aria-label="Elegir otro color"><span></span></label>';
  $("mandos").addEventListener("input", (x) => {
    if (x.target.name === "rubro") r = RUBROS[x.target.value];
    if (x.target.name === "estilo") e = ESTILOS[x.target.value];
    if (x.target.name === "color") c = COLORES[x.target.value];
    if (x.target.id === "mLibre") { c = [x.target.value, x.target.value]; document.querySelectorAll("[name=color]").forEach((q) => { q.checked = false; }); x.target.nextElementSibling.style.background = x.target.value; x.target.parentElement.classList.add("puesto"); }
    else if (x.target.name === "color") document.querySelector(".color--libre").classList.remove("puesto");
    if (x.target.name === "vista") { $("mVisor").dataset.vista = x.target.value; ajustar(); return; }
    pintar();
    // Al cambiar rubro, estilo o color, el sitio nuevo se descubre de arriba hacia abajo
    if (MOV && x.target.type === "radio") marcos.forEach((m) => m.animate([{ clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0)" }], { duration: 460, easing: "cubic-bezier(.23,1,.32,1)" }));
  });
  $("mandos").addEventListener("submit", (x) => x.preventDefault());
  // Las fotos y fuentes de la muestra solo se cargan cuando el visitante se acerca.
  new IntersectionObserver(([x], o) => { if (x.isIntersecting) { o.disconnect(); pintar(); document.fonts.ready.then(ajustar); } }, { rootMargin: "900px" }).observe($("muestra"));
})();
