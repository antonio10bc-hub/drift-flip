# Drift Flip

Juego de coches voxel que derrapan, grindean y hacen trucos como un skate, en una ciudad que es un skatepark gigante. Estilo visual basado en Imperium (Three.js, toon de 3 tonos, contorno tinta, render pixelado a 360 líneas).

Producción: https://drift-flip.vercel.app (cada push a `main` despliega).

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
| L | Repetición de los últimos 10 s con cámaras de cine (L o Esc para salir) |
| P · M · K | Reiniciar · sonido · resolución |

**Wallride:** en el aire y con velocidad, roza la pared de un edificio para rodar por ella; Q/E (con truco) o espacio para saltar.
**Equilibrio:** en barras y en manual un medidor se va hacia un lado; A/D lo corrigen. Si llega al rojo te caes y pierdes el combo.
**Feedback:** el nombre del truco sale en grande, el multiplicador del combo (×N) late al subir y los combos grandes congelan la imagen un instante (hitstop).

El mapa son 7×7 manzanas: centro de plazas-skatepark, un anillo de parques con alturas (terrazas, azotea, torre con aro de grind, megarrampa, half pipe gigante) y edificios en el borde. Las barras pueden ser rectas, curvas, en pendiente (bajando aceleran) o cerradas en aro; hay una de 300 m en la calle sur y una ondulada en la calle este.

Caer sobre una barra amarilla la grinda. El apoyo depende de cómo caes: si la barra cruza el morro, el centro o la cola (nosegrind/noseslide, grind/boardslide, 5-0/tailslide); en paralelo, cayendo en picado entra de morro y a medio truco de cola. Las barras solo tienen curvas amplias. Desde la barra, Q/E saltan con truco y vuelves a caer en ella sin perder la dirección; caer en barra con un truco hecho da un acelerón (mayor si saltaste desde la propia barra). Trucos y grinds suman un combo que se cobra al tocar el suelo; caer a medio truco lo pierde.

## Código

- `index.html`: HUD y pantalla de inicio.
- `src/game.js`: render, ciudad/skatepark, física, trucos, grind, VFX y sonido. Los parámetros de conducción están al principio de `step()` (VMAX, ACC, agarre).

Local: `python3 -m http.server 8000`
