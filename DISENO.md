# Drift Flip: reglas de diseño de mapas

Este documento recoge las conclusiones de todas las decisiones tomadas hasta la v=63. Sirve para diseñar mapas, zonas y piezas nuevas que se jueguen y se sientan como lo que ya existe. Si una decisión nueva contradice una regla, se cambia la regla aquí en el mismo commit.

La idea de fondo: **el coche es un skate y la ciudad es un skatepark.** Cada cosa del mapa existe para que el jugador la ruede, la grinde, la salte o la rompa. Si algo no se usa para jugar, va fuera de la línea de marcha o se quita.

---

## 1. Estructura: la cuadrícula

1. **Celdas de 80 m y una pieza por celda.** Cada pieza vive dentro de su interior de ±26 m y se completa sola: tiene sentido aunque no veas las vecinas.
2. **El margen de 14 m del borde de cada celda siempre es calle** (solo suelo). Entre dos piezas quedan 28 m de calle. Nada de una pieza invade la calle. La única excepción es lo que va **por encima** (cables entre barcos, la barra infinita, el monorraíl o el dirigible) o una **anomalía declarada** (el canal del puerto). Las excepciones se declaran como zona reservada (`RES`) para que las calles no pongan nada encima, o se construyen **al final de la ciudad** (`towMod.late()` en [src/city/city-towers.js](src/city/city-towers.js), después de calles, mobiliario y sky-rails), que ya no mueve nada: así van las pasarelas rojas sobre la calle del barrio chino y la ruta de jardín de la urbanización.
3. **Marco local fijo:** se entra por z = −32 avanzando hacia +z. Las rectas (`t: 'S'`) salen por z = +32 y los giros (`t: 'T'`) por x = +32. La pieza se diseña una vez y el sistema la gira y la refleja.
4. **Escala:** las piezas genéricas se dibujan a K = 0,75 con un pequeño desplazamiento al azar para que no parezcan calcadas. Las piezas medidas a mano (puerto, fábrica, half pipe, tejado) van a K = 1 y sin desplazamiento. Las alturas nunca se escalan.
5. **Un mapa mide 7×7 celdas** con límite de muro holográfico (solo se ve al acercarse). El mundo son dos mapas unidos por un barrio de tres filas de celdas: la ciudad, el nudo y, al norte, el aeropuerto (§12.1). Más allá de la última fila puede haber mar (al caer, vuelves donde lo dejaste).

## 2. Zonas: cada una con su identidad

1. **Un mapa se divide en zonas**, y cada zona tiene:
   - nombre visible (sale bajo el minimapa);
   - paleta de suelo propia (`FLOOR`);
   - relleno propio de rompibles (`scatter`): árboles y farolas en la ciudad, bidones y cajas en el polígono y el puerto;
   - **una mecánica estrella** que no se repite en otras zonas.

   | Zona | Mecánica estrella |
   |---|---|
   | Parque | Tubo y barras clásicas |
   | Ciudad | Edificios-pared de wallride y saltos que acaban en rompibles |
   | Polígono | Tejados, cristal y grúa imán |
   | Puerto | Contenedores, barcos, cables y agua |

2. **Parque en el centro, zonas temáticas alrededor.** Las celdas que no forman parte de ningún circuito apuntan hacia la vecina del circuito más cercana (`spurs`), así que nunca hay piezas muertas.
3. **Los elementos únicos son únicos:** solo hay un half pipe, una barra infinita y un jefe. Si algo es especial, no se copia en otra parte del mapa: se crea otra cosa especial.
4. **Rascacielos singulares** ([src/city/city-towers.js](src/city/city-towers.js)): uno de cada diseño y ninguno más alto que la Apex (helipuerto a 108 m, corona del ascensor a ~130 m). Cada uno sustituye al genérico de su celda **ocupando su turno del reparto** (`ROT`), así no cambia ninguna otra celda; va medido a mano a K = 1, sin desplazamiento, y su celda no recibe relleno de skyline (`skipSky`). Abajo juega como cualquier pieza de la ciudad (paredes de wallride, terrazas a media altura, barras de bajada hacia la salida); lo alto es skyline. En [-1,-2], donde estaba el edificio que se dobla, ahora hay tres rascacielos genéricos.

   | Celda | Torre | Altura | Juego |
   |---|---|---|---|
   | [-3,0] | Torre X (riostras blancas en X) | 98 m | Dos barras en arco por el giro, por dentro o por fuera |
   | [-3,-2] | Torre inclinada (tejado de cristal en gradas) | 84 m | Rampa de cristal a la terraza de 7 m: salto sobre la curva o barra de bajada |
   | [1,3] | Torre escalonada (dos antenas rojas) | 90 m | Tres terrazas en escalera (2, 4 y 6 m), salto a la salida y pared de giro |
   | [0,-2] | Torre art déco (hueco rojo escalonado) | 92 m | La calle la atraviesa por un pórtico, con barras en las dos paredes |
   | [2,1] | Torres gemelas (pasarela alta y helipuerto) | 80 y 64 m | Se pasa bajo la pasarela baja; dos terrazas paralelas con barra de bajada |

   Si una torre nueva ocupa azoteas por las que pasaba un circuito de Sky-Rails, ese circuito se recalcula solo sobre las azoteas nuevas.
5. **Urbanización Jardín** (celdas [3,-1], [2,-1], [2,0] y [3,0]): barrio residencial donde casi todo son torres con jardineras repetidas en variantes (la de bloques apilados y la retorcida de cerezos, en grande y mediana) y solo hay **dos genéricos** (torres en [2,0] y [3,0]). **Sin edificios enanos:** la más pequeña no baja del 80 % de la mayor (en altura y en planta); si en un hueco no cabe una torre así, ese hueco es jardín. El suelo fuera de la marcha es césped en dos verdes. Su juego: terrazas jardín con barra de bajada, voladizos por debajo de los que se pasa, salto sobre la piscina y cerezos y maceteros rompibles. **Ruta de jardín** (`¡RUTA JARDÍN!`): una barra colgante con bandejas de flores que sale de la terraza jardín de [3,-1], sube con nitro, cruza las calles por debajo de la barra infinita y recorre las cuatro celdas en el orden del circuito hasta bajar alineada con la salida de [3,0].
6. **Barrio Hongyadong** (celdas [-2,3], [-3,3] y [-3,2], alrededor de la pagoda negra y roja de [-2,2], que es la protagonista y la más alta del barrio): el resto son variantes de su estilo. Torres negras con forjados grises y ventanas cálidas, zócalo de soportales rojo y oro con toldos, coronas de pagoda, pasarelas cubiertas con arcos entre torres (siempre dentro de la celda, nunca sobre la calle), pórticos ceremoniales con pilares que chocan, puestos con vapor y farolillos. Su juego: puente rojo arqueado con dos barandillas que se grindan (en la recta y en el giro), terraza de té con barra de bajada hacia la curva, pórtico sobre el giro que se cruza por debajo y fachadas de wallride. El barrio es **muy denso**: hileras de torres pegadas con callejones de 2 m y pasarelas a varias alturas, todas entre 54 y 66 m (sin torres enanas; solo la pagoda protagonista, de 90 m, sobresale), y el horizonte exterior de esa esquina toma sus colores (cuerpos negros, bandas rojas y oro). **Pasarelas rojas sobre la calle** z = 200 (dos entre [-3,2] y [-3,3], a 18 y 38 m, y una de la pagoda protagonista a la calle de los farolillos, a 12 m, por debajo de su galería en espiral): techo pisable con dos barras de borde, a las que se llega desde arriba (sky-rails o un salto). **De noche** cada torre enciende rótulos verticales de neón con caracteres, una cinta de neón sobre los soportales, el marco de la cornisa y un cartel en lo alto. Además, **20 pantallas LED pixel-art** con bastidor dorado en caras con vista libre (a la calzada o a la calle; `led` de `cnTower`, una o dos por torre, sin rótulos verticales en esas caras): una de cada uno de los 20 paneles de [src/city/led-panels/](src/city/led-panels/). Cada panel es un .txt con una rejilla de 48×96 (una letra por píxel), su leyenda, el texto chino aparte y un sprite con sus fotogramas; [src/city/city-led-grids.js](src/city/city-led-grids.js) los lee tal cual (el número del panel fija su variante, 11 + nº), pinta los caracteres con la fuente del sistema y traduce en `CFG` lo que el .txt describe en prosa (dónde va el texto, dónde y a qué ritmo se mueve el sprite). Las torres LED genéricas de toda la ciudad reparten también estos 20 paneles junto a los 11 programas clásicos (1 de cada 12 sigue siendo pantalla de combo), para que haya variedad en todo el mapa: **ninguna repite el programa de otra torre a menos de 140 m**, y los paneles pixel-art no se deforman (en una cara ancha se repiten en horizontal y en una alta en vertical). **Las pantallas reaccionan al jugador** (de noche): al hacer un truco, la que tienes delante enseña su nombre y sus puntos; si pasas a más de 30 m/s delante del dragón o del fénix, echan fuego; y al entrar en la calle de los farolillos o delante del trío de las galerías, destello y un dragón que salta de pantalla en pantalla en el sentido de la marcha (cada 30 s como mucho; grupo `show` en `led` de `cnTower`). **Espectáculo de drones** ([src/city/drones.js](src/city/drones.js)): en el cielo sobre la esquina del barrio (celda [-3,3], centro a unos 255 m de altura), 5.000 drones forman una sola figura enorme en 3D (180 m de alto; los coches, 195 m de largo) que cambia cada 12,5 s. Alterna los animales de los paneles pixel-art (dragón, gato de la suerte, fénix, tigre, carpas koi, león de la danza y flor de loto), inflados en vóxeles (más gruesos en el centro que en el borde, y se balancean para enseñar el volumen), con coches en vóxeles que giran despacio: el tuyo y el que tengas guardado en cada clase del taller; si cambias el tuyo, sale en el siguiente turno de coche. Cada seis figuras, fuegos artificiales. Al cobrar un combo de 1.500 o más, los drones escriben tus puntos (y el multiplicador) durante unos segundos, como mucho cada 20 s. Es decorado del cielo, no se juega: siempre mira hacia ti y solo sale de noche, como las pantallas LED (al hacerse de noche despega desde abajo).
7. **Cada barrio, su paleta** (`BARRIO` en [src/city/city-chongqing.js](src/city/city-chongqing.js)): las torres genéricas toman el color de dónde están, para saberlo de un vistazo. Oeste, terracota y crema; mar (sur), blanco y azul; norte, lila e índigo; este, menta y arena. Los singulares conservan el suyo y la maqueta del globo usa los mismos colores.
8. **Torres habitadas** ([src/city/city-detail.js](src/city/city-detail.js), cargado aparte): escaparates con toldo a pie de calle, balcones con plantas, ropa y vecinos, aires acondicionados, jardines verticales y murales de píxel donde de noche se enciende la pantalla LED. Los vecinos saltan cuando pasas derrapando, grindando o con un combo, y las ventanas se encienden una a una al anochecer. Reglas:
   - Abajo, rasante: nada sobresale más de 0,24 m por debajo de los 13 m, que es donde se hace wallride.
   - Se coloca mirando dónde están las torres, las barras y las rampas del mapa ya hecho, y nunca cerca de una barra. No choca ni gasta azar del mapa.
   - Si una pared se rompe en la destrucción masiva, su detalle desaparece con ella y vuelve con ella.
   - Siempre queda alguna fachada limpia para que la vista descanse.

## 3. Circuitos: entrada → salida

1. **Cada zona es un circuito orientado:** la salida de cada pieza apunta a la entrada de la siguiente (`CIRCUITS`). Flechas amarillas en el suelo marcan la entrada y la salida.
2. **La primera pieza de cada zona tiene un pórtico de salida** (sin colisión) con el récord de la zona. El paso que llega a esa pieza siempre es una **barra-puente**, en un sitio fijo (en el parque, no: la salida está despejada, §3.6).
3. **Mejor los circuitos cerrados que se enlazan solos:** el final debe dejarte mirando al principio. Por ejemplo, los cables del último barco acaban mirando al funbox de la salida del puerto.
4. **Lo que solo se alcanza de una manera se dice claramente.** Por ejemplo, los barcos del medio solo se alcanzan por cable desde el anterior.
5. **Se completa con facilidad, y se comprueba solo:** `?autotest=circuitos` ([src/test/circuit-test.js](src/test/circuit-test.js); `&zona=terminal` para una sola) conduce cada circuito de zona. Prueba cada pieza por cinco carriles (`malas`: ninguno pasa; `justas`: solo uno) y luego da la vuelta entera (`reintentos`). Ninguna zona puede tener `malas`, y una pieza nueva no puede ser `justa`.
6. **El parque es la primera carrera del juego: corta, sencilla y con lo que enseñó la primera partida** (§25). Seis zonas, **una sola cosa por zona**, grande y en línea con la siguiente (`P.recta` … `P.casa` en [src/city/city-park.js](src/city/city-park.js)):
   - una barra recta en línea con la de la calle → las terrazas y su barra → dos rampas opuestas con mesa en medio → una barra que gira → el salto, con dos rampas igual de altas y una barra de labio a labio → una casa de ladrillo que se atraviesa, y la meta;
   - **entre zona y zona la calle queda libre** (`clear` en `CIRCUITS`), salvo la barra que une las dos primeras. En su pasillo (`ROUTE`, 7,5 m a cada lado) no hay árboles, bancos ni farolas: el templete está fuera;
   - **el salto perdona:** el hueco es de 7 m. Por el centro lo salva la barra a cualquier velocidad; por el borde, desde unos 60 km/h. Si se cambia, sigue pasándose despacio;
   - **la casa se rompe entera a cualquier velocidad**, también cuando la cruza el rival (¡CASA ROTA!, +500), y está en pie al empezar cada duelo o reto;
   - **la T de DRIFT FLIP está en la segunda zona**, sobre la barra que gira al bajar de las terrazas: es la primera letra que se encuentra jugando;
   - el tubo, el arco del estegosaurio y las barras clásicas son zonas sueltas (`loose`): se usan, pero no son del recorrido. Estas seis piezas van a medida (`exact`: ni se escalan ni se desplazan al azar).

## 4. Flujo: todo alineado

Esta es la regla que más se ha repetido en los cambios por zonas.

1. **Al acabar un elemento, el coche queda mirando al siguiente.** Rampa, barra, cable o pared de giro: su salida apunta a la entrada de lo que viene. Ejemplos ya hechos:
   - salida del puerto alineada con la barra-puente y con el hueco del muro;
   - doble rampa de la calle alineada con la barra de bajada de la torre;
   - barra-puente centrada con el portón de la fábrica;
   - cable norte del embarque que te deja mirando al salto del barco A.
2. **La pieza manda sobre el enlace:**
   - `PF.exitAt` es el punto al que se alinea el enlace de salida;
   - `PF.linkKind` fija el tipo de enlace;
   - `PF.entry` mueve la entrada (por ejemplo, delante de la primera rampa);
   - `PF.noLinkOut` deja la calle libre cuando el final de la pieza es el espectáculo (por ejemplo, caer del tejado atravesando el cartel gigante).
3. **Hay que poder encadenar sin parar:** el combo se cobra tras casi medio segundo en suelo plano, así que la distancia entre elementos de la línea principal debe dejar enlazar con un derrape, un manual o un salto.
4. **Las rampas que suben a una plataforma llegan arriba sin que el morro choque**, y las barras bajan a ras de lo que hay debajo en sus últimos 3,5 m. Llegar de frente a algo nunca debe ser chocar con su punta.
5. **Final limpio siempre.** Toda barra o rampa acaba con sitio para caer y corregir: delante de la salida, entre 14 m (despacio) y 26 m (rápido) sin muros. Si sube a un edificio, arriba hay salida: salto, bajada u otra barra; nunca su fachada. Caerse a mitad deja el coche rodando y cerca de otra entrada.
   - [src/city/flow.js](src/city/flow.js) desvía al construir la ciudad los últimos metros de las barras cuya salida da a un muro. Es una red de seguridad: lo primero es colocar bien la pieza. Una barra que deba quedarse recta lleva `.straight = true`.
   - Los pasos entre celdas prefieren el sitio con 14 m libres detrás (`clearFirst`), y si de una celda suelta se sale contra una torre, no se pone nada.
   - **Se comprueba solo**: `?autotest=ciudad` ([src/test/flow-test.js](src/test/flow-test.js)) lanza un coche por cada barra y rampa a varias velocidades y lista los choques (`[FLUJO]`; `fallos` en el sentido de la marcha, `contramarcha` al revés). Hoy la ciudad y el nudo (con su barrio) dan 0 y 35: ningún cambio del mapa debe subirlos. El aeropuerto se cuenta aparte (`aeropuerto`): da 0 y 11 (sus salidas corregidas a mano están en `AIR_RAMPS` y `AIR_RAILS` de [src/city/flow-fixes.js](src/city/flow-fixes.js)); tampoco deben subir. Se mide sobre el build (`vite preview`), no con `npm run dev`: el minificador quita llamadas a `Math.random` sin usar y el mapa de desarrollo no es idéntico al publicado.
   - **Lo que no arregla `flow.js` se corrige a mano** en [src/city/flow-fixes.js](src/city/flow-fixes.js): una tabla con el giro, los metros o el trazado mínimos de cada rampa o barra. Se aplica con la ciudad ya colocada, así no cambia ninguna otra pieza, y los carteles congelados siguen a su rampa.

## 5. Calles: nunca suelo muerto

1. **Cada paso del circuito lleva un enlace:** funbox, barra-puente o salto. Si el paso cruza el carril del tráfico, se resuelve con un trampolín antes y una rampa de caída después, por encima del carril.
2. **Las calles sin paso llevan barras largas dobles** que recorren varias manzanas (suben a 3,7 m sobre los cruces) y se cortan en tramos alternos: para no perder el grind hay que saltar a la paralela (TRANSFER).
3. **Los tramos sueltos llevan mobiliario jugable:** escalera con barandillas, banco-bordillo, quiosco o coche aparcado con trampolín.
4. **El tráfico va por carreteras asfaltadas con líneas blancas** (anillo exterior de doble sentido y anillo interior de un sentido). Nada se construye en un carril: `footBusy` lo comprueba. Entre grúas y camiones con barra circulan dos coches de calle por carril, de las cinco clases del taller. Se crean con su propia semilla (`g:trafico-clases`) y después se devuelve el azar a `g:traffic`, para no mover nada. Si te pones delante, los coches de calle se apartan hacia el otro lado y te pitan con el claxon de su clase.
5. **Aparcamientos de clase:** uno por clase del taller, en un tramo libre de calle de su zona (de calle y deportivo en la ciudad, truck en el polígono, otro de coches de calle en el parque, donde estaba el de rally, y rarezas en el puerto). Se colocan con `footBusy` al final de la ciudad, con su propia semilla (`aparc`; los coches, `g:aparc:<semilla>`), así que no mueven nada. Cada uno lleva cuatro coches, un trampolín para saltar la fila y un poste con el color de la clase. Encima de los coches se aterriza, y contra ellos a más de 13 m/s salen volando y vuelven a su plaza al rato.

## 6. Elegir, no perderse

1. **Siempre que se pueda, dos opciones** en lugar de una: dos carriles en cada barco y dos cables en cada salto (izquierda o derecha), dos barras paralelas o dos barras curvas en un tejado.
2. **Rutas alternativas sí, laberintos no.** La línea principal se lee de un vistazo y las alternativas salen de ella y vuelven a ella.
3. **Llegar desde arriba también cuenta:** cubiertas con rampa para entrar en el tubo con velocidad, encima de los muros se puede caer, el tejado de la nave es el destino de la catapulta.

## 7. Despejar: si sobra, se quita

Gran parte de los cambios de la v=54 a la v=63 fueron **quitar**: postes que formaban una jaula alrededor de la espiral, el cartel bajo el imán, los enlaces nave → cajas → embarque, los carteles de los trampolines de la ballena, los bidones donde caen los cables y los trampolines del tejado. Las reglas que salen de ahí:

1. **Nada en la línea de marcha, en las entradas ni en las zonas de caída** de saltos, cables y catapultas. El relleno al azar ya deja libre la línea de marcha. Lo que se coloca a mano debe respetarla igual.
2. **Los soportes no deben tapar:** barras sujetas con ménsulas a la pared, o un poste de cada tres. Nunca una jaula.
3. **El decorado no jugable va a un rincón** (el horno de la fábrica, las chimeneas).
4. **Cada elemento debe ganarse su sitio.** Si un enlace, un cartel o un obstáculo no lleva a nada mejor, se quita. Pero antes de quitar una barra o una rampa se intenta girar, acortar o enlazar: mejor quedarse corto quitando.
5. **El mobiliario de calle no va en los pasos entre celdas** (`nearLink`: marquesinas, bocas de metro): ahí se entra o se sale de una pieza.

## 8. Superficies: lo que tocas se puede usar

