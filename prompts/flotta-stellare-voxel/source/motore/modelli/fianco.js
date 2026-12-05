// Banco di prova: porzione del fianco dell'ammiraglia all'ingresso nascosto dello spazioporto.
// Tutto è definito in metri, quindi è lo STESSO dettaglio a qualunque lato del voxel. x = verso prua, y = su, z = verso fuori.
import { V, hf, hash, mod, rng, clamp } from '../lib/base.js';

// ingresso alto 280 m come nel concept approvato: la Starship da 120 m ci deve sembrare piccola
export const APE = { x0: -40, y0: -170, y1: 110, fondo: -260 };
const DS = APE.y1 - 55, DG = APE.y0 + 112; // spostamento di tutto ciò che sta sopra e sotto l'apertura
export const PIAZZOLE = [[70, -100], [200, -135]];
export const PARCHEGGI = [[10, -205], [330, -190], [300, -62], [440, -120]];
const suPiazzola = (x, z, r = 34) => [...PIAZZOLE, ...PARCHEGGI].some(p => Math.hypot(x - p[0], z - p[1]) < r);

// righe di corazza di altezza variabile, con piastre di larghezza variabile
const RIGHE = [];
for (let y = -330, i = 0; y < 300; i++) { const h = 17 + hash(i, 3) * 17, piastre = []; for (let x = -520, j = 0; x < 680; j++) { const w = 30 + hash(i, j, 11) * 58; piastre.push([x, x + w, j]); x += w; } RIGHE.push([y, y + h, i, piastre]); y += h; }
function piastra(x, y) {
  const r = RIGHE.find(r => y >= r[0] && y < r[1]) || RIGHE[0], p = r[3].find(p => x >= p[0] && x < p[1]) || r[3][0];
  return { i: r[2], j: p[2], x0: p[0], x1: p[1], y0: r[0], y1: r[1], e: Math.min(x - p[0], p[1] - x, y - r[0], r[1] - y) };
}
// MOTIVAZIONE: il colore dipende da una zona grande e coerente, la singola piastra varia solo di tono: niente scacchiera.
function pelle(P, x, y) {
  const zona = hash(Math.floor((x + y * .4) / 175), Math.floor(y / 74), 7), s = hash(P.i, P.j, 21);
  let nome = zona > .62 ? 'antracite' : zona > .12 ? 'scafo' : 'canna';
  if (s > .955) nome = 'bronzo'; else if (s < .035) nome = 'grigio';
  return V(nome, 0.955 + hash(P.i, P.j, 5) * .075 + (hf(x / 5.7, y / 3.9, P.j) - .5) * .035);
}
function finestra(x, y, x0, y0, seme, soglia = .5) {
  const cx = Math.floor((x - x0) / 2.9), ry = Math.floor((y - y0) / 4.4);
  if (mod(x - x0, 2.9) > 1.45 || mod(y - y0, 4.4) > 1.75) return 0;
  if (hash(Math.floor(cx / 9), ry, seme) < .42) return 0;
  const k = hash(cx, ry, seme + 1);
  if (k < soglia) return V('vetro', .9);
  const t = .8 + hash(cx, ry, seme + 2) * .4;
  return V(k > .93 ? 'freddo' : k > .80 ? 'ambraChiara' : k > .64 ? 'ambra' : 'ambraFioca', t);
}

