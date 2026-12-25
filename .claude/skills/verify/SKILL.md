---
name: verify
description: Comprueba en el juego de verdad que un cambio de Drift Flip funciona (build, arranque sin errores en Chrome sin ventana, capturas, autotest de circuitos, piezas del taller, idioma). Úsala tras cambiar código del juego y antes de decir que algo está hecho.
---

# Verificar un cambio en Drift Flip

El objetivo es enseñar pruebas de que el cambio funciona, no solo que compila. Todo corre desde un clon limpio con `npm ci` y Chrome instalado (`$CHROME` si no está en la ruta de macOS).

1. **Base:** `scripts/check.sh` (build + reglas + arranque de la ciudad). Debe acabar en `check: ok`.
2. **Lo que cambió**, con `node scripts/smoke.mjs` (sirve `dist/`, así que primero `npm run build`):
   - Visual (mapa, zona, efecto, HUD): `--url '/' --settle 15 --shot <scratchpad>/x.png` y mira la captura con Read. El arranque deja el globo del menú; para ver la ciudad o un sitio concreto usa `--eval` con `window.__dbg` (por ejemplo `__dbg.pick(id)`, `__dbg.placeAt(...)`, `__dbg.set({...})`), y saca otra captura después.
   - Circuito: `--url '/?autotest=<id>' --wait 'window.__autotest?.done' --timeout 400 --eval 'window.__autotest'` (ids en `src/race/circuits.js`; `&atajos` solo prueba los atajos y tarda segundos). Compara puesto, tiempo contra `oro`, `rescates` y `atascos` con lo que había antes del cambio.
   - Barras, rampas o edificios de la ciudad: `--url '/?autotest=ciudad' --wait 'window.__autotest?.done' --timeout 100 --eval 'window.__autotest'` (medio minuto). `fallos` y `contramarcha` (y los de `aeropuerto`, que se cuentan aparte) no deben subir (DISENO.md §4.5).
   - Circuitos de zona enteros: `--url '/?autotest=circuitos&zona=terminal' --wait 'window.__autotest?.done' --eval 'window.__autotest'` (segundos por zona; sin `&zona`, todas). Ninguna zona con `malas` (DISENO.md §3.5).
   - Rivales o duelos: `--url '/?autotest=duelos&zona=parque-extra' --wait 'window.__autotest?.done' --eval 'window.__autotest'` (sin `&zona`, los 12 y lo demás; `&v=18|24|31` cambia lo fino que conduce). `fallos` a 0 (DISENO.md §20). Reto del día: `&zona=reto&dias=0-7` y `&dias=7-14` (DISENO.md §21).
   - Piezas o clases del taller: `--url '/?piezas=<clase>' --settle 20 --shot …` (clases en `CLASES` de `src/car/classes.js`) y revisa los encajes en la captura.
   - Texto nuevo: `--url '/?lang=en'` y busca restos en español.
3. **Prueba algo que debería fallar o un caso límite** (caer al agua, salir del circuito, pieza más grande en la clase más pequeña…) y di qué pasó.
4. **Avisos:** `smoke.mjs` lista los `console.warn`. Los de "cartel/letra congelada sin su rampa/barra" vienen de `src/fixed.js`: di si tu cambio añade alguno nuevo (compara el recuento con el de antes).

Al terminar, enseña la salida de los comandos o las capturas. Si algo no se pudo comprobar (por ejemplo, la sensación al conducir o el sonido), dilo en vez de darlo por bueno.
