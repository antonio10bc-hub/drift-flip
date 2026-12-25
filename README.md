# Drift Flip

Juego de coches voxel que derrapan, grindean y hacen trucos como un skate, en una ciudad que es un skatepark gigante. Estilo visual basado en Imperium (Three.js, toon de 3 tonos, contorno tinta, render pixelado a 360 líneas; post a baja resolución con contorno tinta por profundidad, brillo en colores vivos, gradación sombras frías / luces cálidas; por defecto luz pastel de mañana, con negros levantados y niebla rosada).

Producción: https://drift-flip.vercel.app (cada push a `main` despliega).

**Mapa del mundo** (`src/menu/selector.js`): al empezar (y con **Z** en cualquier momento) aparece un globo terráqueo voxel estilizado (océanos, playas, bosques, colinas, picos nevados y polos) con un diorama de cada mapa sobre su peana en un punto del globo. Salen la **CIUDAD** y los **9 circuitos del mundo** (el aeropuerto, la feria nocturna, el puerto de montaña, la cantera y la isla volcánica guardan su diorama en `src/menu/selector.js`, pero no salen en el menú). El nombre y la kana del póster se encogen para caber siempre en una línea. La ficha del mapa es un póster rojo cortado en diagonal a la izquierda (abajo en vertical) y el globo ocupa el resto. Al elegir (← → o clic), el globo gira hasta poner delante el diorama; Enter para jugar (la cámara se lanza hacia él con un destello). Alrededor orbitan nubes, un avión y un anillo amarillo con un coche grindando. El último mapa elegido se recuerda.

**Circuitos del mundo** (`src/race/circuits.js` + `src/race/race.js`, cada uno en su escena): carrera de **3 vueltas contra 4 rivales** con semáforo, puesto en directo y récords. **COSTA AZUL** (túnel con wallride, horquilla y yates en fila), **TOKIO BAHÍA** (autopista elevada de noche, guardarraíles-barra y bajada por un parking de neón), **SABANA** (pista de tierra, ñus que cruzan y río saltado sobre hipopótamos), **RÍO** (del morro a la playa, tejados de la favela y los arcos con su tranvía), **CAPADOCIA** (chimeneas de roca de pilar en pilar y cestas de globo flotantes), **YUCATÁN** (lluvia tropical, lianas, la pirámide y el cenote), **SÍDNEY** (los arcos del puente se grindan y conchas que son cuartos de tubo), **ALPES** (nieve de noche con poco agarre, teleférico y trampolín de esquí) y **GRAN MURALLA** (almenas-barra, torres para atajar por arriba y tramos rotos). Cada uno con su luz. P repite la carrera, O vuelve a la pista, caer al agua o al vacío te devuelve a ella.

**Aeropuerto** (fuera del menú; `src/airport/airport.js`, escena aparte como CIRCUITOS; se monta la primera vez que lo eliges): la misma cuadrícula de 7×7 con calles de rodaje (asfalto, línea amarilla, luces azules) y cinco zonas con su circuito: **terminal** (vestíbulo de cristal; cintas de rayos X, pasillos rodantes y escaleras mecánicas cuyas barras te llevan solas; en el centro el **carrusel gigante**, un óvalo de barra a 4,6 m que no para), **llegadas** (bordillo, aparcamiento de dos plantas con cartel gigante, taxis, alquiler, autobuses y helipuerto), **hangares** (el único half pipe del mapa dentro del hangar, avionetas cuyas alas son barras cortadas, depósitos de combustible, banco de motores, aviones aparcados), **pistas** (pasarela telescópica, camiones escalera, deshielo con brazo-barra, luces de aproximación) y **carga** (el **carguero gigante**, que se cruza por dentro del morro a la cola con una cinta al ala, funbox de contenedores ULD, cintas, palés, almacén y muelles). Al sur, la **pista de despegue** con la locura del mapa: un **avión de carga** que entra rodando, espera junto a los camiones escalera, acelera y despega cada ~43 s; su lomo es una barra y el techo y las alas te llevan. Si sigues encima al despegar, ¡DESPEGUE! (+800); muy alto te suelta y bajas en paracaídas (¡SALTO DEL AVIÓN! +1.200).