function parete(g) {
  g.rilievo(2, 1, 0, -440, 640, -275, 230, (x, y) => {
    if (x > APE.x0 && y > APE.y0 - 1 && y < APE.y1 + 1) return null;
    const smusso = y > 104 + DS ? -(y - 104 - DS) * .8 : y < -134 + DG ? -(-134 + DG - y) * .95 : 0;
    const yt = y - DS;
    // cornice corazzata attorno all'apertura
    if (x > APE.x0 - 9 && y > APE.y0 - 7 && y < APE.y1 + 6) {
      const luce = mod(x > APE.x0 ? x : y, 6.5) < 1.3 && (x > APE.x0 - 5.5 && x < APE.x0 - 3.8 || y > APE.y1 + 2 && y < APE.y1 + 3.4);
      return [luce ? V('ambra') : V(mod(x + y, 17) < .8 ? 'ardesia' : 'antracite'), luce ? 3.2 : 3.6];
    }
    // galleria di servizio incassata
    if (yt > 78 && yt < 90) {
      if (mod(x, 27) < 1.6) return [V('antracite'), -.5];
      const w = finestra(x, y, 0, 79.5 + DS, 91, .38); return [w || V('ardesia', .9 + hf(x / 3, y / 2) * .2), -7];
    }
    if (yt >= 90 && yt < 92.2) return [V('grigio', .9), 1.4];
    if (yt >= 94 && yt < 95) return [mod(x, 92) < 71 ? V('turchese') : V('ardesia'), .9];
    // costolone verticale con accento arancio
    if (x > -168 && x < -155) {
      const orlo = x < -166.4 || x > -156.6, tacca = y > -128 + DG && y < -108 + DG || y > 54 + DS && y < 70 + DS;
      if (orlo) return [V('antracite'), 3];
      if (tacca) return [mod(x + y, 7) < 3.5 ? V('arancio') : V('ardesia'), 2.2];
      return [x > -163.5 && x < -159.5 ? V('arancio', .94 + hf(y / 6, 1) * .1) : V('scuro'), 2.2 - (mod(y, 12) < .8 ? .8 : 0)];
    }
    const P = piastra(x, y), s = hash(P.i, P.j, 31);
    let h = Math.floor(hash(P.i, P.j, 41) * 3.4) * .7 + smusso, val = pelle(P, x, y);
    if (P.e < .55) return [V('ardesia'), h - 1.7];
    if (P.e < 1.5) return [V('scuro', 1.05), h - .35];
    const lx = x - P.x0, ly = y - P.y0, lw = P.x1 - P.x0, lh = P.y1 - P.y0;
    if (s < .30) { // piastra abitata
      if (lx > 4 && lx < lw - 4 && ly > 3.5 && ly < lh - 3.5) {
        const w = finestra(x, y, P.x0 + 4, P.y0 + 3.5, P.i * 97 + P.j, .52);
        if (w) return [w, h - .8];
        if (mod(ly - 3.5, 4.4) > 3.6) return [V('grigio', .82), h + .45];
      }
    } else if (s < .52) { // piastra a lamelle
      if (lx > 5 && lx < lw * .62 && ly > 4 && ly < lh - 4) return [mod(ly, 2.1) < 1 ? V('ardesia', 1.1) : V('antracite'), h - (mod(ly, 2.1) < 1 ? 1.4 : .2)];
    } else { // sottopannelli, giunti fini e sportelli
      if (mod(lx, 11.3) < .42 || mod(ly, 7.9) < .42) return [V('scuro', 1.08), h - .45];
      const k = hash(Math.floor(lx / 11.3), Math.floor(ly / 7.9), P.i * 31 + P.j);
      if (k > .86) { const a = mod(lx, 11.3), b = mod(ly, 7.9);
        if (a > 2 && a < 7.5 && b > 1.6 && b < 6) return [a < 2.6 || a > 6.9 || b < 2.2 || b > 5.4 ? V('grigio', .9) : V('antracite', .92), h + .5]; }
      else if (k < .07 && mod(lx, 11.3) > 3 && mod(lx, 11.3) < 4.2 && mod(ly, 7.9) > 3 && mod(ly, 7.9) < 3.9) return [V(k < .025 ? 'segnaleArancio' : 'bianco'), h + .4];
    }
    if (mod(x, 3.1) < .5 && (ly > 1.7 && ly < 2.3 || lh - ly > 1.7 && lh - ly < 2.3)) return [V('grigio', .86), h + .35]; // bulloneria
    return [val, h];
  });
  // ringhiera della galleria
  for (let x = -436; x < APE.x0 - 10; x += 3.2) g.scatola(x, 78 + DS, -.9, x + .45, 80.2 + DS, -.45, V('grigio'));
  g.scatola(-438, 80.2 + DS, -.9, APE.x0 - 10, 80.65 + DS, -.45, V('bianco', .85));
  // tubazioni con collari
  for (const [y, r, z] of [[-86, 2.1, 3.6], [-92, 1.2, 2.8], [-95.5, .8, 2.4], [34, .9, 2.6]]) {
    const x1 = APE.x0 - 9;
    g.superficie(x1 + 440, 6.3 * r, (s, t) => [-440 + s * (x1 + 440), y + Math.sin(t * 6.283) * r, z + Math.cos(t * 6.283) * r], s => V(mod(s * (x1 + 440), 31) < 2 ? 'bronzo' : 'canna', 1));
    for (let x = -432; x < x1; x += 15.5) g.scatola(x, y - r - .5, 0, x + 1.4, y + r + .5, z + r + .3, V('scuro'));
  }
  // apparati sporgenti, a grappoli
  const R = rng(1234);
  const grappoli = [[-250, -30], [-205, 45], [-120, -62], [-105, 167], [-230, 163], [60, 167], [150, 169], [-150, -206], [40, -208], [-70, 10], [200, -204], [-262, -118], [-345, 70], [-310, -75], [-170, 120], [-370, -200], [-115, -150], [-385, 160], [330, -205], [420, 167]];
  for (const [cx, cy] of grappoli) if (cy < 100 + DS && cy > -130 + DG && !(cx + 26 > APE.x0 - 10 && cy > APE.y0 - 18 && cy < APE.y1 + 16)) {
    g.scatola(cx - 27, cy - 12.5, -1.5, cx + 27, cy - 10.5, 6.2, px => V(mod(px, 9) < .8 ? 'ardesia' : 'canna'));
    g.scatola(cx - 25, cy - 10.5, -1.5, cx + 25, cy + 10, 2.4, (px, py) => V(mod(px, 12.5) < .6 || mod(py, 5) < .5 ? 'ardesia' : 'scuro', 1.05));
    for (let x = cx - 25; x < cx + 24; x += 6) g.trave([x, cy - 16, .5], [x + 1, cy - 11.5, 5.5], .8, V('antracite'));
  }
  for (const [cx, cy] of grappoli) for (let i = 0; i < 30; i++) {
    const x = cx + R(-24, 24), y = cy + R(-9, 9), w = R(1.2, 9), h = R(.8, 4.5), d = R(.8, 4.2);
    if (x + w > APE.x0 - 10 && y + h > APE.y0 - 8 && y < APE.y1 + 7) continue;
    const z = y > 104 + DS ? -(y - 104 - DS) * .8 : y < -134 + DG ? -(-134 + DG - y) * .95 : 0, k = R();
    const tinta = k > .92 ? 'arancio' : k > .83 ? 'bronzo' : k > .5 ? 'canna' : 'antracite';
    g.scatola(x, y, z - 1.5, x + w, y + h, z + 1 + d, (px, py) => V(tinta, .92 + hf(px / 2.2, py / 1.4, i) * .15));
    if (k < .12) { g.trave([x + w / 2, y + h, z + d], [x + w / 2, y + h + R(5, 17), z + d + R(0, 3)], .5, V('grigio')); }
    if (k > .45 && k < .52) g.scatola(x + .5, y + .5, z + 1 + d, x + 1.5, y + 1.4, z + 1.7 + d, V(k > .49 ? 'segnaleArancio' : 'freddo'));
  }
}

