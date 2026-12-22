---
name: crear-tiktok-drift-flip
description: Crea un TikTok vertical listo para subir que promociona Drift Flip. Revisa qué hay de nuevo en el juego, investiga qué ganchos y guiones funcionan ahora en TikTok, monta escenas con el motor del juego (también escenas que no existen en él), les pone rótulos, música y sonido, y entrega el MP4 con su texto y hashtags. Úsala cuando se pida "hazme un TikTok", "otro TikTok", "un vídeo para promocionar el juego", un reel o un short de Drift Flip, o cuando se den los resultados de un TikTok ya publicado.
---

# Crear un TikTok de Drift Flip

El resultado es un MP4 en `video-tiktok/<slug>.mp4` (1080×1920, 60 fps, con sonido) que alguien que no conoce el juego vería entero y mandaría a un amigo. Nadie puede garantizar que un vídeo se haga viral. Sí se puede dar a cada uno las mejores opciones y aprender del anterior.

Si quien lo pide ya trae una idea, un vehículo o un mapa, eso manda: los pasos 1 y 2 sirven entonces para contarla mejor, no para cambiarla. Si no, elige tú y sigue hasta el final sin pedir permiso en cada paso.

Todo lo de aquí envejece: el juego, TikTok y las herramientas cambian. **Lo que digan hoy el juego y TikTok manda sobre lo escrito en esta skill.** No des nombres, listas ni tendencias por buenos porque salgan aquí o en el historial.

`E` abrevia `node .claude/skills/crear-tiktok-drift-flip/estudio/tiktok.mjs` (sin argumentos enseña la ayuda).

## 1 · Ponerse al día con el juego

1. `E revisar`: ¿el estudio sigue encajando con el juego? Si falla, arréglalo antes de seguir ([referencias/estudio.md](referencias/estudio.md), «Si el juego ha cambiado»).
2. `E novedades`: commits desde el último TikTok, contenido nuevo o retirado y cambios sin publicar.
3. `E inventario`: todo lo que hay ahora (vehículos, circuitos, luces, sonidos, canciones). Lee también el `README.md`, y las partes de `DISENO.md` y `src/` de lo que te llame la atención.
4. Lee [historial.json](historial.json): qué se ha hecho, qué resultados dio y qué se aprendió.
5. Mira de verdad lo que pienses usar (`E explora`, una `hoja` rápida o la skill `verify`). Que un commit lo cuente no significa que en cámara luzca.

Apunta 5–10 cosas **filmables**: lo nuevo, lo absurdo y lo que se entiende sin explicación. El vídeo solo puede enseñar como parte del juego lo que está en el último commit publicado.

## 2 · Investigar TikTok hoy

Sigue [referencias/investigacion.md](referencias/investigacion.md). Hace falta, buscado en esta sesión:
- al menos **6 vídeos reales** con enlace, fecha, visitas y compartidos, en español y en inglés, de juegos de coches, juegos indie y humor de juegos;
- de los 3 mejores, el **esqueleto**: qué se ve y se lee en el segundo 0, qué pregunta deja abierta, cada cuánto cambia algo, cuál es el giro y cómo acaba;
- qué se repite entre los que funcionan y qué formatos están ya quemados.

Se copia la estructura, nunca el vídeo, sus chistes, su música ni sus marcas.

## 3 · Elegir la idea

Cruza las dos listas y escribe al menos 5 ideas de una frase. Puntúa cada una de 1 a 5 con la tabla de [referencias/guion.md](referencias/guion.md) y quédate con la mejor. Descarta las que repitan gancho, formato o protagonista de los tres últimos del historial, salvo que uno funcionara muy bien y esto sea su segunda parte.

Se pueden inventar escenas que no están en el juego (atrezo gigante, personajes, situaciones), siempre **con su estética**: sus materiales, sus colores, su letra y su música.

## 4 · Guion

Escribe el guion por tiempos de compás en la cabecera de `video.js`, con las reglas de [referencias/guion.md](referencias/guion.md). Antes de programar, léelo como si fueras deslizando con el pulgar: ¿te pararías en el primer segundo?, ¿sabes qué estás esperando?, ¿el final sorprende?

## 5 · Montar

1. `E nuevo <slug>` crea `video-tiktok/<slug>/video.js` desde la plantilla. La API está en [referencias/estudio.md](referencias/estudio.md), y un vídeo completo en [ejemplos/quien-salta-al-pato/video.js](ejemplos/quien-salta-al-pato/video.js).
2. Plano a plano: `E hoja <slug> <plano>`, mira la imagen con Read, corrige y repite.
3. `E hoja <slug>` con todo y sin avisos ⚠ (si dejas alguno, que sea a propósito y sabiendo por qué).
4. `E montar <slug>` hace fotogramas, sonido, mezcla y MP4, y mide el resultado. Tarda un par de minutos: lánzalo en segundo plano. Si solo cambia un plano, `--solo plano`; si solo cambia la imagen, `--mudo`; si solo cambia el sonido, `--solo-sonido`. Si cambias la duración de un plano, vuelve a montarlo entero.

No toques `src/`: el estudio trabaja sobre una copia del último commit.

## 6 · Revisar antes de entregar

Mira los cuadros sacados **del MP4**, no de la hoja, y amplía los dudosos. No se entrega si falla algo:
- [ ] El primer fotograma funciona como portada: se ve lo raro, se lee la pregunta y nada tapa la cara del protagonista.
- [ ] Sin sonido se entiende todo.
- [ ] Cada rótulo se lee a la primera y queda fuera de los botones y la descripción de TikTok.
- [ ] Nada atraviesa el suelo, desaparece de golpe ni tapa lo importante; la cámara no se mete dentro de nada.
- [ ] Hay un cambio cada 1–3 s y ningún tramo muerto.
- [ ] Parece Drift Flip y sale la web del juego. Comprueba en el código que la dirección sigue siendo esa.
- [ ] Ortografía correcta, con tildes y signos de apertura.
- [ ] Duración, formato y volumen correctos según `montar`.

Tú no oyes el vídeo: mides su volumen. Dilo al entregar.

## 7 · Entregar

Envía el MP4 con SendUserFile y un mensaje corto con: qué pasa por segundos, por qué este formato (con enlaces a los vídeos en los que se basa), el **texto y 5–8 hashtags** listos para pegar, qué partes son montaje y no están en el juego, y que conviene escucharlo antes de subirlo.

**No publiques nada** ni conectes cuentas por tu cuenta. Si te lo piden, mira qué herramienta hay en ese momento, recomienda dejarlo en borradores y pide confirmación antes de enviarlo.

## 8 · Registrar y mejorar

1. `E registrar <slug>` y completa su entrada en `historial.json` (gancho, giro, formato, referencias, texto).
2. Si has creado algo reutilizable (un efecto, un tipo de rótulo, una cámara), pásalo a `estudio/motor/`. Si has aprendido una regla con pruebas, a `referencias/`; si una regla ya no se cumple, bórrala.
3. Haz commit solo de la carpeta de la skill, según `CLAUDE.md`.

Cuando te den resultados de un vídeo (visitas, segundos vistos, compartidos, seguidores), apúntalos en `resultados`, escribe en `aprendido` qué sugieren y tenlo en cuenta en el paso 3. Con uno o dos vídeos es una pista, no una regla.
