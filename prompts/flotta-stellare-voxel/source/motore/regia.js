// Trailer: un unico piano sequenza di 74 s. T = secondi di film; il brano parte da INIZIO_BRANO.
import { Griglia } from './lib/voxel.js';
import { V, sub, add, mul, dot, cross, norm, clamp, rng, mod } from './lib/base.js';
import { fianco, occlusore, SCENA, orienta, APE, PIAZZOLE, PARCHEGGI } from './modelli/fianco.js';
import { creaOptimus } from './modelli/optimus.js';
import { starship } from './modelli/starship.js';
import { creaFlotta, sciaStarship } from './modelli/flotta.js';
import { ponte } from './modelli/ponte.js';

export const INIZIO_BRANO = 147, DURATA = 74, FPS = 24;
// momenti legati al brano (secondi di film): attacco a 148 s, salto a 170,0 s (rivelazione), punto più forte a 202,3 s (sala immensa)
export const EVENTI = { rivelazione: 23.0, separazione: 48.5, entraSala: 55.3, esceSala: 65.0, picco: 55.3 };

// l'ingresso dettagliato sta sul fianco sinistro dell'ammiraglia (z negativo): coordinate locali -> mondo
const O = [-3680, -340, -880];
const mondo = p => [p[0] + O[0], p[1] + O[1], O[2] - p[2]];
const verso = d => [d[0], d[1], -d[2]];
const SPECCHIO = [[1, 0, 0], [0, 1, 0], [0, 0, -1]];

