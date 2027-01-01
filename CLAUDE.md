# Drift Flip

Cada push a `main` despliega en producción (Vercel, https://drift-flip.vercel.app). Por eso cada cambio se comprueba antes de subirlo.

## Mapa
- Antes de crear o cambiar mapas, zonas, piezas o calles, lee [DISENO.md](DISENO.md) y cúmplelo. Si una decisión nueva lo contradice, actualízalo en el mismo commit.
- Nada del mapa se mueve si no se ha pedido. `src/fixed.js` guarda las semillas y posiciones congeladas: regenerarlo movería toda la ciudad, así que no se regenera y editarlo pide confirmación. Lo nuevo con azar va en su propio `seedAt` (en el aeropuerto, claves `a:…`).

## Dónde va cada cosa
- `src/game.js` solo monta el juego: crea cada parte en orden, las conecta y lleva el bucle (`frame`). Código nuevo de una mecánica, pantalla o efecto va en su carpeta, no ahí: `drive/` (física, trucos y cámara de conducir), `drone/` (modo dron), `car/`, `city/`, `airport/`, `race/`, `rivals/`, `menu/`, `hud/`, `photo/`, `audio/`, `input/`, `start/` (carga y primera partida), `share/`, `render/`, `test/`, y `core/` para utilidades sin juego (`math`, `vec`, `dom`, `seed`…): se importan, no se vuelven a escribir.
- Un módulo exporta `createX({ … })` y recibe lo que otra parte ya ha creado. Lo que leen y cambian varios se importa de `src/game/state.js`: `S` (el coche; siempre el mismo objeto), `K`/`pressed`, `N`, `RACE`, `GR` y `LIVE` (valores sueltos: `LIVE.running`, `LIVE.simT`, `LIVE.RIV`…). Los números de la física, en `src/game/constants.js`.
- `LATE` (en `game.js`) da lo que se crea más abajo. Se lee al usarlo (`LATE.land(…)` dentro de una función), nunca al montar.
- El orden de creación en `game.js` importa: el mapa gasta azar con semilla y las capas del HUD se apilan según se añaden. Lo nuevo se crea después de lo que ya hay.

## Convenciones que no se deducen del código
- No pongas `?v=N` en imports ni en `index.html`: Vite ya añade hashes a `/assets/*`. Lo que necesita ruta fija (`/favicon.ico`, `/icons/*`, `/manifest.webmanifest`, `/sw.js`) va en `public/`.
- Los estilos van solo en `src/styles.css`, para que haya un único sitio donde buscarlos (nada de `<style>` desde JS ni en `index.html`).
- Los mapas o escenas grandes se cargan con `import()` dinámico, como `src/airport/airport.js`, porque el bundle principal ya ronda 1 MB. Usan `src/city/map-kit.js` y se registran en `src/city/modes.js`.
- Sonido: el coche se sintetiza en `src/audio/audio-dsp.js` (AudioWorklet, se carga como texto: sin imports), los instrumentos, voces y animales en `src/audio/kit.js`, a qué suena cada material en `src/audio/materials.js`, quién suena en cada sitio y el motivo de cada jefe en `src/audio/places.js` (reglas en DISENO.md §28), los del duelo con CERO en `src/audio/cero-sfx.js`, la mezcla y los efectos en `src/audio/audio.js`, la música en `src/audio/audio-music.js` + `src/music/`. Un sonido continuo nuevo tiene que callar en pausa, menú y cambio de mapa (`A.reset`).
- Todo texto visible nuevo necesita su línea `ES|EN` en `src/i18n.js`; si falta, en inglés sale en español.

## Comprobar y publicar
- Un cambio está hecho cuando `scripts/check.sh` pasa (build, reglas comprobables, arranque en Chrome sin errores y los atajos de los nueve circuitos con el piloto automático). Los hooks de `.claude/settings.json` lo ejecutan antes de cada `git commit` y al terminar un turno con cambios. Para probar lo que cambió (capturas, autotest de circuitos, `?piezas` tras tocar el taller, `?lang=en`) usa `/verify`.
- **Que el ordenador no se caliente (regla fija, para cualquier sesión):** las pruebas van de una en una. Nunca dos Chrome, dos `smoke.mjs`, dos autotests ni dos builds a la vez, tampoco en segundo plano, en subagentes ni desde otra sesión: antes de lanzar una, mira que no quede otra en marcha (`pgrep -f smoke.mjs`). Prueba solo lo que has tocado (`&zona=…`) y junta varias capturas en un mismo arranque. Las pesadas (`?autotest=ciudad`, `circuitos` sin `&zona`, grabar rutas) se dejan para el final, una vez y solo si el cambio las necesita. Esto manda sobre cualquier consejo de ir más rápido en paralelo.
- Cada cambio va en un commit en español, con el estilo de los anteriores, y se sube con `git push origin main`, sin PR.