1. **Barras amarillas y solo con curvas amplias.** Altura normal entre 1 y 1,7 m. Cada barra tiene una forma clara de subir: una rampa alineada o un salto que cae en ella. Ir rápido y alineado hacia una barra te sube sola (auto-enganche).
2. **Toda cara vertical de 2,5 m o más es de wallride** (en el aire): bases de edificios, muros de contenedores, chimeneas, laterales de plataformas y cajas, y la trasera y los laterales de rampas y cuartos de tubo (`WALL_MIN` en `src/game/constants.js`). En las bajas el coche sube solo hasta cerca del borde. Una pared de giro (roja y blanca, con flechas amarillas) te gira 90° hacia donde sigue la pieza.
3. **El borde del mapa es una pared de wallride** (este y oeste de punta a punta y norte, detrás de la pista; el sur es el muelle; a la altura de la pista se abre para el avión): roja y blanca, de 5 m, con esquinas redondeadas que se recorren de un lado a otro. Como en las curvas de los circuitos, se entra rodando junto a ella con velocidad, sin saltar. Va por fuera de la cuadrícula (la franja de 6 m junto al límite), así que no toca piezas ni calles.
4. **Lo que se alcanza se puede pisar:** si se llega a la parte de arriba de un muro, se puede caer encima (`top`) y sigue siendo pared de wallride. Nada de superficies trampa.
5. **El código de color también es un idioma:**
   - amarillo con brillo, visible a través de la niebla: se usa (labios de rampa, barras, bordes de plataforma);
   - cian: el límite del mapa;
   - gris: es solo suelo o pared.

## 9. Recompensas y espectáculo

1. **Los carteles van en el aire al final de los saltos**, justo donde pasa la parábola. Romper uno suma CARTEL (+250).
2. **Cartel gigante (CARTELAZO, +600) para el gran momento de una pieza o de un enlace**, como mucho uno por momento clave. Sale de un ancla `bigsign` de la pieza y lleva color fijo.
3. **Las letras D-R-I-F-T-F-L-I-P van sobre barras o en un vuelo** (la I de la catapulta). Se reparten una o dos por zona y salen en el minimapa.
4. **Los rompibles no frenan en seco** y se reponen (los de cristal al rato, el resto al reiniciar). Romper siempre es premio, nunca castigo. Al romperse se parten en **pocos trozos grandes y regulares** (`src/render/destroy.js`: árbol por la mitad, farola en tramos, cartel en placas, caja en tablas); solo el cristal estalla en esquirlas. Un rompible nuevo se hace con cajas del lote `BR`: sus cajas son los trozos.
   - **Destrucción masiva (siempre encendida, sin tecla que la apague: se perdía sin querer y parecía un fallo):** todo lo que es caja del lote estático del mapa (`B`, cajas con `st`) se rompe: lo pequeño entero, lo grande con un agujero por donde pasas. Camiones y coches salen volando. Todo vuelve a los 10 s si no estás encima ni dentro. Las planchas de suelo (bajas y anchas: menos de 3 m de alto y más de 5 m de lado) no se rompen nunca. Por eso **la colisión de una caja del mapa debe coincidir con su caja visible** en `B`. Cuenta para los récords de zona y está apagada en carreras.
   - **Contra un edificio manda el wallride:** solo se rompe a más de 24 m/s (unos 86 km/h) y casi de frente (más de 55° con la pared). En diagonal se sube a la pared, también rodando desde 12 m/s; más despacio es un choque normal. Lo pequeño se rompe desde 7–14 m/s según su tamaño, los coches desde 11, las barras y rampas desde 12, y a menos de 7 m/s un árbol o una farola te para. Los umbrales están en `BRK_SP` (`game.js`).
5. **Una locura por zona:** un objeto gigante que se ve de lejos, que no se derrota pero se usa (se grinda, te lanza, se mueve). Mejor si conecta zonas: la grúa catapulta a otros barrios y la barra infinita rodea la ciudad. Al saltar de algo que se mueve conservas su velocidad.

## 10. Caer sin castigo

1. **Caer de muy alto abre el paracaídas** (más de 24 m), así que las alturas grandes son seguras: se puede diseñar en vertical sin miedo.
2. **Caer al agua te devuelve donde lo dejaste.** Si te quedas corto en un salto sobre agua, pierdes tiempo, no el progreso. En los circuitos, el rescate de §18.6.
3. **El aterrizaje es tolerante:** en rampa basta con el truco al 45 %. La dificultad está en encadenar, no en sobrevivir.

## 11. Mapa fijo: nada se mueve sin pedirlo

1. **Cada trozo tiene su propia semilla** (`seedAt`):
   - `p` + celda para las piezas;
   - `l` + par de celdas para los enlaces;
   - `cv` / `ch` para los tramos de calle;
   - `g:` para los bloques de game.js.

   Las semillas están en [src/fixed.js](src/fixed.js) (`SEEDS`). Una clave nueva saca su semilla de su propio nombre, así que lo nuevo nace estable sin tocar lo demás.
2. **Lo que se reparte por toda la ciudad va escrito a mano** en `FIX`: rampas hidráulicas, carteles normales y letras. **`src/fixed.js` no se regenera nunca.**
3. **Tocar una zona no mueve nada de las demás.** Si un cartel o una letra congelados se quedan sin su rampa o su barra, la consola lo avisa y se mueven a mano en `FIX`.
4. **Todo lo nuevo que use azar va dentro de su propio `seedAt`.**

## 12. Varios mapas

1. **Un solo mundo, módulos aparte:** la ciudad (`src/city/city.js`), el nudo (`src/city/city-link.js`) y el aeropuerto (`src/airport/airport.js`, girado 180° para entrar por llegadas y dejar la pista al fondo) se recorren sin cambiar de escena. Los circuitos sí son escenas aparte.
   - El norte se diseña en coordenadas propias y `relocate` lo lleva a su sitio al final. Se monta con las listas vacías (`swapSets`), y sus cajas, rampas, barras, piezas y zonas se suman a las de la ciudad con todo ya colocado: así no mueve nada de lo que había.
   - **Entre dos mapas va un barrio con las dos cosas a la vez:** una conexión rápida por arriba y calles jugables por debajo. Nunca terreno vacío.
   - **El nudo:** la autopista E-O a 18 m (z = 284) lleva tráfico con colisión, que frena detrás de ti. Se sube por seis rampas y por el parking en espiral, y dos ramales (x = ±40) suben un poco hasta la cubierta de la terminal. El tren colgante (x = 52) es una barra de la ciudad a la terminal. Los pilares nunca van en la boca ni en el centro de una calle.
   - **El sitio del aeropuerto sale de `AIR_DZ`** (`src/city/city-grid.js`): 160 m, las dos filas que ganó el barrio. Todo lo que lleva coordenadas del aeropuerto lo suma; no se escriben posiciones finales a mano.
   - **El barrio del nudo** (`src/airport/air-barrio.js`) ocupa las filas j = 4 a 6. La primera es el nudo; las otras dos son dos distritos, cada uno con su anillo cerrado de seis piezas únicas, y una columna central suelta (`BARRIO_SPURS`) con el parque y el avión-bar:
     - *HOTELES* (este, para el que está de paso): rosa, turquesa y neón. Motel con tejado corrido, torres SOL y LUNA para el wallride, diner con dónut gigante, piscina con tobogán, lavacoches que se cruza por dentro o por el tejado y autocine.
     - *EL MERCADO* (oeste, donde vive la gente): ladrillo, toldos, tiendas y ropa tendida. Mercado cubierto, patio de vecinos, taller de taxis, azoteas en escalera, escalinata y tranvía-bar.
     - En los giros los edificios van en la L de fuera y en la esquina interior; en las rectas, a los lados (|x| > 11). La línea de marcha queda siempre libre.
     - Taxis, furgonetas y limusinas dan dos vueltas fijas y frenan si te tienen delante. La gente se vuelve a mirarte, salta con tus trucos y se aparta.
   - **Ningún edificio es un cubo liso** (`src/airport/air-arch.js`): `edif` pone por fachada ventanas con marco, balcones, persianas, tiendas con toldo, cornisa y cosas en el tejado según el estilo (`pisos`, `hotel`, `motel`, `nave`, `mural`), y registra las ventanas que se encienden de noche. `skin: true` viste una caja que ya existe sin moverla.
   - **La terminal** (`src/airport/air-terminal.js`) es un anillo cerrado de ocho piezas únicas alrededor del carrusel, que queda como pieza suelta en el centro (`AIR_SPURS`). Por dentro da la vuelta la gran cinta de equipajes (7 m), con dos subidas desde los cruces; otras dos cintas salen por el atrio a la cubierta. De la cubierta se baja por dos toboganes de evacuación, uno por lado, o saltando a la plataforma. Arriba solo hay cosas en los bordes (el mirador a la ciudad): el resto se queda vacío para derrapar.
   - **La torre de control** (`src/airport/air-tower.js`) es la locura del aeropuerto. Una espiral te deja frenado en la terraza (88 m) y de ahí sale el LANZAMIENTO: la única barra que llega a unos 360 km/h (`r.vtop`, y `r.v3` porque cae casi a plomo). También hay una tirolina a la cubierta.
   - **La escuadrilla:** cada 105 s pasan seis aviones en fila junto a la torre, con aviso de bocina. El semáforo de la terraza hace la cuenta atrás y se pone en verde con los aviones que alcanzas si te tiras ya: cuanto mejor el momento, más larga la cadena (de 1 a 6). El salto entre aviones va corregido, y el último te deja en la cubierta si sales de la recta final. Es lo raro a propósito: no se acorta el periodo.
   - **Tráfico de rampa:** ocho vehículos dan vueltas a la terminal por el anillo de calles (±120 m), en carriles a ±5 m que ni barras ni mobiliario pueden ocupar. Frenan si te tienen delante.
   - **Los convoyes** (`src/airport/air-convoys.js`). En la plataforma, tres aviones ruedan en fila, cada uno con su camión escalera detrás: se sube por la cola, el lomo engancha y al salir por el morro caes en la escalera del siguiente. Las alas son suelo y barra. En la calle central de llegadas, un tren de tres autobuses con el techo corrido y rampa detrás da vueltas con cinco taxis. La pasarela de embarque gira y te lanza hacia la salida o hacia el centro según el momento. Lo que se mueve lleva a quien va encima (giro incluido), tiene cuerpo y frena si te tiene delante. Por donde circulan no se ponen barras de enlace ni mobiliario.
   - **Hangares y carga** son dos circuitos cerrados de ocho piezas, todas distintas. Las seis celdas del norte de cada zona no llevan piezas ni calles: son una explanada con una sola construcción enorme (`src/airport/air-yards.js`).
   - **Barrios sin piezas** (`src/airport/air-arenas.js`): los sitios enormes de una sola construcción también son territorio, para que ninguna casilla del aeropuerto se quede sin jefe. No se construye nada: se declaran sus casillas y una vuelta cerrada con un paso por casilla, y con eso salen en el mapa, tienen pórtico, récord y duelo. Los pasos van más separados que en un circuito normal, así que alejarse del siguiente solo anula el duelo si es más de lo que hay entre los dos (`bare`).
     - *LA PISTA* (TURBINA, azul): velocidad pura. Ida por un carril, media vuelta en la cabecera y vuelta por el otro. Los carriles van a 11 m del eje, por donde caben los coches entre los motores del avión de carga.
     - *HANGAR GIGANTE* (HÉLICE, lima): entra por la puerta norte, cruza la nave, media vuelta por fuera, rampa interior a la cubierta y salto por el borde norte. Dos vueltas.
     - *CLASIFICADORA* (IMÁN, violeta): recta del patio de contenedores, rampa al piso, tobogán azul y vuelta por detrás de la grúa. Dos vueltas. Se sale en la recta, porque delante de la rampa no cabe el jefe.
   - **El hangar gigante:** las puertas suben solas al acercarte (nunca te cierran el paso si vas hacia ellas). Dentro, un avión colgado del puente grúa va de un muelle al otro y se cruza por su lomo. Una rampa interior sale a la cubierta (20 m), y de ahí se salta a la pista o al tejado de la terminal: es la ruta alta. El pasillo central y la cubierta quedan libres para derrapar.
   - **La clasificadora:** una rampa y dos cintas suben a un piso a 16 m con tres salidas de color: azul hacia la terminal, verde hacia la pista (en línea con la subida) y naranja de vuelta a carga. Debajo gira un anillo de cintas a 5,6 m. La grúa baja un contenedor, te subes y te deja en el piso.
   - **El decorado del horizonte se abre al norte:** los edificios bajan de altura hacia el aeropuerto y no hay montes en el pasillo aéreo de la pista.
   - **El suelo cuenta dónde estás (`src/airport/air-ground.js`).** Nada de losas sueltas con marco verde. Hay dos mundos con una frontera pintada (línea roja a trazos y franjas de aviso):
     - *Lado público* (el nudo y llegadas): calles con doble línea amarilla, carriles, flechas, pasos de cebra y aceras con bordillo de color. Cada celda tiene su pavimento: damero del hotel, plazas del parking, mural de la plaza de skate, paradas de taxi y bus.
     - *Lado aire*: hormigón continuo con juntas, parches, grietas, aceite y rodadas. Carga es arena con naranja y azul; hangares, verde grisáceo con óxido; cada puesto lleva su número (C1-C8, H1-H8). La plataforma tiene puestos numerados, líneas de guiado con borde negro y punto de espera antes de la pista.
     - *Terminal*: suelo pulido con un dibujo y una letra por sala (A-H) y paseos con línea de color.
     - Se pinta al final, con todo construido, en capas ordenadas (`Y`). El mobiliario de los bordes es todo rompible y solo se pone donde no estorba a rampas, barras ni entradas. `floorBlob` en `airport.js` ya no dibuja, pero gasta el mismo azar: no se quita.
   - **Cada zona tiene sus edificios y sus colores (`src/airport/air-zones.js`).** `casa` los levanta en las franjas que los recorridos dejan libres; si algo estorba (rampa, barra o caja) no los pone y avisa en la consola. Se mira también la prolongación recta de cada rampa: ahí tampoco va nada.
     - *Terminal*, blanco y cristal: muro cortina bajo la cubierta (abierto por debajo de 9 m), techo con vigas y lucernarios de un color por sala, carteles colgados con su letra, facturación por aerolíneas, control, sala VIP, patio de comidas y tiendas. Las traseras llevan vallas de viajes, nunca un muro gris.
     - *Llegadas*, crema y amarillo taxi: AEROTEL, SKY HOTEL, aparcamiento en altura, central de taxis, alquiler de coches y estación de autobuses.
     - *Hangares*, óxido y verde: AERO WORKS, aeroclub, motores, bomberos, banco de pruebas y combustible. *Carga*, naranja y azul: CARGO CITY, aduana, correos, frío y animales vivos.
     - *Plataforma*, abierta: cada puesto es de una de las seis aerolíneas (`LINES`), con mástil, emblema y avión aparcado donde cabe. Son las mismas de facturación y de las puertas.
   - **La Gran Vuelta (`src/airport/air-stories.js`)** es la barra infinita del norte: un anillo cian que rodea el barrio y el aeropuerto por encima de la calle exterior (x = ±200, z de 300 a 1000), a unos 32 m, con dos jorobas de 44 m por donde cruza la escuadrilla. Se sube por seis barras-ascensor con pórtico cian: dos en el barrio, Llegadas, Carga, plataforma y la cubierta del hangar. Dar la vuelta entera sin bajarse suma 2500. Nada nuevo puede pasar de 28 m sobre esa calle.
   - **El zepelín correo** da vueltas sobre la cubierta de la terminal. Su cable solo roza el techo: se coge desde la cubierta, sube a la góndola y te suelta para caer con trucos.
   - **Lo que pasa en la pista (`src/airport/air-events.js`):**
     - *La carrera contra el avión:* parrilla y carril propio al borde de la pista (`DUEL`). Se para el coche en la parrilla y el avión de carga sale con el semáforo; en carrera acelera más (`J.race`), para que ganar pida turbo. El tiempo se guarda en `driftflip.avion`.
     - *El panel de salidas:* cinco pantallas con la misma textura y la cuenta atrás real del avión, la escuadrilla y el tren. Si se añade algo con horario, va también aquí.
     - *La emergencia:* una de cada cuatro vueltas del avión de carga aterriza otro con un motor ardiendo. El de carga espera fuera (`J.hold`), los bomberos traen una escalera para subirse al avión y la espuma quita agarre (`slip`) menos de un minuto.
   - **La cubierta solo se pinta** (final de `src/airport/air-ground.js`): fondo gris azulado, circuito de derrape alrededor del atrio, pasillos de color a los tres trampolines y dianas donde se aterriza. Va en una sola textura: apilar placas a esa altura parpadea. Sigue sin haber obstáculos.
   - **Letras holograma (`src/city/holo-letters.js`):** DRIFTFLIP en la ciudad (rojas) y AEROPUERTO al norte (cian), cada una con su premio. Las del norte van sobre una barra señalada y se mueven con ella (avión, zepelín, escuadrilla); si se cambia el nombre de esa barra, la consola avisa. Todas son una sola llamada de dibujo.
     - Miden un 50 % más que al principio (`SIZE`), con columna de luz al cielo, rayos, anillo y chispas, para verlas desde lejos. Al cogerla, la letra se va con el coche, gira, estalla en chispas y vuela a su hueco en la palabra.
   - **Escenas:** cada una cuenta algo que acaba de pasar (la maleta que pierde la ropa, el campamento del vuelo cancelado, los pingüinos fugados, el pato requisado, el platillo bajo la lona…). `sitio` busca hueco sin recorridos ni calles cerca del punto pedido y avisa si no lo hay. Nunca bloquean: lo pequeño no choca. La gente salta con cualquier truco a menos de 34 m.
   - **Alrededores (`src/airport/air-around.js`):** detrás del muro norte está la otra mitad del aeropuerto, solo decorado y sin colisiones: carretera de acceso con tráfico, segunda pista donde cada 56 s aterriza un avión y despega otro, dos terminales satélite, aparcamientos, radar, bomberos y depósitos. Lo que se añada fuera del muro va aquí, por debajo de los montes y sin invadir el pasillo aéreo (z 1100–1160).
   - **Laterales (`src/airport/air-edges.js`):** lo que asoma por encima del muro al este y al oeste, de x = 276 a unos 690, también solo decorado. La densidad baja hacia fuera y hacia el norte: bulevar con árboles y tráfico, distrito, campo, lomas con arbolado y montes. Al este: motel, casitas, minigolf, gasolinera, fábricas, desguace de aviones, invernaderos (rosas de noche), placas solares y lavanda. Al oeste: bloques de pisos, campo de fútbol, silos, puerto seco con su tren de mercancías, granja y huertas. Cada calle del mapa tiene fuera su pórtico con el nombre del sitio. El horizonte de la ciudad (`city-horizon.js`) y los montes (`city-vistas.js`) dejan ese hueco libre: ahí no va relleno genérico.
   - **De noche** se encienden los bordes y cabeceras de las dos pistas (verde al entrar, rojo al fondo), el eje verde de rodaje, los focos de la plataforma y las ventanas de las terminales. Las luces de aproximación corren hacia la pista también de día.
   - **Sonido:** cada zona tiene su ambiente (`AMB_MAP`): hangares, taller; carga, muelle; el resto, megafonía y aviones. El reactor sube al acercarse a un avión que rueda, aterriza o despega (`env.jet`).
2. **Todas las reglas de este documento valen para cada mapa:** cuadrícula de 7×7 con margen de calle, zonas con su mecánica estrella, circuitos de entrada a salida, enlaces alineados, barras dobles en las calles sin paso y una locura.
3. **Las calles cambian de piel, no de función:** en la ciudad son calles con tráfico; en el aeropuerto, viales de servicio y calles de rodaje en el lado aire (luces azules), y calles normales con aceras en el lado público. Las barras y enlaces siguen las mismas reglas, salvo que en el aeropuerto un tercio de los tramos sueltos se deja vacío: son pistas para correr y derrapar.
4. **Lo que está fuera de la cuadrícula se declara:** el mar del puerto, la pista de despegue del aeropuerto (con la vuelta de su duelo, sin piezas), la cubierta de la terminal y sus rampas (van por encima de las calles), la plataforma y las explanadas del hangar gigante y la clasificadora (sin calles por dentro).
5. **Semillas con prefijo propio por mapa** (`a:` en el aeropuerto): así un mapa nuevo no comparte ni mueve las semillas de otro.
6. **Cada mapa nuevo tiene su diorama en el globo del mapa del mundo** (`src/menu/selector.js`): una maqueta reconocible sobre su peana de tierra (falda de césped y arbustos y roca que se hunde en la esfera: parte del planeta, no una tarta de madera encima), en su propio punto del globo (latitud y longitud en `ISLANDS`). El elegido se pone a 38° de latitud, mirando a cámara, y algo más grande que los demás.

## 13. Alturas y espacio: tres niveles y una zona para correr

Aprendido del aeropuerto v=64, que se sentía plano y lleno.

1. **Cada mapa tiene al menos tres alturas jugables** unidas por subidas que se leen de lejos:
   - el suelo;
   - la media altura (3 a 8 m): alas, lomos de avión, plataformas, aparcamiento;
   - lo alto (19,4 m, `TERM_H` en [src/city/city-grid.js](src/city/city-grid.js)): la cubierta de la terminal. Está tan arriba para que no se suba sin querer desde el circuito de PÍXEL; todo lo que llega a ella sale de ese número.

   La locura (el avión que despega) es el cuarto nivel. Lo alto se recorre deprisa y se baja saltando a otra zona.
2. **Una zona de velocidad casi vacía por mapa:** explanada abierta con una sola cosa grande por celda, sin relleno, sin enlaces ni calles por dentro. En el aeropuerto es la plataforma (las pistas), y a ella se cae desde la cubierta.
3. **Lo alto conecta zonas:** sube desde una (las rampas de salidas en llegadas) y aterriza en otra (los trampolines del borde sur de la cubierta acaban en la plataforma; los camiones de intercepción del borde de la plataforma, en el avión que rueda).
4. **Menos es más en el centro, detalle en los bordes:** como mucho tres rompibles de relleno en el interior de cada celda del aeropuerto. El mobiliario (farolas, bancos, paradas, herramientas, contenedores) va pegado al borde, a más de 12 m de las entradas.

