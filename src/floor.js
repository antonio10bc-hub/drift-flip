// Drift Flip · TEXTURA DEL SUELO Y HUELLA DEL CLIMA (DISENO.md §17.4). floorMat(material) le pinta en el sombreador, en bloques del mundo:
// · en seco, lo que es cada suelo según su color: asfalto (grano, parches, grietas, aceite), baldosas, hormigón en losas y césped.
//   Las rayas blancas y los colores vivos (flechas, dianas, avisos) quedan limpios: lo que se usa para jugar siempre se lee.
// · encima, lo del clima (campo fl de cada estilo en render.js: [rocío, calor, sol bajo, arena]). Los reflejos y charcos van en el post-proceso.
// Es solo dibujo: ni una llamada más y no toca el agarre.
import * as THREE from 'three';

// los comparten todos los suelos; los pone render.js
export const FLOOR = {
  uFlW: { value: new THREE.Vector4() }, uFlSun: { value: new THREE.Vector3(0, 1, 0) },
  uFlLow: { value: 0 },   // 1 en calidad baja: sin grietas, aceite ni destellos
};

const HEAD = `
  varying vec3 vFlP; uniform vec4 uFlW; uniform vec3 uFlSun; uniform float uFlLow; vec3 flAdd = vec3(0.);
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
    // calor: mica que destella (el temblor del aire va en el post-proceso). Nada de espejismo blanco: se movía con la cámara y parecía un fallo
    if (uFlW.y > .01) {
      if (!grass && !mark) flAdd += vec3(1., .97, .88) * step(asph > .5 ? .99 : .995, hs) * tw * uFlW.y * .5;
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

// ---------- lo que no es suelo: edificios, árboles y mobiliario ----------
// Mismo bloque (12,5 cm) y mismo contraste que el suelo, para que no parezcan de dos juegos distintos. Se elige por color: verde y rosa son
// copas, marrón es madera, azul es cristal y lo demás, obra. El amarillo de barras y rampas y los blancos de aviso quedan limpios.
// Va pegado a cada malla, así que también vale para lo que se mueve (el bicho, las grúas). En lo fijo, malla y mundo coinciden.
const SKIN = `
  {
    vec3 c = diffuseColor.rgb, N = normalize(vFlN), p = vFlP; bool top = abs(N.y) > .5; vec2 tg = top ? vec2(1., 0.) : normalize(vec2(-N.z, N.x));
    vec2 q = top ? p.xz : vec2(dot(p.xz, tg), p.y), b = (floor(q * 8. + .01) + .5) * .125, b4 = (floor(q * 4. + .01) + .5) * .25;
    float px = sqrt(length(dFdx(q)) * length(dFdy(q))), fine = 1. - smoothstep(.07, .2, px), mid = 1. - smoothstep(.2, .6, px), k = 1.;
    float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)), l = dot(c, vec3(.299, .587, .114)), ch = mx - mn, hb = flH(b + 3.), h4 = flH(b4 + 5.);
    float big = flV(q * .06 + 5.) * .6 + flV(b4 * .22 + 9.) * .4, grain = step(.72, hb) - step(hb, .24);
    bool play = c.r > .75 && c.g > .5 && c.b < .4, leaf = (c.g - max(c.r, c.b) > .05 && mn < .5) || (c.r > .7 && c.b - c.g > .06 && ch > .15), wood = c.r > c.g && c.g > c.b && l < .45 && ch > .08 && ch < .4, glass = c.b - c.r > .09 && !leaf;
    if (play) k = 1.;
    else if (leaf) k = 1. + (step(.62, h4) - step(h4, .34)) * .13 * mid + grain * .08 * fine + (floor(big * 4.) / 4. - .4) * .18;   // hojas
    else if (wood) {   // veta a lo largo de lo más alto
      float s = floor((top ? q.y : q.x) * 8.); k = 1. + (flH(vec2(s, floor((top ? q.x : q.y) * 1.3 + flH(vec2(s, 2.)) * 5.))) - .5) * .3 * mid + grain * .05 * fine;
    } else if (glass) {   // cristal y chapa azul: casi liso, con paños de otro tono
      k = 1. + (floor(flH(floor(q / vec2(1.5, 3.)) + 21.) * 4.) / 3. - .5) * .1 + grain * .035 * fine;
    } else {
      float dk = mix(1.25, .8, smoothstep(.2, .6, l)); k = 1. + grain * .1 * dk * fine + (floor(big * 5.) / 5. - .4) * .16;
      if (ch < .3) { vec2 P = vec2(3., 1.5), id = floor(q / P); id.x = floor(q.x / P.x + .5 * mod(id.y, 2.)); k += (floor(flH(id + 17.) * 4.) / 3. - .5) * .07; }   // paños de obra a matajunta
      if (uFlLow < .5 && !top) {
        k *= 1. - .15 * step(.6, flV(vec2(floor(q.x * 4.) * .6, q.y * .1 + 30.))) * step(.42, flV(vec2(floor(q.x * 8.) * 1.7, q.y * .35))) * mid;   // churretes de lluvia
        #ifndef USE_SKINNING
        k *= 1. - .2 * step(p.y, .25 + flV(vec2(b.x * 1.6, 3.)) * 1.1) * mid;   // el pie de la pared, sucio
        #endif
        k *= 1. - .24 * step(abs(flV(b * .4 + flV(b * 1.2) * .5) - .5), .011) * step(.62, flV(q * .09 + 61.)) * mid;   // grietas
      }
      if (uFlLow < .5) k *= 1. - .13 * step(.985, flH(floor(q * 4.) + 23.)) * fine;   // desconchones
    }
    if (!leaf) k = mix(k, 1., .6 * smoothstep(.5, .75, ch));   // los colores vivos se ensucian menos: suelen ser barras y avisos
    c *= k; if (l < .3 && !play) c += (k - .98) * .08; diffuseColor.rgb = c;
  }`;
export function skinMat(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, FLOOR);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlP, vFlN;').replace('#include <project_vertex>', `{
      vec4 w = vec4(position, 1.); vec3 n = normal;
      #ifdef USE_INSTANCING
        w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
      #endif
      #ifndef USE_SKINNING
        w.xyz *= vec3(length(modelMatrix[0]), length(modelMatrix[1]), length(modelMatrix[2]));   // en metros aunque la caja esté escalada
      #endif
      vFlP = w.xyz; vFlN = n; }\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFlN;' + HEAD).replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN);
  };
  m.customProgramCacheKey = () => 'skin';
  return m;
}
// lo que ya está montado en un mapa (adornos fusionados y conjuntos móviles). Los coches (userData.car), lo instanciado (se mueve por copias) y los grupos de skip se quedan lisos
export function skinAll(root, skip = []) {
  const done = new Map(), plainKey = THREE.Material.prototype.customProgramCacheKey;
  const visit = o => {
    if (skip.includes(o) || o.userData.car) return;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && m.isMeshToonMaterial && m.vertexColors && !m.map && !m.transparent && m.customProgramCacheKey === plainKey && m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile) {
      let s = done.get(m); if (!s) done.set(m, s = skinMat(m.clone())); o.material = s;
    }
    for (const c of o.children) visit(c);
  };
  visit(root);
}