// ante, palpebra, soglia
function ingresso(g) {
  const lastra = (x, y, w, h, seme) => {
    const a = mod(x, w), b = mod(y + 200, h), e = Math.min(a, w - a, b, h - b), i = Math.floor(x / w), j = Math.floor((y + 200) / h);
    if (e < .45) return [V('ardesia'), -.9];
    if (mod(a, 8.7) < .4 || mod(b, 6.1) < .4) return [V('scuro', 1.1), -.35];
    const zona = hash(Math.floor((x + 9) / 132), Math.floor((y + 230) / 58), seme);
    return [V(zona > .55 ? 'scafo' : zona > .15 ? 'antracite' : 'canna', .965 + hash(i, j, seme + 2) * .045 + hf(x / 4.3, y / 3.1, seme) * .03), hash(i, j, seme + 1) > .55 ? .6 : 0];
  };
  // anta scorrevole socchiusa
  g.rilievo(2, 1, 8, -47, 56, APE.y0, APE.y1, (x, y) => {
    if (x > 53.4) return [mod(y, 5) < 3.6 ? V('segnaleArancio') : V('scuro'), .8];
    if (x > 43 && x < 51) return [mod(x + y * .8, 9) < 4.5 ? V('arancio', .95) : V('ardesia', 1.2), .5];
    if (x > 8 && x < 36 && y > -30 && y < -4) { const w = finestra(x, y, 10, -28, 513, .45); if (w) return [w, -.7]; return [V('antracite', .9), 1]; }
    const nervatura = mod(y + 112, 33.4);
    if (nervatura < 4.2) return [nervatura < .7 || nervatura > 3.5 ? V('ardesia', 1.2) : mod(x + 47, 17) < .8 ? V('ardesia') : V('canna'), nervatura < .7 || nervatura > 3.5 ? 1.1 : 2.4];
    if (Math.abs(y + 70) < 2.2) return [V('bronzo', .96 + hf(x / 9, 3) * .07), .9];
    if (Math.abs(x + 22) < 2.4) return [mod(y, 5.5) < 1.1 ? V('ardesia') : V('antracite', .9), 1.8];
    if (Math.abs(x + 22) < 3.4) return [mod(y, 8.4) < 1.3 ? V('guida', .8) : V('ardesia'), .4];
    if (x < -30 && mod(y, 6.2) < 2.4 && mod(x, 5) < 2.6) return [V('ardesia', 1.15), -.6];
    const a = mod(x + 47, 23.5), b = mod(y + 112 - 4.2, 14.6);
    if (a < .4 || b < .4) return [V('ardesia', 1.1), -.8];
    if (a > 4 && a < 19 && b > 3 && b < 11.5) { const k = hash(Math.floor((x + 47) / 23.5), Math.floor(y / 14.6), 79);
      if (k > .72) return [mod(b, 1.9) < .9 ? V('ardesia') : V('antracite', .95), mod(b, 1.9) < .9 ? -.9 : 0];
      if (k > .48) return [a < 4.7 || a > 18.3 || b < 3.7 || b > 10.8 ? V('grigio', .82) : V('antracite', .98), .7]; }
    if (mod(x, 2.9) < .5 && (b > 1 && b < 1.6 || b > 13.2 && b < 13.8)) return [V('grigio', .8), .4];
    return [V('antracite', .97 + hf(x / 5.9, y / 4.4, 5) * .05), 0];
  });
  g.rilievo(0, 1, 55, APE.y0, APE.y1, 1, 9, (y, z) => [mod(y, 8) < 1.2 && z > 3 && z < 6 ? V('ambra') : V('scuro', 1 + hf(y / 3, z) * .1), 0]);
  // palpebra corazzata
  g.rilievo(2, 1, 40, -66, 640, 57 + DS, 72 + DS, (x, yy) => {
    const y = yy - DS;
    if (y < 59.2) return [mod(x, 7.5) < 5 ? V('guida', .9) : V('scuro'), .4];
    if (y > 69.6) return [V('bronzo', 1), .9];
    if (mod(x + 66, 54) < 3.4) return [mod(y, 3.1) < .6 ? V('ardesia') : V('canna'), 1.9];
    if (y > 62 && y < 66.5 && mod(x, 54) > 14 && mod(x, 54) < 44) { const w = finestra(x, yy, 0, 62.4 + DS, 881, .4); return [w || V('ardesia'), -.8]; }
    return lastra(x, y + 3, 27, 15, 88);
  });
  g.rilievo(1, 1, 72 + DS, -66, 640, 0, 40, (x, z) => { const r = lastra(x, z, 21, 13, 99); if (z > 36.5) return [V('grigio', .92), 1]; return r; });
  g.rilievo(1, -1, 57 + DS, -66, 640, 0, 40, (x, z) => {
    if (mod(x, 16) < 2.2 && mod(z, 12) > 4 && mod(z, 12) < 6.4) return [V('ambraChiara'), -.3];
    return [V(mod(x, 8) < .6 ? 'ardesia' : 'scuro'), mod(x, 24) < 3 ? 1.8 : 0];
  });
  g.rilievo(0, -1, -66, 57 + DS, 72 + DS, 0, 40, (y, z) => lastra(z, y, 13, 15, 111));
  const R = rng(77);
  for (let i = 0; i < 140; i++) { const x = R(-62, 610), z = R(3, 31), w = R(1.2, 7), d = R(1, 6), h = R(.8, 3.4), k = R();
    g.scatola(x, 71 + DS, z, x + w, 72.5 + DS + h, z + d, V(k > .9 ? 'arancio' : k > .6 ? 'canna' : 'antracite', .9 + k * .15));
    if (k < .08) { g.trave([x, 73 + DS + h, z], [x, 73 + DS + h + R(6, 15), z], .45, V('grigio')); g.scatola(x - .5, 88 + DS, z - .5, x + .5, 89 + DS, z + .5, V('rosso')); } }
  // staffe diagonali della palpebra
  for (const x of [-60, 70, 150, 235, 320, 396, 480, 565]) g.trave([x, 90 + DS, 1], [x, 72 + DS, 34], 2.2, V('canna'));
  // soglia sporgente con filo di guida
  g.rilievo(1, 1, APE.y0, -52, 640, -2, 27, (x, z) => {
    if (z > 24.5) return [mod(x, 6) < 3.8 ? V('turchese') : V('scuro'), .4];
    if (Math.abs(mod(x, 62) - 31) < .8) return [V('guida'), .2];
    return lastra(x, z, 15.5, 9, 131);
  });
  g.rilievo(2, 1, 27, -52, 640, -127 + DG, APE.y0, (x, y) => { if (y > -115 + DG && y < -113.6 + DG) return [mod(x, 11) < 1.6 ? V('ambra') : V('canna'), .3]; return lastra(x, y, 24, 15, 141); });
  g.rilievo(0, -1, -52, -127 + DG, APE.y0, 0, 27, (y, z) => lastra(z, y, 9, 15, 151));
  // sentiero di avvicinamento
  for (let i = 0; i < 12; i++) { const z = 34 + i * 8.5; for (const [x, d] of [[56, -1], [160, 1]]) { const px = x + d * i * 2.6, py = -121 + DG - i * 1.1; g.scatola(px, py, z, px + 1.1, py + 1.1, z + 1.1, V('turchese', 1.1 - i * .035)); } }
}

