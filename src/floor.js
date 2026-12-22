// Drift Flip · TEXTURA DEL SUELO Y HUELLA DEL CLIMA (DISENO.md §17.4). floorMat(material) le pinta en el sombreador, en bloques del mundo:
// · en seco, lo que es cada suelo según su color: asfalto (grano, parches, grietas, aceite), baldosas, hormigón en losas y césped.
//   Las rayas blancas y los colores vivos (flechas, dianas, avisos) quedan limpios: lo que se usa para jugar siempre se lee.
// · encima, lo del clima (campo fl de cada estilo en render.js: [rocío, calor, sol bajo, arena]). Los reflejos y charcos van en el post-proceso.
// Es solo dibujo: ni una llamada más y no toca el agarre.
import * as THREE from 'three';

// los comparten todos los suelos; los pone render.js
export const FLOOR = {
  uFlW: { value: new THREE.Vector4() }, uFlSun: { value: new THREE.Vector3(0, 1, 0) }, uFlSky: { value: new THREE.Vector3(1, 1, 1) },
  uFlLow: { value: 0 },   // 1 en calidad baja: sin grietas, aceite ni destellos
};

const HEAD = `
  varying vec3 vFlP; uniform vec4 uFlW; uniform vec3 uFlSun, uFlSky; uniform float uFlLow; vec3 flAdd = vec3(0.);
  float flH(vec2 p){ p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y); }
  float flV(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(flH(i), flH(i + vec2(1., 0.)), f.x), mix(flH(i + vec2(0., 1.)), flH(i + 1.), f.x), f.y); }
`;

