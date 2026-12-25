// Drift Flip · LO QUE CUBRE EL SUELO DE CADA CIRCUITO (DISENO.md §17.9): nieve en el Everest, arena en Sabana, Costa Azul y Capadocia,
// pétalos en Sídney y la Gran Muralla y confeti en Río. Se declara en def.cover (src/race/circuits.js) y es solo dibujo: no toca el agarre ni choca.
// · coverMat: copia de un material del circuito que pinta la capa en lo que mira hacia arriba (asfalto, arcén, suelo, tejados, copas…).
//   Va en el sombreador, en bloques del mundo: no cuesta ni una llamada de dibujo más. Las barras, las rampas y las flechas usan otros
//   materiales y quedan limpias: lo que se usa para jugar siempre se lee.
// · drifts: montones bajos pegados al pie de la barrera, fuera de la trazada.
//
// def.cover = { kind: 'manto' | 'sueltos', col: [claro, medio, hundido] o los colores de los pétalos,
//   road, side, off: cuánto tapa (0-1) en el centro del asfalto, junto a la barrera y fuera de la pista,
//   ruts: rodadas de los coches (0-1), glint: destellos (0-1), drift: { h: [mín, máx], p: probabilidad }, spray: colores de lo que levantan las ruedas }
import * as THREE from 'three';
import { LOD } from '../core/boxes.js';
import { createRng } from '../city/map-kit.js';

const VERT = `
  vec3 cvN = objectNormal; vec4 cvP = vec4(transformed, 1.);
  #ifdef USE_INSTANCING
    cvN = mat3(instanceMatrix) * cvN; cvP = instanceMatrix * cvP;
  #endif
  vCvUp = normalize(mat3(modelMatrix) * cvN).y; vCvP = (modelMatrix * cvP).xyz;
  #ifdef COVER_ROAD
    vCvO = aCover;
  #endif`;

const HEAD = `
  varying vec3 vCvP; varying float vCvUp; uniform vec3 uCv0, uCv1, uCv2, uCvAmt; uniform vec4 uCvK; uniform vec2 uCvW;
  #ifdef COVER_ROAD
    varying vec2 vCvO;
  #endif
  float cvH(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float cvV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(cvH(i), cvH(i + vec2(1., 0.)), f.x), mix(cvH(i + vec2(0., 1.)), cvH(i + 1.), f.x), f.y); }
  float cvD(vec2 p){ return cvV(p * .11 + 7.) * .5 + cvV(p * .37) * .32 + cvV(p * 1.1 + 3.) * .18; }   // 0-1, casi todo entre .25 y .75
`;

