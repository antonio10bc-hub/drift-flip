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
| P · M · L | Reiniciar · sonido · resolución |

Caer sobre una barra amarilla la grinda (o boardslide si caes cruzado). Desde la barra, Q/E saltan con truco y vuelves a caer en ella sin perder la dirección. Trucos y grinds suman un combo que se cobra al tocar el suelo; caer a medio truco lo pierde.

## Código

- `index.html`: HUD y pantalla de inicio.
- `src/game.js`: render, ciudad/skatepark, física, trucos, grind, VFX y sonido. Los parámetros de conducción están al principio de `step()` (VMAX, ACC, agarre).

Local: `python3 -m http.server 8000`