## 14. Colisiones honestas: lo que ves es lo que choca

1. **Nada choca si no se ve, y todo lo que se ve choca** (salvo detalles finos como ruedas o cables). Una caja de colisión que llega al suelo debajo de algo que está en el aire es un muro invisible.
2. **Lo que está en alto es una losa** (`y0` en la caja): solo es suelo o pared a su altura, y por debajo se pasa. Ejemplos: alas, fuselajes, estabilizadores, pasarelas telescópicas, la cubierta. `groundH(x, z, y)` y `blocked` lo tienen en cuenta. Las altas y anchas (`y0` de 12 m o más y 12 m de lado: la cubierta, las naves, la autopista) son además **techo** (`ceilHit`): si subes por debajo, el coche se da y cae; a lo alto solo se llega por sus rampas, sus barras o los huecos.
3. **Las rampas que pasan por encima de una calle son colgadas** (`hang`): se dibujan como una losa con pilares a los lados y por debajo se pasa.
4. **Un vehículo con rampa no tapa su propia entrada:** la cabina de los camiones escalera va al lado, nunca delante.

## 15. Aviones: subida clara

1. **Cada avión aparcado tiene tres subidas:** una rampa detrás de la cola que llega a ras del lomo (y su barra te engancha sola) y una rampa pegada al borde de salida de cada ala. Las rampas llegan a la superficie sin hueco: subir no debe exigir un salto preciso.
2. **Cola doble:** las derivas van en las puntas del estabilizador para dejar libre la línea del lomo.
3. **El avión que se mueve se espera:** el avión de carga para 20 s en la cabecera, con un camión escalera pegado al ala y una rampa de embarque hidráulica detrás de la cola. La rampa está plana mientras el avión pasa por encima y sube cuando para. **Sus choques son los que se ven:** el ala va en tres tramos y por debajo se pasa; solo paran los motores y las ruedas.

## 16. Circuitos del mundo

El menú del globo es la CIUDAD y nueve circuitos por el mundo ([src/race/circuits.js](src/race/circuits.js), motor común en [src/race/race.js](src/race/race.js)). El aeropuerto no sale en el menú porque es el norte de la CIUDAD, y el circuito urbano se ha quitado.

1. **Un circuito es un trazado cerrado**, definido por esquinas `[x, z, radio, altura]` en orden de marcha. Una esquina alineada con sus vecinas es un punto de paso y solo sirve para dar altura (la escalinata de la pirámide, el tablero del puente). Todo cabe en ±250 m.
2. **Carrera de 3 vueltas contra 9 rivales**, con salida en parrilla de dos columnas (tú, el 10º y último) y semáforo, puesto en directo, récord de tiempo total y de vuelta y medalla por circuito (§18.12). P vuelve a empezar la carrera (en carrera **hay que mantenerla medio segundo**, con su aviso en pantalla; en el semáforo y en la meta es al instante; en el móvil, su botón está encima del menú) y O vuelve a la pista. **El cronómetro cuenta tiempo real**: la cámara lenta de un choque se ve, pero no regala décimas. **Desde la segunda carrera corres contra tu fantasma** ([src/race/race-ghost.js](src/race/race-ghost.js)): tu carrera más rápida de ese modo, con el coche que llevabas, translúcida. No choca ni cuenta para el puesto, y se apaga a menos de 18 m de ti y cerca de la cámara, para no tapar el coche. Se guarda una por modo, en `driftflip.fantasma.…`.
   - **Copas de clase**: cada circuito tiene además una copa por clase de coche (deportivo, truck, de calle y rarezas; la de rally se quitó con su clase y sus récords siguen guardados sin enseñarse). En la copa, los nueve rivales son de esa clase y tú corres con el último coche que montaste de esa clase. Es prestado: al volver a la ciudad o a una carrera libre llevas otra vez el tuyo (`cupCar` en [src/race/race-enter.js](src/race/race-enter.js)). Récords y medallas van aparte (`id|clase` en `driftflip.circuitos`). Si cambias de clase en el taller durante la copa, la carrera pasa a ser libre y el que has elegido pasa a ser el tuyo.
3. **Cada circuito tiene su luz** (§17.4) y **su mecánica estrella, que no se repite en otro circuito**:

   | Circuito | Mecánica estrella | Gran momento |
   |---|---|---|
   | Costa Azul | Túnel con muros de wallride (techo a 13 m: a 7, al subir por la pared el coche se metía en él) | Yates en fila desde el pantalán |
   | Tokio Bahía | Autopista elevada con valla holográfica | Bajada por el parking de neón |
   | Sabana | Ñus que cruzan la pista y te lanzan | Río saltado sobre los lomos de los hipopótamos |
   | Río | Tejados de la favela como cajones | Los arcos con su tranvía |
   | Capadocia | Chimeneas de roca de pilar en pilar | Cestas de globo flotando sobre la pista |
   | Yucatán | Lianas: cables sin postes | La pirámide y el salto del cenote |
   | Sídney | Los dos arcos del puente, que se grindan | Conchas blancas como cuartos de tubo |
   | Everest | Nieve: poco agarre (`grip`) | Cables del teleférico y trampolín de esquí |
   | Gran Muralla | Almenas: la barrera del circuito, con su barra | Torres con tejado para atajar y tramos rotos |

4. **Los elementos se colocan a lo largo de la pista** (`K.kick`, `K.kick2` (rampa doble: pequeña a un lado y grande más adelante en el otro), `K.rail`, `K.route`, `K.pad`, `K.leap`, `K.funbox` con `s` en metros). Las rampas hechas a mano no son todas iguales: hay grandes (10×8×2,8), normales (9×7×2,2) y dobles. Los del circuito son los momentos a mano; las rectas libres se rellenan solas (§18.3). Los rivales toman los saltos sobre huecos (`all`) e intentan los saltos de fe de los atajos (`K.leap`).
5. **La pista elevada es una cadena de tramos de rampa** de 4 m girados que hacen de suelo, con pared o pilares hasta el suelo. Caerse está casi descartado por la barrera (§18.1); si pasa, te rescata (§18.6).
6. **Lo que se mueve en un circuito es una caja dinámica** (`dyn`): hipopótamos, cestas de globo y tranvía son losas que suben, bajan o van y vienen. Los ñus y los hipopótamos no frenan, te lanzan por los aires y suman al combo.
7. **Cada circuito tiene su semilla** (`c:` + id) y su diorama en el globo con el trazado real en miniatura.
8. **El globo del menú es la Tierra de verdad** en vóxeles ([src/menu/earth.js](src/menu/earth.js): tierra de Natural Earth a medio grado, biomas y cordilleras a grandes rasgos). Cada circuito está en su país, más o menos (Costa Azul algo mar adentro; el circuito de nieve está en el Everest y no en los Alpes, donde no cabía junto a Costa Azul; por dentro sigue siendo `alpes`). La ciudad es una isla en mitad del Atlántico, el doble de grande que el anillo de un circuito (y su anillo, también al doble). Las flechas van hacia el este, dando la vuelta al mundo desde la ciudad.
9. **Cada sitio es un anillo pintado en los propios vóxeles del globo** ([src/menu/selector.js](src/menu/selector.js)) con un rombo de luz pequeño encima: se funde con el terreno y se aviva al pasar por encima o elegirlo. Al elegirlo, su maqueta ([src/menu/marks.js](src/menu/marks.js): bloque en estratos, monumento, mini-circuito y cochecito) aparece flotando encima como **holograma** ([src/menu/holo.js](src/menu/holo.js)); sin trazado flotante encima. Es casi opaca y con luz, algo teñida del color del sitio, con barrido suave, silueta de color, cono de luz desde el suelo y giro lento; la maqueta es una isla flotante de columnas con contorno irregular, costa, estratos y detalles en el borde. **La maqueta de la ciudad** ([src/menu/marks-city.js](src/menu/marks-city.js)) es el doble de grande y es la ciudad de verdad en miniatura: la cuadrícula de 7×7 con sus calles y el mar del carguero (celda de 1,9, alturas exageradas y girada 180°, sin espejo), cada zona con lo suyo (parque con half pipe, aro y demás piezas; rascacielos singulares en su celda; Hongyadong con la pagoda, pasarelas rojas y el dragón de los drones encima; urbanización Jardín; polígono con la grúa imán; puerto con canal, grúas STS, faro, ballena y megacarguero) y lo que se mueve (barra infinita, monorraíl con su tren, gran bicho, dirigible, torre giratoria y tráfico). Si la ciudad cambia de forma visible, la maqueta se actualiza con ella.
10. **El globo va a medio vóxel** (el doble de cubos por lado; la máscara de tierra es de medio grado, justo un vóxel) y se dibuja como una sola malla con solo las caras visibles.
    - **De cerca se parece a la Tierra** ([src/menu/earth-detail.js](src/menu/earth-detail.js)): ríos y lagos con su vega, ciudades con torres, volcanes, árboles sueltos cada uno de su verde, campos de cultivo, arrecifes en el trópico, espuma en la costa y hielo a la deriva. Va en los propios vóxeles, en su hilo, sin piezas aparte; cerca de cada sitio el terreno sigue despejado.
    - **Y tiene vida** ([src/menu/globe-life.js](src/menu/globe-life.js)): monumentos en miniatura (fusionados en una malla), barcos con su estela, ballenas y humo en los volcanes. Es paisaje: no se elige ni compite con los circuitos, así que un monumento nuevo va lejos de sus anillos.
11. **El cielo del menú es del sitio elegido** ([src/menu/skyfx.js](src/menu/skyfx.js)): toma la luz de su circuito (su estilo: atardecer en el Everest, niebla en la Muralla, noche de neón en Tokio…; la ciudad, la de siempre), por él vuelan cosas del sitio (ballena en la ciudad, gaviotas y avioneta con pancarta en Costa Azul y Sídney, helicóptero en el Everest, globos en Capadocia y la Sabana, flamencos, guacamayos, cometas en la Muralla, dirigible de neón en Tokio, parapentes en Río) y un cartel flotante con tu medalla y tu mejor tiempo, o SIN CORRER y el tiempo del oro.
12. **La segunda vez que se va al mundo, los circuitos se añaden uno a uno** ([src/menu/globe-film.js](src/menu/globe-film.js)): la primera visita solo tuvo la CIUDAD, y ahora un arco de luz sale de ella, cae en cada sitio con un haz y una onda, su maqueta se enciende en holograma y sale su nombre. La onda es el terreno mismo: bloques con rejilla y contorno de tinta que saltan al pasar el frente y se deshacen a trozos, como el holograma de los barrios (§26). Nada de brillos difuminados. Al final se ven todos. Dura unos 15 segundos, se ve una vez y cualquier toque o tecla la salta. Con movimiento reducido no sale. Para probarla: `?mundo`.
13. **El botón de sonido del globo va en la esquina inferior derecha** y mide lo que una tecla con su texto; las teclas de ayuda, y el aviso de saltar la animación, a su izquierda. En vertical va arriba, porque el póster ocupa la parte de abajo.
14. **Siempre se ve lo que falta por ganar** ([src/menu/world-select.js](src/menu/world-select.js)): arriba, los oros de gran premio que llevas (ORO n/9); dentro de un circuito, sus cinco modos con la medalla de cada uno. El nombre del modo nunca sale cortado: encoge o pasa a dos líneas. Tener los nueve oros (¡CAMPEÓN DEL MUNDO!) o medalla en los cinco modos de un circuito (¡CIRCUITO COMPLETO!) se celebra una sola vez, con la escena de la medalla (§18.12).

## 17. Estilo visual

1. **Voxel toon con contorno de tinta**, render pixelado a baja resolución y paleta pastel de mañana por defecto.
2. **Los estilos solo son horas del día y tiempo atmosférico** (los estilos artísticos se quitaron).
3. **El decorado estático se fusiona en pocas mallas** (`Batch`) y los rompibles van en su propio lote. Todo lo que se mueve también se graba en la repetición. La cámara de la repetición esquiva lo que se ve, tenga colisión o no (`src/drive/cam-occ.js` lo saca de las mallas al abrir la repetición): lo que se mueve tiene que ir en un grupo con `userData.dyn`, o la cámara lo tomará por fijo donde estaba. Un grupo `dyn` que en realidad está quieto (el aeropuerto entero) lleva además `userData.still`. **Las tomas se eligen por nota** (`src/photo/replay.js`): mandan los planos medios y generales, con cámaras fijas que giran, fijas del todo, azoteas, grúas y drones; de cerca solo un derrape y menos de 2 s.
4. **Cada circuito usa un estilo de la ciudad, y entre los nueve están los nueve estilos** (ninguno se repite y no hay estilos solo de circuito). El estilo se ajusta al sitio con `tune` (niebla, cielo, sol y luz del cielo del color del lugar) sin cambiar de nombre:

   | Circuito | Estilo | Ajuste |
   |---|---|---|
   | Costa Azul | Mediodía duro | Niebla de mar clara; sol a ~45° y rebote cálido del suelo para que las fachadas del pueblo no queden en sombra |
   | Tokio Bahía | Noche neón | Asfalto mojado que refleja el neón, farolas rosas, horizonte magenta y ventanas cálidas, rosas, cian y lila |
   | Sabana | Calima | Polvo dorado abajo y azul arriba; sol inclinado con sombras frías |
   | Río | Hora azul | Últimos minutos de sol: horizonte coral, morros en silueta violeta y farolas de sodio |
   | Capadocia | Pastel de mañana | — |
   | Yucatán | Nocturno lluvia | Selva verde de noche, con luna suficiente para leer los árboles, y antorchas |
   | Sídney | Actual | Cielo y mar más limpios |
   | Everest | Golden hour | Alpenglow: nieve rosa al sol y azulada en sombra, y faroles |
   | Gran Muralla | Niebla espesa | Niebla de amanecer, dorada y más abierta (se ven los montes), y farolillos rojos |

   **La foto y la repetición empiezan siempre con la luz de casa** (en carrera, la del circuito con su clima; en la ciudad, tu estilo). T pasa por los estilos como filtro y vuelve a NATURAL. Al salir se vuelve a la luz de casa, nunca a la de la ciudad. En el modo creador (J) el clima se elige con Y y la repetición lo mantiene al entrar y al salir; al dejar el modo creador vuelve la luz de casa.

   **El tiempo cambia poco a poco y deja huella** ([src/render/rain.js](src/render/rain.js) y el suelo mojado de `src/render/render.js`): primero se nubla, luego llueve, el suelo sigue mojado un rato y se seca. La lluvia son gotas en 3D que se inclinan con tu velocidad, salpicaduras de píxel donde caen y charcos en bloques que crecen y reflejan lo que tienen encima. `wet` moja (y quita agarre); `gloss` solo da brillo al suelo y no toca la conducción. De noche la lluvia trae rayos; la de tarde, solo en el ciclo dinámico, acaba en arcoíris con el golden hour.

   **El suelo nunca es un color liso** ([src/render/floor.js](src/render/floor.js)). `floorMat(material)` le pinta la textura en el sombreador, en bloques del mundo, sin una llamada de dibujo más. La llevan solas las capas de suelo de los lotes (ciudad y aeropuerto) y, a mano, el suelo base, las rondas, la cubierta y la pista, el arcén y el terreno de los circuitos. **Elige el dibujo por el color**: oscuro es asfalto (manchas grandes, algún parche y aceite), gris medio es hormigón en losas de 5 m, claro son baldosas de 2 m y verde es césped. Las rayas blancas y los colores vivos quedan limpios. **Pocos detalles y suaves**: bloques de 25 cm, grano apenas visible y nada de grietas, churretes ni motas; se probó con más y competía con el coche. En el asfalto claro de los circuitos es más suave aún, para que se lean los pétalos, el confeti y las rodadas.

   Cada clima deja su huella con `fl: [rocío, calor, sol bajo, arena]` en su estilo de `src/render/render.js`, y cambia poco a poco con el ciclo:

   | Clima | Suelo |
   |---|---|
   | Pastel de mañana | Rocío: manchas oscuras y chispas, sobre todo en la hierba |
   | Mediodía duro | Mica que destella y aire que tiembla a lo lejos (sin espejismo blanco: se movía con la cámara) |
   | Calima | Arena arrinconada junto al bordillo, con el eje barrido y rodadas (en los circuitos no: ya tienen su `cover`) |
   | Niebla espesa | Húmedo, con reflejos suaves (`gloss`) |
   | Golden hour | Reguero dorado hacia el sol |
   | Hora azul y noche | Más reflejo de neón (`gloss`) |

   Es solo dibujo: no toca el agarre. En calidad baja se quitan aceite, destellos y temblor.

   **Edificios, árboles y mobiliario llevan la misma textura que el suelo**, en la ciudad, el aeropuerto y los circuitos (`skinMat` y `skinAll`, en el mismo archivo): mismo bloque de 25 cm y mismo contraste, para que nada parezca de otro juego. También va por color: obra en paños con el pie algo sucio, madera con veta, copas con hojas y chapa azul casi lisa. Barras, rampas amarillas y avisos quedan limpios. Va pegada a cada malla, así que vale para lo que se mueve (el bicho, las grúas). Se quedan lisos los coches (`userData.car`) y lo que va en copias móviles: gente, banderas y pájaros. En la calima, además, todo coge polvo y se posa arena en los tejados.

   **El cristal refleja, pero es de dibujo** ([src/render/glass.js](src/render/glass.js)), en torres, casas, aeropuerto y horizonte. Es opaco: ni interiores ni huecos.
   - **Término medio**: ni color liso con brillos pintados (parecía cartón) ni espejo (demasiado realista). Reflejo suave del cielo y la ciudad, en bloques de medio metro y pocos tonos, y dos franjas de brillo en diagonal que cruzan la torre y se deslizan al moverte.
   - **Manda el color del barrio** (§2): el cristal se tiñe con el de su caja. Los casi negros se aclaran, para que no parezcan agujeros.
   - **Una fachada nueva** marca su caja de cristal con `B.pane(paños en x, paños en z)`, de menos de 10 m de alto (un piso por caja). Las ventanas sueltas se reconocen por el color (`WINDOWS`). Los edificios del horizonte no necesitan nada: sus plantas las dibuja el sombreador.
   - **Cuesta casi nada**: no añade llamadas de dibujo, y el reflejo (la ciudad vista desde el parque) solo se repinta cuando cambia la luz, una cara por fotograma.
   - Para comparar: `?cristal=0` (sin cristal), `1` (sin el toque de dibujo) y `2` (espejo).

   **Ninguna fachada se quema**: suelo y edificios pasan por un tope suave de brillo (`flSoft`), así que una pared blanca a pleno sol queda en crema con su dibujo. Solo se libran los circuitos con manto de nieve o arena, que sí deslumbran. Al tocar la luz de un clima, mira la torre blanca del centro desde arriba: si se ve lisa, sobra sol.

   **El mar también es de bloques** ([src/render/sea.js](src/render/sea.js)), en la ciudad y en los circuitos (cada uno con su color `water`): bloques de 1 m que suben y bajan por escalones, con canto y sombra, y que crecen con la distancia para que nada parpadee. Pocos detalles y grandes, como el suelo. Lleva crestas de espuma, espuma en muelles, cascos y pilares (`shoreTex` la saca de lo que toca el agua), el reguero del sol o de la luna y el reflejo de lo que tiene cerca (en la ciudad, salvo en calidad baja). Ríos, canal y charcas usan `calm`: rizado en vez de olas. Con cada clima cambia: más oleaje y gotas con lluvia, polvo en la calima, neones reflejados y espuma turquesa (plancton) de noche. Mar adentro saltan delfines y sale una ballena a respirar o a saltar (`seaLife`): solo se ven, no chocan ni puntúan. Dónde hay agua lo siguen diciendo `LOC.water` y `RACE.T.water`.

   **Los bichos grandes son personajes, no pilas de cajas** ([src/city/beasts.js](src/city/beasts.js)): el estegosaurio del parque y las ballenas se esculpen a rodajas redondeadas (`loft`), con lomo oscuro, tripa clara, ojos grandes con brillo y sin contorno entre rodajas. El estegosaurio gira la cabeza hacia el coche, parpadea y de noche o al rugir se le encienden las placas. Solo cambia el dibujo: el lomo plano a 16 m, las patas, las barras y el lomo de la ballena son los de siempre.

   **El cielo es del mismo mundo de bloques**: luna de vóxeles grande, con cráteres y halo de aros planos; sol con aros; nubes en bloques de tonos planos. Nada de manchas borrosas.

