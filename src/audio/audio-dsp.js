// ---------- Drift Flip · síntesis del coche (AudioWorklet) ----------
// Se carga como texto (audio.js: import '…?raw') y corre en el hilo de audio: aquí no hay imports ni acceso al juego.
//   df-engine · motor: cada cilindro suelta un pulso de presión en su colector (dos bancos con ecos de tubo), silencioso, admisión, mecánica y petardeo
//   df-tire   · neumáticos: goma que se agarra y se suelta (chirrido), roce, rodadura, agua, tierra (piedras sueltas contra los bajos y baches) y nieve (crujido)
//   df-grind  · barra: granos de metal contra metal que hacen sonar los modos del tubo, juntas y chirrido de lado
const PI2 = Math.PI * 2;
const res2 = (f, bw) => { const r = Math.exp(-Math.PI * bw / sampleRate); return [2 * r * Math.cos(PI2 * f / sampleRate), -r * r, 1 - r]; };   // resonador de dos polos
const P = (name, defaultValue, maxValue = 1) => ({ name, defaultValue, minValue: 0, maxValue, automationRate: 'k-rate' });

class DFEngine extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [P('rpm', 900, 14000), P('load', 0, 2)]; }
  constructor() {
    super();
    this.rpm = 900; this.load = 0; this.ph = 0; this.k = 0; this.over = 0; this.pop = 0; this.popL = 0; this.wob = 0;
    this.bank = [0, 1].map(() => ({ env: 0, rise: 0, nz: 0, dl: new Float32Array(2048), i: 0, lp: 0 }));
    this.inE = 0; this.inS = [0, 0]; this.mech = 0; this.mS = [0, 0]; this.lp = [0, 0]; this.lp2 = [0, 0]; this.dc = [0, 0]; this.dcy = [0, 0];
    this.set({ cyl: 6, amp: [1, .9, .97, .92, 1, .88], tim: [1, 1, 1, 1, 1, 1], res: [[105, 40, 1], [380, 120, .55], [1350, 500, .22]], comb: 2.4, fb: .4, rough: .25, drive: 2.2, nz: .3, crackle: .5, red: 7400, idle: 850, knock: .15 });
    this.port.onmessage = e => this.set(e.data);
  }
  set(p) {
    Object.assign(this, p);
    this.C = this.res.map(([f, bw, g]) => { bw = bw * 1.6 + 50; const [a, b, n] = res2(f, bw); return [a, b, n * 2 * Math.sin(PI2 * f / sampleRate) * g]; });
    this.st = [0, 1].map(() => this.res.map(() => [0, 0]));
    this.len = [this.comb, this.comb * 1.17].map(ms => Math.max(8, Math.min(2000, Math.round(ms * 2 * sampleRate / 1000))));   // ida y vuelta por el tubo
    this.inC = res2(this.cyl > 6 ? 330 : 420, 160); this.mC = res2(3400, 900);
  }
  process(_, outs, Q) {
    const oL = outs[0][0], oR = outs[0][1] || oL; if (!oL) return true;
    const sr = sampleRate, tR = Q.rpm[0], tL = Q.load[0], n = this.amp.length, red = this.red, kS = 1 / (.012 * sr);
    const r = Math.min(1.1, this.rpm / red), L = Math.min(1.3, this.load);
    // el escape se cierra más deprisa cuanto más gira: el pulso se estrecha y el timbre se abre
    const dEnv = Math.exp(-1 / ((.0011 - .0007 * Math.min(1, r)) * sr)), dRise = Math.exp(-1 / (.00009 * sr)), dNz = Math.exp(-1 / (.0042 * sr)), dIn = Math.exp(-1 / (.0025 * sr)), dM = Math.exp(-1 / (.0006 * sr)), dPop = Math.exp(-1 / (.011 * sr));
    const cut = 1 - Math.exp(-PI2 * (1100 + 2600 * r * r + 4600 * Math.min(1, L) * (.35 + .65 * r)) / sr), kT = 1 - Math.exp(-PI2 * 820 / sr), drive = this.drive * (.55 + .6 * Math.min(1, L)), fb = Math.min(.62, this.fb + .14);
    // retención: al soltar gas a vueltas quedan restos de gasolina que explotan en el escape
    if (L > .5) this.over = 1; else this.over *= Math.exp(-oL.length / sr / .7);
    const pPop = L < .25 && r > .38 ? .085 * this.crackle * this.over * Math.min(1, (r - .38) * 3) : 0;
    this.wob += (Math.random() - .5) * .05; this.wob *= .985;
    for (let i = 0; i < oL.length; i++) {
      this.rpm += (tR - this.rpm) * kS; this.load += (tL - this.load) * kS;
      this.ph += this.rpm * (1 + this.wob * .012 * (1.4 - r)) / 60 * this.cyl / 2 / sr * this.tim[this.k % n];
      if (this.ph >= 1) {
        this.ph -= 1; const k = ++this.k % n, ld = Math.min(1, this.load);
        const a = this.amp[k] * (.3 + .7 * ld) * (1 + (Math.random() - .5) * this.rough * .55 * (1.8 - ld));
        const b = this.bank[this.k & 1]; b.env += a; b.rise += a; b.nz += a * (.25 + .75 * ld);
        this.inE += this.amp[(k + 1) % n] * ld; this.mech += (.35 + Math.random() * .65);
        if (Math.random() < pPop) { this.pop = .7 + Math.random() * 1.6; b.env += this.pop * 1.4; }
      }
      let sum = 0, dif = 0;
      for (let j = 0; j < 2; j++) {
        const b = this.bank[j], w = Math.random() * 2 - 1;
        const ex = b.env - b.rise + w * b.nz * this.nz * .3; b.env *= dEnv; b.rise *= dRise; b.nz *= dNz;
        const back = b.dl[(b.i - this.len[j] + 2048) & 2047]; b.lp += (back - b.lp) * .42;   // el eco vuelve invertido y sin brillo
        const z = ex - b.lp * fb; b.dl[b.i] = z; b.i = (b.i + 1) & 2047;
        const S = this.st[j]; let y = z * .8;
        for (let m = 0; m < S.length; m++) { const s = S[m], c = this.C[m], v = c[2] * z + c[0] * s[0] + c[1] * s[1]; s[1] = s[0]; s[0] = v; y += v; }
        if (j) { sum += y; dif -= y; } else { sum += y; dif += y; }
      }
      // petardeo: chasquido con cuerpo, en un lado u otro
      if (this.pop > .002) { const w = (Math.random() * 2 - 1) * this.pop; this.popL += (w - this.popL) * .3; this.pop *= dPop; sum += this.popL * 1.5; dif += this.popL * .5; }
      // admisión: aire que entra a golpes · mecánica: válvulas e inyectores
      const wn = Math.random() * 2 - 1, ie = this.inE * (.7 + wn * .35), is = this.inS, iv = this.inC[2] * ie * .55 + this.inC[0] * is[0] + this.inC[1] * is[1]; is[1] = is[0]; is[0] = iv; this.inE *= dIn;
      const ms = this.mS, mv = this.mC[2] * wn * this.mech * this.knock + this.mC[0] * ms[0] + this.mC[1] * ms[1]; ms[1] = ms[0]; ms[0] = mv; this.mech *= dM;
      for (let c = 0; c < 2; c++) {
        const x = sum + (c ? -dif : dif) * .22 + iv * .9; this.lp[c] += (x - this.lp[c]) * kT; const x2 = x * 6 - this.lp[c] * 5.3;   // realza el rasgado por encima de ~800 Hz: es lo que se oye en altavoces pequeños
        this.lp2[c] += (x2 - this.lp2[c]) * cut;
        const hp = this.lp2[c] - this.dc[c] + .984 * this.dcy[c]; this.dc[c] = this.lp2[c]; this.dcy[c] = hp;
        const d = hp * drive, y = d / Math.sqrt(1 + d * d) + mv * .5;
        if (c) oR[i] = y; else oL[i] = y;
      }
    }
    return true;
  }
}