export function navetta(g, x, y, z, s, k = 0) {
  const b = (x0, y0, z0, x1, y1, z1, m) => g.scatola(x + x0 * s, y + y0 * s, z + z0 * s, x + x1 * s, y + y1 * s, z + z1 * s, m);
  b(-7, 0, -2.2, 5, 3, 2.2, (px, py) => V('grigio', .92 + hf(px / 1.3, py, k) * .16)); b(5, .4, -1.5, 9, 2.4, 1.5, V('canna')); b(7, 1.8, -1, 9.2, 2.6, 1, V('freddo'));
  b(-4, 3, -1.4, 1, 4.4, 1.4, V(hash(k, 4) > .5 ? 'arancio' : 'canna')); b(-5, .4, -8, 0, 1.2, 8, V('grigio', .85)); b(-5, 1.2, -8, -3, 3.8, -7, V('arancio')); b(-5, 1.2, 7, -3, 3.8, 8, V('arancio'));
  b(-8, .6, -1.7, -7, 2.4, -.5, V('ione')); b(-8, .6, .5, -7, 2.4, 1.7, V('ione')); b(-1, -.4, 8, 0, .4, 8.6, V('rosso')); b(-1, -.4, -8.6, 0, .4, -8, V('turchese'));
}

function galleria(g) {
  const F = APE.fondo, X1 = 640;
  g.rilievo(1, 1, APE.y0 - 1, APE.x0, X1, F, -1, (x, z) => {
    if (Math.abs(x - 48) < .7 || Math.abs(x - 168) < .7) return [mod(z, 9) < 6.4 ? V('turchese') : V('scuro'), .15];
    if (Math.abs(x - 108) < .9) return [mod(z, 11) < 5 ? V('segnaleArancio', .75) : V('scuro'), .15];
    for (const [cx, cz] of [...PIAZZOLE, ...PARCHEGGI]) { const d = Math.hypot(x - cx, z - cz); if (Math.abs(d - 19) < .8) return [V('guida', .85), .25]; if (d < 19 && Math.abs(d - 14) < .35) return [V('bianco', .8), .15]; }
    const a = mod(x, 14), b = mod(z, 10);
    if (a < .4 || b < .4) return [V('ardesia'), -.4];
    const i = Math.floor(x / 14), j = Math.floor(z / 10);
    return [V(hf((x + z * .4) / 90, z / 46, 61) > .6 ? 'scafo' : 'antracite', .955 + hash(i, j, 63) * .05 + hf(x / 3.5, z / 2.5, 2) * .04), hash(i, j, 62) > .93 ? .8 : 0];
  });
  g.rilievo(2, 1, F, APE.x0, X1, APE.y0, APE.y1, (x, y) => {
    const p = Math.abs(x - 112), q = y - APE.y0, dentro = p < 46 && q < 92 && q < 92 - (p - 28), orlo = p < 50 && q < 96 && q < 96 - (p - 29);
    if (dentro) { const griglia = mod(x, 15.3) < 1.4 || mod(q, 18) < 1.2; if (griglia) return [V('ardesia', 1.3), -8];
      if (mod(q, 9) > 6.6 && mod(x, 4.6) < 2.8 && hf(x / 4.6, q / 9, 4) > .35) return [V(hf(x / 9, q / 9, 5) > .8 ? 'freddo' : 'ambra', .85), -13];
      return [q < 14 ? V('portale', .9) : V(mod(x, 31) < 3 ? 'canna' : 'bronzo', .75 + hf(x / 8, q / 7, 3) * .3), -14]; }
    if (orlo) return [V('ambraChiara', 1.05), 4];
    if (mod(q, 15) < 1.8) return [V('canna', .9), 3.4];
    if (mod(q, 15) < 2.6) return [mod(x, 38) < 26 ? V('ambra', .9) : V('scuro'), 3.6];
    if (mod(x, 41) < 3.2) return [V('antracite'), 2.4];
    const w = finestra(x, y, 3, APE.y0 + 4.2, 777, .46); return [w || V('scuro', .9 + hf(x / 6, y / 5) * .2), w ? -.6 : 0];
  });
  // soffitto: travi e strisce di luce
  g.rilievo(1, -1, APE.y1 + 1, APE.x0, X1, F, -1, (x, z) => {
    if (Math.abs(mod(x, 44) - 22) < 1) return [mod(z, 17) < 12 ? V('ambraChiara') : V('scuro'), .3];
    return [V('ardesia', 1.1), mod(z, 34) < 3 ? 3.5 : 0];
  });
  // montanti con filo turchese e ballatoi
  for (const [x, z] of [[-24, -52], [-24, -185], [135, -215], [285, -60], [285, -175], [390, -110], [480, -205], [440, -40], [560, -120]]) {
    g.scatola(x, APE.y0, z, x + 5, APE.y1, z + 5, (px, py) => V(mod(py, 11) < .8 ? 'ardesia' : 'antracite'));
    for (let y = APE.y0 + 4; y < APE.y1 - 3; y += 6.5) g.scatola(x + 1.8, y, z + 5, x + 3.2, y + 4, z + 5.7, V('turchese', .95));
  }
  for (const y of [40, 82, 126, 170, 214, 250].map(h => APE.y0 + h)) {
    g.scatola(APE.x0, y, F + 3, X1, y + 1.4, F + 12, V('antracite'));
    for (let x = APE.x0; x < X1; x += 2.6) g.scatola(x, y + 1.4, F + 11, x + .45, y + 3.2, F + 11.5, V('grigio', .9));
    g.scatola(APE.x0, y + 3.2, F + 11, X1, y + 3.7, F + 11.5, V('grigio'));
  }
  // ponte sospeso
  g.scatola(APE.x0, 52, -96, X1, 54.2, -90, (x) => mod(x, 7) < 4.5 ? V('antracite') : V('guida', .8));
  for (let x = APE.x0 + 12; x < X1; x += 31) g.trave([x, 54, -93], [x, APE.y1, -93], .7, V('canna'));
  // navette parcheggiate, in volo e casse
  const R = rng(4242);
  for (let i = 0; i < 210; i++) { const x = R(APE.x0 + 4, 610), z = R(F + 14, -12), w = R(1.5, 6), h = R(1, 4), d = R(1.5, 5), k = R();
    if (suPiazzola(x, z, 30) || Math.abs(x - 108) < 40 && k < .8) continue;
    g.scatola(x, APE.y0, z, x + w, APE.y0 + h, z + d, V(k > .95 ? 'arancio' : k > .88 ? 'bronzo' : k > .45 ? 'canna' : 'antracite', .9 + R() * .15)); }
  // culle di appoggio: anello su otto pilastrini, nessuna torre né braccio
  for (const [cx, cz] of [...PIAZZOLE, ...PARCHEGGI]) {
    const y = APE.y0;
    g.superficie(46, 1.2, (s, t) => { const a = s * 6.2832; return [cx + Math.sin(a) * 7.1, y + 6.8 + t * 1.2, cz + Math.cos(a) * 7.1]; }, s => V(mod(s * 24, 1) < .5 ? 'canna' : 'antracite'));
    for (let r = 4.8; r < 7.2; r += .35) g.superficie(6.3 * r, .1, s => [cx + Math.sin(s * 6.2832) * r, y + 8, cz + Math.cos(s * 6.2832) * r], s => V(r > 6.6 && mod(s * 16, 1) < .35 ? 'guida' : 'grigio', .9));
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39, px = cx + Math.sin(a) * 7, pz = cz + Math.cos(a) * 7;
      g.trave([cx + Math.sin(a) * 9.5, y, cz + Math.cos(a) * 9.5], [px, y + 7, pz], 1.5, V('canna')); g.scatola(px - .5, y + 8, pz - .5, px + .5, y + 8.8, pz + .5, V(i & 1 ? 'turchese' : 'segnaleArancio')); }
  }
}