5. **El asfalto de los circuitos es claro**, de gris medio para arriba, como el suelo de la ciudad: la pista es lo que más se ve y nunca debe ser una mancha oscura, ni de noche. Las cintas del suelo (`ribbon`) miran hacia arriba (con `DoubleSide`, una cara de espaldas recibe solo la luz del suelo y se ve oscura).
6. **De noche, farolas** (`lamps`) cada ~30 m, alternando lados, con brazo sobre la pista y charco de luz en el asfalto, del color del sitio (o farolillos colgados: `lantern`).
7. **Los circuitos tienen el mismo nivel de detalle que la ciudad.** Cada uno declara su ambiente en `env` (en `src/race/circuits.js`) y `src/race/race-env.js` lo monta con su propia semilla (`id:ambiente`), sin gastar el azar del circuito, así que no mueve nada de lo que ya había:
   - **Suelo con vida**: manchas de otro tono y matas o piedras sueltas, nunca sobre la pista ni el agua.
   - **Cielo y fauna**: nubes vóxel que giran despacio y pájaros del sitio (gaviotas, buitres, fragatas, palomas, guacamayos, chovas, cuervos). Los que están posados junto a la pista echan a volar cuando pasa un coche (tú o un rival) y vuelven a posarse, como las palomas de la ciudad.
   - **Partículas alrededor de la cámara**, según el sitio: nieve, pétalos, polvo, luciérnagas o vapor de neón.
   - **Barcos** en el agua (veleros, ferris, lanchas, cargueros) por calles que no cruzan la pista.
   - **Tribuna con público** en la recta de salida, en el lado libre (sin agua, sin piezas ni atajos): gradas, vallas con anuncios, techo del color del sitio y gente que se mueve.
   - **Edificios como los de la ciudad**: bajo con escaparates (que brillan de noche), pilastras, cornisa y azotea con depósito, máquinas o antena con luz roja, elegidos por posición. Las montañas son escalonadas, más claras arriba y con nieve en la cima.

   Lo nuevo es decorado: no choca ni cambia la conducción, y el autotest de los nueve circuitos debe seguir igual.
8. **Decorado detallado por circuito** (`src/race/deco/<id>.js`, con el kit `src/race/deco/kit.js`). Se carga aparte con `import()` (`deco` en la definición del circuito), se precarga a los pocos segundos de arrancar y se monta sobre el circuito ya hecho. Hay pocas reglas:
   - Sale de su propio azar (`rngFor('<id>:deco')`) o de la posición, nunca de `Math.random`. Lo que deja de dibujar `circuits.js` sigue gastando el mismo azar que antes, para que no se muevan las montañas ni los rivales.
   - Lo que el detallado redibuja, `circuits.js` lo sigue dibujando en sencillo dentro de `K.lo(() => …)` (un lote aparte, `R.lo`, que se esconde cuando llega el detallado) y lo apunta con `K.lot(tipo, datos)` en `R.lots`: el detallado pone su versión en el mismo sitio, con el mismo tamaño y sin tocar sus colisiones. Las piezas comunes (árboles de cada clima, rocas, animales, mobiliario, ventanas, tejados y la torre de ciudad con detalle) están en `src/race/deco/lib.js`.
   - No tapa la pista, las piezas, los atajos (`R.keep`) ni la tribuna y los pájaros del ambiente (`R.envKeep`).
   - Lo que se puede tocar a menos de ~60 m de la pista devuelve su colisión (`solids`), que game.js suma al circuito (§14).
   - Las piezas repetidas (ventanas, árboles, coches, farolas, gente) van como instancias (`Prefab`), con un tinte por copia para que no haya dos iguales. A más de ~105 m de la pista se dibujan en versión simple.
   - Presupuesto: el circuito entero no pasa de los triángulos que dibuja la ciudad (~2,4 millones).
   - Luz: con un pueblo lleno de fachadas, un sol casi vertical deja todas las paredes en el tono oscuro. El `tune` del circuito baja el sol a ~45°, añade un tono intermedio (`grad`) y da al suelo un rebote cálido.
   - Lo que hay en cada circuito:

     | Circuito | Decorado detallado |
     |---|---|
     | Costa Azul | Pueblo de la Riviera en cuadrícula: calles, manzanas, hoteles frente al mar, villas, plazas, el casino, la iglesia, la noria, el puerto deportivo, el faro y colinas con pueblos |
     | Tokio Bahía | Torres con plantas, forjados, ventanas encendidas y apagadas, retranqueos, azoteas (depósito, máquinas, helipuerto, antena, valla de neón) y letrero vertical; pantallas gigantes que cambian de color; calle de puestos de comida con farolillos y gente |
     | Sabana | Acacias, baobabs, termiteros y rocas partidas; hierba seca y matas; elefantes y cebras; un poblado de chozas con cerca de espinos; un campamento de safari con porche, tiendas y todoterrenos |
     | Río | Favela con ventanas con reja (muchas encendidas), depósitos azules, varillas, otra planta, tendederos y antenas; torres blancas con balcones; paseo con palmeras, sombrillas, hamacas, quioscos y gente |
     | Capadocia | Chimeneas de hadas con vetas, sombrero de basalto, ventanas y puertas de cueva y palomares; viñas; álamos y albaricoqueros; un peñón-castillo excavado con casas de piedra; globos inflándose en el suelo |
     | Yucatán | Selva de varias alturas (ceibas, cocoteros, lianas) con helechos, plataneras y matas; estelas talladas con antorcha; ruinas cubiertas de selva |
     | Sídney | Torres de muro cortina y de retícula, con zócalo y azotea con jardín; el horizonte con franjas de ventanas; eucaliptos y jacarandas; parques con caminos, bancos, farolas y gente |
     | Everest | Abetos nevados; albergues de piedra con tejado de chapa de color, ventanas encendidas y leña; estupas, muros de piedras pintadas, banderas de oración, yaks, rocas y hielo; un campamento de tiendas y un monasterio con tejado dorado |
     | Gran Muralla | Pinos de copas planas, caquis, bambú y abetos; aldeas de casas de patio con tejado de puntas levantadas y farolillos; una pagoda de siete pisos; altares, bancales, rocas y hierba |

9. **El suelo cuenta dónde estás** (`cover` en `src/race/circuits.js`, [src/race/cover.js](src/race/cover.js)). Solo dibujo: no toca el agarre ni choca.

   | Circuito | Lo que cubre el suelo |
   |---|---|
   | Everest | Nieve casi por completo, con rodadas, algún claro de asfalto, montones junto a la barrera y nevada |
   | Sabana | Arena que se come la pista desde los bordes, con rodadas |
   | Capadocia | Polvo claro en los bordes |
   | Costa Azul | Arena de playa en el arcén |
   | Río | Confeti de carnaval |
   | Sídney | Pétalos de jacaranda |
   | Gran Muralla | Pétalos de cerezo |
   | Tokio y Yucatán | Mojados (`wet`), sin nada encima |

   - La capa se pinta en el sombreador, en bloques del mundo, sobre lo que mira hacia arriba (asfalto, suelo, tejados, copas): ni una llamada de dibujo más. **Barras, rampas, flechas y aros quedan limpios**, porque lo que se usa para jugar siempre se lee.
   - Se espesa hacia la barrera y se aclara en la trazada, para que se distinga la pista. Los montones van pegados a la barrera, con su propio azar (`id:manto`).
   - Las ruedas levantan lo que hay en el suelo (`spray`).

### 17.5 Textos de acción (`src/hud/hud-fx.js`)

- **Un solo mensaje protagonista** (truco, combo cobrado o combo perdido), inclinado y a la izquierda: nunca en el centro, que es del coche y de la trazada. Debajo, el combo en marcha y el derrape.
- **El color es la dificultad**: blanco, amarillo (200), rojo (350) y negro con filo blanco (700 o récord). Los fallos van en gris con los puntos tachados.
- **Crece con el combo**: el multiplicador va en un estallido y la frase cambia: ¡FINO! (×3), ¡BRUTAL! (×5), ¡SALVAJE! (×8), ¡DE LOCOS! (×12) y ¡LEYENDA! (×17). La barra es lo que falta para cobrarlo.
- **Los avisos** van aparte, en una cinta pequeña arriba. El rojo es peligro o fallo; el récord, dorado.
- Solo se anima `transform`, `scale`, `rotate`, `translate` y `opacity`, y con movimiento reducido no hay golpes.

### 17.6 Jerarquía y ciudad que reacciona ([src/city/combo-city.js](src/city/combo-city.js))

1. **Lo que se juega destaca; lo demás se calma.** En la ciudad y el aeropuerto, los edificios, árboles y mobiliario pierden color, dibujo y contraste con la distancia (de 40 a 170 m) y por encima de unos 12 m, donde ya no se hace wallride. Lo hace `uFlCalm` en `skinMat` (`src/render/floor.js`), y la tinta de lo lejano se apaga antes. **Quedan vivos** las barras y rampas amarillas, los coches y todo lo que se mueve (`userData.dyn`: el bicho, las grúas, el monorraíl). Lo gigante que esté quieto y deba verse de lejos usa `hero`. Los circuitos no se calman: su color ya está ajustado a mano.
2. **El combo despierta la ciudad**, por escalones, para que cada uno sea un logro:

   | Combo | Qué pasa |
   |---|---|
   | ×3 | Se encienden las primeras ventanas y vuelve algo de color al fondo |
   | ×5 | Neones, farolas y pantallas, también de día |
   | ×10 | Cielo magenta, todo el color y la música a tope |

   Al cobrarlo aguanta un momento y se va despacio. Al perderlo, desde ×3, hay **un solo apagón** corto: nada de parpadeos. Con «reducir movimiento» no hay apagón y los cambios son más lentos; en calidad baja el cielo cambia menos.
3. Es una capa sobre la luz de cualquier hora y clima (`withCombo` en `src/render/render.js`). **Nunca toca lluvia ni suelo mojado**, porque de ellos depende el agarre. No sale en carrera, en la repetición ni con un filtro de foto; en el modo foto se queda como estaba al parar.

### 17.7 El menú del TAB ([src/menu/menu.js](src/menu/menu.js))

1. **Es el sitio de la información del juego.** Lo nuevo que haya que consultar (retos, rivales…) entra aquí como una sección más de la lista `ALL`, no como otro panel suelto. Una sección no se enseña hasta que funciona: nada de «próximamente».
2. **Una sección, una pregunta:** RETO, qué toca hoy; MAPA, dónde estoy y adónde voy; GARAJE, qué coche llevo; TROFEOS, qué he ganado y qué me falta (lo que falta se ve como hueco punteado); ÁLBUM, qué he visto; PILOTO, quién soy. Van en ese orden y al final MUNDO, que saca al globo. **Los circuitos se eligen solo en el globo**, para que se vea: no tienen sección en el menú.
3. **Territorios:** el mapa ocupa el hueco entero, sin listas al lado. La foto aérea manda: cada zona lleva solo un tinte y su frontera en su color (`ZCOL`), su nombre, y el emblema de su rival donde está en ese momento. Encima hay un botón invisible por zona, para el mando y el teclado. Si has vencido al rival, el territorio pasa a tu rojo y su emblema queda tachado (en el minimapa y en el carné, solo en rojo). El minimapa pinta las mismas fronteras y enseña dónde anda cada rival. El fantasma con el número del día marca la salida del reto; hecho, sale en verde con su visto. Lo que queda fuera del mapa jugable (descampado, campo, mar abierto) no se enseña: un mismo fondo de tinta con trama para todo. El mapa va apaisado (norte a la derecha) si la pantalla lo es y de pie si no. RETO apaga la ciudad en gris y enciende, levantados, los bloques por los que pasa el recorrido. GARAJE solo enseña los coches del jugador, y se pueden quitar (dos toques); los de fábrica están en el taller. TROFEOS cabe siempre sin desplazarse en apaisado: se mide por la altura de la ventana. Todo lo que se pulsa responde al pasar el ratón.
4. **Móvil primero también:** en vertical ocupa toda la pantalla, con los iconos abajo, al alcance del pulgar.
5. **Con el menú abierto el juego está en pausa y las teclas son suyas.** En carrera no salen MAPA ni GARAJE: la primera sección es **CARRERA** ([src/menu/menu-race.js](src/menu/menu-race.js)), que es la pausa. Enseña el plano con todos los coches, la vuelta, el puesto y los tiempos de medalla, y debajo lo que se puede hacer: SEGUIR (Intro), REINICIAR CARRERA (P), OTRO CIRCUITO e IR A LA CIUDAD.
6. **El historial** ([src/stats.js](src/stats.js), `driftflip.piloto`) solo suma cuando conduces tú: ni piloto automático, ni autotest, ni después de la meta.

7. **La llamada al menú y al globo** ([src/menu/globe-call.js](src/menu/globe-call.js)): con el taller ya presentado y tras unos segundos conduciendo libre, el botón TAB proyecta los circuitos en holograma y late. Al abrir el menú, la llamada pasa a MUNDO, con el mismo holograma pequeño al lado, hasta que se use: sin animación grande y sin quitar los mandos. Abrir el menú antes de tiempo no la gasta. Quien ya ha corrido un circuito o ha visto los circuitos añadirse al globo (§16.12) no la ve: **si MUNDO llama, es que no se ha ido nunca**, y al entrar sale esa animación. `?globo` la fuerza. Las maquetas de `public/icons/circuitos.webp` son las del globo, en su mismo orden: un circuito nuevo pide rehacer la tira.
8. **Una sola llamada holográfica a la vez**, cada una hasta que se use, y nunca en un duelo, un reto o una carrera: primero el taller, luego el TAB y el globo. Si todo brilla, nada llama la atención.

9. **La ficha de un barrio** ([src/menu/map-card.js](src/menu/map-card.js)): al pasar por encima de uno descubierto salen su jefe, si está vencido, tu récord y sus letras, en el rincón contrario para no taparlo. **Viajar se confirma:** el primer toque la deja puesta con VIAJAR y CANCELAR; viaja VIAJAR, Intro o un segundo toque en el mismo barrio, pero no un doble clic rápido. ESC cierra la ficha antes que el menú. Con el jefe sin vencer, el botón dice lo que viene después: «VIAJAR Y RETAR A…».
10. **Enseñar a viajar:** con dos barrios descubiertos lo cuenta CHISPA en su caja de diálogo (`viaja`, §25.12), sin quitar los mandos y dejando pulsar el mapa, hasta que se viaja o se pulsa SALTAR. Una manita señala un barrio en el que no estás y, abierta su ficha, el botón de viajar; la caja se pone en la mitad contraria. Se aparta mientras hay una ficha de barrio. Mientras habla, MUNDO no llama, salvo al llegar desde la llamada del TAB, que entonces espera él.
11. **Las letras por coger salen como letras**, no como cuadrados, y **la flecha de tu coche está siempre animada**, en holograma y con discreción: retícula fina, onda corta y brillo. Va encima del lienzo: el mapa no se repinta.
12. **Un barrio recién descubierto se estrena en el mapa** ([src/menu/map-reveal.js](src/menu/map-reveal.js)): la primera vez que se abre, la frontera a trazos se cierra con su color, el coche del jefe deja de estar a contraluz y la niebla se va. Segundo y medio, una sola vez y sin quitar los mandos. Con movimiento reducido no sale.
13. **Un barrio oculto responde al tocarlo:** su silueta da una sacudida y parpadea el cartel que dice cómo desbloquearlo.
14. **GARAJE enseña primero el coche que llevas** ([src/menu/menu-garage.js](src/menu/menu-garage.js)): en grande, girando sobre una plataforma de holograma, con su nombre y su clase. Se encuadra a su medida (`fitSpin`, en [src/car/car-shots.js](src/car/car-shots.js)): siempre entero y centrado en el recuadro, sea bajo o un camión, con la plataforma bajo sus ruedas. Son 60 fotogramas que se dibujan una vez y se copian: no se renderiza en 3D mientras se mira. Debajo, los guardados y huecos a trazos.
15. **Lo que el mapa esconde, TROFEOS tampoco lo cuenta:** jefes y barrios sin descubrir salen como «???».
16. **En RETO el fantasma recorre el plano en bucle**, con su estela, para ver por dónde se va y hacia dónde.
17. **Del ÁLBUM al mapa:** tocar una silueta sin cazar abre el mapa y responde su barrio (`zone` en `CAZA`): sale su ficha o, si está oculto, da la sacudida. Una pieza nueva de la caza lleva su `zone`, salvo que valga en cualquier sitio.

18. **Las secciones se pasan como páginas:** la nueva entra desde el lado hacia el que te mueves. La cabecera enseña las teclas que valen (W S y ESC) solo con teclado.
19. **La primera vez que se abre una sección que lo necesita, una línea dice para qué sirve** ([src/menu/menu-help.js](src/menu/menu-help.js)): va entre la cabecera y el contenido, sin tapar nada, y no vuelve a salir. MAPA, RETO, ÁLBUM y PILOTO ya se explican solos.
20. **Todo lo que se puede pulsar responde:** se levanta al pasar por encima y se hunde al pulsar (la regla está junta al final de `src/styles.css`; un panel nuevo se apunta ahí).
21. **Cambiar de sitio lo cierra todo:** foto, cámara libre, repetición, modo creador, taller y piloto automático no viajan contigo, y ninguna tecla abre un menú por debajo de otro. JUGAR en el globo empieza siempre de cero, también en el circuito en el que ya estás; para seguir, VOLVER. Se comprueba con [src/test/flujos.js](src/test/flujos.js).

### 17.8 El álbum y la caza de fotos ([src/photo/album.js](src/photo/album.js), [src/photo/caza.js](src/photo/caza.js))

1. **Cada foto del modo foto se guarda sola** en este navegador (IndexedDB `driftflip`), entera y en PNG, y se ve en la sección ÁLBUM del menú. Ya no se descarga al hacerla: el aviso y el visor tienen DESCARGAR. Si no se puede guardar (sin sitio, modo privado), se descarga como antes y se avisa: una foto nunca se pierde en silencio.
2. **La caza** son 16 siluetas con una pista. Al fotografiar una, se rellena con tu foto. Se queda aunque luego borres la foto. No bloquea nada: es coleccionar.
3. **Solo cuenta lo que se ve.** `CAZA` da unos puntos de cada bicho; tienen que caer en el encuadre, sin edificios, árboles, otro bicho ni tu propio coche delante, y verse lo bastante grandes. En el estudio, en carrera o con lo que esté escondido, no cuenta. Tras añadir una pieza, haz su foto y mírala: si no la reconoces, sube `min` o `need`.
4. **El visor avisa** (A TIRO) de lo que aún no tienes, antes de disparar.
5. Algo nuevo y único en el mapa (un bicho, un vehículo, un suceso) es buen candidato a silueta. La parrilla es de 8 columnas: mejor de ocho en ocho.
6. **El estudio tiene sus propios focos** (`STUDIO_LOOK` en `src/render/render.js`): el coche se ve igual de bien vengas de la noche, de la lluvia o de la niebla. El foco principal va con la cámara. Un filtro (T) pone su color, nunca su oscuridad, y HORA no se puede tocar ahí. Al salir vuelve la luz que había.
7. **CALIDAD · PÍXEL o HD** (C). PÍXEL es el aspecto del juego y sale siempre por defecto. HD quita el píxel gordo sin cambiar el estilo: el trazo negro mide lo mismo en toda la foto, y con el ojo de pez se dibuja con más puntos, porque la lente amplía el centro. Al disparar se dibuja una vez más, más grande, y se reduce: 1440 de alto en horizontal y 1920 en vertical. Solo existe en el modo foto; al salir todo vuelve a como estaba.
8. **El coche es el protagonista de cualquier efecto.** En el BARRIDO corre el mundo y giran las ruedas, pero el coche sale nítido; con DESENFOQUE, también, salvo que toques otro punto para enfocarlo. El sombreador lo sabe por la caja del coche y sus ruedas (`photoCar` en `src/game.js`), sin una pasada más de dibujo.
9. **Los marcos** ([src/photo/photo-frames.js](src/photo/photo-frames.js)) son una sola función que pinta el visor y la foto guardada: lo que ves es lo que sale. Llevan el nombre del coche, su clase y el sitio.
10. **LUCES** cambia faros, freno y neón solo del coche y solo en el modo foto; la ciudad sigue con su hora. El encuadre, la inclinación y el punto de enfoque se reinician cada vez que se abre.
11. **Volar (N) y seguir desde ahí (Intro):** el coche aparece en el punto exacto de la cámara, mirando a donde miras, y cae si está en el aire. Dentro de un edificio sale por la cara más cercana; un tejado sin suelo pasa a aguantarlo. Anula el duelo o el reto en marcha, y en carrera no se puede: sería saltarse la pista.
12. **Los botones van en una columna a la izquierda, por grupos** (CÁMARA, LUZ, EFECTOS, IMAGEN), con GUARDAR arriba y OCULTAR y SALIR abajo. Son como subtítulos: texto blanco perfilado sobre una tira amarilla, sin caja ni sombra, para que mande la foto; lo que está activo va en negro. Cada uno lleva su tecla entre paréntesis (`data-k`), que sin teclado (táctil o mando) no se enseña. Un botón nuevo entra en su grupo. La ayuda de arriba dice solo los gestos y se va sola a los nueve segundos.

### 17.9 Los iconos ([src/hud/icons.js](src/hud/icons.js), `src/icons.webp`)

1. **Todos los iconos 2D salen de una sola imagen** de 10 × 9 celdas de 128 px. En el DOM se ponen con `icon('map')` y en un lienzo con `drawIcon`. Nada de SVG sueltos ni de símbolos de texto (♥, ✕, ▶) en los botones.
2. **Son pegatinas de manga**: relleno blanco, acento rojo y contorno negro grueso, para que se lean igual sobre blanco, negro y rojo. No se tiñen: el estado (elegido, apagado) lo da la caja o un filtro gris.
3. **Los números los escribe el juego**, no la imagen: el día en el fantasma del reto. Las medallas van sin número: el color ya dice cuál es. En TROFEOS, un rival vencido se enciende en su color; no se tacha.
4. **Las siluetas de la caza** son solo un molde (`mask`): su color lo pone el CSS.
5. **Llevan mucho detalle**, así que en pantalla no bajan de unos 22 px, salvo las flechas y la X.
6. Uno nuevo va en una celda libre o en una fila más (y entonces cambian `ROWS`, y el `8` y el `900%` de `x-i`).