class DFTire extends AudioWorkletProcessor {
  // slip: cuánto resbala · v: m/s · wet: 0 seco, 1 charco · surf: 0 asfalto, 1 tierra, 2 nieve
  static get parameterDescriptors() { return [P('slip', 0, 1.5), P('v', 0, 150), P('roll', 0, 1), P('wet', 0), P('surf', 0, 2)]; }
  constructor() {
    super(); this.s = 0; this.v = 0; this.r = 0; this.wet = 0;
    this.T = [[760, -.5], [905, .5], [1130, -.25], [1010, .3]].map(([f, p], i) => ({ f, l: Math.sqrt((1 - p) / 2), r: Math.sqrt((1 + p) / 2), ph: Math.random(), j: 0, js: 0, a: 0, at: .5, i }));
    this.b1 = 0; this.b2 = 0; this.h = 0; this.g = [0, 0]; this.gC = res2(1900, 1500); this.gE = 0; this.p = [0, 0, 0]; this.tr = 0; this.lpR = 0;
    this.st = [0, 1, 2, 3].map(i => ({ a: 0, b: 0, c: [0, 0, 0], p: i / 3 })); this.nx = 0; this.bu = 0; this.bv = 0; this.be = 0; this.cr = 0; this.ct = 0; this.sd = 0; this.sd2 = 0; this.ch = 0;
  }
  process(_, outs, Q) {
    const oL = outs[0][0], oR = outs[0][1] || oL; if (!oL) return true;
    const sr = sampleRate, tS = Q.slip[0], tV = Q.v[0], tR = Q.roll[0], wet = Q.wet[0], surf = Math.round(Q.surf[0]);
    if (tS < .003 && tR < .003 && this.s < .002 && this.r < .002) return true;   // callado: no gasta
    const k = 1 / (.028 * sr), road = surf === 0 ? 1 : 0, sq = road * (1 - .8 * wet), lpB = 1 - Math.exp(-PI2 * (240 + this.v * 11) / sr), dG = Math.exp(-1 / (.0009 * sr));
    if (!road) return this.loose(oL, oR, tS, tV, tR, surf, k);
    const grain = 26 * (this.r * .5 + this.s * 1.4) * Math.min(1.5, this.v / 18) / sr;
    for (let i = 0; i < oL.length; i++) {
      this.s += (tS - this.s) * k; this.v += (tV - this.v) * k; this.r += (tR - this.r) * k;
      const w = Math.random() * 2 - 1, s = this.s, bite = Math.max(0, Math.min(1, (s - .14) * 1.7)); let L = 0, R = 0;
      if (sq * bite > .001) for (const t of this.T) {
        // cada rueda chirría a su nota: tiembla deprisa (goma que se suelta) y se pasea despacio
        t.j += (Math.random() * 2 - 1 - t.j) * .055; t.js += (Math.random() * 2 - 1) * .0011; t.js *= .99994;
        if (Math.random() < 9 / sr) t.at = .25 + Math.random() * .75; t.a += (t.at - t.a) * .0009;
        t.ph += t.f * (.86 + s * .2 + this.v * .0022 + t.j * .16 + t.js * .5) / sr; if (t.ph > 1) t.ph -= 1;
        const x = Math.sin(PI2 * t.ph + w * .35), y = (x + .42 * Math.sin(PI2 * 2 * t.ph + 1.1) + .2 * Math.sin(PI2 * 3 * t.ph)) * t.a * (t.i < 2 ? 1 : bite * .8);
        L += y * t.l; R += y * t.r;
      }
      const g = sq * bite * .3; L *= g; R *= g;
      // roce de goma y rodadura: ruido con cuerpo que crece con la velocidad
      this.b1 += (w - this.b1) * lpB; this.b2 += (this.b1 - this.b2) * lpB; this.h += (w - this.h) * .35; const hi = w - this.h;
      this.tr += this.v * 1.6 / sr; if (this.tr > 1) this.tr -= 1;
      const mid = (this.b1 - this.b2), rb = this.b2 * (this.r * 1.5 + s * 1.2) * (1 + .18 * Math.sin(PI2 * this.tr * 3)) + mid * (s * 1.5 + this.r * .3);
      const spray = hi * wet * (this.r * .1 + s * .22) * Math.min(1.4, this.v / 25);
      if (Math.random() < grain) this.gE += (Math.random() ** 3) * 2.4;   // gravilla, terrones
      const ge = this.gE * w; this.gE *= dG; const q = this.g, gv = this.gC[2] * ge * 2.2 + this.gC[0] * q[0] + this.gC[1] * q[1]; q[1] = q[0]; q[0] = gv;
      this.lpR += (gv - this.lpR) * .8;
      const c = rb + spray + this.lpR * .35; oL[i] = L + c; oR[i] = R + c * .9 + spray * .1;
    }
    return true;
  }
  // tierra y nieve: nada de siseo continuo. Golpes sueltos con cuerpo (piedras, baches, costra que se parte) sobre un retumbo grave
  loose(oL, oR, tS, tV, tR, surf, k) {
    const sr = sampleRate, snow = surf === 2, dP = Math.exp(-1 / ((snow ? .004 : .0007) * sr)), dB = Math.exp(-1 / (.03 * sr)), fB = snow ? 74 : 62, bC = res2(fB, 26), bG = Math.sin(PI2 * fB / sr) * .0035, kL = 1 - Math.exp(-PI2 * (snow ? 210 : 130) / sr), kS = 1 - Math.exp(-PI2 * (snow ? 620 : 430) / sr);
    for (let i = 0; i < oL.length; i++) {
      this.s += (tS - this.s) * k; this.v += (tV - this.v) * k; this.r += (tR - this.r) * k;
      const w = Math.random() * 2 - 1, s = this.s, go = Math.min(1.3, .3 + this.v / 34), amt = this.r * .7 + s * 1.1;
      // piedras (o placas de nieve): cada una con su nota y su lado
      if (Math.random() < (snow ? 34 : 15) * amt * go / sr) {
        const q = this.st[this.nx = (this.nx + 1) & 3], u = Math.random(); const f = snow ? 260 + u * 520 : 380 + u * u * 1500; q.c = res2(f, snow ? 190 : 70 + u * 160); q.g = Math.sin(PI2 * f / sr) * (snow ? .055 : .11); q.e = (.25 + Math.random() ** 3) * (snow ? .8 : 1.5); q.p = Math.random();
      }
      let L = 0, R = 0;
      for (const q of this.st) { if (!q.e && Math.abs(q.a) < 1e-5) continue; const y = (q.g || 0) * (q.e || 0) * w + q.c[0] * q.a + q.c[1] * q.b; q.b = q.a; q.a = y; q.e = (q.e || 0) * dP; if (q.e < 1e-4) q.e = 0; L += y * (1 - q.p * .7); R += y * (.3 + q.p * .7); }
      // baches: la suspensión hace tope cada pocos metros, nunca a compás
      this.bu -= this.v / sr; if (this.bu <= 0) { this.bu = 2.2 + Math.random() * 5; this.be = (.4 + Math.random() * .6) * this.r * go; }
      const by = bG * this.be * (1 + w) + bC[0] * this.bv + bC[1] * this.cr; this.cr = this.bv; this.bv = by; this.be *= dB;
      // retumbo grave de rodar y arena que se arrastra al derrapar, a paladas
      this.b1 += (w - this.b1) * kL; this.b2 += (this.b1 - this.b2) * kL; this.sd += (w - this.sd) * kS; this.sd2 += (this.sd - this.sd2) * kS;
      this.ct += (9 + this.v * .5) / sr; if (this.ct > 1) { this.ct -= 1; this.ch = .35 + Math.random() * .65; }
      const rum = this.b2 * this.r * go * (snow ? .9 : 1.2), dig = this.sd2 * Math.min(1, s * 1.3) * this.ch * (1 - this.ct * .75) * (snow ? 2.6 : 3.2);
      // en nieve, además, el chirrido de la nieve prensada
      let cq = 0; if (snow && amt > .02) { this.tr += (610 + 90 * this.ch + this.v * 2) / sr; if (this.tr > 1) this.tr -= 1; cq = Math.sin(PI2 * this.tr) * this.ch * (1 - this.ct) ** 3 * Math.min(1, amt) * go * .1; }
      const c = by + rum + dig + cq; oL[i] = c + L; oR[i] = c * .94 + R;
    }
    return true;
  }
}