## Controles

| Tecla | Acción |
|---|---|
| W | Acelerar |
| A / D | Girar |
| Espacio | Freno de mano (giro + espacio = derrape; derrape largo = turbo). En una barra: bajarse |
| Q / E | Salto con barrel roll a izquierda / derecha |
| W+Q / W+E | Front flip / Back flip (toca W junto a la tecla) |
| A+Q / D+E | Helicóptero izquierda / derecha |
| D+Q / A+E | Sacacorchos izquierda / derecha |
| S | Frenar / marcha atrás |
| S+W (en el suelo) | Manual a dos ruedas: mantiene vivo el combo entre trucos/barras; A/D equilibran |
| A / D mantenidas en el aire | Giros libres: 180 / 360 / 540 puntúan al caer |
| Espacio al caer con combo | Derrape enlazado: el combo sigue vivo mientras derrapas |
| Espacio arriba de un cuarto de tubo | Lip stall en el borde (equilibrio con A/D; suéltalo para caer dentro) |
| 1 (en el aire) | Abrir el paracaídas a mano; otra vez lo suelta |
| H | Mostrar/ocultar la barra de teclas (se oculta sola a los 8 s) |
| L | Repetición de los últimos 10 s con cámaras de cine (L o Esc para salir) |
| P · M · K | Reiniciar · sonido (empieza encendido) · resolución |
| T | En modo foto o repetición: cambiar filtro entre los 9 estilos de hora del día y tiempo (Actual, Pastel de mañana, Mediodía duro, Calima, Niebla espesa, Golden hour, Hora azul, Noche neón, Nocturno lluvia) |
| C → ESTILO | En ajustes: estilo visual del juego (los mismos 9; se guarda) |
| G | Taller (ver abajo) · en el móvil, botón de la llave |

**Mando** (`src/input/pad.js`; Xbox, PlayStation y Switch Pro): stick izquierdo gira, gatillos aceleran y frenan, A freno de mano, stick derecho los 8 trucos (← → barrel roll, ↑ front flip, ↓ back flip, ↖ ↗ helicóptero, ↙ ↘ sacacorchos), RB paracaídas, Y claxon, VISTA menú, MENÚ ajustes, cruceta: foto, reiniciar, reiniciar pieza y repetición. Los menús se recorren con la cruceta. La chuleta sale en AJUSTES al conectarlo.

**Móvil en vertical** (`src/input/mobile.js` lo detecta: pantalla táctil pequeña; `?movil` lo fuerza y `?movil=0` lo quita): un solo dedo. Mantener = acelerar; arrastrar = joystick analógico (hacia abajo frena); deslizar rápido ↖ ↗ = salto con barrel roll (girando antes: helicóptero / sacacorchos), ↙ ↘ = front / back flip; doble toque y mantener (o un segundo dedo) = freno de mano y derrape. Interfaz mínima: sin minimapa, velocidad y puntos pequeños, solo mapa, taller y ajustes (mantener el mapa = reiniciar). El taller en móvil solo tiene las clases arriba y ALEATORIO abajo. En vertical la cámara se aleja y abre el campo de visión.
| B | Claxon (el tipo se elige en el taller) |
| TAB | Menú (`src/menu/menu.js`): MAPA con los 12 territorios, RETO DEL DÍA (un recorrido distinto cada día contra un fantasma, con racha, y retos a amigos con un enlace), CIRCUITOS (los 9), ÁLBUM (tus fotos y la caza de 16 siluetas), GARAJE con tus coches, TROFEOS (rivales vencidos, medallas, letras y récords) y PILOTO (puntos históricos, estadísticas, carné para compartir y copia de seguridad). ↑↓ cambian de sección; en el mapa, 0-9, H y M van a cada zona. En carrera pausa y sale sin mapa ni garaje. En el móvil, botón de los cuatro cuadros |
| Z | Mapa del mundo: cambiar de mapa (Esc vuelve a donde estabas) |
| F | Modo foto: todo se congela, cámara libre (arrastrar, rueda/pellizco, Q/E) y GUARDAR la mete en el ÁLBUM (con DESCARGAR a mano). Avisa si tienes A TIRO algo de la caza |