// uCvAmt: centro del asfalto, borde y fuera · uCvK: rodadas, destellos, 1 en calidad baja (sin grosor) · uCvW: media pista y media pista con arcén
const FRAG = `
  if (vCvUp > .55) {
    vec2 q = vCvP.xz; float px = max(length(dFdx(q)), length(dFdy(q))), dist = length(vCvP - cameraPosition), amt = uCvAmt.z, rut = 0.;
    #ifdef COVER_ROAD
      float o = abs(vCvO.x); amt = mix(uCvAmt.x, uCvAmt.y, smoothstep(uCvW.x * .45, uCvW.y - .6, o));
    #endif
    #ifdef COVER_MANTO
      vec2 b = (floor(q * 4.) + .5) * .25; float n = cvD(b);
      #ifdef COVER_ROAD
        // tres pares de rodadas que serpentean a lo largo de la pista
        for (int i = -1; i <= 1; i++) { float c = float(i) * uCvW.x * .5 + sin(vCvO.y * .021 + float(i) * 2.1) * 1.3 + sin(vCvO.y * .057 + float(i)) * .5;
          rut = max(rut, 1. - smoothstep(.2, .28 + px, abs(abs(vCvO.x - c) - .88))); }
        rut *= uCvK.x * step(.36, cvV(b * .23 + 11.));
      #endif
      float th = mix(.86, .12, amt), e = .012 + px * .05, k = smoothstep(th - e, th + e, n);
      vec3 cv = mix(uCv1, uCv0, smoothstep(.36, .62, cvV(q * .16 + 19.) * .7 + cvH(b) * .3));
      if (uCvK.z < .5 && dist < 70.) {   // grosor: canto claro hacia el sol y sombra al otro lado del montón
        float k2 = step(th, cvD(b + vec2(.25, -.25))), k3 = step(th, cvD(b - vec2(.25, -.25))), f = 1. - smoothstep(40., 70., dist);
        cv = mix(cv, uCv2, k * (1. - k3) * .8 * f); diffuseColor.rgb *= 1. - (1. - k) * k2 * .22 * f; }
      if (uCvK.y > 0. && dist < 45.) { vec2 g = floor(q * 9.); float h = cvH(g + 3.); cv += step(.988, h) * uCvK.y * (1. - smoothstep(20., 45., dist)) * smoothstep(.55, 1., sin(h * 900. + dot(cameraPosition.xz, vec2(.9, 1.3)) + g.x)); }
      diffuseColor.rgb = mix(diffuseColor.rgb, cv, k * smoothstep(.55, .8, vCvUp));
      diffuseColor.rgb = mix(diffuseColor.rgb, uCv2, k * rut * .85);
    #else
      // sueltos: una mota por casilla, con su sitio, su tamaño y su color; de lejos se funden en un tono
      vec2 g = floor(q * 3.2), f = fract(q * 3.2); float h = cvH(g), h2 = cvH(g + 41.), dn = clamp(amt * smoothstep(.62 - amt * .5, .74, cvD(q)) * 1.25, 0., .95), sz = .15 + h2 * .14;
      vec2 c = .3 + .4 * vec2(cvH(g + 17.), cvH(g + 29.)), d = abs(f - c); float s = step(max(d.x, d.y * (h2 > .5 ? 1.5 : .8)), sz), far = smoothstep(.09, .3, px);
      vec3 cv = h2 < .4 ? uCv0 : h2 < .75 ? uCv1 : uCv2;
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(cv, (uCv0 + uCv1 + uCv2) / 3., far), mix(s * step(h, dn), dn * .22, far) * smoothstep(.7, .9, vCvUp));
    #endif
  }`;

// road: la geometría lleva aCover (desplazamiento lateral, metros de pista)
export function coverMat(mat, C, { road = false, hw = 8, hws = 11.2 } = {}) {
  const m = mat.clone(), c = i => ({ value: new THREE.Color(C.col[i]) });
  m.defines = { ...m.defines, ...(road && { COVER_ROAD: '' }), ...(C.kind === 'manto' && { COVER_MANTO: '' }) };
  const u = { uCv0: c(0), uCv1: c(1), uCv2: c(2), uCvAmt: { value: new THREE.Vector3(C.road, C.side, C.off) }, uCvK: { value: new THREE.Vector4(C.ruts ?? 0, C.glint ?? 0, 0, 0) }, uCvW: { value: new THREE.Vector2(hw, hws) } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCvP; varying float vCvUp;\n#ifdef COVER_ROAD\nattribute vec2 aCover; varying vec2 vCvO;\n#endif').replace('#include <project_vertex>', VERT + '\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG);
  };
  m.customProgramCacheKey = () => 'cover';   // el resto lo distinguen los defines
  m.onBeforeRender = () => { u.uCvK.value.z = LOD.px > 1.5 ? 1 : 0; };   // calidad baja: sin grosor
  return m;
}

// montones al pie de la barrera. X: { box, CL, HWS, edge: [izquierda, derecha] } de buildRace. Generador propio: no mueve nada del circuito
export function drifts(def, { box, CL, HWS, edge }) {
  const D = def.cover?.drift; if (!D) return;
  const { rnd, next } = createRng([...def.id + ':manto'].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0), [h0, h1] = D.h, C = def.cover.col;
  for (const sd of [1, -1]) for (let i = 0; i < CL.length; i += 2) {
    const p = CL[i], a = next(), h = rnd(h0, h1), w = rnd(.5, 1.1), l = rnd(1.4, 2.6), t = next();
    if (p.gap || !edge[sd > 0 ? 0 : 1][i] || a > D.p * (.55 + .45 * Math.sin(i * .07 + sd))) continue;
    const o = sd * (HWS - w / 2 + .1), x = p.x - p.dz * o, z = p.z + p.dx * o;
    box(w, h, l, C[0], x, p.y + h / 2 - .02, z, false, p.h);
    if (t < .5) box(w * .55, h * .6, l * .6, C[0], x - p.dz * sd * w * .2, p.y + h * 1.25, z + p.dx * sd * w * .2, false, p.h);
  }
}
