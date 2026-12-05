// Vettori, matrici, rumore deterministico e palette. Unità: metri ovunque.
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = a => mul(a, 1 / Math.hypot(...a));
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const mod = (a, b) => ((a % b) + b) % b;

export function mm(a, b) { // matrici 4x4 per colonne
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; }
  return o;
}
// MOTIVAZIONE: la vista è solo rotazione; la traslazione si fa in doppia precisione sulla CPU (coordinate relative alla camera, niente tremolii su scale di km).
export const viewRot = (r, u, f) => new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, 0, 0, 0, 1]);
export const persp = (ty, as, n, f) => new Float32Array([1 / (ty * as), 0, 0, 0, 0, 1 / ty, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]);
export const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);

export function hash(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export const hf = (a, b, c) => hash(Math.floor(a), Math.floor(b || 0), Math.floor(c || 0));
export function rng(seed) { let s = seed; return (a = 0, b = 1) => { s = (s * 16807) % 2147483647; return a + (s - 1) / 2147483646 * (b - a); }; }

// palette: [nome, colore, emissione, metallicità, ruvidità] — indice 0 = vuoto
const DEF = [
  ['scafo', '#555B63', 0, .45, .48], ['antracite', '#3B4048', 0, .45, .45], ['grigio', '#73787F', 0, .5, .42], ['ardesia', '#191C22', 0, .3, .65],
  ['arancio', '#D4622F', 0, .15, .55], ['bronzo', '#6B5434', 0, .75, .38], ['scuro', '#2A2E36', 0, .4, .55], ['canna', '#474D57', 0, .65, .34],
  ['inox', '#9BA2AB', 0, .97, .2], ['inoxScuro', '#656B73', 0, .93, .3], ['piastrella', '#101115', 0, .1, .54], ['ugello', '#3A332E', 0, .7, .40],
  ['vetro', '#10161F', 0, .6, .12], ['verde', '#6C9440', 0, 0, .8], ['bianco', '#B9BDC2', 0, .2, .55],
  ['ambra', '#FFA94F', 2.6, 0, 1], ['ambraChiara', '#FFD99A', 2.2, 0, 1], ['ambraFioca', '#C97A34', 1.0, 0, 1], ['freddo', '#CFE6FF', 1.7, 0, 1],
  ['turchese', '#58D6E6', 2.2, 0, 1], ['segnaleArancio', '#FF7A2A', 3.2, 0, 1], ['ione', '#5AA6FF', 4.2, 0, 1], ['rosso', '#FF3B2A', 3.0, 0, 1],
  ['portale', '#E8B878', 0.55, 0, 1], ['guida', '#FFD27A', 1.5, 0, 1],
  ['gelo', '#D6F0FF', 2.6, 0, 1], ['blu', '#1E5CE0', 1.3, 0, 1], ['serraLuce', '#6C9440', .6, 0, 1],
  ['inoxCaldo', '#A09B92', 0, .96, .24], ['inoxFreddo', '#8E99AC', 0, .97, .18], ['cordone', '#B4B9C0', 0, .95, .34], ['piastrellaNuova', '#30333B', 0, .2, .36], ['fugaScudo', '#030304', 0, 0, .95], ['piastrellaFine', '#1B1D23', 0, .13, .45],
];
const lin = h => [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
export const PAL = {};
export const PAL_COLORI = new Float32Array(64 * 4), PAL_MAT = new Float32Array(64 * 4);
DEF.forEach(([n, c, e, m, r], i) => { PAL[n] = i + 1; PAL_COLORI.set([...lin(c), e], (i + 1) * 4); PAL_MAT.set([m, r, 0, 0], (i + 1) * 4); });
// valore di cella: indice di palette + tono (128 = neutro)
export const V = (nome, tono = 1) => PAL[nome] | (clamp(Math.round((tono - 0.7) / 0.6 * 255), 0, 255) << 8);
