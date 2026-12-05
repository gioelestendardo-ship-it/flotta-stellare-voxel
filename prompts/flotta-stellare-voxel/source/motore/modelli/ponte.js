// Ponte fine (voxel da 25 cm) attorno alla Starship in primo piano nella sala immensa: lastre, corsie, piazzole e attrezzature in scala umana.
import { V, hf, hash, mod, rng } from '../lib/base.js';

// regione tolta alla sala: sta 8 m dentro il ponte fine, così non restano buchi nel pavimento
export const ZONA = { x0: -1892, x1: -1508, z0: -632, z1: -338 };

export function ponte(g, ancora, piazzole) {
  const [ax, , az] = ancora, x0 = ZONA.x0 - 8, x1 = ZONA.x1 + 8, z0 = ZONA.z0 - 8, z1 = ZONA.z1 + 8, Y = 4.15;
  const vicine = piazzole.filter(p => p[0] > x0 - 25 && p[0] < x1 + 25 && p[2] > z0 - 25 && p[2] < z1 + 25);
  g.rilievo(1, 1, Y, x0, x1, z0, z1, (x, z) => {
    const dx = x - ax, dz = z - az;
    for (const p of vicine) { const d = Math.hypot(x - p[0], z - p[2]);
      if (Math.abs(d - 17) < .22) return [V('guida', .85), 0];
      if (Math.abs(d - 13.4) < .13) return [V('bianco', .8), 0];
      if (d > 14 && d < 16.4) return [mod(Math.atan2(z - p[2], x - p[0]) * 15.2, 2.4) < 1.2 ? V('arancio', .9) : V('ardesia', 1.2), 0];
      if (d < 4.6) return [mod(d, 1.2) < .25 ? V('canna') : V('ardesia'), -.25]; }
    if (Math.abs(Math.abs(dz) - 34) < .3) return [mod(x, 9) < 6.2 ? V('turchese', .8) : V('ardesia'), 0];
    if (Math.abs(Math.abs(dz) - 37.5) < .2) return [V('guida', .75), 0];
    if (Math.abs(dz + 62) < .6 && mod(x, 7) < 3.4) return [V('segnaleArancio', .72), 0];
    const i = Math.floor(x / 7), j = Math.floor(z / 5), a = mod(x, 7), b = mod(z, 5);
    if (a < .26 || b < .26) return [V('ardesia', 1.25), 0];
    const k = hash(i, j, 71);
    if (k > .96) return [mod(a, .75) < .32 ? V('ardesia') : V('canna', .9), 0];
    if ((a < .75 || a > 6.5) && (b < .75 || b > 4.5)) return [V('canna', 1.05), 0];
    const zona = hf(x / 41, z / 33, 5);
    return [V(zona > .66 ? 'scafo' : zona > .2 ? 'antracite' : 'canna', .93 + hash(i, j, 73) * .09 + (hf(x / 1.3, z / .9, 6) - .5) * .045), 0];
  });
  // casse, carrelli e quadri: tutto alto fra mezzo metro e due metri, accanto ai robot fa da metro
  const R = rng(909), libero = (x, z) => vicine.every(p => Math.hypot(x - p[0], z - p[2]) > 19);
  for (let n = 0; n < 55; n++) {
    const cx = ax + R(-150, 140), cz = az + R(-110, 110); if (!libero(cx, cz) || cx < x0 + 6 || cx > x1 - 6 || cz < z0 + 6 || cz > z1 - 6) continue;
    const pezzi = 1 + Math.floor(R(0, 5));
    for (let k = 0; k < pezzi; k++) { const x = cx + R(-3.5, 3.5), z = cz + R(-3, 3), w = R(.6, 1.8), h = R(.4, 1.2), d = R(.6, 1.5), t = R();
      const nome = t > .86 ? 'arancio' : t > .74 ? 'bronzo' : t > .4 ? 'canna' : 'scuro';
      g.scatola(x, Y, z, x + w, Y + h, z + d, (px, py) => V(py > Y + h - .25 || mod(px - x, .8) < .2 ? 'ardesia' : nome, 1));
      if (t < .09) g.scatola(x + w / 2 - .15, Y + h, z + d / 2 - .15, x + w / 2 + .15, Y + h + .3, z + d / 2 + .15, V(t < .04 ? 'segnaleArancio' : 'turchese')); }
  }
  // paletti luminosi ai bordi delle corsie
  for (let x = x0 + 4; x < x1 - 4; x += 12) for (const dz of [-40, 40]) { if (!libero(x, az + dz)) continue; g.scatola(x, Y, az + dz, x + .3, Y + 1.1, az + dz + .3, V('canna')); g.scatola(x, Y + 1.1, az + dz, x + .3, Y + 1.4, az + dz + .3, V('ambraChiara')); }
}