### 17.10 El HUD al conducir

**Prohibida la raya de color en el lado izquierdo** de cualquier cuadro, cartel o aviso: fondo tinta con forma inclinada, y el color, en el texto, el icono o la sombra.

1. **Cada esquina, una cosa:** abajo a la izquierda, velocidad y turbo; arriba a la derecha, minimapa con el reloj pegado debajo; abajo a la derecha, los botones. Encima de la velocidad, unos segundos, el título de la canción que entra (§28). Arriba a la izquierda no hay nada en la ciudad (en carrera, la escalera de rivales).
2. **Velocidad y turbo son una sola placa** ([src/hud/speedo.js](src/hud/speedo.js)): el número es la velocidad y las barras, el turbo. Blanco carga, amarillo ya se puede soltar, rojo está al máximo, gris toca esperar y azul claro es rebufo.
3. **El reloj** es el icono del cielo (sol, luna, lluvia, niebla o calima), la hora, el momento y una franja con los colores del día y su marca. Nada que parpadee: un punto rojo parece un botón de grabar.
4. **Los puntos, los récords y las letras no están siempre en pantalla.** Los puntos salen en el combo, los récords en el menú, y la palabra de las letras solo unos segundos al coger una: sale en grande arriba, con huecos en las que faltan, y la nueva llega volando a su sitio ([src/hud/word-fx.js](src/hud/word-fx.js)). **Al coger una letra, manda la letra:** hasta que se va la palabra (`body.letra`) solo quedan la velocidad, el minimapa y los botones de abajo. Se apartan trucos y combo, avisos, tarjetas y barra del duelo, daños, el nombre del barrio, los bocadillos, el emblema del jefe y la flecha. El aviso o la tarjeta que llegue mientras tanto sale después. Un aviso nuevo cumple la regla con llevar la clase `hud`.
5. **Los carteles de los rivales son una placa de tinta lisa:** el color del jefe va en su emblema y su nombre, nunca en una raya vertical en el borde izquierdo, que parece una plantilla.
6. **Botones:** en ordenador hay tres: la cámara, el taller, del mismo tamaño, y más grande el menú, en la esquina. El mapa está dentro y repetirlo sobraba, aunque la tecla Z sigue. En el móvil el del mapa va pegado a la cámara, porque mantenerlo pulsado reinicia. El mapa (Z) abre el menú por MAPA y no corta un duelo; en carrera, donde no hay mapa de la ciudad, abre el globo, y con volver se sigue la carrera. En la ciudad, al globo solo se va desde MUNDO, dentro del menú. **Con CERO vencido se suma el del dron** (X, §30), entre la cámara y el taller; en el móvil va encima del menú, en el hueco de reiniciar, para no pisar el velocímetro. Lo demás no se añade aquí: se entra por el menú (ajustes en el engranaje de arriba) o con su tecla.
7. **La llamada al taller** ([src/hud/garage-call.js](src/hud/garage-call.js)): el botón proyecta coches en holograma y su G late (en el móvil y con mando, su icono) hasta que se entra en el taller. **Sale siempre al ganar a CHISPA**, y entonces es CHISPA quien te manda abrirlo (§25.12); entrar antes en el taller no la gasta. Solo se ve yendo libre: nunca en un duelo, un reto o una carrera. Quien ya tiene coches guardados no la ve.

### 17.11 El taller en la ciudad ([src/car/garage-view.js](src/car/garage-view.js))

1. **Se abre girando:** la cámara va en 0,8 s, por el lado corto, desde donde esté hasta los tres cuartos delanteros del coche, algo desde arriba. Arrastrar la suelta. **El coche cabe entero entre los dos paneles:** la distancia sale del hueco que dejan y del tamaño del coche montado (`fit`), así que en una ventana estrecha o con un autobús la cámara se aleja sola.
2. **Nada tapa el coche** ([src/render/portal.js](src/render/portal.js)): la cámara no se aparta de los edificios. Si algo se interpone, se abre un hueco redondo con el borde de holograma y se ve el coche con lo que tiene detrás. Es solo dibujo: no rompe ni mueve nada, y solo cuesta mientras algo tapa.
3. **La primera vez** ([src/car/garage-intro.js](src/car/garage-intro.js)) se enseñan las cuatro clases en unos 6 s, sin mandos: se enciende su botón, su marco se proyecta en holograma hasta rodear el coche ([src/car/holo-beam.js](src/car/holo-beam.js)) y pasan sus coches por la plataforma. Vuelve tu coche y no se guarda nada de lo enseñado. Es siempre después de ganar a CHISPA, y al acabar te pide que le des a ALEATORIO (§25.12): antes, la G abre el taller sin nada de esto y no lo da por visto. Quien ya había entrado en el taller con el parque abierto no la ve; `?taller` la fuerza.
4. **ALEATORIO es el botón grande** y DESHACER, un icono en un cuarto de la fila. Su texto no cambia nunca, tampoco al pulsarlo. Tras la primera vez, un holograma lo señala hasta que se usa.
5. **Para quitar los mandos un momento** se añade una condición a `LOCK` ([src/input/keys.js](src/input/keys.js)): vale para teclado, mando y táctil.
6. **Dos paneles iguales, de 320 px**, para que el coche tenga sitio. Si un nombre no cabe, se acorta o baja a una segunda línea; el panel no se ensancha.
7. **Cinco pestañas:** carrocería (con aero e interior), ruedas, pintura (con serigrafía), luces, y motor y efectos. Cada pieza ocupa una línea: los colores solo abren su paleta en la fila elegida, y no salen las filas que no harían nada (el tono del segundo color sin segundo color, las del neón si nada lleva neón). La cámara gira al lado del coche donde está la pieza elegida.
8. **Las pestañas y los códigos DF-… van aparte:** `TABS` ordena lo que se ve y `ORDER` ([src/car/classes.js](src/car/classes.js)) los códigos. `ORDER` no se reordena nunca, o los códigos ya compartidos dejarían de valer.

9. **Las ruedas son círculos de píxeles** (`wheelGeo` en [src/car/car.js](src/car/car.js)): neumático y llanta a escalones, también las de repuesto. Ni cuadradas ni lisas: un círculo perfecto no pega con un coche hecho de bloques.

### 17.12 Los vehículos del mundo ([src/city/modelos.js](src/city/modelos.js))

1. **Ningún vehículo es un cubo con ruedas.** Coches, taxis, autobuses, camiones, aviones, helicópteros, trenes y barcos salen de `modelos.js`, y los comparten la ciudad, el aeropuerto y los circuitos. Uno nuevo se añade ahí y se coloca desde su zona, no se dibuja con cajas sueltas.
2. **Lo que se reconoce de lejos va primero:** la silueta (capó, morro en escalones, proa en punta), los cristales y las ruedas. Después, faros, espejos, parachoques, puertas y matrículas.
3. **El modelo solo dibuja.** No pone colisiones ni gasta azar: las cajas, suelos y barras son de quien lo coloca. Los techos y lomos por los que se rueda van lisos y a su altura de siempre.
4. **Lo que sobresale lo hace 3 cm o más;** con menos, parpadea de lejos.
5. **Los que solo se ven de lejos o a montones van con `simple`** (silueta, cristales y ruedas). El detalle entero es para los que se tienen al lado.

### 17.13 Proyecciones holográficas ([src/car/holo.js](src/car/holo.js))

1. **Son las firmas de los jefes, para tu coche** (§20.10), con el mismo motor ([src/rivals/rival-fx.js](src/rivals/rival-fx.js)): bordes encendidos, dibujo en el suelo y estela. Valen para las cuatro clases y se guardan con cada coche.
   - **Son el primer regalo de CERO** (§30): hasta vencerle, EXTRAS no sale en el taller y no se puede llevar ninguna. Después vale lo de abajo.
2. **Las 16 de los jefes se ganan venciéndoles,** Son las únicas piezas con candado del taller. Se pueden ver al pasar el ratón, pero no llevar. Un código compartido no las regala.
3. **Las 20 libres** están en [src/car/holo-signs.js](src/car/holo-signs.js) y los nombres en [src/car/holo-list.js](src/car/holo-list.js). Ninguna repite la idea de un jefe. Una nueva va al final de la lista, porque el orden va en los códigos DF-….
4. **Van en EXTRAS, con los drones** (§30): un recuadro oscuro y neutro, a la vista en las cinco pestañas desde que se vence a CERO. Al abrirlo, la lista deja sitio a dos apartados, HOLOGRAMAS y DRONES. Con las flechas se llega bajando de la última fila. En el móvil es un botón junto a ALEATORIO.
5. **Conduciendo no te tapa:** se ve a medias y se desvanece cerca de la cámara. En cada truco tiene su momento cumbre. Luce entera en el taller, parado, en las fotos y en las repeticiones. Persiguiendo a CERO y en las películas no sale.
6. **ALEATORIO no la cambia,** y los coches de la ciudad no la llevan.

## 18. Circuitos: premiar el truco, no castigar el error

Un circuito es una pista divertida: **todo lo que hay en el borde y en la recta es para hacer trucos y combos, y equivocarse casi no cuesta nada.** No hay puntos ni clasificaciones de trucos: el truco da **velocidad** y **acceso a atajos**.

1. **Barrera en todo el borde, sin muros de cara** ([src/race/race.js](src/race/race.js), `R.edge`):
   - **Parapeto bajo con barra** encima en las rectas (se grinda de punta a punta). Cada circuito puede vestirlo (`barrier: { col, h, merlon }`; en la Gran Muralla son las almenas).
   - **Pared de wallride** (roja y blanca, 5 m) en el lado de fuera de cada curva cerrada. Si llegas abierto, subes a la pared en vez de chocar.
   - **Valla holográfica** de 5 m donde abajo hay vacío o agua (tramos elevados, huecos, orilla). Te devuelve a la pista con un destello, no con un golpe, y no tapa el cielo.
   - La barrera **desvía, no frena**: te deja en el borde y te endereza hacia la marcha, con chispas si llegas fuerte.
   - **Solo se abre donde una ruta sale de la pista** (ramal, tejado, pantalán) o donde el circuito lo pide (`K.open`).
2. **Ningún muro de frente**: nada sólido dentro de la pista sin una rampa o un cajón que lo convierta en truco.
   - Rozar el costado de una rampa o de una barra casi en paralelo hace resbalar, no para el coche; llegar de frente a la punta de una barra tampoco es un choque. Vale también en la ciudad.
   - La rampa de entrada de un cajón cubre también sus rampas laterales, y las rampas obligatorias van de barrera a barrera: no hay hueco por el que caer sin querer.
   - La barra de la barrera se corta 34 m antes de un hueco, para que nadie llegue a él grindando sin rampa.
3. **Relleno automático cada ~35 m** (los cajones tienen rampa también por los lados, y en cuesta la meseta va a la altura del punto más alto para que ninguna rampa empiece por encima de ella y haga de muro): en las rectas que el circuito deja libres se reparten rampas con barra, barras dobles, cajones (`funbox`), saltos con acelerador, barras onduladas, **rampas dobles** (elegir la pequeña o la grande) y **barra alta y baja** (una baja en un carril y una rampa a otra alta en el otro). No se rellenan la meta, las curvas, los huecos, los momentos del circuito ni los pasillos de los atajos (`K.keep`).
   - Cada circuito reparte a su manera (`auto.pat`: peso de cada tipo; Tokio más barras, Sabana y Everest más saltos, Río más cajones) y viste el relleno con una pieza suya junto a la barrera, por fuera (`auto.deco`: sombrillas, letreros de neón, termiteros, casitas, chimeneas de hadas, estelas con antorcha, velas, muñecos de nieve, farolillos). Nunca en una abertura ni sobre el vacío.
   - El relleno tiene su propia semilla (`c:<id>:auto`): cambiarlo no mueve el decorado del circuito.
4. **El combo es turbo (con techo suave en circuito)**: al cerrar un combo de 120 o más en carrera, se convierte en empuje (turbo de nivel 1 desde 600 y de nivel 2 desde 2500). En circuito, la velocidad máxima encadenada se suaviza con resistencia progresiva desde 55 m/s y techo en 65 m/s (~234 km/h), y la distancia/FOV de cámara tienen tope (~92°) para que el coche siga viéndose grande y legible a máxima velocidad.
5. **Atajos para quien sabe: el salto de fe** (`K.leap` en [src/race/race.js](src/race/race.js), [src/race/leap.js](src/race/leap.js) y el personaje en `src/race/leaps/<actor>.js`, cargado aparte). Cada circuito tiene uno y **todos empiezan igual**: una rampa fuera de la pista y un punto exacto que acertar. Lo que cambia es el personaje que te atrapa y la secuencia, **exagerada y del tópico del sitio**. Mismos puntos de salida y llegada que los atajos de antes (tableros, tejados, cestas, lianas…), mismo pasillo (`K.keep`, o `keepRail` donde el de antes era barra), mismos `K.busy` y, con `occ`, lo que el de antes ocupaba en la pista para el relleno automático: así no cambian ni los elementos ni los rivales (`K.cut` y `cutX` siguen en el código, sin usar).
   - **La primera vez se explica**: antes de la rampa sale una línea con el lado, la velocidad y los segundos que ahorra; si vas bien lo dice la luz (`SAVES` en `leap.js`, medidos con `?autotest&atajos`: si cambia un salto, se vuelven a medir). Dos veces como mucho por circuito, y ninguna más cuando ya lo has acertado.
   - **Se elige**: un bastión fuera de la barrera (abierta solo a lo largo de él; con pilares si queda alto), con parapeto por fuera y en las puntas, un pórtico con «¿ATAJO?» y la velocidad justa (130 km/h) y una rampa girada hacia fuera. Saltárselo no cuesta nada.
   - **Se salta hacia fuera del circuito y a cielo abierto**: la diana (el personaje) queda bien fuera de la barrera y el vuelo no cruza la pista; nada hace de techo sobre la rampa. Si el bastión cae por dentro de una curva, se mueve a la recta (`at`) y se abre más la rampa (`ang`, .32 por defecto): en Yucatán, `at` 20 y `ang` .62. En Tokio la planta de arriba del parking está abierta sobre el bastión.
   - **El salto no se controla**: lo decide cómo llegas al labio, con la velocidad de antes de la rampa (la del cartel) y la línea. Vuela hacia una diana a `D` m (30 por defecto) de radio 3,2 m, más pequeña si `D` es más corto. La luz del pórtico y las barras de la rampa dicen, mientras llegas, si vas bien: verde acierto, rojo muy rápido, azul muy lento, ámbar mal apuntado; parpadea en rojo si el personaje está ocupado.
   - **Aciertas**: el personaje te atrapa y te lleva sin control, con cámara de cine de lado, y te suelta lanzado por la pista al final del atajo (38 m/s): «¡ATAJO!» y 1000 al combo con el nombre del atajo. Ahorra **unos 3–4 s** frente a ir por la pista (en Costa Azul, más corto, 1,7 s).
   - **Fallas**: das tumbos de vuelta a la pista `land` m más adelante (45 por defecto; 16 en Capadocia, donde 45 ya ganaba tiempo) a 24 m/s, y solo se lee el motivo: MUY RÁPIDO, MUY LENTO, TORCIDO u OCUPADO. No es un rescate: no se pierde el combo. Cuesta alrededor de 1 s y algo de velocidad.
   - **Los personajes**:
     - **Costa Azul · FLAMENCO**: flamenco hinchable en el agua; botes por los toldos de rayas de los yates y el corcho de una botella de champán te dispara a la pista.
     - **Tokio · GARRA**: máquina de gancho de feria colgada de un raíl de neón: te pesca, te sube, te lleva por encima de las torres y te deja caer.
     - **Sabana · ELEFANTE / ESTAMPIDA**: la trompa de un elefante te lanza al cuello de una jirafa, que te baja deslizando a lomos de una estampida de ñus.
     - **Río · CARNAVAL**: carroza con bailarina de plumas en lo alto de una torre de la favela; botes por tres surdos gigantes con batucada.
     - **Capadocia · GLOBO**: la cesta de un globo, que sube con el quemador; botes de globo en globo.
     - **Yucatán · SELVA**: hojas gigantes que se doblan y te lanzan de una a otra; salen volando tucanes.
     - **Sídney · CANGURO**: un canguro gigante te mete en la bolsa y da tres saltos de bote y una patada.
     - **Everest · YETI**: un yeti en un risco te hace bola de nieve y la lanza dando vueltas.
     - **Gran Muralla · DRAGÓN**: dragón chino de vóxeles: tirabuzones, el coche girando bajo su cuello y fuego por la boca.
   - **La secuencia** (`seq`, en [src/race/leap.js](src/race/leap.js)) es una lista de puntos entre la diana y el final: cada uno a una fracción de la línea del atajo (`f`) y a una altura (`dy` sobre la recta, `ga` sobre el suelo, `up` subida en el sitio), y cada tramo es un bote parabólico (`h`) o un tirón recto (`v`, con `ease`, `wob`), con vueltas (`spin`) y un suceso al llegar (`ev`) que suena y suelta partículas del sitio. `T` estira o encoge toda la secuencia: es lo que regula el ahorro (con unos 2,4 s fijos de vuelo y salida, T ≈ pista − 2,4 − ahorro). El dragón usa su propio vuelo en hélice.
   - **Los rivales también lo intentan**: cada uno decide al acercarse (la mitad de las veces) si el personaje está libre y tú no estás a menos de 230 m de la rampa; aciertan un 60 %. Mientras dura, no chocan.
   - Todo sale de funciones del tiempo: la repetición pone al personaje con su modo y su tiempo (`snapWorld`), y el coche con lo grabado de siempre.
6. **Caer al agua o a un hueco es casi imposible, y si pasa no castiga el tiempo, sino el combo**: se pierde el combo y **un rescate vuela el coche de vuelta a la pista** unos metros más adelante (estela, aterrizaje con anillo de polvo, «¡DE VUELTA!») y sale a buena velocidad. También rescata al salirse de pista por tierra. Si te caes de un atajo, vuelves al punto de la pista que corresponde a lo que llevabas recorrido de él: caerse nunca adelanta.
7. **Saltos obligados con plataforma de velocidad** (`K.pad`) antes, para que no se quede corto nadie. Los ríos poco hondos se vadean (`fords`).
8. **Choques con rivales suaves y vistosos**: un roce lento (en la salida) no inicia un derrape y la cámara lenta sale como mucho cada 4 s, para que el pelotón no te clave. Frenan poco, pero sueltan chispas de los dos colores, trozos de pintura, anillo y destello.
   - **Rivales con carácter**: CHISPA toma todos los saltos y siempre hace truco, NEÓN grinda todas las barras, BRASA se te echa encima si vas a su lado y MENTA lleva la línea limpia. Detrás va el pelotón (RAYO, CICLÓN, COBRA, TITÁN y PÍXEL), cada uno por su carril y con ritmos escalonados. A más de 110 m del jugador los rivales no sueltan partículas. Como el jugador, un truco aterrizado les da turbo (llama de su color).
   - **Goma elástica suave**: el rival que va detrás del jugador aprieta (hasta +13 %) y el que va delante afloja (hasta −7 %), para que la escalera de rivales esté siempre a pocos metros.
   - **Ritmo por circuito** (`rivalK`): donde el coche gana mucho por el trazado (bajadas del Everest, rectas largas de Sídney y Costa Azul) los rivales van más rápidos. Se ajusta con el margen del piloto automático: sin trucos no debe ganar con cientos de metros de ventaja.
   - **Rebufo**: pegado detrás de un rival (3 a 22 m, en su estela) el aire empuja, y al segundo y pico salta ¡REBUFO! (turbo y combo). Mientras se carga, la barra de turbo se llena de REBUFO en blanco, salen líneas de velocidad en pantalla, estelas de aire alrededor del coche y el viento silba más agudo; al saltar, golpe propio: destello blanco, estelas hacia atrás y reventón de aire.
   - **BRASA avisa**: antes de echarse encima toca el claxon, suelta chispas rojas hacia ti y su placa de abajo se pone roja y parpadea.
9. **Aterrizar mal sigue la lógica de la ciudad** (no se cambia en circuito).
10. **El coche nunca se tapa y se lee lo mínimo**: en carrera todos los avisos salen arriba, pegados bajo el crono (`--l1` y `--l2` en `src/styles.css`), en una línea y de uno en uno; los trucos, a la izquierda; los rivales pegados, abajo. Un aviso dice solo lo que no se ve ya en otro sitio: nada de repetir en texto un choque, la vuelta que ya sale en el crono o la medalla que ya sale en su chip. Mejor un icono, un color o una cifra que una frase.
    - **El HUD de carrera es del juego**: semáforo de tres luces y número, puesto en placa roja inclinada (al adelantar suena un golpe, más fuerte y con acorde si te pones primero; si te pasan, uno sordo que cae; solo cuando el puesto se asienta 0,3 s), escalera de cinco filas (el líder y los que tienes alrededor) con la distancia en metros (en pantallas pequeñas no cabe: junto al puesto salen solo los metros que te saca el de delante) y escena de meta.
    - **Tras la meta ya no conduces** ([src/race/race-cam.js](src/race/race-cam.js)): el combo se cobra, el coche cruza a cámara lenta y sigue dando la vuelta el piloto automático (`AUTO.cruise`), sin sumar puntos, vueltas ni récords. Solo valen P (repetir), L (repetición) y los menús.
    - **La cámara deja de seguir al coche**: cámaras quietas a pie de pista, grúas y planos generales lo ven pasar, con cortes de 3 a 5 s. La primera, plantada pasada la meta, lo ve cruzarla. El sitio se elige sobre el trazado que viene, sin nada que lo tape. Lo que tapa (`occWarm`) se recorre a trozos durante la carrera para que no haya tirón en la meta.
    - **El cartel deja libre el centro**: bandas de cine, rótulo grande (META, ¡PODIO! o ¡VICTORIA!), clasificación de los diez a la izquierda (quien no ha llegado sale EN PISTA y su tiempo aparece al cruzar) y tu resultado a la derecha (puesto, tiempo, las tres medallas y lo que falta para la siguiente). En vertical, la lista va arriba y el resultado abajo. En el podio, cañones de confeti a los lados de la meta.
