/* ============================================================================
 SysConex: catálogo, selección de servicios y solicitud por WhatsApp.
 01. DEMO_SERVICES / DEMO_SUBSERVICES: edita aquí los servicios sin Supabase.
 02. loadCatalog: lee Supabase si config.js tiene URL y clave pública.
 03. renderAreas / renderDetalle: sección Servicios.
 04. renderSolicitud / enviar: panel y mensaje de WhatsApp.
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

  let services = [], subservices = [], activo = 0;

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
    document.querySelectorAll(".area").forEach((b, i) => {
      const c = cuenta(services[i]), e = b.querySelector(".cuenta");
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
      $("estado").textContent = "No pudimos cargar los servicios. Escríbenos por WhatsApp y te ayudamos.";
      return [[], []];
    }
  }

  // 03. SECCIÓN SERVICIOS
  const icono = (i) => `<svg class="ico" aria-hidden="true"><use href="#i-${i % 4}"/></svg>`;
  function renderAreas() {
    $("areas").innerHTML = services.map((s, i) => `
      <button class="area" type="button" data-i="${i}" aria-pressed="${i === activo}">
        ${icono(i)}<span>${esc(s.categoria || s.nombre)}</span><span class="cuenta" hidden>0</span>
      </button>`).join("");
    $("areas").classList.toggle("muchas", services.length !== 4);
    // Etiquetas sobre el edificio de la portada (cuatro ambientes)
    $("marcas").innerHTML = services.slice(0, 4).map((s, i) => `<button class="marca3d" type="button" data-i="${i}" aria-label="Ver servicios de ${esc(s.nombre)}">${icono(i)}<span>${esc(s.categoria || s.nombre)}</span></button>`).join("");
  }
  function renderDetalle() {
    const s = services[activo];
    if (!s) { $("detalle").innerHTML = ""; return; }
    const con = tieneOtros(s);
    $("detalle").innerHTML = `
      <h3>${esc(s.nombre)}</h3>
      <p class="detalle__desc">${esc(s.descripcion)}</p>
      <div class="opciones" role="group" aria-label="Opciones de ${esc(s.nombre)}">
        ${opciones(s).map((o) => `<label class="op"><input type="checkbox" data-op="${esc(clave(o))}" ${elegidos.has(clave(o)) ? "checked" : ""}><span>${esc(o.nombre)}</span></label>`).join("")}
        <label class="op op--otros"><input type="checkbox" id="otrosCheck" ${con ? "checked" : ""}><span>Otro servicio</span></label>
      </div>
      <div class="otros" id="otrosCampo" ${con ? "" : "hidden"}>
        <label for="otrosTexto">Describe el trabajo que necesitas</label>
        <textarea id="otrosTexto" maxlength="1200" placeholder="Ej.: instalar un software especializado, revisar un servidor">${esc(textoOtros(s))}</textarea>
      </div>
      <div class="avance" aria-hidden="true"><i></i></div>
      <button class="btn" type="button" data-abrir-solicitud>Ver mi solicitud <span class="cuenta" data-cuenta>${total()}</span></button>`;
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
  function elegirArea(i) {
    if (!services[i]) return;
    activo = i;
    $("areas").style.setProperty("--i", i);
    document.querySelectorAll(".area").forEach((b, j) => b.setAttribute("aria-pressed", i === j));
    renderDetalle();
    document.dispatchEvent(new CustomEvent("area", { detail: i })); // la cámara 3D viaja a ese ambiente
  }

  $("areas").addEventListener("click", (e) => {
    const b = e.target.closest(".area");
    if (!b) return;
    elegirArea(Number(b.dataset.i));
    // En celular y tablet se acomoda la pantalla para que el ambiente 3D y sus opciones se vean completos
    if (innerWidth < 1000 && Math.abs($("servicios").getBoundingClientRect().top) > 6) $("servicios").scrollIntoView();
  });
  $("marcas").addEventListener("click", (e) => {
    const b = e.target.closest(".marca3d");
    if (!b) return;
    elegirArea(Number(b.dataset.i));
    $("servicios").scrollIntoView();
    document.querySelectorAll(".area")[activo]?.focus({ preventScroll: true });
  });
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

  // Celular: las opciones se deslizan de lado, y deslizar sobre la escena cambia de área
  $("detalle").addEventListener("scroll", (e) => {
    const l = e.target, b = $("detalle").querySelector(".avance i");
    if (l.classList?.contains("opciones")) b.style.translate = `${(l.scrollLeft / Math.max(1, l.scrollWidth - l.clientWidth)) * 200}% 0`;
  }, { capture: true, passive: true });
  let toque = null;
  $("servicios").addEventListener("touchstart", (e) => { toque = e.target.closest(".detalle,.areas") ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
  $("servicios").addEventListener("touchend", (e) => {
    if (!toque) return;
    const x = e.changedTouches[0].clientX - toque[0], y = e.changedTouches[0].clientY - toque[1];
    if (Math.abs(x) > 44 && Math.abs(x) > Math.abs(y) * 1.4) elegirArea((activo + (x < 0 ? 1 : services.length - 1)) % services.length);
  }, { passive: true });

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
      : '<div class="vacio"><p>Todavía no marcaste ningún servicio. Elige un área y marca lo que quieres cotizar.</p><button class="btn btn--linea" type="button" data-elegir>Elegir servicios</button></div>';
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
    if (e.target.closest("[data-elegir]")) { $("panel").close(); $("servicios").scrollIntoView(); return; }
    const b = e.target.closest("[data-quitar],[data-quitar-otros]");
    if (!b) return;
    if (b.hasAttribute("data-quitar")) elegidos.delete(b.dataset.quitar);
    else delete otros[b.dataset.quitarOtros];
    actualizar();
    $("lista").focus();
  });
  $("limpiar").addEventListener("click", () => {
    if (!confirm("¿Eliminar todos los servicios de tu solicitud?")) return;
    elegidos.clear(); otros = {};
    actualizar();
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
    renderAreas(); renderDetalle(); guardar();
  })();
})();
