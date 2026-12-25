// Drift Flip · LA PALABRA EN PANTALLA: al coger una letra sale la palabra en grande con sus huecos; la letra vuela desde el coche hasta el suyo, encaja
// de golpe y la palabra se va. Con la última, se enciende entera y enseña el premio. Solo transform y opacity (Web Animations), como src/hud/hud-fx.js.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export function createWordFx(el, { sfx, fmt }) {
  let tm = [], run = 0; const later = (f, ms) => tm.push(setTimeout(f, ms)), stop = () => { tm.forEach(clearTimeout); tm = []; el.querySelectorAll('.fly, .sp').forEach(e => e.remove()); };
  const on = v => { el.classList.toggle('on', v); document.body.classList.toggle('letra', v); };   // body.letra: mientras sale, todo lo demás que avisa se aparta (styles.css, DISENO.md §17.10)
  const hide = () => { stop(); on(false); };
  // w: palabra · got: las que ya tienes, con la nueva · i: la nueva · css: su color · at(): dónde está en pantalla cuando sale volando · fly: segundos hasta que sale
  function show({ w, got, i, css, prize, at, fly = .7 }) {
    stop(); const my = ++run, full = got.size === w.length; el.hidden = false; el.style.setProperty('--c', css); el.className = 'hud'; on(true);
    el.innerHTML = `<div class="w">${[...w].map((c, k) => `<i class="${got.has(k) && k !== i ? 'g' : k === i ? 'n' : ''}" style="--k:${k}">${c}</i>`).join('')}</div><small></small>`;
    const W = el.firstElementChild, slot = W.children[i], sub = el.lastElementChild; sub.textContent = (got.size - 1) + '/' + w.length;
    const land = () => {
      if (my !== run) return; slot.className = 'g hit'; sub.textContent = got.size + '/' + w.length + ' · +500'; sfx('letraIn', got.size / w.length, full);
      if (!calm.matches) {
        slot.animate([{ transform: 'scale(2.3) rotate(-9deg)' }, { transform: 'scale(.86) rotate(3deg)', offset: .45 }, { transform: 'scale(1.08) rotate(-1deg)', offset: .72 }, { transform: 'none' }], { duration: 620, easing: 'ease-out' });
        W.animate([{ translate: '0 0' }, { translate: '0 7px' }, { translate: '0 -3px' }, { translate: '0 0' }], { duration: 380 });
        const r = slot.getBoundingClientRect(), b = el.getBoundingClientRect(), x = r.left - b.left + r.width / 2, y = r.top - b.top + r.height / 2;
        for (let k = 0; k < 14; k++) {
          const s = document.createElement('u'), a = k / 14 * 6.283 + Math.random() * .4, d = r.height * (.8 + Math.random() * 1.1); s.className = 'sp'; s.style.left = x + 'px'; s.style.top = y + 'px'; el.append(s);
          s.animate([{ transform: `rotate(${a}rad) translateX(${r.height * .3}px) scaleX(1)`, opacity: 1 }, { transform: `rotate(${a}rad) translateX(${d}px) scaleX(.1)`, opacity: 0 }], { duration: 620 + Math.random() * 280, easing: 'cubic-bezier(.1, .8, .3, 1)', fill: 'forwards' });
        }
      }
      if (full) later(() => { if (my !== run) return; el.classList.add('full'); sub.textContent = '¡COMPLETO! +' + fmt(prize); sfx('letraFull'); }, 700);
      later(() => { if (my === run) on(false); }, full ? 4900 : 2400);
    };
    if (calm.matches) { later(land, 250); return; }
    later(() => {   // la letra sale del hilo de luz, sobre el coche, y va a su hueco en arco
      if (my !== run) return; const p = at(), r = slot.getBoundingClientRect(), b = el.getBoundingClientRect(), f = document.createElement('i'); f.className = 'fly'; f.textContent = w[i]; el.append(f);
      const x1 = r.left - b.left + r.width / 2, y1 = r.top - b.top + r.height / 2, x0 = p.x - b.left, y0 = p.y - b.top, mx = (x0 + x1) / 2 + (x1 < x0 ? -1 : 1) * 60, my_ = Math.min(y0, y1) - 26, T = (x, y, s, q) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s}) rotate(${q}deg)`;
      f.animate([{ transform: T(x0, y0, .3, 0), opacity: 0 }, { transform: T(x0, y0 - 20, 1.5, 0), opacity: 1, offset: .22 }, { transform: T(mx, my_, 1.7, 200), offset: .62 }, { transform: T(x1, y1, 2.3, 360), opacity: 1 }], { duration: 820, easing: 'cubic-bezier(.4, 0, .7, 1)', fill: 'forwards' }).onfinish = () => { f.remove(); land(); };
    }, fly * 1000);
  }
  return { show, hide, get on() { return el.classList.contains('on'); } };
}