const FRAG = `
  {
    vec3 c = diffuseColor.rgb; vec2 q = vFlP.xz, b = (floor(q * 8.) + .5) * .125, b4 = (floor(q * 4.) + .5) * .25;
    float px = sqrt(length(dFdx(q)) * length(dFdy(q))), dist = length(vFlP - cameraPosition), mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), l = dot(c, vec3(.299, .587, .114));
    float fine = 1. - smoothstep(.07, .2, px), mid = 1. - smoothstep(.2, .6, px), k = 1., hb = flH(b), asph = 0.;   // lo que mide menos de un píxel se funde
    bool grass = c.g - max(c.r, c.b) > .05 && mn < .5, mark = !grass && (mx - mn > .34 || mn > .9);
    #ifdef FLOOR_ROAD
      grass = mark = false; asph = 1.;
    #else
      if (!grass && !mark && l < .36) asph = 1.;
    #endif
    float big = flV(q * .045 + 5.) * .6 + flV(b4 * .19) * .4;   // manchas grandes: gastado y sucio
    if (mark) k = 1. - .05 * fine * step(.8, hb);
    else if (grass) {
      k = 1. + (step(.66, hb) * .13 - step(hb, .3) * .13) * fine + (step(.5, fract((q.x + q.y) * .125)) - .5) * .07 + (floor(big * 4.) / 4. - .4) * .16;
      if (uFlLow < .5) c = mix(c, flH(b + 9.) > .5 ? vec3(1., .95, .75) : vec3(1., .82, .3), step(.996, flH(b + 3.)) * step(.55, big) * fine);   // florecillas
    }
    #ifdef FLOOR_WILD
      else k = 1. + (step(.7, hb) - step(hb, .25)) * .07 * fine + (floor(big * 5.) / 5. - .4) * .2 - step(.965, flH(floor(q * 2.5))) * .14 * mid;   // tierra con piedras
    #else
    else if (asph > .5) {
      float lt = mix(1., .36, smoothstep(.2, .5, l));   // en el asfalto claro de los circuitos el grano es suave: encima van pétalos, confeti y rodadas
      k = 1. + (step(.72, hb) * .16 - step(hb, .22) * .15) * fine * lt + (floor(big * 5.) / 5. - .4) * .3 * mix(.6, 1., lt);
      vec2 g = q / vec2(9., 7.), id = floor(g), f = (fract(g) - .5) * vec2(9., 7.); float r = flH(id + 31.);   // parche: rectángulo más oscuro con su junta
      if (r < .3) { vec2 s = vec2(1.1 + r * 6., .8 + flH(id + 7.) * 1.6), d = s - abs(f - (vec2(flH(id + 3.), flH(id + 13.)) - .5) * 2.); float e = min(d.x, d.y); k *= 1. - step(0., e) * (.13 + .17 * step(e, .13) * mid); }
      if (uFlLow < .5) {
        float cr = abs(flV(b * .42 + flV(b * 1.3) * .5) - .5); k *= 1. - .36 * step(cr, .016) * step(.57, flV(q * .07 + 40.)) * mid;   // grietas
        vec2 o = q / 11., oi = floor(o); float oh = flH(oi + 71.);   // manchas de aceite
        if (oh < .34) { float d = length((fract(o) - .3 - .4 * vec2(flH(oi + 2.), flH(oi + 5.))) * 11. + (vec2(flV(b * 1.7), flV(b * 1.7 + 8.)) - .5) * .9); k *= 1. - (.2 * step(d, .5 + oh * 1.8) + .14 * step(d, .25 + oh)) * mid; }
      }
    }
    else {
      float slab = step(l, .64), T = mix(2., 5., slab); vec2 id = floor(q / T), f = fract(q / T) * T; float h = flH(id + 17.);   // baldosas de 2 m o losas de hormigón de 5 m
      if (slab < .5 && h > .78) { f = mod(f, 1.); id = floor(q) + 900.; T = 1.; h = flH(id); }   // algunas, partidas en cuatro
      float j = min(min(f.x, f.y), min(T - f.x, T - f.y));
      k = 1. + (floor(h * 4.) / 3. - .5) * mix(.13, .1, slab) + (floor(big * 5.) / 5. - .4) * .14 + (step(.82, hb) - step(hb, .14)) * .045 * fine;
      k *= 1. - (step(j, .063) * .22 + step(j, .19) * step(flH(b4 + 51.), .16) * .1) * mid;   // junta y cantos comidos
      if (uFlLow < .5) {
        k *= 1. - .16 * step(.985, flH(floor(q * 5.) + 23.)) * fine;   // chicles y goterones
        k *= 1. - .24 * step(abs(flV(b * .4 + flV(b * 1.2) * .5) - .5), .012) * step(mix(.66, .56, slab), flV(q * .08 + 61.)) * mid;
      }
    }
    #endif
    c *= k; if (asph > .5) c += (k - .97) * .1;   // el asfalto oscuro también enseña el dibujo

    // ---- clima ----
    vec3 V = normalize(vFlP - cameraPosition); float hs = flH(floor(q * 9.) + 3.), tw = smoothstep(.45, 1., sin(hs * 900. + dot(cameraPosition.xz, vec2(.9, 1.3)))) * (1. - smoothstep(18., 42., dist)) * (1. - uFlLow);
    // rocío: el suelo se oscurece a manchas y chispea, sobre todo la hierba
    if (uFlW.x > .01 && !mark) { c *= 1. - uFlW.x * .16 * step(.42, big); flAdd += vec3(.8, .92, 1.) * step(grass ? .955 : .982, hs) * tw * uFlW.x * .9; }
    // calor: mica que destella y, a lo lejos y a ras, espejismo del cielo en franjas
    if (uFlW.y > .01) {
      if (!grass && !mark) flAdd += vec3(1., .97, .88) * step(asph > .5 ? .99 : .995, hs) * tw * uFlW.y * .5;
      float gz = smoothstep(.13, .045, -V.y) * smoothstep(30., 60., dist) * (1. - smoothstep(260., 420., dist)), m = smoothstep(.42, .56, flV(vec2(dot(q, vec2(-V.z, V.x)) * .03, dist * .11)));
      #ifdef FLOOR_WILD
        gz = 0.;
      #endif
      if (!grass) c = mix(c, uFlSky * 1.05, gz * m * uFlW.y * .9);
    }
    // sol bajo: reguero dorado hacia el sol, roto en bloques
    if (uFlW.z > .01) {
      float a = max(dot(normalize(V.xz), normalize(uFlSun.xz + 1e-4)), 0.), fr = pow(1. - min(1., abs(V.y)), 3.), wide = pow(a, 7.), core = pow(a, 60.);
      float br = .45 + .55 * step(.42, flV(b4 * vec2(1.1) + 3.)) * mid + .25 * (1. - mid);
      flAdd += vec3(1., .62, .26) * (wide * .34 + core * .8 * br) * fr * uFlW.z * (grass ? .45 : 1.) * (.7 + .3 * k); flAdd += vec3(1., .8, .45) * step(.965, hs) * tw * wide * uFlW.z * .8;
    }
    #ifndef FLOOR_NOSAND
    // calima: arena que el viento arrincona junto al bordillo, con el eje de la calle barrido y dos pares de rodadas
    if (uFlW.w > .01) {
      vec2 s = abs(fract((q - 40.) / 80. + .5) - .5) * 80.; float ax = min(s.x, s.y);   // distancia al eje de la calle más cercana (cada 80 m)
      float n = flV(b4 * .11 + 7.) * .5 + flV(b4 * vec2(.5, .28)) * .32 + flV(b4 * 1.1 + 3.) * .18, am = mix(.3, .62, smoothstep(3., 11., ax)) * uFlW.w * (mark ? .55 : 1.), th = mix(.9, .16, am);
      float sd = smoothstep(th - .014, th + .014, n), hi = step(th, flV((b4 + vec2(.25, -.25)) * .11 + 7.) * .5 + flV((b4 + vec2(.25, -.25)) * vec2(.5, .28)) * .32 + flV((b4 + vec2(.25, -.25)) * 1.1 + 3.) * .18);
      vec3 sc = mix(vec3(.60, .47, .33), vec3(.68, .55, .39), step(.5, flV(q * .16 + 19.) * .7 + flH(b4) * .3)); sc *= 1. + (step(.5, fract(b4.x * .5 + flV(b4 * .3) * 2.)) - .5) * .06;
      float rut = step(ax, 9.) * (1. - step(.17, abs(abs(abs(ax + sin((q.x + q.y) * .05) * .5) - 3.6) - .85))) * step(.34, flV(b * .23 + 11.));
      c *= 1. - (1. - sd) * hi * .2 * mid; c = mix(c, sc, sd * .92); c = mix(c, vec3(.43, .33, .24), sd * rut * .7);
      c = mix(c, sc, uFlW.w * .12);
    }
    #endif
    diffuseColor.rgb = c;
  }`;

// road: es calzada aunque sea clara · wild: campo o arena, no baldosas · sand: false donde ya hay otra capa (src/cover.js)
export function floorMat(m, { road = false, wild = false, sand = true } = {}) {
  m.defines = { ...m.defines, ...(road && { FLOOR_ROAD: '' }), ...(wild && { FLOOR_WILD: '' }), ...(!sand && { FLOOR_NOSAND: '' }) };
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r); Object.assign(s.uniforms, FLOOR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlP;').replace('#include <project_vertex>', 'vFlP = (modelMatrix * vec4(transformed, 1.)).xyz;\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG)
      .replace('#include <opaque_fragment>', 'outgoingLight += flAdd;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'floor|' + key;
  return m;
}
