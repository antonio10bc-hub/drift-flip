# Drift Flip

Antes de crear o cambiar mapas, zonas, piezas o calles, lee [DISENO.md](DISENO.md) y cúmplelo. Si una decisión nueva lo contradice, actualízalo en el mismo commit.

- Nada del mapa se mueve si no se ha pedido: no regenerar `src/fixed.js`; lo nuevo con azar va en su propio `seedAt` (en el aeropuerto, claves `a:…`).
- **Build y desarrollo (Vite):**
  - En local: `npm install` (una vez) y `npm run dev` (o `npm run build` + `npm run preview` para probar el bundle de producción).
  - Three.js se instala como dependencia en `package.json` (`three`) y Vite añade hashes de caché automáticos a `/assets/*` (ya no hace falta añadir ni subir `?v=N` manualmente en imports ni en `index.html`).
  - Los archivos estáticos con ruta fija (`/favicon.ico`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) viven en `public/`.
  - Los estilos de la interfaz viven unificados en `src/styles.css` (no inyectar `<style>` desde JS ni duplicar estilos en `index.html`).
  - Nuevos mapas/escenas grandes se cargan bajo demanda con `import()` dinámico (como `src/airport.js`).
- Cada cambio: verifica `npm run build`, haz commit en español (estilo de los anteriores) y `git push origin main` directamente.
