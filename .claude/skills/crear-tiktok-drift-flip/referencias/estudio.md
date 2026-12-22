# El estudio

Compila una copia del **último commit** en la carpeta temporal del sistema, la abre en Chrome sin ventana y dibuja cada fotograma a paso fijo. Mismo código, misma imagen. Necesita Node ≥ 22 y Chrome; el MP4 se monta con AVFoundation (macOS con las herramientas de Xcode), sin ffmpeg.

| Fichero | Qué hace |
|---|---|
| `estudio/tiktok.mjs` | las órdenes |
| `estudio/base.mjs` | copia del juego, servidor y Chrome |
| `estudio/motor/juego.js` | **adaptador**: lo único que conoce los nombres internos del juego. Mapa, vehículos, efectos, cámara |
| `estudio/motor/director.js` | planos y línea de tiempo |
| `estudio/motor/rotulos.js` | rótulos y comprobación de lectura |
| `estudio/motor/sonido.js` | sonido del juego, música y mezcla |
| `estudio/mac/` | montaje del MP4 y cuadros sacados de él |

## `video.js`

Exporta un objeto. Obligatorios: `mapa`, `musica`, `planos`.

| Campo | Qué es |
|---|---|
| `mapa` | id de circuito (`E explora` los lista) o `'ciudad'` |
| `look` | nombre de una luz del juego; sin él, la del mapa |
| `musica` | `{ pista, bpm, desde, vol, silencio: ['planoA','planoB'] }`. La música calla entre esos dos planos |
| `planos` | `{ nombre: { beats, init(F), step(t, dt, F) } }`, en orden. `F` es un cajón vacío por plano |
| `montar()` · `reiniciar()` | crear atrezo una vez · dejarlo como al principio, antes de **cada** plano |
| `cadaFotograma(dt)` | animaciones propias que siguen entre planos |
| `prepararRotulos()` · `rotulos(n, t)` | preparar iconos · dibujar sobre el fotograma |
| `golpes` | `{ plano: [t, …] }`. El primero agacha la música, corta el motor y da un destello; todos suenan graves |
| `sonidos` | `{ plano: [[t, 'crash', 1], [t, '@boing']] }`. Con `@` suena donde mira la cámara. Nombres en `E inventario sonidos` |
| `gas(n, t)` · `volumen` | ¿motor acelerando? · volumen del juego por plano |
| `ambiente: true` | deja los sonidos de ambiente que el juego lanza al azar; por defecto se callan, para que no caigan en un silencio |
| `mezcla({ en, barrido, golpe, muelle, cuac })` | efectos sintetizados; `en('plano', t)` da el segundo del vídeo |
| `latido(n)` · `destello(n)` | fuerza del zoom al compás y del destello de entrada |

Los planos se dibujan por separado y en paralelo: ninguno puede depender de lo que pasó en otro. El azar, siempre con `rnd()`.

## Colocar cosas

`s` = metros a lo largo del circuito, `off` = metros a un lado, `y` = altura. En `'ciudad'` se llama antes a `J.usaRecta(x, z, rumbo)` para definir el camino, y hay que comprobar en la hoja que no cruza edificios.

- `load(cfg('NOMBRE'))` pone de protagonista (`HERO`) un vehículo del catálogo; `actor('clave', cfg('OTRO'))` crea más.
- `pose(quien, { ...P(s, off), yaw, v, pitch, roll, spin, lean, bob })` lo apoya en el suelo; `fly(s, off, y, { pitch, roll, yw })` lo lleva por el aire girando sobre su centro.
- `grupo()` + `pieza(g, ancho, alto, fondo, color, x, y, z)` hacen atrezo con contorno del juego; `caja(…)`, de color plano para ojos y bocas.
- Agrandar un vehículo (`actor.car.scale`) es la forma más rápida de tener un personaje gigante. Con ojos, cejas y pupilas que miran, cobra vida (mira el pato del ejemplo).
- `FX`: `flame`, `trail`, `sparks`, `ring`, `smoke`, `streaks`, `firework`, `bits`, `dust`, `fire`. `shake(0–1)` sacude.
- Cámara: `view(s, off, y, s2, off2, y2, fov)` (desde → hacia) y `orbit(p, p.h, ángulo, distancia, altura, fov)`; ángulo 0 = detrás, `PI` = delante.
- `una(F, 'clave', condición, () => …)` hace algo una sola vez.

## Rótulos

`titulo`, `chip`, `truco`, `franja`, `bocadillo`, `dialogo` (frase con el nombre de quien habla; `dcha: true` para el otro lado, sirve de chat), `tarjeta`, `fila` (iconos que se tachan, con `retratos([...nombres])`) y las piezas sueltas `T`, `R`, `at`. `E hoja` avisa si un texto dura poco, es pequeño o cae bajo la interfaz de TikTok. Los márgenes están en `ZONA`.

## Si el juego ha cambiado

El estudio encuentra cada pieza por su nombre en cualquier módulo de `src/`, así que mover código de fichero no lo rompe. Si algo cambia de nombre o de forma, `E revisar` dice qué falta y para qué servía:

1. Búscalo en `src/` y con `git log -S nombreViejo`.
2. Si solo cambió el nombre, añádelo a `ALIAS` en `juego.js`: `spawn: ['particles', 'emitir']`.
3. Si cambió cómo se usa, corrige la función del adaptador que lo llama, sin tocar las escenas.
4. Si ya no existe y no es imprescindible, quítalo de `CONTRATO` y deja que esa parte no haga nada.
5. Comprueba con `E revisar` y con `E hoja quien-salta-al-pato`: ese ejemplo usa casi todo y hace de prueba. Si el juego retiró algo que solo usa el ejemplo, cámbialo por otra cosa equivalente.

Si el juego deja de ser Three.js o cambia de motor, `juego.js` es lo que hay que reescribir; el resto del proceso y las guías siguen valiendo.

## Problemas conocidos

- **Sonido:** se graba a tiempo real. Si el ordenador da un tirón, ese trozo se recorta solo y `montar` dice cuánto fue. Con más de 250 ms en un plano, repite con `--solo <plano> --solo-sonido` cuando haya menos carga.
- **Algo raro que no se explica:** `VERBOSO=1 E …` enseña la consola del juego; `E limpiar` borra la copia y empieza de cero.
- **Los `.mp4` y las escenas no están en git** (`video-tiktok/` se ignora). Si un vídeo merece quedar de referencia, copia su `video.js` a `ejemplos/`.