Cada territorio tiene su rival, que patrulla por él: dale de frente y empieza el duelo (`src/rivals/rivals.js`). Con los 12 vencidos, CERO espera en la barra infinita.

**Taller** (`src/car/garage.js`, tecla **G**): el coche flota sobre su sitio y se prueba con WASD/espacio/Q/E; se gira arrastrando y se acerca con la rueda. Ocho pestañas (1-8), ↑↓ eligen pieza, ←→ la cambian, **Z** deshace y ALEATORIO monta algo con criterio (casi todo de serie, una sola serigrafía).
- **Clases:** DEPORTIVO (10 carrocerías, `car-sport.js`), TRUCK (10) y DE CALLE (18 coches normales, de ahora y antiguos; ambos en `car-street.js`) y RAREZAS (24 vehículos, `car-oddballs.js`).
- **Carrocería:** los cuerpos de cada clase, 9 capós (cierres, toma shaker, V8 a la vista), techos, accesorio de techo (aleta, toma NACA, monopatín, tabla de surf, antena), retrovisores (también en las aletas) y ventanas (red, lamas, visera, deflectores).
- **Aero:** alerones (GT neón incluido), parachoques (canards, morro kaido, anilla colgante, faldillas), faldones y escapes (titanio, takeyari bosozoku).
- **Ruedas:** 15 llantas, neumáticos (perfil bajo, estirados, slick, letras blancas), color de llanta, pinzas de color, discos que se ponen al rojo al frenar, altura (a ras, rally, monstruo), caída de rueda y ancho de vía.
- **Pintura:** 24 colores, acabados (mate, metalizado, perlado, cromado, óxido, carbono), techo bicolor, color de acento y lunas (claras dejan ver el interior).
- **Serigrafía:** dibujos de píxeles convertidos en cajas (se fusionan con el coche): lateral (ドリフト, tribal, estrellas, ajedrez, degradado, grafiti, galones de pista, boca de tiburón), capó (sol naciente, llamas, calavera, ojos, hoja de novato, estrella), techo, dorsal 1-99, y texto propio en la banda del parabrisas y la matrícula.
- **Luces:** faros (redondos, tira LED, anillos, cuádruples, enfado y escamoteables que se levantan de noche), color de faros, pilotos, luces extra (barra LED, focos, antiniebla, cejas de neón) y **neón**: bajos que iluminan el suelo (se apaga con la altura), faldones, pasos de rueda, ventanas, rejilla o todo; color y modo (fijo, respira, late con el motor, según el combo, destello en trucos, arcoíris). Estelas de luz al derrapar o volar.
- **Cabina y efectos:** interior (baquets, jaula, piloto con casco), dados, muñeco o ambientador, color del humo de ruedas, de las chispas y de la llama del turbo.
- **Motor:** voz del motor (o la del escape), silbido de turbo, petardeo, claxon y **puesta a punto**: 6 puntos entre derrape, giro en el aire y carga del turbo (subir uno obliga a bajar otro).
- **Desbloqueos:** el modo arcoíris del neón, el humo arcoíris y el escape takeyari piden letras D-R-I-F-T-F-L-I-P; el acabado cromado, la calavera y las llantas turbina, zonas con récord.
- **MIS COCHES:** guarda combinaciones con miniatura; los coches guardados con versiones anteriores se completan con las piezas de serie.

**Letras:** D-R-I-F-T-F-L-I-P flotan sobre barras repartidas por la ciudad (una en la barra infinita y una I en el aire, en el vuelo de la catapulta de la grúa imán); salen en el minimapa y se guardan entre partidas. +500 cada una, +10.000 al completar.
**Rampas hidráulicas:** en las calles interiores hay plataformas planas que se levantan al acercarte.
**Carteles:** al final de los saltos hay carteles en el aire; atravesarlos los rompe y suma CARTEL al combo.
**Móvil:** botones táctiles (src/input/touch.js) y funciona sin conexión tras la primera visita (sw.js).

