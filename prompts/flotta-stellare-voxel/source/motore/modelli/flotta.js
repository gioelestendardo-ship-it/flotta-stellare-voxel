// Flotta in metri a bassa qualità per la regia grezza: rasterizza le forme del concept 5 nelle griglie del motore.
import { Griglia } from '../lib/voxel.js';
import { V, PAL, PAL_COLORI, add, sub, mul, dot, cross, norm, clamp, rng } from '../lib/base.js';
import { creaConcept } from './concept_flotta.js';

const U = 10; // metri per unità del concept
import { ZONA } from './ponte.js';
const emissivo = n => PAL_COLORI[PAL[n] * 4 + 3] > 0;
const sostituto = { arancio: 'segnaleArancio', verde: 'serraLuce', grigio: 'freddo' };

export function creaFlotta() {
  let seme = 7;
  const rnd = () => { seme = (seme * 16807) % 2147483647; return (seme - 1) / 2147483646; };
  const hash = (a, b, c) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
  let g = null, getti = [], navi = [], schiaccia = 1, taglio = null, scala = 1;
  const box = (x, y, z, sx, sy, sz, c, e = 0) => {
    let nome = c[0], tono = c[1];
    if (e > 0) { if (!emissivo(nome)) nome = sostituto[nome] || 'ambraFioca'; tono = clamp(.55 + e * .2, .7, 1.3); }
    else if (emissivo(nome)) { nome = 'antracite'; tono = 1; }
    const u = U * scala, p = [x * u, y * u * schiaccia, z * u * schiaccia], d = [sx * u, sy * u * schiaccia, sz * u * schiaccia];
    if (taglio && taglio(p)) return;
    // fondale oltre il portale della sala: luce calda e morbida, non una lastra bianca
    if (stato.fermo && p[0] > 3890 && emissivo(nome)) { const montante = ((p[2] + 4000) % 96) < 14 || (p[1] % 74) < 9; nome = montante ? 'ardesia' : p[1] < 150 && Math.abs(p[2]) < 240 ? 'ambraChiara' : 'portale'; }
    g.scatola(p[0] - d[0] / 2, p[1] - d[1] / 2, p[2] - d[2] / 2, p[0] + d[0] / 2, p[1] + d[1] / 2, p[2] + d[2] / 2, V(nome, tono));
  };
  // particella: centro, semiasse lungo il getto, raggio, colore lineare per intensità
  const stato = { fermo: false }; // nella sala: niente navette né getti sospesi
  const glowBox = (x, y, z, sx, sy, sz, c, e) => {
    if (stato.fermo) return;
    const k = PAL[c[0]] * 4, f = e * c[1];
    const u = U * scala; getti.push(x * u, y * u * schiaccia, z * u * schiaccia, sx * u * .6, 0, 0, Math.max(sy, sz) * u * .95,
      PAL_COLORI[k] * f, PAL_COLORI[k + 1] * f, PAL_COLORI[k + 2] * f);
  };
  const C = creaConcept({ stato, box, glowBox, rnd, R: (a, b) => a + rnd() * (b - a), hash, add, sub, dot, cross, norm, mul, nave: (p, inPiedi) => navi.push({ p: mul(p, U), inPiedi }) });
  const costruisci = (passo, fn, opzioni = {}) => {
    g = new Griglia(passo); getti = []; navi = []; schiaccia = opzioni.schiaccia || 1; scala = opzioni.scala || 1; taglio = opzioni.taglio || null; fn();
    const esito = { blocchi: g.blocchi(), passo, getti: new Float32Array(getti), navi };
    g = null; return esito;
  };
  const gruppi = {};
  for (const [k, lista] of Object.entries(C.GROUPS)) gruppi[k] = lista.map(p => mul(p, U));
  // punto del quadro del concept (sx, sy in -1..1, profondita in unita rispetto al bersaglio)
  const cm = norm([-.55, .25, -.8]), fw = mul(cm, -1), rt = norm(cross(fw, [0, 1, 0])), up = cross(rt, fw);
  const quadro = (sx, sy, dz) => { const k = (1930 + dz) * Math.tan(.29); return mul(add(add(add([20, 0, 0], mul(fw, dz)), mul(rt, sx * k * 16 / 9)), mul(up, sy * k)), U); };
  const sciami = [[-.05, .66, 1500], [.22, .56, 1900], [-.72, -.3, 1700], [-.38, -.58, 1300], [.6, .46, 1600]].map(p => quadro(...p));
  return {
    gruppi, sciami,
    // taglio: regione del fianco sinistro (z negativo) sostituita dal modello dettagliato dell'ingresso
    ammiraglia: taglio => costruisci(6, C.flagship, { schiaccia: C.SLIM, taglio }),
    anello: () => costruisci(6, () => { C.anello(0, 148, 0.2);
      // tre segnali asimmetrici sul bordo: rendono leggibile il verso di rotazione
      for (const a of [0, 1.75, 3.4]) for (let x = -20; x <= 20; x += 1) for (let d = -.05; d <= .05; d += .008) box(x, Math.sin(a + d) * 159.5, Math.cos(a + d) * 159.5, 1.2, 1.6, 1.6, ['arancio', 1], 2); }, { schiaccia: C.SLIM }),
    secondaria: (passo = 5) => costruisci(passo, C.secondary, { scala: 1.3 }), terziaria: () => costruisci(4, C.tertiary, { scala: 1.33 }), sentinella: () => costruisci(3, C.sentinel, { scala: 1.3 }),
    caccia: () => costruisci(3, C.sentinel, { scala: .55 }),
    sala: taglio => { stato.fermo = true; const s = costruisci(4, C.interior, { taglio }); stato.fermo = false; return s; },
    // regione del pavimento rifatta fine attorno alla Starship in primo piano (vedi modelli/ponte.js)
    zonaPonte: p => p[1] < 16 && p[0] > ZONA.x0 && p[0] < ZONA.x1 && p[2] > ZONA.z0 && p[2] < ZONA.z1,
  };
}

// scia di una Starship, nelle coordinate del veicolo (asse +Y, motori in y = base)
export function sciaStarship(base = 0, lunga = 70, seme = 5) {
  const R = rng(seme), out = [], blu = PAL.ione * 4, gelo = PAL.gelo * 4;
  for (let i = 0; i < 700; i++) {
    const t = Math.pow(R(), 1.7), a = R(0, 6.2832), r = Math.sqrt(R()) * 3.4 * (1 - .35 * t), k = t < .14 ? gelo : blu, f = .16 * Math.pow(1 - t, 1.5);
    out.push(Math.sin(a) * r, base - 1 - t * lunga, Math.cos(a) * r, 0, 2.6, 0, .75 + t * 1.3, PAL_COLORI[k] * f, PAL_COLORI[k + 1] * f, PAL_COLORI[k + 2] * f);
  }
  return new Float32Array(out);
}