const liscio = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const dolce = (a, b, t) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
// curva cubica monotona: passa dalle chiavi senza mai oltrepassarle, velocità continua
function curva(tempi, valori, t) {
  const n = tempi.length;
  if (t <= tempi[0]) return valori[0]; if (t >= tempi[n - 1]) return valori[n - 1];
  let i = 0; while (t > tempi[i + 1]) i++;
  const pend = k => (valori[k + 1] - valori[k]) / (tempi[k + 1] - tempi[k]);
  const tg = k => { if (k === 0 || k === n - 1) return 0; const a = pend(k - 1), b = pend(k); if (a * b <= 0) return 0;
    const h0 = tempi[k] - tempi[k - 1], h1 = tempi[k + 1] - tempi[k], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = tempi[i + 1] - tempi[i], s = (t - tempi[i]) / h, s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * valori[i] + (s3 - 2 * s2 + s) * h * tg(i) + (-2 * s3 + 3 * s2) * valori[i + 1] + (s3 - s2) * h * tg(i + 1);
}
const curva3 = (chiavi, t, campo = 1) => [0, 1, 2].map(c => curva(chiavi.map(k => k[0]), chiavi.map(k => k[campo][c]), t));

// ---------- traiettorie ----------
// Starship protagonista, sotto il fianco dell'ammiraglia: così la nave enorme sta sopra, fuori campo, finché la cinepresa non si alza
const P0 = [2000, -4200, -5400];
const eroe = T => add(P0, [T * 4, T * .15, 0]);
// Starship che entra: punta al centro dell'apertura, rallenta e si ferma prima di dividersi
const CENTRO = [150, -55, 110], PRUA_L = norm([.45, .04, -.89]), SCUDO_L = [.05, -1, 0];
const arrivo = [[34, [2600]], [40, [1200]], [43.5, [540]], [46, [195]], [48.5, [0]]];
const entrante = T => sub(mondo(CENTRO), mul(verso(PRUA_L), curva(arrivo.map(k => k[0]), arrivo.map(k => k[1][0]), T)));
// i due stadi, in coordinate locali dello spazioporto (centro dello stadio)
const [PB, PN] = PIAZZOLE;
const stadioB = [[48.5, add(CENTRO, mul(PRUA_L, -23))], [50.2, [112, -66, 108]], [51.8, [76, -80, 24]], [52.9, [PB[0], -92, -78]], [54.5, [PB[0], APE.y0 + 43, PB[1]]]];
const stadioN = [[48.5, add(CENTRO, mul(PRUA_L, 37))], [50.2, [192, -50, 30]], [51.6, [212, -60, -64]], [53, [PN[0], -90, PN[1]]], [54.7, [PN[0], APE.y0 + 31, PN[1]]]];

// ---------- cinepresa ----------
// chiave: [tempo, occhio, mira, gradi orizzontali, sistema]; 'e' = relativo alla protagonista, 's' = alla Starship entrante,
// 'l' = locale spazioporto, 'p' = accanto a una Starship parcheggiata nella sala immensa, 'm' = mondo
const TRATTI = [
  { da: 0, chiavi: [
    // punta della Starship, arretramento lungo il corpo
    [0, [101, 4, -31], [54, -.5, 0], 27, 'e'], [3.5, [95, 6, -43], [50, 0, 0], 29, 'e'], [7.5, [88, -7, -72], [37, 0, 0], 33, 'e'],
    [11, [108, -20, -130], [8, -6, 60], 37, 'e'],
    // la seconda nave, molto più grande: resta in quadro finché l'ombra le copre entrambe
    [14.5, [138, 14, -300], [-30, -170, 900], 42, 'e'], [18, [168, 40, -405], [-50, -270, 1500], 44, 'e'], [20.4, [190, 40, -470], [-90, -260, 1700], 45, 'e'],
    // la cinepresa si alza e scopre l'ammiraglia sopra
    [23.2, [240, 110, -600], [-650, 1750, 2300], 52, 'e'], [26, [330, 320, -880], [-1450, 3300, 3500], 58, 'e'],
    [30.5, [5200, -3200, -15500], [200, -1300, -1500], 55, 'm'], [34.8, [8400, -2500, -18200], [1300, -450, 0], 55, 'm'],
    [39, [1700, -300, -12600], [-1700, -300, -1200], 53, 'm'],
    [43.5, [-300, 102, -390], [90, -12, 170], 52, 's'], [46, [-215, 55, -215], [75, -5, 150], 50, 's'],
    [48.5, [40, -8, 335], [146, -68, 45], 52, 'l'], [51, [98, -44, 262], [138, -92, -25], 54, 'l'], [53.2, [134, -84, 138], [132, -120, -100], 60, 'l'], [55.3, [116, -114, -30], [112, -126, -259], 56, 'l']] },
  { da: EVENTI.entraSala, sala: true, chiavi: [
    // teleobiettivo da lontano: robot e Starship stanno quasi alla stessa distanza, la scala si legge giusta
    [55.3, [-176, 9, 118], [0, 28, 0], 35, 'p'], [57.2, [-166, 11, 110], [0, 33, 0], 37, 'p'], [60, [-236, 34, 158], [2, 68, -2], 52, 'p'], [61.8, [-255, 105, 190], [130, 78, 20], 58, 'p'],
    [63.4, [-780, 300, -40], [1200, 260, 0], 66, 'm'], [65, [-80, 520, 150], [2400, 230, -60], 70, 'm']] },
  { da: EVENTI.esceSala, chiavi: [
    // uscita e congedo: la flotta vista da poppa che si allontana
    [65, [60, -96, 150], [105, -122, -110], 60, 'l'], [67.4, [-1700, 300, 1700], [100, -60, -220], 54, 'l'],
    [70.5, [-13800, 1500, -6200], [-4200, -100, -600], 48, 'm'], [74, [-17800, 2500, -7600], [-1500, 150, 0], 46, 'm']] },
];
function inquadratura(tratto, T, ancora) {
  const base = { m: p => p, e: p => add(eroe(T), p), s: p => add(entrante(T), p), l: mondo, p: p => add(ancora, p) };
  const tempi = tratto.chiavi.map(k => k[0]);
  const punti = tratto.chiavi.map(k => [k[0], base[k[4]](k[1]), base[k[4]](k[2])]);
  return { eye: curva3(punti, T, 1), at: curva3(punti, T, 2), hfov: curva(tempi, tratto.chiavi.map(k => k[3]), T) };
}
// MOTIVAZIONE: media pesata nel tempo attorno all'istante: la cinepresa accelera e frena in modo graduale, senza strappi alle chiavi.
function cinepresa(T, ancora) {
  const i = TRATTI.reduce((n, t, k) => T >= t.da ? k : n, 0), tratto = TRATTI[i], fine = TRATTI[i + 1]?.da ?? DURATA;
  const somma = { eye: [0, 0, 0], at: [0, 0, 0], hfov: 0 }; let peso = 0;
  for (let k = -7; k <= 7; k++) { const w = Math.exp(-k * k / 16), c = inquadratura(tratto, clamp(T + k * .17, tratto.da, fine), ancora);
    peso += w; somma.hfov += c.hfov * w; for (let a = 0; a < 3; a++) { somma.eye[a] += c.eye[a] * w; somma.at[a] += c.at[a] * w; } }
  return { eye: mul(somma.eye, 1 / peso), at: mul(somma.at, 1 / peso), hfov: somma.hfov / peso, sala: !!tratto.sala };
}

// ---------- costruzione ----------
export function prepara(M, avvisa = () => {}) {
  const F = creaFlotta(), conti = {};
  const carica = (nome, m) => { const n = m.blocchi.reduce((s, b) => s + b.n, 0); conti[nome] = n; avvisa(nome + ' ' + n);
    return { geo: M.carica(m.blocchi, m.passo), getti: m.getti.length ? M.caricaGetti(m.getti) : null, navi: m.navi, blocchi: m.blocchi, passo: m.passo }; };
  const solido = (nome, passo, fn) => { const g = new Griglia(passo); fn(g); return carica(nome, { blocchi: g.blocchi(), passo, getti: new Float32Array(0), navi: [] }); };
  const esterno = [], interno = [], statici = [];
  const metti = (m, opz = {}, lista = esterno) => { const o = [M.oggetto(m.geo, opz)]; if (m.getti) o.push(M.getto(m.getti, opz)); lista.push(...o); return o; };

  // ammiraglia: forme del concept, con la zona dell'ingresso lasciata al modello dettagliato
  const taglio = p => p[0] > O[0] - 440 && p[0] < O[0] + 640 && p[1] > O[1] - 275 && p[1] < O[1] + 230 && p[2] < -600;
  const ammiraglia = carica('ammiraglia', F.ammiraglia(taglio)), madre = [];
  madre.push(...metti(ammiraglia)); statici.push({ m: ammiraglia, pos: [0, 0, 0], z: 1 });
  const anello = carica('anello', F.anello());
  const anelli = [-520, 520].map((x, i) => ({ o: M.oggetto(anello.geo, { pos: [x, 0, 0] }), fase: i ? .9 : 0, giro: i ? -.11 : .11 }));
  esterno.push(...anelli.map(a => a.o)); anelli.forEach(a => { a.o.base = a.o.pos; a.o.dett = 20; });
  madre.push(...anelli.map(a => a.o));
  const lato = solido('ingresso', .5, fianco); madre.push(...metti(lato, { pos: O, assi: SPECCHIO })); statici.push({ m: lato, pos: O, z: -1 });
  madre.forEach(o => o.dett = 24);
  madre.slice(-1).forEach(o => o.dett = 0);
  madre.push(...metti(solido('tetto', 2, occlusore), { pos: O, assi: SPECCHIO, soloOmbra: true }));
  const tappo = solido('chiusura', 1.6, g => g.rilievo(0, -1, 642, APE.y0, APE.y1 + 6, APE.fondo, 0, (y, z) => [mod(y, 9) > 6.8 && mod(z, 6) < 3.4 ? V('ambra', .85) : V(mod(y, 41) < 2 ? 'canna' : 'ardesia', 1.1), 0]));
  madre.push(...metti(tappo, { pos: O, assi: SPECCHIO }));
  madre.forEach(o => { o.base = o.pos; o.esente = true; });

  // Starship: protagonista ad alta densità, poi livelli più leggeri
  const nave = (nome, passo, parte) => solido(nome, passo, g => starship(g, parte));
  const hero = solido('starshipEroe', .05, g => starship(g, undefined, true)), media = nave('starshipMedia', .3), lontana = nave('starshipLontana', 1.3);
  const booster = nave('booster', .3, 'booster'), superiore = nave('stadioSuperiore', .3, 'nave');
  const scia = M.caricaGetti(sciaStarship(0, 70, 5)), sciaN = M.caricaGetti(sciaStarship(72, 42, 8));
  const veicolo = (m, lista = esterno, s = scia) => { const o = M.oggetto(m.geo); o.cil = true; const g = s ? M.getto(s) : null; lista.push(o); if (g) lista.push(g);
    return { o, g, poni(centro, quota, prua, scudo, forza = 1) { const assi = orienta(prua, scudo), pos = sub(centro, mul(assi[1], quota)); o.assi = assi; o.pos = pos; if (g) { g.assi = assi; g.pos = pos; g.forza = forza; } },
      mostra(v) { o.nascosto = !v; if (g) g.nascosto = !v; } }; };
  const prot = veicolo(hero), protLontana = veicolo(media);
  const E = veicolo(media), EB = veicolo(booster, esterno, null), EN = veicolo(superiore, esterno, sciaN);
  EB.o.nascosto = EN.o.nascosto = true;
  // poche Starship attorno alla protagonista, distanti e con moto lento e uniforme
  const sciame = [[420, 150, 560], [-640, -210, 950], [980, 60, 1500], [-1150, 330, 1450], [330, -390, 2000], [-330, 430, 2600]].map((p, i) => ({ v: veicolo(i < 2 ? media : lontana), p, i }));

  // formazione del concept: le posizioni finali sono quelle dell'immagine approvata
  const R = rng(31);
  const rifornitrici = F.gruppi.shp.map(p => ({ v: veicolo(lontana), p }));
  const classe = (nome, m, spots) => spots.map((p, i) => ({ o: metti(m, { pos: p }), p, da: [-(1600 + R() * 1400), R(-250, 250), R(-250, 250)], i, nome }));
  const sec = carica('secondaria', F.secondaria()), ter = carica('terziaria', F.terziaria()), sen = carica('sentinella', F.sentinella()), cac = carica('caccia', F.caccia());
  const scorte = [...classe('sec', sec, F.gruppi.sec), ...classe('ter', ter, F.gruppi.ter), ...classe('sen', sen, F.gruppi.sen)];
  for (const s of scorte) for (const o of s.o) o.dett = s.nome === 'sec' ? 15 : s.nome === 'ter' ? 11 : 8;
  const sciami = [];
  for (const centro of F.sciami) for (let k = 0; k < 11; k++) { const r = Math.ceil(k / 2), d = k % 2 ? 1 : -1;
    sciami.push(...metti(cac, { pos: add(centro, [-r * 330 + R(-70, 70), d * r * 190 + R(-60, 60), r * 260]) })); }
  // la seconda nave: c'è fin dall'inizio, fuori campo; è la cinepresa a scoprirla arretrando
  const secV = carica('secondariaVicina', F.secondaria(3.5)), attrice = metti(secV, {}); attrice.forEach(o => o.dett = 15);
  const viaAttrice = [[0, [-60, -700, 3720]], [23, [-250, -690, 3560]], [44, [-250, -600, 3500]]];

  // robot: danno la scala accanto alle Starship, nell'ingresso e nella sala immensa
  const optimus = creaOptimus(M), robot = [];
  const primaDeiFermi = esterno.length;
  const casuale = rng(77);
  [[88, -84], [93, -97], [57, -82], [180, -116], [216, -152], [121, -62], [136, -96], [99, -142], [152, -44], [128, -150], [104, -20], [172, -72]].forEach(([x, z], i) =>
    robot.push(optimus(esterno, mondo([x, APE.y0 + .6, z]), [casuale(-1, 1), casuale(-1, 1)], 5 + casuale(0, 9), casuale())));
  // Starship già parcheggiate in verticale nell'ingresso
  PARCHEGGI.forEach(([x, z], i) => { const v = veicolo(media, esterno, null); v.poni(mondo([x, APE.y0 + 66, z]), 60, [0, 1, 0], verso([[.5, 0, .86], [.9, 0, .4], [-.3, 0, .95], [.2, 0, 1]][i])); });
  // robot e parcheggiate stanno dentro l'ingresso: finché l'ammiraglia non è in scena non devono galleggiare nel vuoto
  const fermiNelIngresso = esterno.slice(primaDeiFermi);

  // spazioporto immenso: scena separata, si entra attraverso il portale
  // MOTIVAZIONE: accanto alla Starship in primo piano i cubi da 4 m (casse comprese) falsavano la scala: li sostituisce un ponte fine
  const zonaPonte = F.zonaPonte;
  const sala = carica('sala', F.sala(zonaPonte));
  metti(sala, {}, interno).forEach(o => o.dett = 9); statici.push({ m: sala, pos: [0, 0, 0], z: 1, sala: true });
  const ferme = sala.navi.filter(n => n.inPiedi);
  const P = ferme.filter(n => n.p[2] < 0).sort((a, b) => a.p[0] - b.p[0])[0].p, ancora = [P[0], 4.2, P[2]];
  metti(solido('ponte', .25, g => ponte(g, ancora, ferme.map(n => n.p))), {}, interno);
  const culla = solido('culla', .25, g => { for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832 + .39; g.trave([Math.sin(a) * 9.5, 0, Math.cos(a) * 9.5], [Math.sin(a) * 6.4, 9, Math.cos(a) * 6.4], 1.5, V('canna'));
    g.scatola(Math.sin(a) * 6.4 - .5, 9.4, Math.cos(a) * 6.4 - .5, Math.sin(a) * 6.4 + .5, 10.2, Math.cos(a) * 6.4 + .5, V(i & 1 ? 'turchese' : 'segnaleArancio')); }
    for (let r = 4.6; r < 7; r += .5) g.superficie(6.3 * r, .1, s => [Math.sin(s * 6.2832) * r, 9, Math.cos(s * 6.2832) * r], () => V('grigio', .9)); });
  ferme.forEach((n, i) => { const eroina = n.p === P, vicina = Math.hypot(n.p[0] - P[0], n.p[2] - P[2]) < 1000; const v = veicolo(eroina ? hero : vicina ? media : lontana, interno, null);
    v.poni([n.p[0], 74, n.p[2]], 60, [0, 1, 0], eroina ? [-.22, 0, .97] : [[.5, 0, .86], [-.8, 0, .6], [.95, 0, -.3]][i % 3]); metti(culla, { pos: [n.p[0], 4, n.p[2]] }, interno); });
  // robot ai piedi della Starship: mai molto più vicini alla cinepresa della nave, altrimenti la prospettiva li fa sembrare giganti
  const versoCamera = [-.83, .56];
  for (let i = 0, messi = 0; messi < 34 && i < 400; i++) { const a = casuale(0, 6.2832), r = casuale(10.5, i % 3 ? 30 : 62), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (x * versoCamera[0] + z * versoCamera[1] > 14) continue; messi++;
    robot.push(optimus(interno, add(ancora, [x, .25, z]), [-Math.sin(a), Math.cos(a)], 2.5 + casuale(0, 4), casuale())); }

  function scena(T) {
    const c = cinepresa(T, ancora), d = Math.hypot(...sub(c.at, c.eye));
    for (const o of esterno) o.nascosto = c.sala; for (const o of interno) o.nascosto = !c.sala;
    const cam = { eye: c.eye, at: c.at, hfov: c.hfov, near: clamp(d * .012, .3, 40), far: 160000, raggiOmbra: [clamp(d * .45, 55, 9000), clamp(d * 1.15, 220, 22000)], raggioAO: clamp(d * .004, .35, 22) };
    M.luci = [];
    const L = (pos, portata, colore, caduta) => M.luci.push({ pos, portata, colore, caduta });
    const picco = (t0, w) => Math.exp(-(((T - t0) / w) ** 2));
    robot.forEach(r => r(T));
    if (c.sala) {
      const su = liscio(60.4, 63.4, T);
      cam.sole = [.15, .98, .1]; cam.riempi = [-.8, .2, .3]; cam.esposizione = 1.45; cam.near = .4 + su * 4; cam.raggiOmbra = [70 + su * 850, 420 + su * 2800]; cam.raggioAO = .6 + su * 8.4;
      L(add(ancora, [-52, 70, 20]), 190, [5.2, 4.0, 2.7], .0008); L(add(ancora, [24, 18, -30]), 110, [1.2, 3.0, 4.2], .002); L(add(ancora, [-20, 9, 30]), 55, [2.4, 1.7, .9], .004);
      L(add(ancora, [-120, 190, -230]), 620, [3.6, 2.4, 1.3], .00004); L(add(ancora, [430, 150, -220]), 600, [1.0, 2.0, 3.4], .00004);
      for (const x of [-1750, -550, 650, 1850]) L([x, 820, 0], 1500, [7, 4.6, 2.3], .000012);
      for (const x of [300, 1700]) for (const z of [-560, 560]) L([x, 160, z], 800, [3.4, 2.2, 1.0], .00003);
      L([2300, 260, 0], 1300, [8, 6, 3.4], .000012);
    } else {
      // sole: sulla protagonista arriva da prua; durante l'eclissi passa dalla parte del fianco dell'ammiraglia
      const r = EVENTI.rivelazione, k = liscio(r - 3.5, r + .3, T), sotto = liscio(20.5, 23, T) * (1 - liscio(31, 36, T));
      // in apertura il sole è basso e radente: prende insieme acciaio e piastrelle
      cam.sole = norm(mix(mix([.5, .2, -.84], [.42, .62, -.66], liscio(10, 17, T)), [-.6, .5, -.62], k));
      // vista da sotto, l'ammiraglia riceve un controluce dal basso
      cam.riempi = norm(mix(mix([-.8, -.15, -.4], [.8, -.12, -.5], k), [.35, -.85, -.4], sotto)); cam.esposizione = .92 + .13 * liscio(10, 20, T) + .12 * sotto;
      // l'ombra: la prua dell'ammiraglia, ancora fuori campo, copre prima la nave grande e poi la Starship
      if (T >= 17.5 && T < r + .5) cam.muro = { n: [1, 0, 0], d: eroe(T)[0] + curva([17, 18.4, 19.9, 21.2, 23], [-2900, -900, -30, 900, 2800], T), s: 140, k: 1 - liscio(r, r + .45, T) };
      if (T < 33) { const p = eroe(T); L(add(p, [75, -38, -45]), 170, [.35, .6, 1.3], .0006); L(add(p, [-76, -3, 0]), 90, [1.4, 3.8, 10], .004); }
      if (T >= 42 && T < 68.5) { SCENA.luci.forEach(l => L(mondo(l.pos), l.portata, l.colore, l.caduta)); L(mondo([140, -108, -80]), 120, [3.2, 3.0, 2.8], .002); }
      else if (T >= 24) { L([-7100, 0, 0], 3600, [3, 9, 24], .000003); L([-6900, 900, -900], 2600, [1.2, 3.6, 10], .000004); L([-6700, -1100, -700], 2600, [1.2, 3.6, 10], .000004); }
    }
    // lampi: ritorno della luce sul salto del brano e passaggi attraverso il portale
    cam.lampo = clamp(.16 * picco(EVENTI.rivelazione + .08, .2) + 1.05 * picco(EVENTI.entraSala, .24) + 1.05 * picco(EVENTI.esceSala, .24), 0, 1);
    if (!c.sala && T >= EVENTI.rivelazione && T < EVENTI.rivelazione + 4) cam.esposizione += .3 * Math.exp(-(T - EVENTI.rivelazione) * 1.4);
    // apertura dal nero e sola chiusura finale
    cam.esposizione *= liscio(-.2, 1.4, T) * (1 - liscio(DURATA - 1.5, DURATA - .05, T));
    if (c.sala) return cam;

    // l'ammiraglia scivola sopra di loro da poppa, lenta: non entra mai in campo di fronte
    const alta = [-3200 * (1 - dolce(17, 33, T)), 0, 0];
    for (const o of madre) { o.pos = add(o.base, alta); o.nascosto = T < 19.5; }
    anelli.forEach(a => { const g = a.fase + T * a.giro; a.o.assi = [[1, 0, 0], [0, Math.cos(g), Math.sin(g)], [0, -Math.sin(g), Math.cos(g)]]; });
    for (const o of fermiNelIngresso) o.nascosto = T < 36;
    const pE = eroe(T), vicina = T < 29; prot.mostra(vicina); protLontana.mostra(!vicina);
    (vicina ? prot : protLontana).poni(pE, 60, [1, .035, .02], [0, -1, .12], .85);
    sciame.forEach(s => s.v.poni(add(pE, add(s.p, [(T - 23) * (1.5 + s.i % 3 * .8), 0, 0])), 60, [1, .03, 0], [0, -1, .1], .8));
    // MOTIVAZIONE: la stessa nave scivola poi al proprio posto nella formazione, così non scompare né compare in campo
    const qa = mix(add(pE, curva3(viaAttrice, T)), add(scorte[0].p, [(T - 66) * 2, 0, 0]), dolce(35, 64, T));
    attrice.forEach(o => { o.pos = qa; });
    const flotta = T >= EVENTI.rivelazione;
    rifornitrici.forEach((s, i) => { s.v.poni(add(s.p, [(T - 66) * (4 + i % 5), 0, 0]), 60, [1, 0, 0], [0, -.9, -.4], 1); s.v.mostra(flotta); });
    for (const o of sciami) o.nascosto = !flotta;
    for (const s of scorte) {
      const q = add(add(s.p, mul(s.da, 1 - dolce(EVENTI.rivelazione, 50, T))), [(T - 66) * (s.nome === 'sen' ? 3 : 2), 0, 0]);
      for (const o of s.o) { o.pos = q; o.nascosto = !flotta || s === scorte[0]; }
    }
    // Starship che entra: unita fino al centro dell'apertura, poi due stadi verso le due piazzole
    const unita = T >= 34 && T < EVENTI.separazione, divisa = T >= EVENTI.separazione;
    E.mostra(unita); EB.o.nascosto = !divisa; EN.mostra(divisa);
    if (unita) E.poni(entrante(T), 60, verso(PRUA_L), verso(SCUDO_L), 1 - .8 * liscio(44, 48.3, T));
    if (divisa) {
      const kb = liscio(48.9, 52.3, T), kn = liscio(49.2, 52.8, T);
      EB.poni(mondo(curva3(stadioB, T)), 37, norm(verso(mix(PRUA_L, [.001, 1, 0], kb))), norm(verso(mix(SCUDO_L, [.5, 0, .86], kb))));
      const cn = mondo(curva3(stadioN, T)), pn = norm(verso(mix(PRUA_L, [.001, 1, 0], kn)));
      EN.poni(cn, 97, pn, norm(verso(mix(SCUDO_L, [.83, 0, -.56], kn))), (T < 54.4 ? .55 + .45 * Math.exp(-(T - 48.6) * 2) : 0) * (1 - liscio(53.8, 54.6, T)));
      const sbuffo = Math.exp(-(T - EVENTI.separazione) * 2.2);
      L(mondo(add(curva3(stadioN, T), [-4, -14, 0])), 85, [1.2 + 3 * sbuffo, 3.6 + 6 * sbuffo, 9 + 12 * sbuffo], .004);
    }
    return cam;
  }
  return { scena, conti, statici, mobili: { E, EB, EN, mondoL: mondo }, origine: O };
}
