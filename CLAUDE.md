# Drift Flip

Cada push a `main` despliega en producción (Vercel, https://driftflip.fun y https://drift-flip.vercel.app). Por eso cada cambio se comprueba antes de subirlo.

## Mapa
- Antes de crear o cambiar mapas, zonas, piezas o calles, lee [DISENO.md](DISENO.md) y cúmplelo. Si una decisión nueva lo contradice, actualízalo en el mismo commit.
- Nada del mapa se mueve si no se ha pedido. `src/fixed.js` guarda las semillas y posiciones congeladas: regenerarlo movería toda la ciudad, así que no se regenera y editarlo pide confirmación. Lo nuevo con azar va en su propio `seedAt` (en el aeropuerto, claves `a:…`).

## Convenciones que no se deducen del código
- No pongas `?v=N` en imports ni en `index.html`: Vite ya añade hashes a `/assets/*`. Lo que necesita ruta fija (`/favicon.ico`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) va en `public/`.
- Los estilos van solo en `src/styles.css`, para que haya un único sitio donde buscarlos (nada de `<style>` desde JS ni en `index.html`).
- Los mapas o escenas grandes se cargan con `import()` dinámico, como `src/airport.js`, porque el bundle principal ya ronda 1 MB. Usan `src/map-kit.js` y se registran en `src/modes.js`.
- Sonido: el coche se sintetiza en `src/audio-dsp.js` (AudioWorklet, se carga como texto: sin imports), la mezcla y los efectos en `src/audio.js`, la música en `src/audio-music.js` + `src/music/`. Un sonido continuo nuevo tiene que callar en pausa, menú y cambio de mapa (`A.reset`).
- Todo texto visible nuevo necesita su línea `ES|EN` en `src/i18n.js`; si falta, en inglés sale en español.

## Comprobar y publicar
- Un cambio está hecho cuando `scripts/check.sh` pasa (build, reglas comprobables y arranque en Chrome sin errores). Los hooks de `.claude/settings.json` lo ejecutan antes de cada `git commit` y al terminar un turno con cambios. Para probar lo que cambió (capturas, autotest de circuitos, `?piezas` tras tocar el taller, `?lang=en`) usa `/verify`.
- **Que el ordenador no se caliente (regla fija, para cualquier sesión):** las pruebas van de una en una. Nunca dos Chrome, dos `smoke.mjs`, dos autotests ni dos builds a la vez, tampoco en segundo plano, en subagentes ni desde otra sesión: antes de lanzar una, mira que no quede otra en marcha (`pgrep -f smoke.mjs`). Prueba solo lo que has tocado (`&zona=…`) y junta varias capturas en un mismo arranque. Las pesadas (`?autotest=ciudad`, `circuitos` sin `&zona`, grabar rutas) se dejan para el final, una vez y solo si el cambio las necesita. Esto manda sobre cualquier consejo de ir más rápido en paralelo.
- Cada cambio va en un commit en español, con el estilo de los anteriores, y se sube con `git push origin main`, sin PR.
