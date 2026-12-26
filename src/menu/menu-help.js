// Ayuda de la primera vez en cada sección del menú del TAB: una línea que dice para qué sirve. Va entre la cabecera y el contenido, que se encoge para dejarle sitio, y ya no vuelve a salir.
import { icon } from '../hud/icons.js';
const KEY = 'driftflip.ayudas', TXT = {
  garaje: 'TUS COCHES GUARDADOS: MÓNTATE EN UNO O ENTRA EN EL TALLER A CAMBIARLO',
  trofeos: 'CADA CIRCUITO DA CINCO MEDALLAS: LA LIBRE Y UNA POR CADA CLASE DE COCHE',
  carrera: 'LA CARRERA ESTÁ EN PAUSA: SIGUE, REPÍTELA O CÁMBIALA DESDE AQUÍ',
};
export function createHelp() {
  let seen = []; try { seen = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) {} if (!Array.isArray(seen)) seen = [];
  return (id, box) => {
    box.parentNode.querySelector('.ay')?.remove(); if (!TXT[id] || seen.includes(id)) return; seen.push(id); try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) {}
    box.insertAdjacentHTML('beforebegin', `<p class="ay"><b>${icon('star')}</b><span>${TXT[id]}</span></p>`);
  };
}