export function fianco(g) {
  parete(g); ingresso(g); galleria(g);
}
// tetto invisibile che chiude la sala al sole (usato solo per le ombre)
export function occlusore(g) { g.rilievo(1, 1, APE.y1 + 7, APE.x0 - 10, 660, APE.fondo - 6, 0, () => [V('scuro'), 0]); }

const inquadra = (at, d, gradi, alza, extra) => { const y = gradi * Math.PI / 180, p = alza * Math.PI / 180;
  return { at, eye: [at[0] + d * Math.sin(y) * Math.cos(p), at[1] + d * Math.sin(p), at[2] + d * Math.cos(y) * Math.cos(p)], hfov: 36, dist: d,
    sole: [-0.74, 0.58, 0.34], riempi: [0.82, -0.12, 0.52], raggiOmbra: [d * .4, d * 1.05], raggioAO: 3.2, esposizione: 1.0, ...extra }; };
const L = (pos, portata, colore, caduta) => ({ pos, portata, colore, caduta });
const caldo = [6.2, 3.4, 1.35];
export const SCENA = {
  starship: { centro: [-75, -62, 105], prua: [0.84, 0.1, -0.45], scudo: [0.47, -0.22, 0.86] },
  luci: [
    L([50, 95, -50], 230, caldo, .0011), L([260, 92, -90], 260, caldo, .0011), L([112, -130, -240], 210, [8, 5, 2.3], .0009),
    L([70, -112, -52], 125, [4.2, 3.4, 2.4], .0016), L([200, -115, -82], 130, [4.2, 3.4, 2.4], .0016),
    L([-10, 104, 22], 80, [2.6, 1.6, .75], .004), L([160, 104, 24], 100, [2.6, 1.6, .75], .004), L([66, -45, 12], 70, [2.8, 1.0, .25], .006),
    L([-150, 139, 4], 60, [1.6, 1.0, .5], .006), L([135, -160, -140], 140, [.35, 1.5, 1.9], .003),
  ],
  camera: inquadra([25, -35, 0], 1080, -30, 11),
  salaCamera: inquadra([128, -118, -112], 505, -3, 10, { raggioAO: 2.6, esposizione: 1.08 }),
};
export const orienta = (prua, scudo) => {
  const n = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const Y = n(prua), k = scudo[0] * Y[0] + scudo[1] * Y[1] + scudo[2] * Y[2], Z = n(scudo.map((v, i) => v - Y[i] * k));
  return [[Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]], Y, Z];
};