// modos de cada material: [frecuencia, ancho de banda, peso] · seam: metros entre juntas · body: retumbo
const MATS = [
  { m: [[212, 16, .9], [534, 14, 1], [871, 20, .8], [1382, 24, .75], [2095, 38, .6], [2960, 55, .5], [4310, 90, .35], [6120, 160, .22]], seam: 7, body: 1, sc: .5 },   // tubo de acero
  { m: [[88, 5, 1.1], [176.8, 7, 1], [266, 9, .8], [356, 12, .65], [540, 18, .45], [1240, 40, .25], [2600, 90, .15]], seam: 0, body: .5, sc: 0, bend: 1 },   // cable tenso: canta y sube con la velocidad
  { m: [[392, 6, .8], [587.3, 7, .8], [880, 9, .7], [1174.7, 12, .55], [1760, 20, .4], [2637, 40, .3], [5274, 120, .15]], seam: 12, body: .3, sc: .1 },   // barra infinita: cristalina, casi un acorde
  { m: [[118, 24, 1.2], [236, 26, 1], [402, 34, .8], [655, 45, .6], [1130, 80, .45], [2140, 160, .3], [3600, 260, .2]], seam: 3.2, body: 1.6, sc: .35 },   // caja de camión: chapa hueca
];
class DFGrind extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [P('on', 0), P('v', 0, 150), P('slide', 0), P('mat', 0, 3), P('bal', 0)]; }
  constructor() { super(); this.on = 0; this.v = 0; this.sl = 0; this.mat = -1; this.q = 0; this.e = 0; this.ch = 0; this.cl = 0; this.sm = 0; this.b = 0; this.sp = 0; this.sj = 0; this.h = 0; this.tail = 0; this.body = [0, 0]; this.bC = res2(96, 40); }
  setMat(m) { this.mat = m; const M = this.M = MATS[m]; this.S = M.m.map((_, i) => ({ y1: 0, y2: 0, p: i % 2 ? .78 : .5, o: i % 2 ? .5 : .78 })); this.tune(1); }
  tune(k) { this.C = this.M.m.map(([f, bw, g]) => { const [a, b, n] = res2(f * k, bw); return [a, b, n * 2 * Math.sin(Math.min(1.5, PI2 * f * k / sampleRate)) * g * Math.sqrt(60 / bw + 1)]; }); this.k = k; }
  process(_, outs, Q) {
    const oL = outs[0][0], oR = outs[0][1] || oL; if (!oL) return true;
    const sr = sampleRate, on = Q.on[0], tV = Q.v[0], tS = Q.slide[0], bal = Q.bal[0], m = Math.round(Q.mat[0]);
    if (on > .01) { if (m !== this.mat) this.setMat(m); this.tail = 1.2 * sr; } else if ((this.tail -= oL.length) <= 0) { this.on = 0; return true; }   // al soltar la barra, el tubo sigue sonando un instante
    const M = this.M, kt = M.bend ? .75 + this.v * .012 : .97 + this.v * .0011 + bal * .03; if (Math.abs(kt - this.k) > .004) this.tune(kt);
    const kS = 1 / (.02 * sr), vk = Math.min(1.7, .35 + this.v / 34), rate = (160 + this.v * 26) / sr, dE = Math.exp(-1 / (.0005 * sr)), dC = Math.exp(-1 / (.0035 * sr));
    for (let i = 0; i < oL.length; i++) {
      this.on += (on - this.on) * kS * 2; this.v += (tV - this.v) * kS; this.sl += (tS - this.sl) * kS;
      const w = Math.random() * 2 - 1;
      if (Math.random() < rate) this.e += Math.random() ** 4 * 2.6;   // aristas: muchas pequeñas y alguna gorda
      this.ch += (w - this.ch) * .0045;                                   // traqueteo lento de la carga
      if (M.seam) { this.sm += this.v / M.seam / sr; if (this.sm > 1) { this.sm -= 1; this.cl = 1; } }   // junta del tubo: clac
      const chat = Math.max(.15, 1 + this.ch * 9 + bal * w * .4), g = this.on * vk;
      this.h += (w - this.h) * .5;
      const ex = (w * this.e * 1.6 + (w - this.h) * .06 * (1 + this.sl)) * chat * g + this.cl * w * 1.5 * this.on; this.e *= dE; this.cl *= dC;
      let L = 0, R = 0;
      for (let j = 0; j < this.C.length; j++) { const s = this.S[j], c = this.C[j], y = c[2] * ex + c[0] * s.y1 + c[1] * s.y2; s.y2 = s.y1; s.y1 = y; L += y * s.p; R += y * s.o; }
      // de lado, el bajo del coche chirría contra el tubo
      const sc = this.sl * M.sc * g; if (sc > .002) { this.sj += (Math.random() * 2 - 1 - this.sj) * .03; this.sp += (1480 + this.v * 7) * (1 + this.sj * .22) / sr; if (this.sp > 1) this.sp -= 1; const y = Math.tanh(2.2 * Math.sin(PI2 * this.sp + w * .5)) * (.5 + .5 * Math.abs(this.ch * 12)) * sc * .16; L += y; R += y * .8; }
      const q = this.body, by = this.bC[2] * w * chat * 1.1 * M.body * g + this.bC[0] * q[0] + this.bC[1] * q[1]; q[1] = q[0]; q[0] = by;
      const spark = (w - this.h) * Math.min(1, this.e) * .1 * g;
      oL[i] = Math.tanh(L * 3 + by * .05 + spark); oR[i] = Math.tanh(R * 3 + by * .05 + spark * .8);
    }
    return true;
  }
}
registerProcessor('df-engine', DFEngine); registerProcessor('df-tire', DFTire); registerProcessor('df-grind', DFGrind);