11. **Las rampas se leen de lejos**: toda rampa de salto lleva el labio grueso y los cantos en amarillo con brillo y sin niebla (§8.5), aunque su cuerpo sea del color del circuito. Las obligatorias (sobre huecos) llevan además flechas amarillas y rojas en el suelo delante y dos balizas amarillas en la barrera; en la Gran Muralla, con la niebla, son lo primero que se ve. El labio de la rampa hacia la que vas late con un halo amarillo que crece y se apaga.
12. **Medallas**: oro, plata y bronce por tiempo total (`medalTimes`). El oro de cada circuito (`gold`) se mide con el piloto automático (§18.14): hay que ganarle un 7 %, así que pide turbo, trucos o el atajo; conducir limpio sin trucos da plata. Plata y bronce, un 8 % y un 20 % más que el oro. Un circuito nuevo sin `gold` usa una estimación por el trazado hasta que se mida. La mejor medalla se guarda con los récords y sale en la tarjeta de meta, en la lista de circuitos (TAB) y en la ficha del globo. Al cruzar la meta con medalla, confeti de su color (más si es nueva).
    - **La medalla va por tiempo, no por puesto, y se dice**: en la parrilla, junto al crono, el tiempo del oro; en carrera, ahí mismo, la medalla a la que vas y lo que te sobra o te falta ([src/race/medal-pace.js](src/race/medal-pace.js)); en la última vuelta, si la siguiente está a tiro, lo que falta para ella; y en la meta, si ganas sin medalla, «1º, PERO A x S DEL BRONCE».
    - **El botón grande de la meta es el siguiente paso**: sin oro, A POR la medalla que toca con lo que falta (P); con oro, SIGUIENTE CIRCUITO (Intro), que lleva al próximo sin oro.
    - **Dónde se fue el tiempo** ([src/race/sectors.js](src/race/sectors.js)): tres barras en la tarjeta, una por tercio de pista, sin texto; hacia arriba y verde lo ganado, hacia abajo y rojo lo perdido frente a la medalla que toca (con oro, frente al oro). Suman lo que te falta o te sobra. El reparto entre sectores sale del ritmo del rival más rápido, no de los metros.
    - **Una medalla que ya tenías va deprisa** (`QUICK`, unos 2 s), en la meta y en el globo. La escena entera es para las nuevas.
    - **La medalla se enseña a lo grande** ([src/race/medal-show.js](src/race/medal-show.js)): tras el rótulo, un proyector la levanta como holograma en vóxeles, se vuelve maciza de un destello con su fanfarria (más larga cuanto mejor), rayos de corte duro y confeti, sale su nombre y vuela a su hueco de la tarjeta de resultado. Las tarjetas entran cuando echa a volar: nunca comparten pantalla con el nombre. P, L y Z funcionan desde el principio.
    - **Al volver al globo, se coloca en su sitio** ([src/menu/world-select.js](src/menu/world-select.js)): se abren los modos del circuito, la medalla se enseña otra vez y vuela al icono del gran premio o de la copa donde se ganó, que hasta entonces sigue como estaba. Sale también al repetir la misma medalla; con una peor que la guardada, no. Cualquier toque o tecla la manda directa. Con movimiento reducido no hay escena, en ninguno de los dos sitios.
    - **El rótulo de meta va en el centro de la franja**: la etiqueta japonesa se apoya en el borde y no cuenta para centrarlo.
13. **Salto de pared**: en una pared de wallride (curvas de los circuitos y borde de la ciudad), Espacio salta hacia la pista con un empujón hacia delante y suma ¡SALTO DE PARED! (+300), con su golpe propio: chispas y polvo amarillos contra la pared, destello amarillo y patada.
14. **Salida lanzada, parciales, última vuelta, aterrizaje perfecto, aros aéreos y aviso de rivales**:
    - **Salida lanzada en semáforo**: acelerar justo en la segunda mitad del segundo `2` del semáforo (`RACE.cd ∈ (1,55, 2,1]`, la zona dorada de una barra que se llena desde el `3`) da la salida perfecta: en vez de `¡YA!` sale **¡TURBO!**. **Al reintentar, el semáforo empieza en el `2`** (2,6 s en vez de 3,6) con la misma ventana de turbo; entrando al circuito, desde el `3`. Si fallas dice si fue pronto (se puede soltar y repetir) o tarde.
    - **Parciales por sector (`S1`, `S2`, `S3`)**: al cruzar cada tercio de vuelta se muestra la diferencia en décimas contra tu mejor vuelta (o contra el ritmo de Oro si aún no hay récord guardado), en verde si mejoras y en rojo si pierdes.
    - **Última vuelta (3/3)**: aviso **¡ÚLTIMA VUELTA!**, destello, pulso más vivo en los labios de las rampas y aumento de tempo/intensidad en `MUS`.
    - **Aterrizaje perfecto, *input buffer* y destello seguro**: `Q`/`E` guardan un buffer de 110 ms; al pasar el umbral seguro de aterrizaje del truco (82 %) salta un destello verde/oro; caer alineado tras un truco, en pendiente o tocando `Espacio` al tocar suelo conserva y empuja +14 % de velocidad (**¡ATERRIZAJE PERFECTO!**).
    - **Aros aéreos**: sobre la rampa grande de cada rampa doble (`K.kick2` y `dk`) gira un aro luminoso azul/amarillo que al atravesarlo recarga media barra de turbo, empuja en el aire y suma **¡ARO AÉREO!** (+300).
    - **Aviso de rivales y rebufo**: indicadores direccionales abajo (`◀`, `▶`, `▼`) para rivales pegados detrás (parpadeando en rojo si **BRASA** se acerca) y `▲ REBUFO` al entrar en la estela de un rival delante.
15. **Piloto automático para probar** (F9 en carrera): sigue la línea de NEÓN con las mismas teclas que un jugador y cuenta rescates, golpes fuertes contra la barrera, wallrides, atascos y rebufos. Con `?autotest` en la dirección recorre los nueve circuitos sin dibujar, prueba cada salto de fe tres veces: por la pista (el tiempo de referencia), acertando a la velocidad del cartel y fallando 8 m/s más rápido (sin rescate); los dos últimos salen en la línea de la rampa, unos metros antes, apuntando lejos delante (apuntar al labio hacía zigzaguear y fallar), y deja el informe en la consola (`[AUTO]` con los aciertos y fallos de los rivales, `[AUTO-ATAJO]`, `[AUTO-SALTO]`). `?autotest&atajos`: solo los atajos.

---

## 19. Rendimiento: crecer sin que pese

Lo que cuesta no es lo grande que es el mapa, sino lo que se dibuja en cada fotograma. Para añadir barrios o mapas sin perder fluidez:

1. **Las cajas van en un lote** (`Batch.box` en ciudad y aeropuerto, `Bat`/`Prefab` en circuitos). `src/core/boxes.js` las reparte por zonas que se recortan con la cámara y deja de dibujar las que miden menos de un píxel. Nada de un `Mesh` por adorno.
2. **Lo repetido se instancia por zonas** con `instancedZones`, nunca en un único `InstancedMesh` que cruce toda la ciudad: ese no se recorta nunca.
3. **Lo que se mueve se fusiona** con `rig()` (`src/core/rig.js`): una malla por material en vez de una por pieza. Lo estático de la ciudad tiene la matriz congelada; lo que se anime y no pase por `rig()` necesita `matrixAutoUpdate = true`.
4. **Dos caras de distinto color nunca comparten plano.** El lote separa solas las que coinciden (unos 3 cm), pero no arregla dos adornos del mismo tamaño en el mismo sitio. Las capas de suelo de hasta 7 cm no se comparan por profundidad: se pintan después de los edificios y de la más alta a la más baja, y cada píxel se queda con la primera que llega (`paintOnce` en `src/render/floor.js`). Así el suelo se pinta una vez y no tres. Quien dibuje la ciudad en un destino propio tiene que darle plantilla (`stencilBuffer: true`).
5. **Todo detalle nuevo baja con la calidad.** `RND.quality.level` vale 0 (completo), 1 (medio) o 2 (bajo); se prueba con `?calidad=0`, `1` o `2`. Nada que afecte a la conducción depende de ese nivel.
6. **Presupuesto por vista, a calidad alta:** hasta unas 700 llamadas de dibujo y 1,5 millones de triángulos en la peor vista de la ciudad.
7. **Los mapas grandes van en su propio trozo** (`import()`): el aeropuerto se baja mientras se monta la ciudad y se añade al final del arranque. Los carteles, pórticos y conos van en grupos por zonas que se ocultan de lejos (`AIR.cull`). Ahí mismo, lo pequeño y suelto de todo el mapa deja de dibujarse cuando ocuparía 2 o 3 píxeles (unas 100 llamadas menos en las vistas largas). Los rompibles (`makeBrkApi`) van por zonas de 300 m y no se dibujan a más de 220 m. Para no dibujar una malla desde `onBeforeRender` se usa `setDrawRange(0, -1)`: con 0 la llamada se hace igual.
8. **El arranque se mide.** Atributos de vértice de 4 en 4 bytes (nunca 3 sueltos) y consultas de choque con la rejilla (`GB`, `GS`) también al montar el mapa. Si `scripts/check.sh` tarda bastante más que antes en `smoke`, el cambio ha metido un atasco.
9. **Mientras carga se ve la pantalla de carga, nunca el juego a medias** (`#load` en `index.html`, [src/start/loading.js](src/start/loading.js)): el rojo con trama del menú, rayos, «ドリフト・フリップ» gigante, una franja de tinta con líneas de velocidad y la barra en blanco liso sobre tinta con la punta inclinada (nada de rayas rojas y blancas: parecen de Navidad). **El logo no se mueve**: lleva contorno de tinta y sombra dura blanca, y solo le pasan un brillo y dos destellos a saltos de píxel. Todo se anima con `transform` y `opacity`, porque el hilo principal está ocupado montando la ciudad. Lo que monte el arranque va entre los `await stage(…)` de `game.js`, y lo pesado que no necesite Three.js, en un worker (como el globo del menú, `src/menu/globe-worker.js`).
10. **Nada se compila con el coche en marcha.** Cambiar el número de luces recompila los sombreadores de toda la ciudad (0,2 s de parón): si algo se dibuja sin el coche, se enciende `STAND`, el suplente de su faro. En la primera partida, `WARM` (src/start/warm-city.js) prepara la ciudad a trocitos mientras aprendes a conducir.
11. **Lo quieto y lo escondido no cuestan** ([src/render/still.js](src/render/still.js)). Solo se rehace la matriz de lo que se ha movido, y lo que está oculto (`visible = false`) se pone al día cuando vuelve a verse: si necesitas la posición de algo oculto, pídela con `getWorldPosition`, no leyendo `matrixWorld`. Los grupos que solo hacen de hueso salen del recorrido del dibujo.
12. **Un trozo de malla, unos miles de triángulos.** `clusters` (`src/core/boxes.js`) parte cada lote por la mitad mientras las mitades pesen lo bastante, en vez de usar una cuadrícula fija: al unir el aeropuerto, la cuadrícula dejaba 70 mallas de cuatro cajas. Las fusiones sueltas de cada parte del mapa se juntan al final con `rebake` (`src/core/bake.js`).
13. **Lo que se mueve también se recorta.** Una `InstancedMesh` móvil con `frustumCulled = false` se dibuja siempre, aunque esté detrás o a un kilómetro: las que cuelgan del grupo del aeropuerto las recorta `cullCopies`; una nueva en otro sitio tiene que recortarse sola. El contorno de tinta se apaga a 130 m, donde ya no llega a un cuarto de píxel. Una reserva de copias (marcas de rueda, chispas, trozos) dibuja con `count` solo las usadas: las que están a tamaño cero cuestan lo mismo que las que se ven.

## 20. Rivales con territorio ([src/rivals/rivals.js](src/rivals/rivals.js))

1. **Un rival por zona y un coche normal cada uno**, sin ojos ni caras. La personalidad sale del coche, el claxon, el humo, cómo conduce y una frase corta ([src/rivals/rivals-data.js](src/rivals/rivals-data.js)).
2. **El choque de frente es la salida.** Nada de menús ni preguntas: cámara lenta y **presentación** ([src/rivals/duel-film.js](src/rivals/duel-film.js)). La cámara sube sobre el barrio, siempre con el recorrido entero en el centro de la pantalla y los rótulos arriba y abajo, fuera de él; el recorrido se dibuja en amarillo de la salida a la meta con sus piezas numeradas y baja al coche con 3, 2, 1, ¡YA! (unos 5 s; ESPACIO o un toque saltan a la cuenta atrás). La segunda vez contra el mismo rival, solo la cuenta atrás. El rótulo de arriba lleva el coche del jefe en 3D, sobre su color (§20.13). Mientras tanto el mundo espera y los dos salen juntos, mirando al recorrido. Con el fantasma del reto, igual; REPETIR sale sin esperas. Alejarse o cruzar el muro de su barrio (§24) lo anula sin castigo.
   **Encontrarle es fácil:** en su zona, su emblema y los metros que faltan se ven a través de los edificios, y en el minimapa se queda en el borde. Ir a una zona desde el mapa te deja en su pórtico, o a unos pasos si no cabe, con él parado a la vista: nunca a más de 60 m. Si delante del pórtico queda más lejos, se busca otro sitio del recorrido con la calle despejada y sin barras a menos de 3 m del camino, que te enganchan y pasas por encima de él (`meet`).
3. **Corren por recorridos grabados** con la física real ([src/rivals/rival-routes.js](src/rivals/rival-routes.js)). Si cambias piezas o calles de una zona, vuelve a grabar con `npm run build && node scripts/graba-rutas.mjs parque` (el nombre de la zona; sin él, todas). Un rival nunca atraviesa una pared ni espera subido a una barra.
4. **Siempre hay carrera:** aprietan si van por detrás y aflojan si se escapan. Conduciendo despacio se pierde; con una línea limpia se gana.
5. **En un duelo las barras no se rompen**, y el rival **sale siempre un poco por detrás y a un lado** (`line`), nunca delante tapándote el camino.
6. **Un territorio ganado no se pierde.** Cada cierto rato su rival vuelve a por la revancha, y perderla no quita nada.
7. **Al primero hay que chocarle, y te lo pide él:** hasta que le ganas, CHISPA te espera haciendo trompos, con un bocadillo («¡CHOCA CONMIGO!») y el claxon, sin flecha: esa solo sale con el duelo en marcha (§24.3). Al acabar la primera partida apareces a unos 30 m de CHISPA (`FIRST_BACK` en `game.js`), con él de frente y sitio para coger carrerilla. Si pasas de él y te alejas, a los 45 s sigue tu rastro y te golpea. **Al entrar en la ciudad desde el mundo o un circuito no hay nada cerca que empiece una carrera:** el fantasma no está hasta que te alejas 60 m de su salida, ningún jefe te reta ni te persigue en los primeros 40 m (salvo al acabar la primera partida o al viajar a un barrio: ahí el jefe te espera para eso, `meet`, y el choque vale desde el principio) y CHISPA no está delante (`aside`): espera haciendo trompos en un claro del parque, a la vista si no le has ganado y más apartado si ya es tuyo. Al chocar con él, la salida os pone a los dos en la línea de su circuito.
   - **Ningún duelo se queda en un suspiro:** si el circuito de la zona es corto, el duelo se alarga sin salir de ella. COBRA vuelve por la calle de la terminal (`BACK` en [src/airport/air-arenas.js](src/airport/air-arenas.js), pasos sin pieza) y TITÁN da dos vueltas (`LAPS` en [src/rivals/rivals.js](src/rivals/rivals.js)).
8. **CERO** solo aparece con todos los jefes vencidos, en la barra infinita. Quien ya se lo había ganado no lo pierde si luego llegan jefes nuevos (`won.lib`). No se le gana aguantando: se le alcanza con los acelerones de los trucos. **Habla en las dos fases** con el cuadro de §20.14, no con rótulos sueltos. Al ganarle da sus dos regalos (§30). En localhost, el 0 lanza el duelo y ESC lo da por ganado.
   - **Es un duelo final de dos fases.** Primero en la barra infinita de la ciudad (65 s). Al tocarle, huye volando y te lleva detrás a La Gran Vuelta, la del aeropuerto (75 s). Si pierdes en la segunda, se repite desde la segunda (`won.f2`), nunca desde el principio.
   - **En la segunda fase te quita el indicador de equilibrio.** Lo avisa al hablar, y al arrancar un agujero negro en 3D se lo traga en espiral ([src/rivals/bal-hole.js](src/rivals/bal-hole.js)): se pinta sobre la imagen acabada y dobla de verdad la pista y la barrita, nunca un dibujo plano de CSS. Va algo más abajo que la barrita, para no tapar el coche. Queda un rastro casi invisible (`body.hoyo`) y hay que mirar cuánto se inclina el coche, que se inclina casi el doble (`LIVE.blind`). Pasa siempre, también al repetirla.
   - **Cuando ya le tienes, se te escapa de un acelerón**: una vez en la ciudad y dos en La Gran Vuelta (`esc` en `PHASE`, [src/rivals/rivals.js](src/rivals/rivals.js)). Se encabrita y traga luz medio segundo, abre un agujero negro y saca unos 150 m más, vayas a la velocidad que vayas. Hasta gastarlos no se le puede tocar; al acabar el último, un rótulo avisa de que ya no le queda turbo. **El primero de la partida se ve en una película de 5 s** (se encabrita, estalla, te pasa al lado y vuelves a tu coche con él a unos 150 m); los demás salen en marcha, sin cortar el ritmo.
   - **El acelerón se dibuja a lo grande** ([src/rivals/boost-fx.js](src/rivals/boost-fx.js)): la carga es un punto negro que se traga la luz en espiral, al salir se abre un agujero negro, y detrás deja un túnel de anillos de luz por el que pasas y un chorro pegado a la barra. En blanco, cian, violeta y negro. Ningún anillo tapa la barra ni al coche del jugador.
   - **CERO lleva un agujero negro dentro del cero** ([src/rivals/cero-hole.js](src/rivals/cero-hole.js)): dobla la luz y se traga a los jefes vencidos, que caen en espiral en pequeño, con su coche y su color, y se estiran hasta desaparecer. Nada de confeti ni cuadrados de colores alrededor: solo los ceros, el agujero y los coches.
   - **Cada vez que caes en la barra persiguiéndole, cambias de universo** ([src/rivals/universe.js](src/rivals/universe.js)): la ciudad desaparece y aparece otro cielo, con un agujero negro gigante, que entra como un anillo de luz desde el frente. Son cinco y van rotando. La barra se redibuja en su color y siempre se ven ella, tu coche, CERO y sus metros. Si te caes, la ciudad vuelve enseguida para que veas dónde estás. Solo cambia el dibujo: los choques son los mismos.
   - En las películas (presentación, huida y victoria) el universo se abre alrededor de CERO y dura tres segundos.
   - Nada de cuadrados ni bloques en estos efectos: líneas finas, anillos y espirales. Con «reducir movimiento» no hay cambio de universo.
   - **Se explica con cine, no con textos** ([src/rivals/final-film.js](src/rivals/final-film.js)): tres películas hechas de planos (presentación, huida y victoria). La regla se ve: CERO salta girando, cae en la barra y sale disparado. Los rótulos son de una frase y nunca tapan al coche que protagoniza el plano. ESPACIO o un toque saltan a la cuenta atrás; al repetir en la misma partida, solo la cuenta atrás.
   - **En marcha, el aviso de Q y E** sale si llevas un rato sin saltar, y «¡VUELVE A LA BARRA!» si te has caído. CERO lleva su emblema y los metros, visibles a través de los edificios.
   - La cámara de cine va siempre sobre la barra o su calle: a los lados hay edificios.
   - **En una barra, la cámara mira igual a cualquier velocidad:** el punto al que mira viaja con el coche. Si se queda atrás, se inclina hacia el suelo al acelerar.
