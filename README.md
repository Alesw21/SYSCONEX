# SysConex

Página web de SysConex: soporte técnico, cámaras de seguridad, redes y páginas web.

## Archivos
- `index.html`: textos y secciones.
- `css/style.css`: colores, tamaños y versión de celular.
- `js/config.js`: número de WhatsApp y datos públicos de Supabase. Nunca pongas aquí contraseñas ni la clave `service_role`.
- `js/app.js`: servicios, "Mi solicitud" y mensaje de WhatsApp.
- `js/edificio.js`: edificio y ciudad 3D.
- `js/dioramas.js`: ilustraciones 3D de "Cómo trabajamos" y "Contacto".
- `js/muestra.js`: probador de páginas web.
- `supabase.sql` y `supabase_subservicios.sql`: tablas opcionales. No los ejecutes de nuevo sobre datos reales sin revisarlos.

## Notas
- El 3D se carga desde jsDelivr y las fotos del probador desde Unsplash, así que la página necesita internet.
- La versión anterior está en la rama `version-anterior`.
