/* ============================================================================
 SysConex: catálogo, selección de servicios y solicitud por WhatsApp.
 01. DEMO_SERVICES / DEMO_SUBSERVICES: edita aquí los servicios sin Supabase.
 02. loadCatalog: lee Supabase si config.js tiene URL y clave pública.
 03. renderDetalle / irA: página de cada servicio (soporte, web, camaras, redes).
 04. renderSolicitud / enviar: panel y mensaje de WhatsApp.
 05. Mini chat: botón flotante que arma el mensaje y lo abre en WhatsApp.
 ============================================================================ */
(() => {
  "use strict";
  const config = window.ALEX_CONFIG;
  const $ = (id) => document.getElementById(id);

  // 01. SERVICIOS
  const DEMO_SERVICES = [
    { id: 1, nombre: "Soporte técnico", categoria: "Soporte", descripcion: "Diagnóstico, mantenimiento y solución de incidencias en computadoras y laptops.", imagen_url: "assets/Soporte.jpg" },
    { id: 2, nombre: "Circuito cerrado de televisión (CCTV)", categoria: "Cámaras", descripcion: "Instalación, mantenimiento y configuración de cámaras de seguridad.", imagen_url: "assets/Camaras.jpg" },
    { id: 3, nombre: "Página web", categoria: "Web", descripcion: "Desarrollo, mantenimiento, dominios y hosting de sitios web.", imagen_url: "assets/Web.jpg" },
    { id: 4, nombre: "Cableado estructurado", categoria: "Redes", descripcion: "Redes, racks, cableado, Wi-Fi, servidores y acceso remoto.", imagen_url: "assets/Redes.jpg" },
  ];

  const DEMO_SUBSERVICES = [
    ...[
      "Diagnóstico de computadoras y laptops", "Mantenimiento preventivo de equipos",
      "Mantenimiento correctivo de equipos", "Instalación de programas y software",
      "Instalación y configuración de Windows", "Formateo y optimización de equipos",
      "Configuración de impresoras y periféricos", "Respaldo y recuperación de archivos",
      "Soporte técnico remoto", "Actualización de componentes y equipos",
    ].map((nombre, i) => ({ id: 100 + i, servicio_id: 1, nombre })),
    ...[
      "Instalación de cámaras IP y analógicas", "Mantenimiento de cámaras CCTV",
      "Configuración de DVR", "Configuración de NVR",
      "Monitoreo remoto desde celular", "Auditoría técnica de CCTV",
      "Cotización de cámaras y equipos", "Ampliación y reubicación de cámaras",
      "Diagnóstico de fallas de grabación", "Configuración de almacenamiento y grabaciones",
    ].map((nombre, i) => ({ id: 200 + i, servicio_id: 2, nombre })),
    ...[
      "Creación de página web empresarial", "Mantenimiento de página web",
      "Registro y configuración de dominio", "Configuración de hosting",
      "Certificado SSL y HTTPS", "Rediseño de página web",
      "Creación de catálogo o tienda virtual", "Actualización de contenido web",
      "Configuración de correo corporativo", "Optimización de rendimiento web",
    ].map((nombre, i) => ({ id: 300 + i, servicio_id: 3, nombre })),
    ...[
      "Instalación de cableado estructurado", "Ordenamiento de cableado y racks",
      "Certificación y pruebas de puntos de red", "Configuración de switches y routers",
      "Configuración de red Wi-Fi", "Configuración de FortiClient VPN",
      "Instalación y configuración de servidores", "Configuración de firewall",
      "Diagnóstico de red y conectividad", "Instalación de patch panel y puntos de red",
    ].map((nombre, i) => ({ id: 400 + i, servicio_id: 4, nombre })),
  ];

  let services = [], subservices = [];
  // Página de servicio: <body data-area="0..3">. En la página principal no hay área.
  const INTERNA = document.body.hasAttribute("data-area");
  let activo = Number(document.body.dataset.area || 0);
  const enlaces = [...document.querySelectorAll("#nav a")];

  // Se usan las mismas claves de la versión anterior: nadie pierde su selección.
  const leer = (clave, defecto) => {
    try { return JSON.parse(localStorage.getItem(clave)) ?? defecto; } catch (_) { return defecto; }
  };
  const guardadas = leer("alex_ti_subservicios", []);
  let elegidos = new Set(Array.isArray(guardadas) ? guardadas : []);
  let otros = leer("alex_ti_otros", {});
  if (typeof otros !== "object" || Array.isArray(otros)) otros = {};

  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const clave = (o) => `${o.servicio_id}:${o.id}`;
  const opciones = (s) => subservices.filter((o) => String(o.servicio_id) === String(s.id));
  const tieneOtros = (s) => Boolean(otros[s.id]?.enabled);
  const textoOtros = (s) => String(otros[s.id]?.text || "");
  const marcadas = (s) => opciones(s).filter((o) => elegidos.has(clave(o)));
  const cuenta = (s) => marcadas(s).length + Number(tieneOtros(s));
  const total = () => services.reduce((n, s) => n + cuenta(s), 0);

  function guardar() {
    try {
      localStorage.setItem("alex_ti_subservicios", JSON.stringify([...elegidos]));
      localStorage.setItem("alex_ti_otros", JSON.stringify(otros));
    } catch (_) { /* navegación privada */ }
    const n = total();
    document.querySelectorAll("[data-cuenta]").forEach((e) => { e.textContent = n; });
    enlaces.forEach((b) => {
      const s = services[b.dataset.area], c = s ? cuenta(s) : 0, e = b.querySelector(".cuenta");
      e.textContent = c; e.hidden = c === 0;
    });
  }

  // 02. SUPABASE (solo lectura de servicios activos)
  async function tabla(nombre, campos) {
    const url = `${config.supabaseUrl.replace(/\/+$/, "")}/rest/v1/${nombre}?select=${campos}&activo=eq.true&order=id.asc`;
    const res = await fetch(url, { headers: { apikey: config.supabaseAnonKey, Authorization: `Bearer ${config.supabaseAnonKey}` } });
    if (!res.ok) throw new Error(`${nombre}: HTTP ${res.status}`);
    return res.json();
  }
  async function loadCatalog() {
    if (!config.supabaseUrl || !config.supabaseAnonKey) return [DEMO_SERVICES, DEMO_SUBSERVICES];
    try {
      return await Promise.all([
        tabla(config.supabaseTable || "servicios", "id,nombre,categoria,descripcion,imagen_url,destacado"),
        tabla("subservicios", "id,servicio_id,nombre"),
      ]);
    } catch (error) {
      console.error("Error consultando Supabase:", error);
      if (config.useDemoOnError) return [DEMO_SERVICES, DEMO_SUBSERVICES];
      if ($("estado")) $("estado").textContent = "No pudimos cargar los servicios. Escríbenos por WhatsApp y te ayudamos.";
      return [[], []];
    }
  }

  // 03. SECCIÓN SERVICIOS
  const icono = (i) => `<svg class="ico" aria-hidden="true"><use href="#i-${i % 4}"/></svg>`;
  function renderDetalle() {
    if (!INTERNA) return;
    const s = services[activo];
    if (!s) { $("detalle").innerHTML = ""; return; }
    const con = tieneOtros(s);
    $("detalle").innerHTML = `
      <h2 class="detalle__guia">Marca lo que necesitas</h2>
      <div class="opciones" role="group" aria-label="Opciones de ${esc(s.nombre)}">
        ${opciones(s).map((o) => `<label class="op"><input type="checkbox" data-op="${esc(clave(o))}" ${elegidos.has(clave(o)) ? "checked" : ""}><span>${esc(o.nombre).replace("Wi-Fi", "Wi\u2011Fi")}</span></label>`).join("")}
        <label class="op op--otros"><input type="checkbox" id="otrosCheck" ${con ? "checked" : ""}><span>Otro servicio</span></label>
      </div>
      <div class="otros" id="otrosCampo" ${con ? "" : "hidden"}>
        <label for="otrosTexto">Describe el trabajo que necesitas</label>
        <textarea id="otrosTexto" maxlength="1200" placeholder="Ej.: instalar un software especializado, revisar un servidor">${esc(textoOtros(s))}</textarea>
      </div>`;
  }
  // La opción marcada vuela hasta "Mi solicitud"
  function volar(op) {
    const d = document.querySelector(".solicitud .cuenta");
    if (!document.documentElement.classList.contains("mov") || !op.animate) return;
    const a = op.getBoundingClientRect(), b = d.getBoundingClientRect(), v = document.createElement("i");
    v.className = "vuela"; v.style.cssText = `left:${a.right - 26}px;top:${a.top + 12}px`; document.body.append(v);
    const x = b.left + b.width / 2 - a.right + 19, y = b.top + b.height / 2 - a.top - 19;
    v.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${x * 0.45}px,${y * 0.75}px) scale(1.25)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x}px,${y}px) scale(.5)`, opacity: 0.6 }], { duration: 560, easing: "cubic-bezier(.4,0,.2,1)" }).onfinish = () => { v.remove(); d.animate([{ transform: "scale(1)" }, { transform: "scale(1.35)" }, { transform: "scale(1)" }], { duration: 260, easing: "ease-out" }); };
  }
  // Entre páginas de servicio no se recarga: cambia el contenido y la dirección, y la cámara 3D viaja al otro ambiente.
  function irA(a, historial = true) {
    const i = Number(a.dataset.area), cambia = i !== activo;
    if (historial && cambia) history.pushState(null, "", a.getAttribute("href"));
    activo = i; document.body.dataset.area = i;
    enlaces.forEach((x) => (x === a ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current")));
    $("titulo").textContent = a.dataset.titulo; $("texto").textContent = a.dataset.texto;
    $("soloWeb").hidden = i !== 2;
    renderDetalle();
    if (cambia && document.documentElement.classList.contains("mov")) [$("titulo"), $("texto"), $("detalle")].forEach((e, k) => e.animate([{ opacity: 0, transform: "translateY(12px)" }, { opacity: 1, transform: "none" }], { duration: 320, delay: k * 45, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" }));
    document.dispatchEvent(new CustomEvent("area", { detail: i }));
    scrollTo({ top: 0, behavior: "instant" });
  }
  // Proyectos: al elegir uno cambian el texto, el enlace y las pantallas de la escena 3D (js/dioramas.js)
  if ($("proyectos")) {
    const botones = [...document.querySelectorAll(".proy")];
    const elegir = (b) => {
      botones.forEach((x) => x.setAttribute("aria-pressed", x === b));
      $("proyectos").dataset.activo = botones.indexOf(b);
      $("proyTexto").textContent = b.querySelector("span").textContent;
      const url = `https://${b.dataset.web}/`;
      $("proyAbrir").href = $("proyHueco").href = url; $("proyUrl").textContent = b.dataset.web;
      $("proyFoto").src = `assets/proyecto-${b.dataset.id}.jpg`;
    };
    botones.forEach((b) => b.addEventListener("click", () => elegir(b)));
    elegir(botones[0]);
  }

  const mismaPagina = (ruta) => enlaces.find((x) => x.pathname.replace(/\.html$/, "") === ruta.replace(/\.html$/, ""));
  if (INTERNA) {
    document.addEventListener("click", (e) => {
      const l = e.target.closest("a[href]");
      if (!l || e.ctrlKey || e.metaKey || e.shiftKey || e.button || l.target || l.hash || l.origin !== location.origin) return;
      const a = mismaPagina(l.pathname);
      if (!a) return;
      e.preventDefault(); if ($("panel").open) $("panel").close();
      irA(a);
    });
    addEventListener("popstate", () => { const a = mismaPagina(location.pathname); if (a && Number(a.dataset.area) !== activo) irA(a, false); });
  }

  if (INTERNA) {
  $("detalle").addEventListener("change", (e) => {
    const s = services[activo];
    if (e.target.dataset.op) {
      e.target.checked ? elegidos.add(e.target.dataset.op) : elegidos.delete(e.target.dataset.op);
    } else if (e.target.id === "otrosCheck") {
      otros[s.id] = { enabled: e.target.checked, text: textoOtros(s) };
      $("otrosCampo").hidden = !e.target.checked;
      if (e.target.checked) $("otrosTexto").focus();
    } else return;
    guardar();
    if (e.target.checked) {
      const l = opciones(s), i = l.findIndex((o) => clave(o) === e.target.dataset.op);
      document.dispatchEvent(new CustomEvent("opcion", { detail: { area: activo, i: i < 0 ? 0 : i } })); // la cámara 3D señala el equipo
      volar(e.target.closest(".op"));
    }
  });
  $("detalle").addEventListener("input", (e) => {
    if (e.target.id !== "otrosTexto") return;
    otros[services[activo].id] = { enabled: true, text: e.target.value };
    guardar();
  });

  // Celular: deslizar sobre la escena cambia de área
  let toque = null;
  $("servicios").addEventListener("touchstart", (e) => { toque = e.target.closest(".detalle,.areas") ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  $("servicios").addEventListener("touchend", (e) => {
    if (!toque) return;
    const x = e.changedTouches[0].clientX - toque[0], y = e.changedTouches[0].clientY - toque[1];
    if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.4) { const n = enlaces.findIndex((a) => Number(a.dataset.area) === activo); irA(enlaces[(n + (x < 0 ? 1 : enlaces.length - 1)) % enlaces.length]); }
  }, { passive: true });
  }

  // 04. SOLICITUD
  const X = '<svg class="ico" aria-hidden="true"><use href="#i-cerrar"/></svg>';
  function renderSolicitud() {
    const n = total();
    $("enviar").disabled = n === 0;
    $("limpiar").hidden = n === 0;
    $("lista").innerHTML = n ? services.filter(cuenta).map((s) => `
      <h3>${esc(s.nombre)}</h3>
      ${marcadas(s).map((o) => `<div class="fila"><span>${esc(o.nombre)}</span><button class="icono" type="button" data-quitar="${esc(clave(o))}" aria-label="Quitar ${esc(o.nombre)}">${X}</button></div>`).join("")}
      ${tieneOtros(s) ? `<div class="fila"><span>Otros: ${esc(textoOtros(s).trim() || "detalle por confirmar")}</span><button class="icono" type="button" data-quitar-otros="${esc(s.id)}" aria-label="Quitar otros de ${esc(s.nombre)}">${X}</button></div>` : ""}`).join("")
      : '<div class="vacio"><p>Todavía no marcaste ningún servicio. Entra a un servicio y marca lo que quieres cotizar.</p></div>';
    $("lista").insertAdjacentHTML("beforeend", `<nav class="mas" aria-label="Agregar servicios">${n ? "<p>Agregar de otro servicio</p>" : ""}${enlaces.map((a) => `<a href="${a.getAttribute("href")}">${icono(a.dataset.area)}<span>${a.querySelector("span").textContent}</span></a>`).join("")}</nav>`);
  }
  function actualizar() { guardar(); renderDetalle(); renderSolicitud(); }

  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-abrir-solicitud]")) return;
    renderSolicitud();
    $("panel").showModal();
  });
  $("panel").addEventListener("click", (e) => { if (e.target === $("panel")) $("panel").close(); });
  $("cerrar").addEventListener("click", () => $("panel").close());
  $("lista").addEventListener("click", (e) => {
    const b = e.target.closest("[data-quitar],[data-quitar-otros]");
    if (!b) return;
    if (b.hasAttribute("data-quitar")) elegidos.delete(b.dataset.quitar);
    else delete otros[b.dataset.quitarOtros];
    actualizar();
    $("lista").focus();
  });
  $("limpiar").addEventListener("click", () => {
    const n = total();
    $("avisoTexto").textContent = n === 1 ? "Se quitará el servicio que marcaste." : `Se quitarán los ${n} servicios que marcaste.`;
    $("aviso").showModal();
  });

  $("avisoNo").addEventListener("click", () => $("aviso").close());
  $("aviso").addEventListener("click", (e) => { if (e.target === $("aviso")) $("aviso").close(); });
  $("avisoSi").addEventListener("click", () => {
    elegidos.clear(); otros = {};
    actualizar(); $("aviso").close(); $("lista").focus();
  });

  const whatsapp = (msj) => `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(msj)}`;
  $("enviar").addEventListener("click", () => {
    const l = ["Hola, deseo solicitar una cotización a SysConex.", "", "SERVICIOS REQUERIDOS:"];
    services.filter(cuenta).forEach((s) => {
      l.push("", s.nombre.toLocaleUpperCase("es"));
      marcadas(s).forEach((o) => l.push(`- ${o.nombre}`));
      if (tieneOtros(s)) l.push(`- Otros: ${textoOtros(s).trim() || "Detalle por confirmar"}`);
    });
    l.push("", "Quisiera conocer mayor información.");
    window.open(whatsapp(l.join("\n")), "_blank", "noopener,noreferrer");
  });
  document.querySelectorAll("[data-whatsapp]").forEach((a) => {
    a.href = whatsapp("Hola, deseo información sobre los servicios de SysConex. ¿Podrían orientarme?");
    a.target = "_blank"; a.rel = "noopener noreferrer";
  });

  // 05. MINI CHAT
  const TEMAS = [
    ["Soporte técnico", "Necesito soporte técnico", "¿Qué equipo tienes y qué problema presenta?"],
    ["Cámaras", "Necesito cámaras de seguridad", "¿Es para casa o negocio? ¿Cuántas cámaras tienes en mente?"],
    ["Página web", "Quiero una página web", "¿A qué se dedica tu negocio y qué te gustaría mostrar?"],
    ["Redes y Wi-Fi", "Necesito ayuda con mi red", "¿Es una instalación nueva o una falla? Cuéntanos qué sucede."],
  ];
  const chat = $("chat"), hilo = $("chatHilo"), campo = $("chatTexto"), mov = document.documentElement.classList.contains("mov");
  let tema = "", espera = 0;
  const globo = (html, mio) => {
    const d = document.createElement("div"); d.className = mio ? "globo globo--mio" : "globo"; d.innerHTML = html;
    hilo.append(d); hilo.scrollTop = hilo.scrollHeight; return d;
  };
  function responder(html, luego) {
    clearTimeout(espera); hilo.querySelector(".globo--puntos")?.remove();
    if (!mov) { globo(html); luego?.(); return; }
    const p = globo("<i></i><i></i><i></i>"); p.classList.add("globo--puntos"); p.setAttribute("aria-hidden", "true");
    espera = setTimeout(() => { p.remove(); globo(html); luego?.(); hilo.scrollTop = hilo.scrollHeight; }, 650);
  }
  function ponerTemas() {
    hilo.querySelector(".temas")?.remove();
    const d = document.createElement("div"), n = total(); d.className = "temas";
    d.innerHTML = (n ? `<button type="button" data-tema="solicitud">Enviar mi solicitud (${n})</button>` : "") + TEMAS.map((x, i) => `<button type="button" data-tema="${i}">${x[0]}</button>`).join("");
    hilo.append(d);
  }
  function abrirChat(si) {
    if (si === !chat.hidden) return;
    chat.hidden = !si; $("burbuja").setAttribute("aria-expanded", si); $("burbuja").setAttribute("aria-label", si ? "Cerrar chat" : "Escríbenos por WhatsApp");
    if (!si) { $("burbuja").focus({ preventScroll: true }); return; }
    if (!hilo.children.length) { globo("Hola, ¿en qué te ayudamos?"); ponerTemas(); }
    else if (hilo.querySelector(".temas")) ponerTemas();
    // En celular no se abre el teclado hasta que la persona toque el campo
    (matchMedia("(pointer:fine)").matches ? campo : $("chatCerrar")).focus({ preventScroll: true });
  }
  document.addEventListener("click", (e) => { if (e.target.closest("[data-chat]")) abrirChat(chat.hidden); });
  $("chatCerrar").addEventListener("click", () => abrirChat(false));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !chat.hidden && !$("panel").open) abrirChat(false); });
  hilo.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tema]");
    if (!b) return;
    if (b.dataset.tema === "solicitud") { $("enviar").disabled = false; $("enviar").click(); return; }
    const x = TEMAS[b.dataset.tema]; tema = x[1];
    hilo.querySelector(".temas").remove();
    globo(x[1], true); responder(x[2]);
    if (matchMedia("(pointer:fine)").matches) campo.focus();
  });
  $("chatForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = campo.value.trim();
    if (!txt && !tema) { campo.focus(); return; }
    const url = whatsapp(["Hola, SysConex.", tema && `${tema}.`, txt].filter(Boolean).join("\n"));
    window.open(url, "_blank", "noopener,noreferrer");
    hilo.querySelector(".temas")?.remove();
    if (txt) globo(esc(txt), true);
    campo.value = ""; tema = "";
    responder(`Tu mensaje está listo en WhatsApp: solo falta que toques enviar. <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Abrir WhatsApp</a>`);
  });
  // El chat sube con el teclado del celular
  const vv = window.visualViewport;
  if (vv) { const subir = () => { const k = Math.max(0, innerHeight - vv.height - vv.offsetTop); chat.style.setProperty("--teclado", `${k > 80 ? k : 0}px`); chat.style.setProperty("--alto", `${vv.height}px`); }; vv.addEventListener("resize", subir); vv.addEventListener("scroll", subir); subir(); }

  // Silueta de la ciudad: en el pie y detrás del probador de páginas
  for (const [id, pared, foco, op] of [["pieCiudad", "#10281f", "#d9b277", 0.5], ["muestraCiudad", "#c6dcc0", "#f4fbef", 0.9]]) {
    if (!$(id)) continue;
    let n = 5, x = 0, casas = "", luces = ""; const az = () => (n = (n * 16807) % 2147483647) / 2147483647;
    while (x < 1600) {
      const w = 34 + az() * 46, h = 26 + az() * az() * 88; casas += `M${x | 0} 120V${120 - h | 0}h${w | 0}V120z`;
      for (let y = 128 - h; y < 112; y += 11) for (let q = x + 7; q < x + w - 9; q += 10) if (az() < 0.24) luces += `M${q | 0} ${y | 0}h4v5h-4z`;
      x += w + az() * 8;
    }
    $(id).innerHTML = `<path d="${casas}" fill="${pared}"/><path d="${luces}" fill="${foco}" opacity="${op}"/>`;
  }

  // Cabecera: transparente sobre la portada
  const cab = () => $("cabecera").classList.toggle("fija", scrollY > 24);
  addEventListener("scroll", cab, { passive: true }); cab();

  $("anio").textContent = new Date().getFullYear();

  (async () => {
    [services, subservices] = await loadCatalog();
    if (services.length) {
      const validas = new Set(subservices.map(clave));
      elegidos = new Set([...elegidos].filter((k) => validas.has(k)));
    }
    renderDetalle(); guardar();
  })();
})();
