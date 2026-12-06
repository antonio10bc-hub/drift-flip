# Drift Flip: reglas de diseño de mapas

Este documento recoge las conclusiones de todas las decisiones tomadas hasta la v=63. Sirve para diseñar mapas, zonas y piezas nuevas que se jueguen y se sientan como lo que ya existe. Si una decisión nueva contradice una regla, se cambia la regla aquí en el mismo commit.

La idea de fondo: **el coche es un skate y la ciudad es un skatepark.** Cada cosa del mapa existe para que el jugador la ruede, la grinde, la salte o la rompa. Si algo no se usa para jugar, va fuera de la línea de marcha o se quita.

---

## 1. Estructura: la cuadrícula

1. **Celdas de 80 m y una pieza por celda.** Cada pieza vive dentro de su interior de ±26 m y se completa sola: tiene sentido aunque no veas las vecinas.
2. **El margen de 14 m del borde de cada celda siempre es calle** (solo suelo). Entre dos piezas quedan 28 m de calle. Nada de una pieza invade la calle. La única excepción es lo que va **por encima** (cables entre barcos, la barra infinita, el monorraíl o el dirigible) o una **anomalía declarada** (el canal del puerto). Las excepciones se declaran como zona reservada (`RES`) para que las calles no pongan nada encima.
3. **Marco local fijo:** se entra por z = −32 avanzando hacia +z. Las rectas (`t: 'S'`) salen por z = +32 y los giros (`t: 'T'`) por x = +32. La pieza se diseña una vez y el sistema la gira y la refleja.
4. **Escala:** las piezas genéricas se dibujan a K = 0,75 con un pequeño desplazamiento al azar para que no parezcan calcadas. Las piezas medidas a mano (puerto, fábrica, half pipe, tejado) van a K = 1 y sin desplazamiento. Las alturas nunca se escalan.
5. **Un mapa mide 7×7 celdas** con límite de muro holográfico (solo se ve al acercarse). Más allá de la última fila puede haber mar (al caer, vuelves donde lo dejaste).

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

## 3. Circuitos: entrada → salida

1. **Cada zona es un circuito orientado:** la salida de cada pieza apunta a la entrada de la siguiente (`CIRCUITS`). Flechas amarillas en el suelo marcan la entrada y la salida.
2. **La primera pieza de cada zona tiene un pórtico de salida** (sin colisión) con el récord de la zona. El paso que llega a esa pieza siempre es una **barra-puente**, en un sitio fijo.
3. **Mejor los circuitos cerrados que se enlazan solos:** el final debe dejarte mirando al principio. Por ejemplo, los cables del último barco acaban mirando al funbox de la salida del puerto.
4. **Lo que solo se alcanza de una manera se dice claramente.** Por ejemplo, los barcos del medio solo se alcanzan por cable desde el anterior.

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

## 5. Calles: nunca suelo muerto

1. **Cada paso del circuito lleva un enlace:** funbox, barra-puente o salto. Si el paso cruza el carril del tráfico, se resuelve con un trampolín antes y una rampa de caída después, por encima del carril.
2. **Las calles sin paso llevan barras largas dobles** que recorren varias manzanas (suben a 3,7 m sobre los cruces) y se cortan en tramos alternos: para no perder el grind hay que saltar a la paralela (TRANSFER).
3. **Los tramos sueltos llevan mobiliario jugable:** escalera con barandillas, banco-bordillo, quiosco o coche aparcado con trampolín.
4. **El tráfico va por carreteras asfaltadas con líneas blancas** (anillo exterior de doble sentido y anillo interior de un sentido). Nada se construye en un carril: `footBusy` lo comprueba.

## 6. Elegir, no perderse

1. **Siempre que se pueda, dos opciones** en lugar de una: dos carriles en cada barco y dos cables en cada salto (izquierda o derecha), dos barras paralelas o dos barras curvas en un tejado.
2. **Rutas alternativas sí, laberintos no.** La línea principal se lee de un vistazo y las alternativas salen de ella y vuelven a ella.
3. **Llegar desde arriba también cuenta:** cubiertas con rampa para entrar en el tubo con velocidad, encima de los muros se puede caer, el tejado de la nave es el destino de la catapulta.

## 7. Despejar: si sobra, se quita

Gran parte de los cambios de la v=54 a la v=63 fueron **quitar**: postes que formaban una jaula alrededor de la espiral, el cartel bajo el imán, los enlaces nave → cajas → embarque, los carteles de los trampolines de la ballena, los bidones donde caen los cables y los trampolines del tejado. Las reglas que salen de ahí:

1. **Nada en la línea de marcha, en las entradas ni en las zonas de caída** de saltos, cables y catapultas. El relleno al azar ya deja libre la línea de marcha. Lo que se coloca a mano debe respetarla igual.
2. **Los soportes no deben tapar:** barras sujetas con ménsulas a la pared, o un poste de cada tres. Nunca una jaula.
3. **El decorado no jugable va a un rincón** (el horno de la fábrica, las chimeneas).
4. **Cada elemento debe ganarse su sitio.** Si un enlace, un cartel o un obstáculo no lleva a nada mejor, se quita.

## 8. Superficies: lo que tocas se puede usar

