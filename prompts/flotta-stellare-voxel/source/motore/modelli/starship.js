// Starship completa (booster + anello di separazione + nave), solo il veicolo. Metri; asse lungo +Y, scudo termico verso +Z.
import { V, hf, mod, clamp } from '../lib/base.js';

const R0 = 4.5, TAU = Math.PI * 2;
// parte: 'booster' (con anello di separazione), 'nave' (stadio superiore, con i suoi motori) oppure tutto il veicolo
// fine: versione ravvicinata (voxel da 5 cm) con piastrelle esagonali vere, cordoni di saldatura e viteria
export function starship(g, parte, fine = false) {
  if (parte) {
    const cella = Object.getPrototypeOf(g).cella, sotto = parte === 'booster';
    g.cella = function (i, j, k, v) { if (((j + .5) * this.v < 74.35) === sotto) cella.call(this, i, j, k, v); };
  }
  const rag = y => y < 105 ? R0 : R0 * Math.pow(clamp(1 - Math.pow((y - 105) / 15.2, 2), 0, 1), 0.72);
  const pos = (th, y, r) => [Math.sin(th) * r, y, Math.cos(th) * r];
  const inox = (th, y) => {
    const anello = mod(y, 1.83) < 0.22, concio = hf(y / 1.83, th * 3.2, 5);
    return V(anello ? 'inoxScuro' : 'inox', 0.97 + concio * 0.07 - (mod(th * R0, 0.9) < 0.1 ? 0.05 : 0));
  };
  const piastrella = (th, y) => { // esagoni da circa 0,9 m
    const q = th * R0 / 0.9, w = y / 0.78, riga = Math.floor(w), col = Math.floor(q + (riga & 1) * 0.5);
    const fuga = mod(q + (riga & 1) * 0.5, 1) < 0.1 || mod(w, 1) < 0.11;
    return V('piastrella', fuga ? 1.28 : 0.8 + hf(col, riga, 9) * 0.32);
  };
  // rumore morbido: lamiere mai perfettamente piane
  const morbido = (a, b, s) => { const i = Math.floor(a), j = Math.floor(b), u = (a - i) ** 2 * (3 - 2 * (a - i)), w = (b - j) ** 2 * (3 - 2 * (b - j));
    return (hf(i, j, s) * (1 - u) + hf(i + 1, j, s) * u) * (1 - w) + (hf(i, j + 1, s) * (1 - u) + hf(i + 1, j + 1, s) * u) * w; };
  const inoxFine = (th, y) => {
    const n = Math.floor(y / 1.83), dy = mod(y, 1.83), arco = mod(th + hf(n, 3) * TAU, TAU) * R0, foglio = 7.07;
    if (dy < 0.055) return V('inoxScuro', 0.9);
    if (dy < 0.115 || mod(arco, foglio) < 0.05) return V('cordone', 0.96 + morbido(th * 40, y * 3, 2) * 0.07);
    const q = Math.floor(arco / foglio), caso = hf(n, q, 11);
    const nome = dy < 0.24 || dy > 1.74 ? (hf(n, 21) > .72 ? 'inoxCaldo' : 'inox') : caso > .86 ? 'inoxFreddo' : caso < .035 ? 'inoxCaldo' : 'inox';
    return V(nome, 0.965 + hf(n, q, 5) * 0.045 + (morbido(th * 9, y * 1.7, 7) - .5) * 0.035 + (morbido(th * 22, y * .35, 8) - .5) * 0.012);
  };
  // piastrelle esagonali: centro più vicino su reticolo, distanza dal bordo per la fessura; restituisce [valore, sporgenza]
  const LATO = 0.36;
  const esagono = (u, w) => {
    const h = LATO * .866025, r0 = Math.round(w / h); let a = 9, b = 9, cc = 0, rr = 0;
    for (let r = r0 - 1; r <= r0 + 1; r++) { const sf = (r & 1) * .5, c = Math.round(u / LATO - sf), dx = u - (c + sf) * LATO, dz = w - r * h, d = dx * dx + dz * dz;
      if (d < a) { b = a; a = d; cc = c; rr = r; } else if (d < b) b = d; }
    if ((b - a) / (2 * LATO) < 0.029) return [V('fugaScudo'), -0.03];
    return [V('piastrella', 0.85 + hf(cc, rr, 4) * 0.3), 0.045];
  };
  const corpo = (y0, y1, mat) => g.superficie(TAU * R0, y1 - y0, (s, t) => { const y = y0 + t * (y1 - y0); return pos(s * TAU, y, rag(y)); }, (s, t) => mat(s * TAU, y0 + t * (y1 - y0)));
  // scudo in rilievo sopra l'acciaio, con bordo seghettato a piastrelle intere
  const scudoFine = () => g.superficie(TAU * (R0 + .05), 46.2, (s, t) => { const th = s * TAU, y = 74 + t * 46.2, e = esagono(th * R0, y); return Math.cos(th) > -0.12 ? pos(th, y, rag(y) + .045) : null; },
    () => V('piastrellaFine'));
  const liscio = fine ? inoxFine : inox;
  corpo(2, 71, (th, y) => (y > 44 && y < 45.6) || (y > 68.3 && y < 69.9 && (fine ? mod(th * R0, .3) < .06 : mod(th * R0, 0.9) < 0.3)) ? V('inoxScuro', fine ? 1.15 : 0.85) : liscio(th, y));
  corpo(74, 120.2, (th, y) => Math.cos(th) > -0.12 ? (fine ? V('fugaScudo') : piastrella(th, y)) : (y > 75 && y < 78.4 && (fine ? mod(th * R0, .3) < .06 || mod(y, 1.1) < .05 : mod(th * R0, 0.9) < 0.3) ? V('inoxScuro', fine ? 1.15 : 0.85) : liscio(th, y)));
  if (fine) {
    scudoFine();
    // portello del carico sul dorso, giunti dell'ogiva, prese e golfari
    const dorso = (th, y, v, r = .06) => { const p = pos(th, y, rag(y) + r); g.punto(p[0], p[1], p[2], v); };
    for (let y = 93; y <= 101; y += .025) for (const th of [2.86, 3.42]) dorso(th, y, V('fugaScudo'), .015);
    for (let th = 2.86; th <= 3.42; th += .005) for (const y of [93, 101]) dorso(th, y, V('fugaScudo'), .015);
    for (const y of [105.2, 111.6, 116.4, 118.9]) for (let th = Math.PI / 2 + .12; th < Math.PI * 1.5 - .12; th += .012 * R0 / Math.max(rag(y), 1)) { dorso(th, y, V('inoxScuro', .9), .012); dorso(th, y + .06, V('cordone'), .02); }
    for (let y = 77; y < 104; y += 1.83) for (let th = 1.78; th < 4.5; th += .075) { const p = pos(th, y + .2, R0 + .03); g.scatola(p[0] - .03, p[1] - .03, p[2] - .03, p[0] + .03, p[1] + .03, p[2] + .03, V('inoxScuro', .8)); }
    for (const [th, y, a, b] of [[2.25, 108.5, .55, .34], [4.05, 108.5, .55, .34], [2.95, 113.4, .3, .5], [3.33, 113.4, .3, .5], [2.2, 88, .8, .55], [2.2, 80.6, .45, .45], [4.1, 83, .35, .9], [3.14, 103.2, .9, .22], [2.0, 99, .3, .3], [4.3, 95, .3, .3]]) {
      const rr = rag(y); for (let u = -a / 2; u <= a / 2; u += .025) for (let w = -b / 2; w <= b / 2; w += .025) { const bordo = Math.abs(u) > a / 2 - .06 || Math.abs(w) > b / 2 - .06; dorso(th + u / rr, y + w, V(bordo ? 'cordone' : (Math.floor(w / .09) & 1) ? 'scuro' : 'inoxScuro', .9), bordo ? .07 : .04); } }
    for (const [th, y] of [[2.62, 106.4], [3.66, 106.4], [2.9, 117.2], [3.38, 117.2]]) { const p = pos(th, y, rag(y) + .08); g.scatola(p[0] - .09, p[1] - .09, p[2] - .09, p[0] + .09, p[1] + .09, p[2] + .09, V('inoxScuro', .85)); }
  }
  // anello di separazione come nelle foto: tubi sottili a V, punte rastremate, flangia in alto e attacchi neri in basso
  const V_ANELLO = 18, RT = 4.14;
  const tubo = (a, b) => { if (!fine) { g.trave(a, b, .28, V('inox', .95)); return; }
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map(c => c / L), n = Math.hypot(w[2], w[0]), e = [w[2] / n, 0, -w[0] / n],
      f = [w[1] * e[2] - w[2] * e[1], w[2] * e[0] - w[0] * e[2], w[0] * e[1] - w[1] * e[0]];
    g.superficie(TAU * .11, L, (s, t) => { const r = .11 * Math.min(1, .35 + Math.min(t, 1 - t) * L * 1.5), c = Math.cos(s * TAU) * r, q = Math.sin(s * TAU) * r; return [0, 1, 2].map(k => a[k] + d[k] * t + e[k] * c + f[k] * q); },
      (s, t) => V(Math.min(t, 1 - t) * L < .45 ? 'inoxScuro' : 'inox', 1)); };
  for (let i = 0; i < V_ANELLO; i++) { const a = i / V_ANELLO * TAU, p = TAU / V_ANELLO, giu = pos(a + p / 2, 71.05, RT);
    tubo(pos(a + p * .06, 73.9, RT), pos(a + p * .46, 71.05, RT)); tubo(pos(a + p * .54, 71.05, RT), pos(a + p * .94, 73.9, RT));
    for (let y = 70.2; y <= 71.15; y += fine ? .04 : .25) for (let u = -.13; u <= .13; u += fine ? .03 : .25) { if (y < 70.55 && Math.abs(u) < .045) continue; const q = pos(a + p / 2 + u / R0, y, R0 + .04); g.punto(q[0], q[1], q[2], V('scuro', .8)); } }
  corpo(73.82, 74.12, () => V('inox', 1.02));
  g.superficie(TAU * 4, 6, (s, t) => { const a = t * Math.PI / 2; return pos(s * TAU, 71 + Math.sin(a) * 2.2, Math.cos(a) * 3.9); }, () => V('inoxScuro', 0.8));
  corpo(70.4, 71.05, () => V('inoxScuro', 1.05));
  // alette: due posteriori grandi, due anteriori più piccole
  const aletta = (y0, y1, largo, rastrema) => {
    const limite = t => largo * Math.min(1, (1 - t) / rastrema, 0.55 + t * 2.2);
    // MOTIVAZIONE: tre lamine separate si leggevano come tre fasce; l'ala è un solo volume chiuso (faccia scudo, faccia acciaio, bordi).
    // ali leggermente alzate verso il dorso: si vede la faccia intera con le piastrelle, non solo il taglio
    const Z0 = -.5, Z1 = .02, punto = (lato, s, t, z) => { const y = y0 + t * (y1 - y0), x = s * limite(t); return [lato * (rag(y) - .2 + x * .94), y, z - x * .34]; };
    for (const lato of [-1, 1]) {
      for (const faccia of [-1, 1]) g.superficie(largo, y1 - y0, (s, t) => punto(lato, s, t, faccia > 0 ? Z1 + (fine ? esagono(s * limite(t) + lato * 40, y0 + t * (y1 - y0))[1] * .5 : 0) : Z0), (s, t) => {
        if (faccia > 0) return fine ? (s > .965 || t > .985 || t < .012 ? V('fugaScudo') : esagono(s * limite(t) + lato * 40, y0 + t * (y1 - y0))[0]) : piastrella(s * largo / R0 + lato, y0 + t * (y1 - y0));
        if (s > 0.955 || t > 0.98 || t < 0.018) return V('inoxScuro', .8);
        if (!fine) return V('inox', mod(t * (y1 - y0), 2.2) < 0.2 ? 0.8 : 0.96);
        const x = s * limite(t), y = t * (y1 - y0);
        if (mod(y, 2.2) < .05 || mod(x, 1.45) < .045) return V('inoxScuro', .85);
        if (mod(y, 2.2) < .13 && mod(x, .24) < .07) return V('cordone');
        return V('inox', .955 + hf(x / 1.45 + lato * 7, y / 2.2, 6) * .06); });
      const bordo = () => V('scuro', 1.05);
      g.superficie(y1 - y0, Z1 - Z0, (s, t) => punto(lato, 1, s, Z0 + t * (Z1 - Z0)), bordo);
      for (const capo of [0, 1]) g.superficie(largo, Z1 - Z0, (s, t) => punto(lato, s, capo, Z0 + t * (Z1 - Z0)), bordo);
    }
    // carenatura arrotondata della cerniera, rastremata alle estremità, con fasce
    if (fine) for (const lato of [-1, 1]) { const da = y0 + .4, a = y1 - 2.2;
      g.superficie(TAU * .5, a - da, (s, t) => { const y = da + t * (a - da), k = .5 * Math.min(1, t * 9, (1 - t) * 9) ** .5, an = s * TAU; return [lato * (rag(y) + .12 + Math.cos(an) * k), y, -.24 + Math.sin(an) * k * .72]; },
        (s, t) => { const y = t * (a - da); return V(mod(y, 2.35) < .07 ? 'inoxScuro' : 'inox', mod(y, 2.35) < .16 ? 1.06 : .95); }); }
  };
  aletta(75.5, 90.5, 5.9, 0.28); aletta(102.5, 113, 3.9, 0.4);
  // tubazioni e canaline
  for (const [th, y0, y1, d] of [[3.55, 3, 69, 0.75], [3.75, 3, 52, 0.45], [2.7, 76, 104, 0.6], [2.5, 76, 96, 0.4]]) {
    if (!fine) { g.trave(pos(th, y0, R0 + d / 2), pos(th, y1, R0 + d / 2), d, V('inox', 0.9)); continue; }
    // canaline tonde con fascette
    g.superficie(TAU * d / 2, y1 - y0, (s, t) => { const y = y0 + t * (y1 - y0), staffa = mod(y, 2.9) < .14, k = (d / 2 + (staffa ? .06 : 0)) * Math.min(1, t * (y1 - y0) * 1.6, (1 - t) * (y1 - y0) * 1.6) ** .5, an = s * TAU, r = R0 + Math.cos(an) * k * .8 + .05, a = th + Math.sin(an) * k / R0; return pos(a, y, r); },
      (s, t) => V(mod(y0 + t * (y1 - y0), 2.9) < .14 ? 'cordone' : 'inoxScuro', 1.12));
  }
  for (let y = 6; y < 68; y += 5.5) g.trave(pos(3.45, y, R0 + 0.5), pos(3.85, y, R0 + 0.5), 0.35, V('inoxScuro', 0.8));
  // creste inferiori del booster
  for (const th of [0.8, 2.35, 3.95, 5.5]) g.superficie(1.5, 21, (s, t) => pos(th + (s - .5) * 0.2 * (1 - Math.max(0, t - .82) * 5.4), 3 + t * 21, R0 + (s > .12 && s < .88 ? 1.25 : 0.6) * (t > .85 ? (1 - t) / .15 : 1)), (s, t) => V('inox', s < .12 || s > .88 ? 0.82 : 1));
  // griglie di manovra
  for (const th of [Math.PI / 2, -Math.PI / 2, Math.PI]) {
    const d = [Math.sin(th), Math.cos(th)], l = [Math.cos(th), -Math.sin(th)];
    for (const dy of [0, 0.5, 1]) g.superficie(5, 5.4, (s, t) => { const a = R0 + t * 4.6, b = (s - .5) * 5.4; return [d[0] * a + l[0] * b, 64 + dy * 1.1, d[1] * a + l[1] * b]; },
      (s, t) => { const a = t * 4.6, b = s * 5.4; return s < .06 || s > .94 || t > .93 || t < .08 || mod(a + b, 1.35) < 0.34 || mod(a - b, 1.35) < 0.34 ? V('scuro', 0.9 + dy * .15) : 0; });
    g.trave([d[0] * R0, 64.4, d[1] * R0], [d[0] * 6, 64.4, d[1] * 6], 1.3, V('inoxScuro'));
  }
  // valvole, sportelli e propulsori di assetto
  for (let i = 0; i < 26; i++) { const th = Math.PI + (hf(i, 1) - .5) * 2.2, y = 4 + hf(i, 2) * 62;
    const p = pos(th, y, R0 + 0.05); g.scatola(p[0] - .22, p[1] - .2, p[2] - .22, p[0] + .22, p[1] + .2 + hf(i, 3) * .35, p[2] + .22, V(hf(i, 4) > .8 ? 'scuro' : 'inoxScuro')); }
  // fondello e motori
  g.superficie(TAU * R0, R0, (s, t) => pos(s * TAU, 2, t * R0), () => V('scuro'));
  const campana = (x, z, r, y0 = 0) => {
    g.superficie(TAU * r, 2.4, (s, t) => [x + Math.sin(s * TAU) * r * (1.05 - t * .35), y0 - 0.4 + t * 2.4, z + Math.cos(s * TAU) * r * (1.05 - t * .35)], (s, t) => V('ugello', t < .15 ? 1.2 : 0.9));
    g.superficie(TAU * r, r, (s, t) => [x + Math.sin(s * TAU) * r * t * .8, y0 - 0.1, z + Math.cos(s * TAU) * r * t * .8], (s, t) => t < .82 ? V('ione', 1.1) : V('ugello', .8));
  };
  for (let i = 0; i < 18; i++) campana(Math.sin(i / 18 * TAU) * 3.7, Math.cos(i / 18 * TAU) * 3.7, 0.62);
  for (let i = 0; i < 9; i++) campana(Math.sin(i / 9 * TAU) * 2.15, Math.cos(i / 9 * TAU) * 2.15, 0.6);
  for (let i = 0; i < 3; i++) campana(Math.sin(i / 3 * TAU) * 0.75, Math.cos(i / 3 * TAU) * 0.75, 0.6);
  if (parte) delete g.cella;
  if (parte === 'nave') { // sei motori dello stadio superiore, nascosti nell'anello finché i due stadi sono uniti
    g.superficie(TAU * R0, R0, (s, t) => pos(s * TAU, 74.5, t * R0), () => V('scuro'));
    for (let i = 0; i < 3; i++) { campana(Math.sin(i / 3 * TAU) * 1.15, Math.cos(i / 3 * TAU) * 1.15, 0.65, 72.4); campana(Math.sin((i + .5) / 3 * TAU) * 3.0, Math.cos((i + .5) / 3 * TAU) * 3.0, 1.15, 72.4); }
  }
}
