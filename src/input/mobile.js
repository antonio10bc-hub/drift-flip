// Modo móvil (teléfono en vertical): interfaz mínima y control por gestos (src/input/touch.js).
// Se activa en pantallas táctiles pequeñas; ?movil lo fuerza (para probar en el ordenador) y ?movil=0 lo quita.
const q = new URLSearchParams(location.search);
export const MOB = q.has('movil') ? q.get('movil') !== '0'
  : matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
if (MOB) document.documentElement.classList.add('mob');
// estado del joystick táctil: x analógico (-1 izquierda … 1 derecha) y truco pedido por un deslizamiento
export const JOY = { on: false, x: 0, trick: null };