9. **Medición:** cada duelo se cuenta al empezar y al acabar (§27).
10. **Un jefe se reconoce de lejos por su firma**, un holograma a su alrededor que no se parece al de otro. Las formas están en [src/rivals/rival-signs.js](src/rivals/rival-signs.js) y lo que las pone en el mundo, en [src/rivals/rival-fx.js](src/rivals/rival-fx.js). El coche sigue siendo normal.
   - **Todas comparten el material:** bordes encendidos, líneas de barrido y color partido en rojo y azul. Cada una lleva además su dibujo en el suelo y su estela, con dos cortinas de luz.
   - **La de cada uno:** CHISPA, estrellas unidas por arcos eléctricos · NEÓN, túnel de formas de luz y ecualizador · BRASA, alas de fuego y corona · MAREA, olas a los lados y delfines por encima · RAYO, su nube de tormenta · PÍXEL, un marciano que revienta y se recompone · COBRA, la serpiente alzada detrás · ÓXIDO, tres engranajes · CICLÓN, un tornado sobre el techo · TITÁN, dos puños que golpean el suelo · MENTA, una flor abierta · FAROL, coronas de farolillos y dos coches falsos de luz · TURBINA, tres aros de álabes · HÉLICE, un biplano de luz · IMÁN, un imán y sus líneas de campo · CERO, tres ceros y un agujero negro (§20.8).
   - **Momento cumbre:** cada 6 s, al empezar su duelo y en cada truco, la firma se dispara un segundo.
   - **Nada tapa al coche:** lo grande va por encima del techo, detrás o a los lados, y lo que lo rodea deja libre el hueco del coche.
   - **Un jefe nuevo trae su firma**, su dibujo del suelo (`DF`) y su color. Caben 220 cajas (`N`).
   - Con «reducir movimiento» no hay fallos de señal ni cambio de universo. En táctil no se dibuja el color partido y el agujero negro se calcula con la mitad de pasos.
11. **Tienen que parecer conducidos.** En el aire van a la velocidad que pide su parábola con la gravedad del juego, y antes cogen carrerilla: ni flotan ni se arrastran por una barra. El recorrido se suaviza al cargarlo sin separarse más de 45 cm del grabado. Derrapan en las curvas, se inclinan, aplastan la suspensión al caer y solo hacen su truco si cabe entero en el salto. Quien espera, espera haciendo trompos. En un duelo, lo que un salto les hace correr de más lo devuelven en llano.
12. **Solo hablan los jefes de zona** ([src/rivals/car-talk.js](src/rivals/car-talk.js)): el tráfico, los aparcados y los rivales de circuito no llevan bocadillo nunca, para que un bocadillo signifique «aquí hay un jefe». El que te reta lleva el grande, con su frase (`call`); vencido, uno pequeño de dos segundos en el que te pide la revancha. En un duelo solo habla tu rival. **Un bocadillo se lee entero y limpio:** caben cuatro líneas y la chapa del nombre (`BUB`), y escribe su profundidad para que los contornos de lo que tiene detrás no lo crucen.

Se comprueba con `?autotest=duelos` (`&zona=parque-extra`, `&v=24`): `fallos` a 0; a `v=18` se pierden casi todos y a `v=24` se ganan varios.
13. **Toda carrera por la ciudad acaba en un cartel grande** ([src/hud/result.js](src/hud/result.js)): ¡VICTORIA!, DERROTA o CARRERA ANULADA, con el título gigante y debajo el coche del jefe, en 3D y vivo como en el diálogo de CHISPA (§25.12, [src/hud/sign-car.js](src/hud/sign-car.js)), que da un brinco al salir y no tapa ni el título ni los textos, y una tira con su emblema (tachado si le ganas; todo en gris si se anula), su frase o el motivo y los datos. Vale para duelos, el reto, CERO y un circuito del mundo que se deja a medias (con tu coche); la meta de un circuito tiene su propia pantalla. El título se mide por sus letras para caber entero, sin llegar al minimapa. No quita los mandos y se va solo a los 3,6 s. **Mientras hay un cartel grande no habla ni se anuncia nada más:** los bocadillos y el nombre del jefe se apartan (`hush`, en [src/rivals/rivals-setup.js](src/rivals/rivals-setup.js)) y un barrio nuevo espera a que se vaya.
14. **Todos los jefes hablan como CHISPA** ([src/rivals/boss-talk.js](src/rivals/boss-talk.js), frases en [src/rivals/boss-lines.js](src/rivals/boss-lines.js)): el cuadro de §25.12 con su coche, su color y su manera de hablar. Un par de frases antes del primer duelo y otro al vencerle; en las revanchas, nada.
   - ESPACIO o un toque pasan la frase y SALTAR o ESC cierran el diálogo. El mundo espera mientras tanto.
   - **Un jefe nuevo trae sus frases** en `LINES`, cortas (caben cuatro líneas en el móvil) y con su traducción en `i18n.js`. Lo que va entre asteriscos sale en color.

## 21. Reto del día ([src/rivals/reto.js](src/rivals/reto.js))

1. **Un recorrido al día, el mismo para todos**, sacado de los de los rivales (`COURSES`). El orden de la lista es el calendario: cambiarlo cambia el reto de hoy a todo el mundo, así que lo nuevo va al final. Dos días seguidos no caen en la misma zona.
2. **Se empieza atravesando al fantasma** en la salida o con CORRER AHORA en el menú. Sin cuenta atrás, y todos salen a la misma velocidad. P repite al momento. **Si vas derecho a por un jefe, manda el jefe:** atravesar al fantasma de camino no empieza el reto (`facing`), y tampoco aparecer encima de él al viajar desde el mapa.
3. **El fantasma es un coche translúcido con el contorno blanco** y no choca. Primero lleva el tiempo del día; cuando lo superas, eres tú en tu mejor vuelta.
4. **El tiempo se mide, no se inventa:** con `?autotest=duelos&zona=reto` el piloto automático gana casi todos a `v=24` y pierde casi todos a `v=20`. Un recorrido no pasa por rampas que suban a la barra infinita.
5. **Hecho es hecho:** ganar una vez da el visto y suma a la racha; perder después no quita nada. La racha se rompe al saltarse un día entero, y la mejor se guarda.
6. **Durante el reto nadie molesta:** los rivales no te buscan ni chocan, y las barras no se rompen.
7. **Un aviso al día como mucho**, y nunca en la primera partida. **Hasta ganar a CHISPA no hay fantasma en la calle:** ni el coche, ni su haz, ni su marca en los mapas, y pasar por su salida no empieza nada. Solo el reto de un amigo o CORRER AHORA en el menú lo sacan antes.
8. **La primera vez se explica en la calle:** a menos de 130 m, el haz del fantasma es azul y late, con anillos y el cartel «ATRAVIÉSAME», hasta que se corre un reto. Nunca antes del primer duelo ni con otra llamada puesta (§17.7).

## 22. Compartir y copia de seguridad ([src/share/share.js](src/share/share.js), [src/share/backup.js](src/share/backup.js))

1. **Sin servidor:** lo compartido viaja dentro del enlace, detrás del `#` (`#r=` un reto con su fantasma, `#c=` un coche), así que ni el nombre ni la vuelta llegan a nadie más que a quien lo abre. Un reto entero ronda los 800 caracteres.
2. **Lo que llega de fuera no es de fiar:** se comprueba, los nombres se limpian y, ante la duda, «enlace no válido». Nunca se pinta tal cual.
3. **Los enlaces viejos siguen valiendo:** en `COURSES` (§21) y en las piezas del taller solo se añade al final. Si cambia el formato, sube `VER` y se siguen leyendo los anteriores.
4. **De enlace a carrera en un toque:** la invitación sale sobre el menú de inicio y ACEPTAR ya te pone corriendo. LUEGO no la pierde: queda en la sección RETO.
5. **Solo se manda lo que has ganado:** tu vuelta si supera al fantasma del día, o la de tu amigo si le has batido. Si el reto de un amigo cae en el recorrido de hoy, también cuenta para la racha.
6. **El resultado de un circuito se comparte como imagen** ([src/share/race-card.js](src/share/race-card.js)): el botón pequeño de la meta manda una tarjeta con tu coche, el puesto, el circuito, el tiempo y la medalla. Se prepara sola cuando la tarjeta de resultado ya está puesta. Si no se puede copiar, se descarga.
7. **En el móvil, la hoja de compartir; en el ordenador, al portapapeles.** El enlace se prepara antes del toque, porque el navegador solo deja copiar en ese momento.
8. **Un coche recibido nunca hace perder el tuyo:** si el que llevabas no estaba guardado, se guarda antes.
9. **La copia lo lleva todo, fotos incluidas.** Cargarla sustituye la partida (lo avisa y pide confirmar) y solo añade fotos, no borra. Todo dato nuevo se guarda con una clave `driftflip.…` y así entra solo en la copia.
10. **La tarjeta de los enlaces** (`public/icons/compartir-mortal.jpg`, 1200 × 630) lleva el logo cromado, el rojo de la pantalla de carga y el coche del icono. Lo importante va en el cuadrado central, porque muchas apps recortan ahí. Si cambian el logo o el icono, se rehace **con otro nombre**: las apps guardan la imagen por su dirección.

## 23. El mando ([src/input/pad.js](src/input/pad.js))

1. **No cambia la conducción:** cada botón simula su tecla y los sticks usan `JOY` (como el táctil). Una acción nueva se programa con su tecla y luego se le da un botón en `RUN`. **Volando** (§30), pulsar el stick derecho engancha o suelta el dron, A sube, RB baja, LB dispara y X, B o el stick derecho hacen el tonel.
2. **Los trucos van en el stick derecho,** uno por dirección (`TRICKS`): arriba y abajo son los flips; los lados, barrel roll; las diagonales, helicóptero y sacacorchos. Hay que soltarlo entre truco y truco.
3. **Todo se puede hacer sin ratón.** Una pantalla nueva necesita su sitio en `where()` y en `RUN`; si son botones normales, le basta con `RUN.list`. Lo que ya venía pulsado al cambiar de pantalla no cuenta hasta soltarlo, salvo gatillos y stick al volver a conducir.
4. **Manda lo último que se toca:** con el mando salen la barra de ayuda y el foco, y se esconden las teclas; al tocar teclado, ratón o pantalla, al revés. Los nombres de los botones son los del mando conectado (Xbox, PlayStation o Switch).
5. **Si se desconecta en marcha, el juego se pausa** con el menú. Con la ventana sin foco no se le hace caso.
6. **La vibración acompaña, no molesta:** golpes según la sacudida (`S.trauma`) y un zumbido leve en barras, paredes y derrapes. Se regula en AJUSTES.

## 24. Guía de un duelo o reto ([src/rivals/course-fx.js](src/rivals/course-fx.js))

1. **Un muro holográfico cierra el barrio** mientras dura, en el color de la zona, con la calle de alrededor dentro. No choca: cruzarlo termina la carrera. Si el recorrido sale de la zona, esas casillas también cuentan como barrio: seguir el camino nunca te echa.
2. **El siguiente punto es la propia pieza, en holograma:** la rampa, la barra o la plataforma por la que pasa el recorrido se duplica encima, algo más grande y en amarillo, con una columna sutil hacia arriba. Se ve a través de los edificios y se desvanece al llegar, para no tapar. Solo se enseña una; en la meta, la columna es blanca. Nada de aros, puertas ni carteles: no se entendían. Si ninguna parte de la pieza cae en el recorrido, se marca la barra de la calle que lleva a ella; nunca algo lejano ni a otra altura, como una rampa de la autopista.
3. **La flecha solo sale con un duelo o un reto en marcha**, nunca al ir por libre ni para llevarte a un jefe. Es un galón (❯) amarillo de holograma, grueso (unos 70 cm de alto, para que se lea también de lado): cuerpo translúcido con los cantos encendidos, líneas de barrido y contorno de tinta. Flota sobre el coche, paralela a él. Solo gira a izquierda y derecha: nunca se inclina para señalar ni la mueven los trucos. Apunta un poco por delante en el recorrido, no en línea recta a la pieza, así que nunca manda contra una pared. También lleva a la pieza siguiente al completar una.
4. **El holograma dice por dónde se entra:** unos galones de luz lo recorren siempre de la entrada a la salida, en el sentido del recorrido.
5. **Completar una pieza se nota:** su holograma estalla en trozos y suena una nota, más alta en cada pieza de la carrera.
6. **La flecha avisa si vas mal:** roja y con latido cuando llevas un segundo alejándote; en cuanto corriges, vuelve a amarilla. Siguiendo el recorrido no debe ponerse roja.
7. **Todo es holograma:** sin colisiones, fuera del minimapa, de la repetición y de las fotos.

## 25. Primera partida ([src/start/inicio.js](src/start/inicio.js))

1. **En el menú solo existe la CIUDAD:** ni flechas, ni puntos, ni otros sitios bloqueados. Al terminar la primera partida, el menú sale entero. Quien ya había jugado no la ve nunca.
2. **Se empieza en un yermo:** cemento sin fin y cielo de día. Es un sitio aparte, con sus propias listas de piezas: nada de la ciudad se mueve ni se toca.
3. **Se enseña haciendo, sin textos de explicación:** cada cosa aparece cuando la anterior ya se ha hecho, tras un par de segundos. Teclas de conducir → trucos (Q y E) → una barra → más barras y rampas → dos paredes (una baja, para saltar; otra alta).
4. **Las teclas son hologramas en 3D alrededor del coche** ([src/render/holo-keys.js](src/render/holo-keys.js)), giradas con la cámara. La que se pulsa baja al 10 % de opacidad. En el móvil son los gestos y con mando, sus botones.
5. **Las piezas salen delante de donde estés**, con columna de luz, onda holográfica, guía en el suelo y marcador amarillo. Si te alejas sin usarlas, salen otras delante: nunca hay que volver a buscarlas.
6. **Vale cualquier forma de usarlas:** a una pared se la salta, se sube, se corre por ella o se rompe.
7. **La ciudad se genera desde el coche hacia fuera** ([src/render/gen-fx.js](src/render/gen-fx.js)): el borde de la onda va siempre dentro del plano mientras la cámara sube, y no hay tirones (todo se prepara con el cartel puesto). Con la altura, el plano cercano de la cámara se aleja (de 0,3 a 12 m): si no, desde arriba los suelos parpadean.
   La foto aérea del mapa se hace una sola vez, así que nunca con la ciudad a medio generar: la usan el minimapa, el MAPA y el RETO.
8. **En el yermo solo valen las teclas de conducir**, el sonido y el claxon. ESC salta a la ciudad. Al llegar, el coche no responde hasta que se va el cartel de «¡BUENA SUERTE!»; lo que se mantenga pulsado entonces ya vale.
9. **Tiene su música:** YERMO, tranquila, mientras se aprende, y GÉNESIS en la animación, con el golpe justo al llegar al coche; suena entera antes de dar paso a la de la ciudad. Las compone `scripts/compone-intro.mjs`: si cambia lo que dura la animación (`UP` y `DOWN`), cambia ahí `DROP` y en `src/audio/audio-music.js` `GENESIS_T`.
10. **Para probarla:** `?primera` la fuerza y `?primera=0` la salta. AJUSTES → BORRAR PROGRESO empieza de cero de verdad: pide un segundo toque y conserva los ajustes y las fotos. Un guardado nuevo que sea un gusto y no progreso se añade a `KEEP` en [src/share/backup.js](src/share/backup.js). **Menú de historia:** con `npm run dev` (nunca en la web publicada: lo mete un plugin de `vite.config.js` solo al servir) hay una columna discreta de iconos pegada a la izquierda que lanza cada momento: tutorial, llegada a la ciudad, CHISPA y su guía, barrio nuevo, el mundo se abre, los jefes, las dos fases de CERO, lo de después, primer vuelo, drones y gigante. Cada botón recarga en `?escena=…` con la partida que se tendría en ese punto, guardada solo en memoria (`src/test/story-box.js`): el progreso de verdad no se toca. El ✓ gana o salta lo que haya en marcha y la ✕ vuelve a la partida propia. Un momento nuevo de la historia lleva su línea en `src/test/story-menu.js`.

11. **Del parque no se sale hasta ganar a CHISPA:** el muro holográfico del barrio (`fence` en [src/rivals/course-fx.js](src/rivals/course-fx.js)) está cerrado y es sólido a cualquier altura, también en barras; al chocar, un aviso dice qué hacer. Se abre al ganarle, cuando se quita el cartel: hasta entonces el coche aún va lanzado y se colaría en el barrio de al lado. Perder o anular el duelo no cuenta, y se le puede volver a chocar enseguida. Quien ya ha vencido a algún jefe o conoce otro barrio lo tiene abierto. Los circuitos y el reto del menú no se cierran, pero si el reto te deja en otro barrio, a los 4 s de acabarlo vuelves al parque.
12. **Al ganarle, CHISPA te enseña el juego hablando** ([src/start/chispa-tour.js](src/start/chispa-tour.js)), como en un diálogo de videojuego (el cuadro, [src/hud/talk-box.js](src/hud/talk-box.js), es el mismo para los jefes, §20.14): corte en diagonal como en un duelo, con su color, su nombre enorme detrás del coche (que mira al texto, y es el coche del juego en 3D y vivo, [src/car/live-car.js](src/car/live-car.js), no un recorte: ralentí, vaivén y un brinco al hablar; solo se dibuja mientras se ve), una frase corta que se escribe sola y su **onda de voz**, que solo se mueve mientras habla ([src/hud/voice.js](src/hud/voice.js)). La ficha de viajar (§17.7) es de la misma familia. Sale el cartel de victoria sin mandos → se abre el MAPA, el parque pasa a rojo y él queda tachado → ciudad libre, jefes y carreras en MUNDO, con el globo encendido → TAB lo cierra → la G brilla y te pide abrir el taller → las cuatro clases → ALEATORIO. **Cuando pide algo, solo vale eso:** con teclado, el menú se cierra solo con TAB y el taller se abre solo con la G, sin clics, ESPACIO ni ESC; ALEATORIO, solo en su botón. Para dejarlo está SALTAR. **Lo que nombra se enciende en el mapa** ([src/menu/map-glow.js](src/menu/map-glow.js)), sin tapar nada: el parque, una ola por todos los barrios y un brinco de cada jefe sin vencer.
   - **Mientras dura, manda CHISPA:** no se descubre ningún barrio ni sale la manita de viajar (`TOUR.busy`); eso llega después.
   - **En cada paso solo vale lo que pide:** ESPACIO o un toque pasan la frase (el primero la acaba de escribir) y SALTAR o ESC lo dejan todo libre. Cada frase dice la tecla, el botón del mando o el toque, según con qué se juegue.
   - **Nunca tapa lo que señala:** ni el barrio, ni el globo, ni el botón del taller, ni el coche recién salido.
   - Sale una vez, justo al abrirse el muro. Quien ya lo tenía abierto no la ve.

**El primer duelo se prueba solo** ([src/test/first-duel.js](src/test/first-duel.js)): antes de cada publicación, el piloto automático llega a la ciudad como un jugador nuevo y choca con CHISPA. Si el duelo no empieza, `scripts/check.sh` falla. **Interrumpir el tutorial y la guía** se prueba a mano con [src/test/principio.js](src/test/principio.js): en cada paso, ninguna tecla ni botón abre nada por debajo, y saltárselo deja la ciudad libre.

## 26. Barrios por descubrir ([src/city/barrios.js](src/city/barrios.js))

1. **El mapa del menú empieza tapado.** Un barrio se descubre al entrar en él conduciendo, y solo entonces se ven su dibujo, su nombre, su rival y sus letras, y se puede viajar allí. Los tapados llevan niebla, su frontera a trazos y el coche de su jefe a contraluz con un interrogante, sin nombre ni color. El aeropuerto cuenta por sus zonas, como todo lo demás.
2. **Quien ya jugaba no pierde lo que hizo:** empieza con los barrios donde tiene récord o rival vencido.
3. **Al descubrirlo, el barrio entero se dibuja como un holograma** desde el coche hacia fuera, con una cortina de luz en su borde y un cartel arriba con su nombre, quién es su jefe y el coche del jefe, para reconocerlo luego por la calle. Es el mismo cartel que al acabar una carrera (mismos estilos, mismo coche en 3D), en el color del barrio, y nada más: ni contador de barrios ni instrucciones (solo el último añade MAPA COMPLETO). El cartel no tapa la carretera y dura unos 6 segundos. Una sola vez por barrio. **La cámara no cambia y no se deja de conducir.**
4. **Va en el posproceso** (`zoneHolo` en [src/render/render.js](src/render/render.js)), no en los materiales: no compila nada en marcha y cuesta cero cuando no sale. El coche del jefe se dibuja una vez, en los menús, antes de salir a conducir.
5. **No interrumpe:** no se descubre nada en un duelo, un reto, una carrera, una repetición o la primera partida en el yermo, ni mientras sale la palabra de las letras. Hay que estar dentro un momento, así que rozar la esquina no cuenta.
6. **El minimapa sí se ve entero:** es para conducir, no para elegir destino.
7. Se guarda en `driftflip.barrios`. Una zona nueva entra sola en la cuenta.

## 27. Medición de uso ([src/medir.js](src/medir.js))

1. **Sirve para decidir**, no para acumular: dónde se deja el juego, qué secciones se usan y cuánto. Un evento nuevo se añade solo si va a responder a una pregunta.
2. **Va a PostHog** por su API, sin su librería. El proyecto se comparte con otras webs: todo lleva `app: 'driftflip'` y las gráficas filtran por ahí. Los hitos de una vez por navegador siguen yendo también a Vercel Analytics.
3. **Sin datos personales:** un identificador al azar por navegador. Nunca el nombre del piloto, los textos de la serigrafía ni lo que trae un enlace. Con Global Privacy Control no se manda nada. `?medir=0` deja de contar un navegador.
4. **El embudo:** `$pageview` → `game_loaded` → `play_started` → `onboarding_step` (empieza, conducir, trucos, barra, rampas, paredes, ciudad) → `milestone` (3-minutos) → `duel_started` → `duel_ended` (gana).
5. **Cuánto se usa cada sección:** `section_used`, con sus segundos, al salir de ella. Lo decide `usage()` en [src/game/usage.js](src/game/usage.js): una sección o pantalla nueva se añade allí (la guía de CHISPA cuenta como `guia` hasta que se abre el mapa). Un minuto sin tocar nada deja de contar.
6. **Lo que se hace:** `race_started/ended/left`, `duel_started/ended`, `challenge_started/ended`, `zone_circuit_done`, `district_discovered`, `letter_found`, `map_travel`, `garage_call`, `garage_opened` (la primera vez), `menu_call`, `menu_opened` (con la llamada puesta), `globe_opened` (la primera vez), `car_changed`, `photo_taken`, `video_recorded`, `link_shared`, `ranking_joined`, `points_milestone`, `invite_opened/accepted`, `settings_changed`, `onboarding_skipped`.
7. **Cómo va:** `session_summary` (acumulado al esconder la pestaña: vale el último de cada sesión, con fps y calidad) y `js_error`, cinco por visita como mucho.
8. **Las pruebas no cuentan:** solo se envía desde la web publicada, en sus dos dominios (`driftflip.fun` y `drift-flip.vercel.app`): uno nuevo se añade a `HOSTS`. En localhost los eventos quedan en `window.__medir`.

