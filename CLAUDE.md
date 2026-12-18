# Drift Flip

Antes de crear o cambiar mapas, zonas, piezas o calles, lee [DISENO.md](DISENO.md) y cúmplelo. Si una decisión nueva lo contradice, actualízalo en el mismo commit.

- Nada del mapa se mueve si no se ha pedido: no regenerar `src/fixed.js`; lo nuevo con azar va en su propio `seedAt` (en el aeropuerto, claves `a:…`).
- **Build y desarrollo (Vite):**
  - En local: `npm install` (una vez) y `npm run dev` (o `npm run build` + `npm run preview` para probar el bundle de producción).
  - Three.js se instala como dependencia en `package.json` (`three`) y Vite añade hashes de caché automáticos a `/assets/*` (ya no hace falta añadir ni subir `?v=N` manualmente en imports ni en `index.html`).
  - Los archivos estáticos con ruta fija (`/favicon.ico`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) viven en `public/`.
  - Los estilos de la interfaz viven unificados en `src/styles.css` (no inyectar `<style>` desde JS ni duplicar estilos en `index.html`).
  - Nuevos mapas/escenas grandes se cargan bajo demanda con `import()` dinámico (como `src/airport.js`), comparten utilidades en `src/map-kit.js` (`Batch`, `makeBrkApi`, `makeMoverRail`, `createRng`) y se registran en `src/modes.js` (`WorldMode`).
  - Módulos del motor: `src/render.js` (WebGL, shader post, cielo y estilos `LOOKS`), `src/particles.js` (partículas y marcas), `src/replay.js` (repetición y vídeo), `src/photo.js` (modo foto y volar), `src/race-hud.js` (HUD y minimapa de carrera), `src/autotest.js` (piloto automático y `?autotest`), `src/grid.js` (`Grid` espacial y cola FIFO `Ring`), `src/city-led.js` (fachadas LED; los paneles pixel-art son .txt de 48×96 en `src/led-panels/`, leídos por `src/city-led-grids.js`), `src/audio.js` (sonido sintetizado: motor, efectos, música de juego y de menú, ambiente por mapa en `AMB_MAP`; `AU.reset()` al cambiar de mapa, `AU.idle()` fuera del juego).
- Idiomas: `src/i18n.js` (español por defecto, inglés si `navigator.language` empieza por `en`; `?lang=es|en` lo fuerza). Traduce al vuelo el DOM y los `fillText`; todo texto nuevo visible necesita su línea `ES|EN` en el diccionario.
- Tras tocar piezas o clases del taller, revisa los encajes en `/?piezas` (o `/?piezas=truck`…): parrilla de miniaturas de cada pieza en cada clase.
- Cada cambio: verifica `npm run build`, haz commit en español (estilo de los anteriores) y `git push origin main` directamente.