1. **Barras amarillas y solo con curvas amplias.** Altura normal entre 1 y 1,7 m. Cada barra tiene una forma clara de subir: una rampa alineada o un salto que cae en ella. Ir rápido y alineado hacia una barra te sube sola (auto-enganche).
2. **Las paredes altas son de wallride:** las bases de los edificios, los muros de contenedores y las chimeneas. Una pared de giro (roja y blanca, con flechas amarillas) te gira 90° hacia donde sigue la pieza.
3. **Lo que se alcanza se puede pisar:** si se llega a la parte de arriba de un muro, se puede caer encima (`top`) y sigue siendo pared de wallride. Nada de superficies trampa.
4. **El código de color también es un idioma:**
   - amarillo con brillo, visible a través de la niebla: se usa (labios de rampa, barras, bordes de plataforma);
   - cian: el límite del mapa;
   - gris: es solo suelo o pared.

## 9. Recompensas y espectáculo

1. **Los carteles van en el aire al final de los saltos**, justo donde pasa la parábola. Romper uno suma CARTEL (+250).
2. **Cartel gigante (CARTELAZO, +600) para el gran momento de una pieza o de un enlace**, como mucho uno por momento clave. Sale de un ancla `bigsign` de la pieza y lleva color fijo.
3. **Las letras D-R-I-F-T-F-L-I-P van sobre barras o en un vuelo** (la I de la catapulta). Se reparten una o dos por zona y salen en el minimapa.
4. **Los rompibles no frenan en seco** y se reponen (los de cristal al rato, el resto al reiniciar). Romper siempre es premio, nunca castigo.
5. **Una locura por zona:** un objeto gigante que se ve de lejos, que no se derrota pero se usa (se grinda, te lanza, se mueve). Mejor si conecta zonas: la grúa catapulta a otros barrios y la barra infinita rodea la ciudad. Al saltar de algo que se mueve conservas su velocidad.

## 10. Caer sin castigo

1. **Caer de muy alto abre el paracaídas** (más de 24 m), así que las alturas grandes son seguras: se puede diseñar en vertical sin miedo.
2. **Caer al agua te devuelve donde lo dejaste.** Si te quedas corto en un salto sobre agua, pierdes tiempo, no el progreso.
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

1. **Cada mapa es una escena aparte** (como CIRCUITOS): su propio módulo (`src/city.js`, `src/airport.js`), sus listas de cajas, rampas y barras, sus piezas, zonas y circuitos. Al cambiar de mapa se intercambia todo eso con `swapSets` y la navegación con `useNav`; nada de un mapa existe en el otro.
2. **Todas las reglas de este documento valen para cada mapa:** cuadrícula de 7×7 con margen de calle, zonas con su mecánica estrella, circuitos de entrada a salida, enlaces alineados, barras dobles en las calles sin paso y una locura.
3. **Las calles cambian de piel, no de función:** en la ciudad son calles con tráfico; en el aeropuerto, calles de rodaje con su línea amarilla y luces azules. Las barras y enlaces siguen las mismas reglas.
4. **Lo que está fuera de la cuadrícula se declara:** el mar del puerto, la pista de despegue del aeropuerto.
5. **Semillas con prefijo propio por mapa** (`a:` en el aeropuerto): así un mapa nuevo no comparte ni mueve las semillas de otro.
6. **Cada mapa nuevo tiene su diorama en el globo del mapa del mundo** (`src/selector.js`): una maqueta reconocible sobre su peana de tierra (falda de césped y arbustos y roca que se hunde en la esfera: parte del planeta, no una tarta de madera encima), en su propio punto del globo (latitud y longitud en `ISLANDS`). El elegido se pone a 38° de latitud, mirando a cámara, y algo más grande que los demás.

## 13. Estilo visual

1. **Voxel toon con contorno de tinta**, render pixelado a baja resolución y paleta pastel de mañana por defecto.
2. **Los estilos solo son horas del día y tiempo atmosférico** (los estilos artísticos se quitaron).
3. **El decorado estático se fusiona en pocas mallas** (`Batch`) y los rompibles van en su propio lote. Todo lo que se mueve también se graba en la repetición.

---

## Lista de comprobación: pieza nueva

- [ ] ¿Es recta (`S`) o giro (`T`)? ¿Entra por z = −32 y sale por z = +32 / x = +32?
- [ ] ¿Cabe en ±26 m y deja libre el margen de 14 m?
- [ ] ¿Usa la mecánica estrella de su zona y su relleno?
- [ ] ¿Al salir quedas mirando a la siguiente pieza? (`exitAt` / `linkKind` / `noLinkOut`)
- [ ] ¿Cada barra tiene una subida clara? ¿Curvas amplias? ¿Soportes que no tapan?
- [ ] ¿Las entradas, las zonas de caída y la línea de marcha están despejadas?
- [ ] ¿Hay al menos una elección (dos barras, dos carriles, entrada por arriba)?
- [ ] ¿El gran momento lleva su cartel (normal o gigante) y nada más?
- [ ] ¿Se ha comprobado desde arriba con el modo volar (N) y en marcha, y la consola no da avisos de `FIX`?
- [ ] ¿No se ha movido nada de otras zonas?

## Lista de comprobación: mapa o zona nuevos

- [ ] Cuadrícula de 7×7 celdas de 80 m, con el parque en el centro y las zonas alrededor.
- [ ] Cada zona con nombre, suelo, relleno, mecánica estrella y una locura propias.
- [ ] Cada zona con un circuito (mejor cerrado y enlazado), pórtico en su primera pieza y barra-puente fija al llegar a ella.
- [ ] Calles: enlaces en cada paso, barras dobles en las calles sin paso, mobiliario en los tramos sueltos, tráfico en su asfalto.
- [ ] Elementos únicos que no se repiten.
- [ ] Semillas propias por trozo (claves nuevas) y nada repartido al azar sin congelar.