**Paracaídas:** si caes desde muy alto (más de 24 m desde el punto más alto del salto), a mitad de la caída se abre un paracaídas y bajas despacio; A/D giran suave. También se abre a mano con **1** en el aire (otra vez 1 lo suelta y caes libre). Se pliega al tocar suelo, barra o pared (no sale en los tubos ni en la catapulta).
**Wallride:** en el aire y con velocidad, roza la pared de un edificio para rodar por ella; Q/E (con truco) o espacio para saltar.
**Equilibrio:** en barras y en manual un medidor se va hacia un lado; A/D lo corrigen. Si llega al rojo te caes y pierdes el combo.
**Combo:** los trucos repetidos dentro del mismo combo valen menos (100/50/25/10 %) y desde la 3.ª vez no suben el multiplicador. Saltar desde un derrape largo lo mete en el combo. Caer alineado y con el truco acabado justo antes de tocar el suelo da **¡LIMPIO!** (+200 y mini turbo). Récord de puntuación y de combo guardados en el navegador.
**Sonido:** grind metálico, golpe de suspensión al aterrizar, whoosh al rotar y un ritmo de fondo que gana tempo y capas con el multiplicador.
**Feedback:** el nombre del truco sale en grande, el multiplicador del combo (×N) late al subir y los combos grandes congelan la imagen un instante (hitstop).

El mapa es una cuadrícula de 7×7 celdas de 80 m (`src/city/city.js`). **Regla:** cada celda tiene una pieza que se completa sola, dentro de un interior de ±26 m; el margen de 14 m del borde de cada celda es calle. Las piezas llevan suelo irregular, edificios escalonados y relleno al azar para que no parezcan calcadas. Las piezas están orientadas (flechas amarillas en el suelo: entrada → salida) para que, encadenadas, formen el circuito completo de cada zona: parque (3×3 del centro), ciudad (anillo de edificios-pared de wallride), polígono (2×2 al noreste: empieza en la fábrica de jarrones —dos portones abiertos y la nave llena de jarrones de cristal que se rompen al pasar y se reponen al rato—, sigue por el tejado con pared de giro —el trampolín te lanza contra una pared que te gira 90° hacia el trampolín del cartel gigante—, la torre y acaba en la grúa imán) y puerto (5 celdas en tierra de oeste a este + 5 barcos en el mar de este a oeste, unidos por cables; empieza delante del funbox de contenedores, alineado con la barra-puente y el hueco del muro; la nave tiene dos barras curvas en el tejado; los barcos tienen dos carriles con dos cables en cada salto, norte y sur, para elegir izquierda o derecha).

**Carreteras:** el tráfico va por asfalto negro con líneas blancas (anillo exterior de doble sentido con línea central discontinua, anillo interior de un sentido).
**Calles:** cada paso del circuito de una pieza a la siguiente lleva un enlace (funbox, barra-puente o salto; si cruza el carril del tráfico, salto por encima del carril). Las calles sin paso llevan **barras largas dobles** que recorren varias manzanas (suben a 3,7 m sobre cada cruce para pasar por debajo) y se cortan en tramos alternos: para no perder el grind hay que saltar a la paralela. Los tramos sueltos llevan mobiliario: escalera con barandillas, banco-bordillo, quiosco o coche aparcado con trampolín.

**Centro:** 10 piezas que rotan: choque, obras (andamio con viga-barra), pasillo, aparcamiento de dos plantas (barandilla de arriba = grind largo hasta la calle), ese, escalinata con barandillas; y en los giros esquina, plaza con fuente (aro de barra alrededor del agua), plaza y mercado (tejados de puestos unidos por una barra).