## 28. Sonido e instrumentos ([src/audio/places.js](src/audio/places.js), [src/audio/kit.js](src/audio/kit.js))

1. **Cada sitio tiene su instrumento**, y con él suenan trucos, cobros, puestos, semáforo y medallas, siempre en el tono del tema que está sonando. Ciudad: cencerro 808, bajo y disco rayado (phonk de derrape). Aeropuerto: piano eléctrico. Costa: acordeón. Tokio: koto. Sabana: kalimba y djembe. Río: agogó y surdo. Capadocia: laúd y darbuka. Yucatán: marimba. Sídney: guitarra de surf. Alpes: esquila. Muralla: guzheng y taiko.
2. **Nada de ruido blanco continuo.** Un suelo, un viento o un fondo se hace con golpes sueltos, ritmo o notas, no con siseo. Tierra: piedras contra los bajos y baches. Nieve: crujido. Rodando en recto no suenan más que el asfalto.
3. **Nada de pitidos sueltos:** un premio toca notas del instrumento del sitio (`stab`, `note`), con su golpe grave (`drop`) y, si es gordo, el grito de la calle.
4. **Lo que se repite mucho casi no se oye.** Q y E son un soplo de menos de una décima; completar un truco y caer limpio, una sola nota corta y floja, sin eco. El acorde queda para llegar al ×5 y al ×10, y lo gordo para cobrar.
5. **Cada jefe tiene su motivo** de tres a seis notas (`JEFES`): suena cuando te reta, cuando va a por ti y al acabar; si le ganas, se le cae la última nota.
6. **Cada carácter de jefe tiene su tema**, como los líderes de gimnasio: callejero (CHISPA y BRASA), eléctrico (NEÓN, RAYO y PÍXEL), pesado (ÓXIDO, TITÁN e IMÁN), oriental (COBRA, MENTA y FAROL) y aéreo (MAREA, CICLÓN, TURBINA y HÉLICE). El reparto es `FAM` en [src/audio/audio-music.js](src/audio/audio-music.js), y el motivo del jefe entra encima, a compás y en el tono del tema. El reto del día los va turnando. CERO tiene el suyo y el aeropuerto también (EMBARQUE). Un jefe nuevo entra en una familia.
   - **Al acabar el duelo vuelve la canción que sonaba, por donde iba.** El tema del jefe se empieza a descargar al acercarte a él, para que entre sin hueco.
7. **Un circuito nuevo** necesita su línea en `PLACES` (instrumento, golpe, remate y lo que se oye a lo lejos) y su peso de ambiente en `AMB_MAP`.
8. **El duelo con CERO es el jefe final y suena como tal** ([src/audio/cero-sfx.js](src/audio/cero-sfx.js)). El tema es metal industrial con coro y bocinazos de metales, y por detrás siempre se oye el espacio (arpegio de cristal, señales de radio, un vacío que respira). La entrada dura lo mismo que la película y rompe en el ¡YA!; en La Gran Vuelta salta a la parte más bestia (`CERO_T`). **Cada cosa que se ve tiene su sonido:** cada plano de las películas, cada cambio de universo (cinco colores distintos), la caída, la carga, el estallido, el paso de un circuito al otro, el corazón cuando le tienes cerca y los últimos diez segundos. Un momento nuevo del duelo trae el suyo. Aquí sí se pega fuerte; Q y E siguen siendo un soplo (punto 4).

9. **La ciudad tiene trece canciones en una baraja:** no se repite ninguna hasta que han salido todas. De noche tiran las nocturnas (`NOCHE`) y, si llevas un rato a fondo, las rápidas (`PRISA`). La siguiente se carga antes y entra en el primer golpe del último compás de la que suena, que se va cerrando, como la mezclaría un DJ: por eso un tema nuevo dura un número entero de compases, de punta a punta, y lleva su `bpm` en `TRACKS`. Al entrar una, su título sale unos segundos encima del velocímetro ([src/hud/song.js](src/hud/song.js)); nunca en carrera, duelo ni reto.
10. **Todos los temas se oyen igual de fuertes**, a unos −9 LUFS, con su ajuste fino en `TRACKS` (`g`). Se componen por código: los jefes en `scripts/compone-jefes.mjs`, la ciudad en `scripts/compone-ciudad.mjs`, CERO y EMBARQUE en `scripts/compone-duelos.mjs`, y los instrumentos y la mezcla que comparten, en `scripts/banda.mjs`.
11. **Cada cosa se rompe con el sonido de lo que es** ([src/audio/materials.js](src/audio/materials.js)). El material (piedra, metal, madera, cristal u hojas) sale del color y la forma de lo que rompes, sin apuntarlo a mano. El hormigón es un golpe grave y cascotes, sin agudos; **solo suena a cristal lo que tiene ventanas**, y tanto como cristal lleve. Los trozos también suenan al botar en el suelo, muy flojo y pocos a la vez.
12. **Moverse por los menús es un clic corto y seco**, siempre el mismo sonido con distinta fuerza: muesca al pasar por encima, clic al pulsar, paso con giro al cambiar de sección (hacia arriba sube, hacia abajo baja), uno para abrir, otro para volver y un golpe sordo si no se puede. Todo botón suena solo ([src/menu/input-menus.js](src/menu/input-menus.js)): uno nuevo no necesita nada, y si trae su propio sonido no suenan los dos.

## 29. Ranking mundial ([src/share/ranking.js](src/share/ranking.js))

1. **Ordena los puntos históricos** del carné (sección PILOTO del menú): 50 primeros y tu puesto, aunque estés más abajo.
2. **Se entra solo:** tras 20 s al volante y con algún punto, sin pedir nada, como «PILOTO n». El número lo reparte el servidor y no lo usa nadie más (ni escribiéndolo a mano). Solo se envían nombre, puntos y tiempo al volante, al entrar, al abrir PILOTO y al esconder la pestaña. Quien ya tenía un nombre en su carné entra también como «PILOTO n»: el suyo no se publica hasta que pulsa USAR MI NOMBRE o lo cambia. SALIR DEL RANKING borra la fila y no se vuelve a entrar sin pulsar el botón. Los enlaces (§22) siguen sin servidor.
3. **Es lo único del juego con servidor** (Supabase, proyecto `drift-flip`, tabla en el esquema `privado`, sin acceso directo). Si no contesta, se dice en una línea y todo lo demás funciona igual.
4. **Los puntos los cuenta el navegador,** así que se puede hacer trampa. El servidor solo frena lo imposible: nunca bajan, 5.000 por segundo al volante como mucho, y ese tiempo no corre más que el reloj. Un puesto falso se borra a mano en la tabla.
5. **El id va en la copia de seguridad** y no se pierde al borrar el progreso: es lo único que permite actualizar o quitar tu fila.
6. **En localhost no hay red:** para probarlo, `window.__ranking = (fn, datos) => respuesta`.
7. **Cada cifra redonda se celebra** ([src/hud/milestone.js](src/hud/milestone.js)): 100.000, 500.000, 1, 2, 3, 4, 5, 10, 20, 30, 40, 50, 75, 100, 200, 500 y 1000 millones (y 2000, 5000 y 10.000) sacan el cartel grande (§20.13) con tu coche en 3D y tu puesto mundial. Una vez cada una; si se pasan varias de golpe, solo la mayor; si el servidor no contesta o has salido del ranking, sale sin puesto. **Nunca se solapa:** espera a que conduzcas libre por la ciudad y a que pasen 1,2 s sin ningún otro aviso en pantalla. Un aviso nuevo del HUD se añade a `OTHERS`.

## 30. Los regalos de CERO y el modo dron ([src/start/cero-gift.js](src/start/cero-gift.js), [src/drone/drone.js](src/drone/drone.js))

1. **Ganar a CERO abre dos cosas:** las proyecciones del taller (§17.13) y el modo dron. Tras el cartel de «¡LA CIUDAD ES TUYA!» las da él hablando, señalando cada botón con el azul holográfico de las llamadas (el de ALEATORIO), y acaba pidiéndote la X. Sale una vez (`won.regalo`); quien ya le había ganado lo ve al volver a la ciudad.
2. **Es tu coche en una carcasa, no otro vehículo** ([src/drone/shell.js](src/drone/shell.js)): bastidor y cuatro rotores gigantes que se montan alrededor pieza a pieza en 1,5 s. Vale para las cuatro clases. Al soltarla, el coche cae con su física de siempre.
   - **Hay diez** ([src/drone/drone-list.js](src/drone/drone-list.js), formas en [src/drone/models.js](src/drone/models.js)) y cada uno vuela a su manera: velocidad, turbo, tonel, agilidad y misiles (`f` en la lista; lo que no dice es lo del de serie). El taller lo enseña en cuatro barras que salen de esos mismos números. Ninguno es el mejor en todo: lo que gana por un lado lo paga por otro. Se eligen en EXTRAS (§17.13), donde se montan en tu coche al momento. La elección es tuya, no de cada coche, y no va en los códigos DF-….
   - **El de serie son las RUEDAS VOLADORAS:** tus propias ruedas salen, se tumban, crecen y encienden. Las de verdad se esconden mientras tanto.
   - **Uno nuevo** se dibuja sobre el deportivo y se adapta solo a los demás coches: lo que abraza la carrocería se estira y los rotores se apartan. Necesita cuatro brazos con su rotor, algo que se encienda al arrancar y lanzamisiles.
3. **Se vuela con lo que ya sabes:** acelerar, frenar y girar igual; ESPACIO sube, MAYÚS baja, **Q y E hacen un tonel a izquierda y derecha** (una vuelta entera que aparta unos 11 m y sube en arco) y la R o el clic disparan. En táctil hay botones de subir, bajar y misil, y el tonel es un toque rápido hacia ese lado, corto y en horizontal también vale: es la única defensa (en tableta, Q y E).
   - **Pesa:** el empuje y el freno entran con unas décimas de retraso, el morro cabecea con la aceleración y al parar se pasa un poco y vuelve. El tonel coge carrerilla hacia el otro lado y acaba igual, asentándose. **La cámara no gira ni se inclina con el tonel:** se queda un poco atrás, de lado, para que se vea al dron cruzar la pantalla, y luego lo alcanza. Las puntas dejan dibujada la espiral.
   - **Turbo:** doble W (en el mando, doble RT; en táctil, su botón). Un golpe y 1,2 s a unos 300 km/h, con el destello y el sonido del turbo del coche. Tarda 4,5 s en volver, y se ve en la barra de siempre: gris mientras carga, llena y azul cuando está listo, con su nota.
   - **Rasantes** ([src/drone/graze.js](src/drone/graze.js)): pasar a menos de 2,8 m de un edificio a más de 90 km/h da de 60 a 200 puntos, más cuanto más cerca, adelanta el turbo y **da un golpe de nitro al momento** que no gasta el tuyo; en pleno tonel, más nitro y el doble de puntos. Mientras rozas quedan tres líneas de luz y chispas en la fachada, y al completarla se abre una onda en la pared (azul; dorada con tonel). Si lo tocas, no cuenta. En una fachada larga, una sola vez.
   - **El primer vuelo lo enseñan las teclas holográficas** de la primera partida (§25.4, [src/drone/fly-guide.js](src/drone/fly-guide.js)): subir y bajar, luego tonel y misil, y al final el turbo. Salen hasta completarlas una vez. Después, y en los demás vuelos al despegar, la chuleta de arriba.
4. **El borde del mapa es el mismo que conduciendo** ([src/drive/edges.js](src/drive/edges.js)) y **hay techo** (`TOP`, 150 m, por encima de todo lo construido): una rejilla holográfica como la del borde, que solo se ve al acercarse. Los edificios paran al dron y sobre el agua flota.
5. **Los misiles** ([src/drone/missiles.js](src/drone/missiles.js)) van a la mira y usan la destrucción de siempre, con sus materiales, su reparación y **sus puntos**. Mantener el clic repite; **mantener la R (o el botón de misil) 2 s carga uno enorme** bajo el dron, con un anillo en la mira, y al soltarla sale: da un culatazo, abre varios agujeros y tira edificios. Si se suelta antes, no sale.
6. **Es para pasear y romper, no para correr:** volando no cuentan récords de zona, ni salta ningún duelo, ni hay guía. Una carrera o cambiar de mapa sueltan el dron. **El taller (G), no:** se abre en el aire, en EXTRAS, y al cerrarlo sigues volando donde estabas, con el dron que hayas elegido. **Abierto en el suelo, te vas con el dron que se vea puesto:** el que has elegido, aunque luego mires otra pestaña, o el que tengas delante en DRONES; SOLTAR EL DRON o la X lo quitan. Si abriste volando y lo sueltas ahí (X o su botón), el taller se cierra y el coche cae con su física de siempre.
7. **Foto y repetición** lo enseñan volando, sin mira ni rejilla. En la foto, DRON (6) quita la carcasa y deja el coche flotando.
8. El zumbido de los rotores es continuo: calla en pausa, menú y cambio de mapa (§28).

9. **Los drones de CERO** ([src/drone/foes.js](src/drone/foes.js)) vienen por oleadas mientras vuelas, nunca durante las teclas del primer vuelo.
   - **Solo si rompes algo volando** (los destrozos del coche no cuentan; paseando no viene nadie). Cada destrozo sube su enfado (`HEAT`, con los mismos puntos de la destrucción), que se ve arriba en seis admiraciones muy gordas que se encienden, de amarillo a rojo; la sexta, la del gigante, es una señal de peligro. Del nivel 1 al 5 manda 2, 3, 4, 5 y 7 drones, y refuerzos si sigues con ellos encima. Entran por sitios distintos: por los lados, adelantándote desde atrás, subiendo desde la calle o por arriba (si un edificio tapa esa entrada, por otra). Acabada una oleada, no hay otra hasta que rompas algo más. Si paras, se le va pasando; derribado, empiezas de cero.
   - **Nivel 6: el dron gigante**, con tres de escolta y barra de vida (`BOSS`). Aguanta 48 misiles; uno devuelto con el tonel cuenta por 3 y el enorme, por 6. Se pone a tu altura, para que el cartel no lo tape. Dispara de tres en tres, a tiempo de devolverlos con un solo tonel. **A media vida cambia:** alterna un láser que barre a tu altura (avisa 1,2 s; se evita subiendo, bajando o con un tonel) y dos kamikazes, y CERO te habla por radio sin parar el juego, con su coche en 3D como en el diálogo. Al caer da 3000 puntos y a CERO se le pasa el enfado.
   - **Se ponen delante, a la vista,** y avisan antes de disparar: el ojo crece y suena. Su misil te sigue, pero gira poco. Mientras viene, el cartel de arriba se pone rojo con las teclas del tonel y el pitido se acelera.
   - **El tonel lo devuelve** a quien lo lanzó (500 puntos). Con la R se derriban (300) de dos impactos, y a veces **esquivan** el misil con un tonel (el gigante, menos); justo después no pueden, así que conviene disparar seguido. Al caer van en barrena echando humo. Apuntar es fácil: la mira se pega al que tengas delante si no lo tapa nada. El enorme se lleva a todos los que pille.
   - **Hay tres tipos más** (`KINDS`), que entran poco a poco. **Kamikaze** (pinchos amarillos, desde el nivel 2): tiembla, avisa y se lanza; un tonel a tiempo lo destroza (500). **Con escudo** (burbuja azul, desde el 3): los misiles normales le rebotan; cae con uno devuelto, que lo busca a él primero, o con el enorme. **Francotirador** (cañón largo, desde el 4): se posa en una azotea y te sigue con una línea rosa; cuando deja de corregir, cambia de rumbo o haz un tonel. El cartel dice siempre de qué te tienes que apartar, y **atacan por turnos**: nunca empiezan dos a la vez, y tras un golpe hay 1,4 s en los que no te pueden dar.
   - **Aguantas tres misiles.** A la tercera el dron se rompe y el coche cae con su paracaídas; se puede volver a montar al momento. El escudo se rellena al acabar la oleada.
   - **No obligan a pelear:** cada turbo los descoloca 3,5 s; si sigues recto los dejas atrás (75 m) y se van, y el enfado baja solo un 15 %, para que usar el turbo no te aleje del gigante. Sus misiles no rompen la ciudad. En las fotos salen, congelados donde estaban; en la repetición, no.
10. **El récord de caos** ([src/drone/run.js](src/drone/run.js)): cada vuelo suma los drones, las oleadas, las rasantes y lo que rompes, y al soltar el dron o caer sale un resumen de 8 s con tu mejor marca (`driftflip.caos`). No para el juego, y un paseo sin jaleo (menos de 500 puntos) no lo enseña. La marca se ve en TROFEOS, y desde ahí se comparte como imagen ([src/share/chaos-card.js](src/share/chaos-card.js)), con tu coche y tu dron.
11. **El premio del gigante: los colores de CERO.** La primera vez que cae, tu dron se pone negro y rojo en el aire. Valen para los diez y se quitan y ponen en EXTRAS, bajo los drones; antes de ganarlos, el botón dice cómo. No cambian cómo vuela.
12. **La música acompaña la pelea** (`war` en [src/audio/audio-music.js](src/audio/audio-music.js)): el enfado la abre y la sube, y desde el nivel 4 aprieta el paso. Con el gigante entra el tema de CERO, que en su segunda fase salta a la parte más bestia; al acabar, la ciudad sigue por donde iba.

## Lista de comprobación: pieza nueva

- [ ] ¿Es recta (`S`) o giro (`T`)? ¿Entra por z = −32 y sale por z = +32 / x = +32?
- [ ] ¿Cabe en ±26 m y deja libre el margen de 14 m?
- [ ] ¿Usa la mecánica estrella de su zona y su relleno?
- [ ] ¿Al salir quedas mirando a la siguiente pieza? (`exitAt` / `linkKind` / `noLinkOut`)
- [ ] ¿Cada barra tiene una subida clara? ¿Curvas amplias? ¿Soportes que no tapan?
- [ ] ¿Las entradas, las zonas de caída y la línea de marcha están despejadas?
- [ ] ¿Hay al menos una elección (dos barras, dos carriles, entrada por arriba)?
- [ ] ¿El gran momento lleva su cartel (normal o gigante) y nada más?
- [ ] ¿Lo que está en el aire es losa (`y0`) y no hay cajas sin dibujo? ¿Las rampas llegan sin hueco a lo que suben?
- [ ] ¿Se ha comprobado desde arriba con el modo volar (N) y en marcha, y la consola no da avisos de `FIX`?
- [ ] ¿`?autotest=ciudad` no da más fallos que antes (§4.5)?
- [ ] ¿No se ha movido nada de otras zonas?
- [ ] ¿Va en un lote, por zonas o con `rig()`, y sin caras de distinto color en el mismo plano? (§19)

## Lista de comprobación: mapa o zona nuevos

- [ ] Cuadrícula de 7×7 celdas de 80 m, con el parque en el centro y las zonas alrededor.
- [ ] Cada zona con nombre, suelo, relleno, mecánica estrella y una locura propias.
- [ ] Cada zona con un circuito (mejor cerrado y enlazado), pórtico en su primera pieza y barra-puente fija al llegar a ella.
- [ ] Calles: enlaces en cada paso, barras dobles en las calles sin paso, mobiliario en los tramos sueltos, tráfico en su asfalto.
- [ ] Elementos únicos que no se repiten.
- [ ] Tres alturas unidas (suelo, media, alta) y una zona de velocidad casi vacía.
- [ ] Semillas propias por trozo (claves nuevas) y nada repartido al azar sin congelar.

## Lista de comprobación: circuito

- [ ] ¿La barrera cubre todo el borde, con pared en las curvas, valla holográfica sobre vacío o agua y aberturas solo para rutas?
- [ ] ¿Ningún sólido de frente dentro de la pista?
- [ ] ¿Tiene su salto de fe (`K.leap`) con un personaje y una secuencia del tópico del sitio, que ahorra unos 3–4 s y cuesta alrededor de 1 s si fallas, sin rescate? (`?autotest&atajos`, `[AUTO-SALTO]`)
- [ ] ¿Cada salto obligado tiene plataforma delante, flechas y balizas, y se pasa sin hacer nada?
- [ ] ¿El piloto automático da las 3 vueltas casi sin rescates ni atascos? (`?autotest`, `[AUTO]`)
- [ ] ¿Tiene su reparto y su decorado de relleno (`auto.pat`, `auto.deco`)?
- [ ] ¿Tiene su instrumento, su golpe y sus sonidos a lo lejos en `PLACES` (§28)?