**Locuras 2** (`src/city/locuras2.js`): **puente levadizo** en un canal del puerto (cada 30 s sus dos hojas se levantan a 35°: trampolín y rampa de caída; si te quedas corto, al agua y vuelves a la orilla; saltarlo abierto da +600), **ballena** que nada entre el muelle y los barcos y sale a la superficie (su lomo es suelo y barra; el chorro te lanza al cielo; tres trampolines en el muelle para alcanzarla), **dirigible** a 56 m sobre las calles de ±120 con un cable hasta la calle (cógelo desde detrás: te sube solo a la barra de la góndola y caes desde 47 m), **monorraíl** de tres vagones a 20 m/s sobre una viga a 5,5 m (el techo de cada vagón es una barra; entre vagones, TRANSFER; se sube desde dos estaciones elevadas con rampa; la propia viga también se grindea entera y, si el tren te alcanza en ella, te lanza por encima: SALTA-TREN +300), **torre giratoria** en el centro con una barra en espiral de 44 m que gira con ella, y **barrio pinball** (setas que rebotan el coche y suman, flippers que lo lanzan a la salida). Al saltar de una barra que se mueve conservas su velocidad. Todo se ve en la repetición.

**Half pipe:** solo hay uno, gigante, en el centro del parque: paredes de 9,4 m a lo largo de toda la celda, con cubiertas a los lados (rampa de subida y barra) para entrar desde arriba con velocidad. Con W pisado se sale ~9 m por encima del labio.

Locuras: **barra infinita** (anillo amarillo a 34 m sobre la calle exterior, siempre visible; se sube por dos barras-ascensor), **edificio que se dobla** (al acercarte, dos torres curvan su base en un half pipe gigante), **grúa imán** en el polígono (te atrapa en el aire y te lanza a la barra infinita, al parque o al tejado del puerto) y **el jefe** (EL GRAN BICHO: criatura gigante que da vueltas por las calles del parque; no se le derrota, pero se grinda subiendo por su cola).

Caer sobre una barra amarilla la grinda. El apoyo depende de cómo caes: si la barra cruza el morro, el centro o la cola (nosegrind/noseslide, grind/boardslide, 5-0/tailslide); en paralelo, cayendo en picado entra de morro y a medio truco de cola. Las barras solo tienen curvas amplias. Desde la barra, Q/E saltan con truco y vuelves a caer en ella sin perder la dirección; caer en barra con un truco hecho da un acelerón (mayor si saltaste desde la propia barra). Desde una barra, Q/E con A/D (o un barrel roll) saltan de lado: así se cambia a una barra paralela (**TRANSFER**, +300; también cuenta saltar el hueco entre dos tramos). Trucos y grinds suman un combo que se cobra tras casi medio segundo en suelo plano (el combo parpadea mientras tanto: da tiempo a enlazar con la barra, el salto o el manual siguiente); caer a medio truco lo pierde.

## Código

- `index.html`: HUD y pantalla de inicio. `src/styles.css`: todos los estilos. `src/i18n.js`: textos en inglés.
- `src/game.js`: monta el juego (crea cada parte en orden y las conecta) y lleva el bucle.
- `src/game/`: estado compartido de la partida (`state.js`), números de la física (`constants.js`: VMAX, ACC…) y lo que se guarda.
- `src/drive/`: conducir. Un paso de física (`drive.js`) y sus partes: rodar, barras, paredes, trucos, combo, aterrizajes, turbo y cámara.
- `src/car/`: el coche por piezas (`modules.js`), clases y coches de fábrica (`classes.js`), pintura, taller (`garage.js`) y sus efectos.
- `src/city/`: la ciudad. Cuadrícula (`city-grid.js`), piezas (`city.js`), barrios, tráfico, destrucción y extras. `src/airport/`: el aeropuerto.
- `src/race/`: los 9 circuitos del mundo (`circuits.js`), trazado, montaje, rivales y carrera. `src/rivals/`: duelos de barrio y reto del día.
- `src/menu/` (menú del TAB, mapa del mundo y ajustes), `src/hud/`, `src/photo/` (foto, repetición y modo creador), `src/audio/`, `src/input/`, `src/start/` (carga y primera partida), `src/share/` (enlaces), `src/render/`, `src/core/` (utilidades) y `src/test/` (`?autotest`, `?piezas`).

Reglas de diseño de mapas: [DISENO.md](DISENO.md).

Local: `python3 -m http.server 8000`
