// Generato da un concept precedente (non incluso). Unità del concept: 1 = 10 m.
export function creaConcept({ box, glowBox, rnd, R, hash, add, sub, dot, cross, norm, mul: perNumero, nave, stato }) {
const Q = { bianco: ['scafo', 1], grigio: ['grigio', 1], acciaio: ['antracite', 1], ardesia: ['ardesia', 1], arancio: ['arancio', 1], giallo: ['guida', 1], bronzo: ['bronzo', 1], serra: ['verde', 1], ion: ['ione', 1], blu: ['blu', 1], gelo: ['gelo', 1], luce: ['ambra', 1], teal: ['turchese', 1] };
const mul = (a, s) => typeof a[0] === 'string' ? [a[0], a[1] * s] : perNumero(a, s);
const ring = () => {};
let shipT = 0; const starshipTemplate = () => 0, placeShip = (x, y, z, inPiedi) => nave([x, y, z], !!inPiedi);
const h2 = (a, b, c) => hash(Math.floor(a), Math.floor(b), Math.floor(c));
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x-a)/(b-a), 0, 1); return t*t*(3-2*t); };
const gauss = () => (rnd() + rnd() + rnd() - 1.5)/1.5;

function skin(x, y, z, s) {
  const a = h2(x/52+s, y/24, z/40), b = h2(x/13, y/9+s, z/13), c = h2(x/2.2, y/2.2, z/2.2+s);
  const base = a > 0.95 ? Q.bronzo : a > 0.80 ? Q.grigio : a > 0.42 ? Q.acciaio : Q.bianco;
  return mul(base, 0.93 + 0.09*b + 0.08*c);
}
// guscio a sezione smussata lungo X, con costolature, ponti di finestre e un eventuale taglio
function hull(cx, cy, cz, len, wAt, hAt, v, o = {}) {
  const sd = o.seed || 1, chk = o.ch ?? 0.38; v *= 0.64;
  for (let u = -len/2; u <= len/2; u += v) {
    const t = u/len + 0.5, w = wAt(t), h = hAt(t), ch = Math.min(w, h)*chk;
    const pts = [[-w+ch, h], [w-ch, h], [w, h-ch], [w, -h+ch], [w-ch, -h], [-w+ch, -h], [-w, -h+ch], [-w, h-ch]];
    const rib = ((u + len) % 53) < 2.2, band = o.band && Math.abs(((u + len) % 181) - 24) < 2.6, x = cx+u;
    for (let e = 0; e < 8; e++) {
      const p = pts[e], q = pts[(e+1) % 8], n = Math.max(1, Math.round(Math.hypot(q[0]-p[0], q[1]-p[1])/v));
      for (let k = 0; k < n; k++) {
        const z = p[0] + (q[0]-p[0])*k/n, y = p[1] + (q[1]-p[1])*k/n, side = e === 2 || e === 6;
        if (o.cut && o.cut(x, y+cy, z+cz)) continue;
        const line = ((y + 400) % 23) < v*1.2 || ((z + 400) % 31) < v*1.2;
        let col = rib || line ? Q.ardesia : band ? Q.arancio : skin(x, y+cy, z+cz, sd), em = 0;
        if (side && ((y + 400) % 23) > 4 && ((y + 400) % 23) < 10 && Math.floor(y/2.2) % 2 === 0 && h2(x/1.5, y/2.2, e+sd) > 0.80 && h2(x/26, y/23, sd) > 0.45) { col = Q.luce; em = 2.1; }
        const lift = h2(x/13, (y+z)/9, e+sd*3) > 0.70 ? v*1.2 : 0;
        const nz = e === 2 ? 1 : e === 6 ? -1 : 0, ny = e === 0 ? 1 : e === 4 ? -1 : 0;
        box(x, cy+y+ny*lift, cz+z+nz*lift, v*1.05, v*1.05, v*1.05, col, em || (h2(x/11, e, (y+z)/13) > 0.58 ? -1 : 0));
      }
    }
    if (u < -len/2 + v || u > len/2 - v)
      for (let y = -h; y <= h; y += v) for (let z = -w; z <= w; z += v) {
        if (Math.abs(y) + Math.abs(z) > w + h - ch) continue;
        const win = (y + 400) % 17 < 2.4 && h2(y/2, z/2.4, sd) > 0.62 && h2(y/17, z/21, 4) > 0.45;
        box(x, cy+y, cz+z, v, v, v, win ? Q.luce : (y+400) % 17 < 1 || (z+400) % 27 < 1 ? Q.ardesia : skin(z, y, x, sd+2), win ? 2.2 : 0, 0.95);
      }
  }
}
function slab(cx, cy, cz, sx, sy, sz, v, col, win = 0) {
  v *= 0.68;
  const nx = Math.max(1, Math.round(sx/v)), ny = Math.max(1, Math.round(sy/v)), nz = Math.max(1, Math.round(sz/v));
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) {
    if (i && i < nx-1 && j && j < ny-1 && k && k < nz-1) continue;
    const x = cx - sx/2 + (i+0.5)*sx/nx, y = cy - sy/2 + (j+0.5)*sy/ny, z = cz - sz/2 + (k+0.5)*sz/nz;
    let c = col || skin(x, y, z, 5), em = 0;
    if (win && j % 3 === 1 && j < ny-1 && h2(x/1.7, y, z/1.7) > 1-win*0.75) { c = Q.luce; em = 2.2; }
    box(x, y, z, sx/nx*1.03, sy/ny*1.03, sz/nz*1.03, c, em);
  }
}
function beam(a, b, t, col) { const d = sub(b, a), n = Math.ceil(Math.hypot(...d)/(t*0.8)); for (let i = 0; i <= n; i++) { const p = add(a, mul(d, i/n)); box(p[0], p[1], p[2], t, t, t, col || Q.acciaio, 0, 0.95); } }
const pick = () => { const r = rnd(); return r > 0.93 ? Q.arancio : r > 0.84 ? Q.bronzo : r > 0.55 ? Q.acciaio : null; };
function greebles(x0, x1, y, z0, z1, n, s = 1, dir = 1) {
  for (let i = 0; i < n; i++) { const x = R(x0, x1), z = R(z0, z1), a = R(2, 14)*s, b = R(0.8, 5)*s, c = R(2, 9)*s;
    slab(x, y + dir*b/2, z, a, b, c, Math.max(0.9, 1.1*s), pick());
    if (rnd() > 0.92) { beam([x, y, z], [x, y+dir*(b+R(6, 20)*s), z], 0.5*s, Q.grigio); box(x, y+dir*(b+20*s), z, 0.9*s, 0.9*s, 0.9*s, Q.luce, 4); } }
}
function sideGreebles(x0, x1, y0, y1, z, n, dir, skip) {
  for (let i = 0; i < n; i++) { const x = R(x0, x1), y = R(y0, y1), a = R(3, 18), b = R(1.5, 7), c = R(1, 4.5);
    if (skip && skip(x, y)) continue; slab(x, y, z + dir*c/2, a, b, c, 1.1, pick(), rnd() > 0.8 ? 0.3 : 0); }
}
// getto: nucleo bianco-azzurro, alone blu e dischi di compressione, tutto in particelle additive
function plume(x, y, z, r, len, dense = 1) {
  const n = Math.round(r*r*9*dense) + 120;
  for (let i = 0; i < n; i++) { const t = Math.pow(rnd(), 1.5), spread = r*0.78*(1 - 0.45*t) + r*0.35*t, s = r*R(0.04, 0.10) + 0.18;
    glowBox(x - t*len, y + gauss()*spread, z + gauss()*spread, s*3.4, s, s, Q.blu, 0.75*Math.pow(1-t, 1.5)); }
  for (let i = 0; i < n*0.55; i++) { const t = Math.pow(rnd(), 1.9), spread = r*0.34*(1 - 0.75*t), s = r*R(0.035, 0.08) + 0.15;
    glowBox(x - t*len*0.62, y + gauss()*spread, z + gauss()*spread, s*4.5, s, s, t < 0.16 ? Q.gelo : Q.ion, 0.42*Math.pow(1-t, 1.4)); }
  for (let d = 1; d <= 5; d++) { const px = x - d*r*0.95, rr = r*0.46*(1 - d*0.13);
    for (let i = 0; i < r*7; i++) { const a = R(0, 6.283), q = Math.sqrt(rnd())*rr, s = r*0.05 + 0.15; glowBox(px + gauss()*r*0.08, y + Math.sin(a)*q, z + Math.cos(a)*q, s, s*1.4, s*1.4, Q.gelo, 0.3/d); } }
}
function nozzle(x, y, z, r, v, len = r*9) {
  v *= 0.72;
  for (let u = 0; u < r*1.7; u += v) { const rr = r*(0.68 + 0.36*u/(r*1.7)), n = Math.ceil(6.283*rr/v), lip = u > r*1.7 - v*2.5, ring = (u % (r*0.42)) < v*1.6;
    for (let k = 0; k < n; k++) { const a = k/n*6.283, rib = k % Math.max(2, Math.floor(n/16)) === 0;
      box(x-u, y+Math.sin(a)*(rr + (rib || ring ? v : 0)), z+Math.cos(a)*(rr + (rib || ring ? v : 0)), v*1.05, v*1.05, v*1.05, lip ? Q.ion : ring ? Q.bronzo : rib ? Q.grigio : Q.acciaio, lip ? 2.6 : 0); } }
  for (let yy = -r*0.9; yy <= r*0.9; yy += v) for (let zz = -r*0.9; zz <= r*0.9; zz += v) { const d = Math.hypot(yy, zz)/r; if (d > 0.9) continue;
    const ringed = (d % 0.22) < 0.09; box(x - r*0.55 - (1-d)*r*0.2, y+yy, z+zz, v, v, v, d < 0.5 ? Q.gelo : ringed ? Q.ion : Q.blu, d < 0.5 ? 3.2 : ringed ? 2.6 : 1.1); }
  plume(x - r*1.5, y, z, r, len, r > 15 ? 1 : 1.5);
}

// ---------- classi minori ----------
function secondary() {
  hull(-8, 0, 0, 160, t => 14 - 4*smooth(0.82, 1, t), t => 13 - 3*smooth(0.82, 1, t), 0.75, { seed: 41, band: true, ch: 0.25 });
  hull(78, 1, 0, 38, () => 28, () => 8, 0.75, { seed: 43, ch: 0.3 });
  hull(-48, 17, 0, 66, () => 8, () => 5, 0.7, { seed: 47, ch: 0.25 });
  greebles(-80, 55, 13, -9, 9, 60, 0.5);
  slab(-52, 28, 0, 15, 11, 9, 0.7, null, 0.35); beam([-52, 33, 0], [-52, 50, 0], 0.7);
  for (const s of [-1, 1]) { hull(-58, -5, s*19, 56, () => 6, () => 6, 0.7, { seed: 49, ch: 0.3 }); nozzle(-88, -5, s*19, 5.4, 0.7, 52); nozzle(-90, 2, s*6.5, 6.4, 0.7, 62); }
}
function tertiary() {
  hull(0, 4, 0, 90, t => 8.5*(1 - 0.35*smooth(0.7, 1, t)), t => 5 - 1.4*smooth(0.7, 1, t), 0.55, { seed: 61, band: true, ch: 0.3 });
  hull(-8, -6, 0, 64, () => 6.5, () => 3.5, 0.55, { seed: 63, ch: 0.25 });
  greebles(-40, 22, 9, -5, 5, 26, 0.35); slab(-24, 13, 0, 10, 7, 5, 0.5, null, 0.35);
  for (const s of [-1, 1]) nozzle(-45, 4, s*4.2, 3.9, 0.52, 36);
}
function sentinel() {
  hull(0, 0, 0, 25, t => 3.8*(1 - 0.65*smooth(0.45, 1, t)), t => 2.1*(1 - 0.35*t), 0.4, { seed: 101, ch: 0.3 });
  slab(-5, 2.9, 0, 5, 1.8, 2.6, 0.4, Q.bianco, 0.3);
  for (const s of [-1, 1]) { beam([-6, 0, s*3], [-8, 0, s*8], 0.7); slab(-6, 0, s*8.6, 13, 1.2, 1.8, 0.45, Q.bianco); slab(-6, 0.9, s*8.6, 9, 0.5, 0.7, 0.35, Q.arancio); nozzle(-13, 0, s*2, 1.7, 0.36, 15); }
  box(13, 0, 0, 0.8, 0.8, 0.8, Q.arancio, 5);
  for (let u = 0; u < 9; u += 0.45) for (const d of [-1, 1]) slab(-7 - u*0.45, -0.4, d*(3.6+u*1.05), 7.5 - u*0.6, 0.45, 0.55, 0.5, u > 7.6 ? Q.arancio : null);
}
function shuttle(x, y, z, s) { if (!stato.fermo) navettaVera(x, y, z, s); }
function navettaVera(x, y, z, s) { // navetta da hangar
  box(x, y, z, 5*s, 1.2*s, 1.8*s, Q.bianco); box(x+3*s, y, z, 1.6*s, 0.8*s, 1.1*s, Q.grigio); box(x-1*s, y+0.9*s, z, 2*s, 0.7*s, 0.9*s, rnd() > 0.5 ? Q.arancio : Q.acciaio);
  box(x-1.5*s, y-0.2*s, z, 1.6*s, 0.3*s, 4.6*s, Q.grigio); box(x-2.8*s, y, z, 0.5*s, 0.8*s, 1.2*s, Q.ion, 3.5);
}
// cattura una nave generata nell'origine, per ripeterla ingrandita
const BAYS = [{ x0: -505, x1: -124, y0: -64, y1: 22, back: 36 }, { x0: 128, x1: 430, y0: -54, y1: 17, back: 36 }];
const SLIM = 0.84; // schiacciamento di sezione: nave più slanciata
function spaceport(bay, s) {
  const { x0, x1, y0, y1, back } = bay, W = 101, mid = (x0+x1)/2, L = x1-x0, v = 0.85;
  for (let x = x0; x <= x1; x += v) for (let y = y0; y <= y1; y += v) {
    const win = (y - y0) % 8 > 5.6 && h2(x/1.8, y/8, s+2) > 0.62, col = (x - x0) % 38 < 2.4 ? Q.grigio : (y - y0) % 8 < 0.9 ? Q.acciaio : Q.ardesia;
    box(x, y, s*back, v, v, v, win ? (h2(x/38, y/8, 7) > 0.8 ? Q.teal : Q.luce) : col, win ? 1.7 : 0); }
  for (let x = x0; x <= x1; x += v) for (let z = back; z <= W; z += v) {
    const lane = Math.abs(z - 94) < 0.7 || Math.abs(z - 66) < 0.5, pad = Math.abs(Math.hypot((x - x0) % 38 - 19, z - 80) - 9) < 0.8;
    box(x, y0, s*z, v, v, v, lane ? Q.teal : pad ? Q.giallo : h2(x/12, z/12, 3) > 0.75 ? Q.grigio : Q.acciaio, lane ? ((x+500) % 9 < 5 ? 2.2 : 0.3) : pad ? 1.4 : 0);
    const strip = Math.abs((z % 17) - 6) < 0.9 && (x - x0) % 38 > 6;
    box(x, y1, s*z, v, v, v, strip ? Q.luce : Q.ardesia, strip ? 2.6 : 0); }
  for (const x of [x0, x1]) for (let y = y0; y <= y1; y += v) for (let z = back; z <= W; z += v) { const w = (y - y0) % 13 > 10.6 && h2(y/13, z/2.5, x) > 0.45; box(x, y, s*z, v, v, v, w ? Q.luce : (y - y0) % 13 < 1 || (z % 21) < 1 ? Q.acciaio : Q.ardesia, w ? 1.6 : 0); }
  for (const [yy, deep] of [[y0+28, 22], [y0+54, 15]]) { if (yy > y1-8) continue;
    slab(mid, yy, s*(back + deep/2), L, 1.8, deep, 1.2, Q.acciaio);
    for (let x = x0+1; x < x1; x += 1.6) box(x, yy-0.6, s*(back+deep+0.4), 1.2, 0.7, 0.7, Q.luce, (x+500) % 12 < 8 ? 2 : 0.4);
    for (let x = x0+9; x < x1-8; x += R(10, 15)) shuttle(x, yy+1.9, s*(back + deep*0.55), R(0.9, 1.25)); }
  for (let x = x0+38; x < x1-10; x += 57) beam([x, y0, s*(W-3)], [x, y1, s*(W-3)], 3, Q.acciaio);
  for (let x = x0+19; x < x1-12; x += 38) { const k = Math.round((x - x0 - 19)/38);
    if (k % 2 === 1) { placeShip(x-9, y0+1.4, s*88, true); placeShip(x+3, y0+1.4, s*80, true); beam([x+7, y0, s*80], [x+7, y0+13, s*80], 0.7, Q.arancio); }
    else { shuttle(x-4, y0+2.4, s*78, R(1.6, 2.1)); shuttle(x+8, y0+2, s*90, R(0.9, 1.2)); }
    for (let j = 0; j < 7; j++) slab(x + R(-17, 17), y0+2.2, s*R(back+3, 60), R(2, 6), R(1.5, 4), R(2, 5), 1, pick()); }
  for (let x = x0-2; x <= x1+2; x += 1.1) for (const y of [y0-2.4, y1+2.4]) box(x, y, s*(W+3), 1.2, 1.6, 4, y > 0 ? Q.arancio : Q.teal, y > 0 ? 1.3 : 1.6);
  for (let y = y0-2.4; y <= y1+2.4; y += 1.1) for (const x of [x0-2.4, x1+2.4]) box(x, y, s*(W+3), 1.6, 1.2, 4, Q.acciaio);
  for (let i = 0; i < 14; i++) { const t = i/14, x = x0 + 10 + (L-20)*((i*0.37) % 1), z = W + 6 + 70*t; shuttle(x, y0 + 8 + R(0, y1-y0-20) - t*12, s*z, R(0.8, 1.15)); }
}

// ---------- anello di gravità artificiale (asse lungo X) ----------
function anello(cx, RR, phase) {
  const v = 0.8, depth = 42, th = 20;
  for (let x = -depth/2; x <= depth/2; x += v) for (const outer of [false, true]) { const rr = RR + (outer ? th/2 : -th/2), n = Math.ceil(6.283*rr/v);
    for (let k = 0; k < n; k++) { const a = k/n*6.283, u = a/6.283*28, seg = Math.floor(u), gap = (u % 1) < 0.035, ax = Math.abs(x);
      let col, em = 0, lift = 0;
      if (outer) { const edge = ax > depth/2 - 1.5, groove = ax < 1.2 || Math.abs(ax - 11) < 0.8 || gap;
        col = groove ? Q.ardesia : skin(seg*21, Math.floor(x/7)*9, 3, 8); lift = !groove && h2(seg*3, x/9, 2) > 0.6 ? 1.4 : 0;
        if (edge) { col = Q.teal; em = 1.5; } else if (Math.abs(ax - 15) < 0.6 && h2(a*80, x, 4) > 0.55) { col = Q.luce; em = 2; } else em = h2(seg, x/7, 5) > 0.5 ? -1 : 0; }
      else { const frame = ax > depth/2 - 3 || gap || ax < 1; const g = h2(a*46, x/3.2, 6), lamp = h2(a*190, x/1.1, 9) > 0.965;
        col = frame ? Q.acciaio : lamp ? Q.giallo : g > 0.45 ? mul(Q.serra, 0.6 + 0.8*h2(a*160, x, 1)) : g > 0.28 ? Q.grigio : Q.ardesia; em = frame ? 0 : lamp ? 3 : g > 0.45 ? 0.55 : 0.12; }
      box(cx+x, Math.sin(a)*(rr+lift), Math.cos(a)*(rr+lift), v*1.06, v*1.06, v*1.06, col, em); } }
  for (const x of [-depth/2, depth/2]) for (let rr = RR - th/2; rr <= RR + th/2; rr += v) { const n = Math.ceil(6.283*rr/v);
    for (let k = 0; k < n; k++) { const a = k/n*6.283, u = (a/6.283*84) % 1, slot = Math.abs(rr - RR + 2) < 3.4 && u > 0.18 && u < 0.84, rim = rr > RR + th/2 - 1.2 || rr < RR - th/2 + 1.2;
      box(cx+x, Math.sin(a)*rr, Math.cos(a)*rr, v, v*1.06, v*1.06, rim ? Q.grigio : slot ? (h2(a*30, 1, x) > 0.25 ? Q.gelo : Q.serra) : Q.acciaio, slot ? 1.35 : rim ? -1 : 0); } }
  for (let k = 0; k < 8; k++) { const a = k*Math.PI/4 + phase, c = Math.cos(a), sn = Math.sin(a);
    for (const dx of [-8, 8]) beam([cx+dx, sn*40, c*40], [cx+dx, sn*(RR-th/2), c*(RR-th/2)], 3.4, Q.acciaio);
    for (let q = 50; q < RR-th/2; q += 5) { beam([cx-8, sn*q, c*q], [cx+8, sn*(q+5), c*(q+5)], 1.2, Q.grigio); if (q % 15 < 5) box(cx+9.8, sn*q, c*q, 1.2, 1.4, 1.4, Q.teal, 2.4); } }
}

// ---------- ammiraglia mastodontica ----------
function flightDeck(x0, x1, y, W) {
  const v = 0.85, mid = (x0+x1)/2;
  for (let x = x0; x <= x1; x += v) for (let z = -W; z <= W; z += v) {
    const az = Math.abs(z), edge = az > W - 1.6 || x > x1 - 1.6 || x < x0 + 1.6, dash = Math.abs(az - 24) < 0.7 && (x+900) % 16 < 9, mid0 = az < 0.7 && (x+900) % 8 < 5, line = Math.abs(az - 62) < 0.6;
    box(x, y, z, v, v, v, edge ? Q.grigio : dash ? Q.gelo : mid0 || line ? Q.arancio : h2(x/14, z/11, 2) > 0.8 ? Q.acciaio : Q.ardesia, dash ? 0.7 : mid0 || line ? 0.5 : edge ? -1 : 0);
    box(x, y-5, z, v, v, v, Q.acciaio); }
  for (let x = x0; x <= x1; x += 1) for (const s of [-1, 1]) { for (let h = 0; h < 5; h += 1) box(x, y-h, s*W, 1.05, 1.05, 1.05, h === 2 && (x+900) % 22 < 3 ? Q.arancio : Q.acciaio, h === 2 && (x+900) % 22 < 3 ? 3 : -1);
    // feritoie illuminate sotto il ponte
    for (let h = 6; h < 19; h += 1) { const open = (x - x0) % 46 > 7 && (x - x0) % 46 < 39 && h > 8 && h < 17; box(x, y-h, s*(W - (open ? 22 : 9)), 1.05, 1.05, 1.05, open ? (h2(x/3, h/3, s) > 0.35 ? Q.luce : Q.ardesia) : Q.acciaio, open && h2(x/3, h/3, s) > 0.35 ? 1.25 : 0); } }
  for (let x = x0+4; x < x1; x += 46) for (const s of [-1, 1]) slab(x, y-12, s*(W-8), 5, 14, 14, 1.2, null);
  for (let i = 0; i < (x1-x0)/9; i++) { const s = rnd() > 0.5 ? 1 : -1; shuttle(R(x0+6, x1-6), y+1.8, s*R(33, 56), R(1, 1.7)); }
  greebles(x0+4, x1-4, y, -W+4, -W+24, (x1-x0)/6, 0.55); greebles(x0+4, x1-4, y, W-24, W-4, (x1-x0)/6, 0.55);
}
const cutBay = bay => (x, y, z) => x > bay.x0 && x < bay.x1 && y > bay.y0 && y < bay.y1 && Math.abs(z) > 58;
function flagship() {
  const noseW = t => 86*Math.pow(1-t, 0.92) + 3, noseH = t => 62*Math.pow(1-t, 0.92) + 2.5;
  hull(-325, 0, 0, 466, () => 102, () => 84, 1.15, { seed: 4, ch: 0.34, cut: cutEntry });
  hull(301, -2, 0, 410, t => 102 - 16*smooth(0.7, 1, t), t => 78 - 16*smooth(0.65, 1, t), 1.15, { seed: 9, ch: 0.34 });
  for (const s of [-1, 1]) { for (const bay of BAYS) sealedFlank(bay, s); if (s > 0) hiddenEntry(s); }
  // prua a lancia
  hull(716, -4, 0, 420, noseW, noseH, 1.1, { seed: 44, ch: 0.4 });
  hull(672, 38, 0, 300, t => 34*(1-t) + 3, t => 17*(1-t) + 2, 1.05, { seed: 46, ch: 0.4 });
  hull(650, -48, 0, 260, t => 24*(1-t) + 2, t => 16*(1-t) + 2, 1.05, { seed: 48, ch: 0.4 });
  for (const s of [-1, 1]) {
    hull(660, -4, s*70, 310, t => 17*(1-t) + 2, t => 12*(1-t) + 2, 1.05, { seed: 52+s, ch: 0.4 });
    for (let x = 508; x < 920; x += 1.1) { const t = (x-506)/420; box(x, -4, s*(noseW(t)+1.6), 1.2, 1, 1, Q.teal, (x+900) % 34 < 24 ? 2 : 0); box(x, -4 + noseH(t)*0.62, s*(noseW(t)*0.8+1.4), 1.2, 0.9, 0.9, Q.luce, (x+900) % 13 < 3 ? 2.4 : 0); }
    beam([780, -4, s*34], [975, -4, s*7], 3.2, Q.grigio); box(978, -4, s*7, 3, 3, 3, Q.teal, 5);
  }
  beam([920, -4, 0], [1075, -4, 0], 4.5, Q.grigio); beam([1075, -4, 0], [1150, -4, 0], 2, Q.grigio);
  box(1153, -4, 0, 4, 4, 4, Q.arancio, 7);
  for (const x of [940, 990, 1045]) for (let a = 0; a < 6.283; a += 0.12) box(x, -4 + Math.sin(a)*(1150-x)*0.075, Math.cos(a)*(1150-x)*0.075, 2.4, 1.6, 1.6, Q.teal, 1.8);
  greebles(512, 640, 52, -22, 22, 40, 0.6);
  for (const s of [-1, 1]) {
    for (const [x, len] of [[-325, 440], [298, 390]]) {
      hull(x, 40, s*103, len, () => 9, () => 11, 1.05, { seed: 12+s, ch: 0.4 });
      hull(x, -76, s*74, len*0.9, () => 15, () => 14, 1.1, { seed: 15+s, ch: 0.4 });
      sideGreebles(x-len/2, x+len/2, 31, 50, s*111, len*0.26, s, null); sideGreebles(x-len/2, x+len/2, -90, -66, s*88, len*0.2, s, null);
      for (let px = x-len/2; px < x+len/2; px += 1) { box(px, 28.5, s*112.5, 1.1, 0.8, 0.8, Q.teal, (px+900) % 30 < 21 ? 1.9 : 0); box(px, -90.5, s*79, 1.1, 0.8, 0.8, Q.teal, (px+900) % 18 < 7 ? 1.6 : 0); }
    }
    for (const [x, y] of [[-110, -42], [470, -34]]) { beam([x, y, s*92], [x+18, y-4, s*176], 4.5, Q.acciaio); beam([x-22, y, s*92], [x+6, y-4, s*166], 2.4, Q.bronzo); for (let q = 0.2; q < 1; q += 0.1) box(x+18*q, y-4*q+3, s*(92+84*q), 1.4, 1.4, 1.4, Q.luce, 2.6); }
  }
  flightDeck(-540, -112, 104, 108);
  flightDeck(114, 488, 98, 96);
  slab(-325, 85, 0, 420, 12, 118, 1.2, null, 0.22); slab(305, 79, 0, 370, 14, 100, 1.2, null, 0.22);
  hull(0, 0, 0, 200, () => 38, () => 38, 1.15, { seed: 31, ch: 0.5 });
  for (let a = 0; a < 6.283; a += 0.025) for (const x of [-82, -22, 22, 82]) box(x, Math.sin(a)*40, Math.cos(a)*40, 2, 1.2, 1.2, Q.teal, 1.7);
  for (const s of [-1, 1]) { beam([-96, -34, s*30], [96, -34, s*30], 5, Q.acciaio); beam([-96, 34, s*30], [96, 34, s*30], 5, Q.acciaio); }
  ring(-52, 148, 0.2); ring(52, 148, 0.59);
  // ponte di comando slanciato sopra gli anelli
  hull(0, 178, 0, 390, t => 25*(1 - 0.75*smooth(0.72, 1, t)), t => 9*(1 - 0.6*smooth(0.72, 1, t)), 1.05, { seed: 51, ch: 0.35 });
  for (const x of [-170, -138, 138, 170]) for (const s of [-1, 1]) beam([x, 100, s*34], [x*0.9, 172, s*16], 6, Q.acciaio);
  for (const s of [-1, 1]) for (let x = -190; x < 110; x += 1) box(x, 175, s*26.5, 1.1, 1, 1, Q.luce, (x+900) % 17 < 9 ? 2.2 : 0);
  greebles(-190, 100, 187, -20, 20, 110, 0.55);
  let y = 187;
  for (const [sx, sy, sz] of [[78, 14, 36], [48, 13, 26], [22, 22, 15], [46, 7, 32], [20, 9, 11]]) { slab(-60, y+sy/2, 0, sx, sy, sz, 1.1, null, 0.28); greebles(-60-sx/2, -60+sx/2, y+sy, -sz/2, sz/2, 10, 0.45); y += sy; }
  for (const [x, z, l, base] of [[-60, 0, 54, y], [-74, 6, 30, y], [-50, -7, 22, y], [-175, 8, 34, 187], [100, -6, 26, 187]]) { beam([x, base, z], [x, base+l, z], 1.4, Q.grigio); box(x, base+l+1, z, 1.8, 1.8, 1.8, Q.arancio, 5); }
  for (const [x, z, r] of [[-146, 11, 11], [-118, -11, 8], [24, 9, 9], [58, -9, 7]]) for (let a = 0; a < 6.283; a += 0.9/r) for (let b = 0; b < 1.571; b += 0.9/r) box(x + Math.cos(a)*Math.cos(b)*r, 189 + Math.sin(b)*r, z + Math.sin(a)*Math.cos(b)*r, 1, 1, 1, Q.grigio, -1);
  // seconda torre bassa a poppa
  let h = 105;
  for (const [sx, sy, sz] of [[96, 10, 34], [58, 12, 22], [26, 14, 13]]) { slab(-430, h+sy/2, 0, sx, sy, sz, 1.1, null, 0.3); h += sy; }
  beam([-430, h, 0], [-455, h+38, 0], 2, Q.grigio); box(-456, h+39, 0, 2, 2, 2, Q.arancio, 5);
  for (const s of [-1, 1]) { // alette di poppa
    for (let u = 0; u <= 1; u += 0.0085) { const z = s*(98 + u*122), y = -10 - u*58, front = -408 - u*138, back = -548 - u*56;
      for (let x = back; x <= front; x += 1.05) { const edge = x > front - 3.5, tip = u > 0.955, groove = (x+900) % 26 < 1.1 || Math.abs(u - 0.5) < 0.008;
        for (const dy of [0, 1.1, 2.2]) { if (dy === 2.2 && u > 0.6) continue; box(x, y+dy*(1-u*0.3), z, 1.12, 1.15, 1.2, edge || tip ? Q.arancio : groove ? Q.ardesia : skin(x*0.8, u*90, z, 33), !edge && !groove && h2(x/24, u*9, 3) > 0.55 ? -1 : 0); } } }
    hull(-578, -68, s*222, 74, () => 6, () => 6, 0.9, { seed: 61, ch: 0.45 });
    box(-538, -68, s*222, 2.5, 2.5, 2.5, Q.teal, 5); nozzle(-617, -68, s*222, 4.6, 0.8, 55);
    for (let x = -545; x < -420; x += 7) { const u = (-408 - x)/138; box(x - 3, -7 - u*58, s*(98 + u*122), 1.1, 1.1, 1.1, Q.teal, 2.6); }
  }
  // blocco motori esagonale: sette ugelli
  hull(-592, 0, 0, 40, () => 118, () => 104, 1.15, { seed: 37, ch: 0.55 });
  hull(-566, 0, 0, 16, () => 124, () => 109, 1.2, { seed: 39, ch: 0.55 });
  for (const [yy, zz] of [[0, 0], [66, 0], [-66, 0], [33, 66], [33, -66], [-33, 66], [-33, -66]]) nozzle(-615, yy, zz, 29, 1.1, 290);
}

// ---------- disposizione: le scorte sono poste in coordinate di quadro per non coprire l'ammiraglia ----------
const CAM = (() => { const at = [20, 0, 0], dir = norm([-0.55, 0.25, -0.80]), dist = 1930, fov = 0.58, eye = add(at, mul(dir, dist));
  const f = mul(dir, -1), r = norm(cross(f, [0,1,0])), u = cross(r, f);
  const at2 = (sx, sy, dz = 0) => { const k = (dist+dz)*Math.tan(fov/2); return add(add(add(at, mul(f, dz)), mul(r, sx*k*16/9)), mul(u, sy*k)); };
  return { at, dir, dist, fov, eye, at2 }; })();
const GROUPS = {
  sec: [CAM.at2(0.46, -0.83, -230), CAM.at2(-0.30, 0.74, 260)],
  ter: [CAM.at2(0.80, 0.48, 100), CAM.at2(-0.62, -0.66, 0), CAM.at2(0.38, 0.78, 520), CAM.at2(0.05, -0.80, -150)],
  sen: [[-.86,.74,0],[-.66,.50,400],[.00,.95,100],[-.08,.90,300],[.14,.72,600],[.62,.82,0],[.92,.74,300],[.93,.20,0],[.80,.04,500],[.94,-.22,100],[.88,-.52,400],[.93,-.84,0],[.30,-.72,300],[.22,-.90,-100],[-.22,-.68,400],[-.34,-.86,-200],[-.80,-.44,300],[-.92,-.82,100],[-.92,.34,600],[-.56,.42,900],[.52,.60,800],[-.46,-.52,700],[.70,-.36,900],[-.12,.60,1000]].map(p => CAM.at2(...p)),
  shp: [[-.74,.66,-250],[-.40,.58,-100],[.06,.82,-200],[.46,.70,-150],[.72,.66,-300],[.86,.30,-200],[.82,-.18,-300],[.72,-.50,-150],[.42,-.56,-350],[.18,-.64,-100],[-.06,-.62,-300],[-.24,-.54,-150],[-.52,-.44,-250],[-.70,-.34,0],[-.82,.50,-100],[-.16,.72,-350],[.30,.90,0],[.96,-.66,-250]].map(p => CAM.at2(...p))
};
const ENTRY = { x0: -372, x1: -304, y0: -58, y1: -30 };
const cutEntry = (x, y, z) => x > ENTRY.x0 && x < ENTRY.x1 && y > ENTRY.y0 && y < ENTRY.y1 && Math.abs(z) > 66;
function sealedFlank(bay, s) { // portelloni quasi invisibili: stessa pelle dello scafo, solo giunti e segnali discreti
  const { x0, x1 } = bay, y0 = -60, y1 = 20, leaf = (x1 - x0)/6, v = 0.8;
  for (let x = x0; x <= x1; x += v) for (let y = y0; y <= y1; y += v) {
    if (x > ENTRY.x0-2 && x < ENTRY.x1+2 && y < ENTRY.y1+2) continue;
    const u = (x - x0) % leaf, seam = u < 1.4 || Math.abs(y + 20) < 0.7, rib = (y - y0) % 13 < 1.1, mark = u < 4 && u > 1.4 && y < y0+9 && (x + y + 900) % 5 < 2.5;
    box(x, y, s*(103.4 + (rib ? 1.1 : 0) - (seam ? 1.2 : 0)), v*1.05, v*1.05, v*1.4, seam ? Q.ardesia : mark ? Q.arancio : skin(x*0.7, y*0.5, 7, 21), !seam && h2((x-x0)/leaf, y/13, 3) > 0.55 ? -1 : 0);
    if (!seam && (y - y0) % 13 > 6 && (y - y0) % 13 < 6.9 && h2(x/1.3, y/13, 17) > 0.88 && h2(x/21, y/13, 18) > 0.6) box(x, y, s*105, 0.9, 0.9, 0.9, Q.luce, 2.2);
    if (u > 1.8 && u < 2.7 && (y - y0) % 26 < 0.9) box(x, y, s*105.6, 1, 1, 1, Q.teal, 2.2);
  }
  for (const y of [y0-3, y1+3]) slab((x0+x1)/2, y, s*104, x1-x0+8, 4.5, 7, 1.2, Q.acciaio);
}
function hiddenEntry(s) {
  const { x0, x1, y0, y1 } = ENTRY, v = 0.7;
  for (let x = x0; x <= x1; x += v) for (let y = y0; y <= y1; y += v) { const w = (y-y0) % 7 > 4.6 && h2(x/2, y/7, 3) > 0.35; box(x, y, s*66, v, v, v, w ? Q.luce : Q.ardesia, w ? 2 : 0); }
  for (let x = x0; x <= x1; x += v) for (let z = 66; z <= 104; z += v) { const lane = Math.abs(x - (x0+x1)/2 - 11) < 0.5 || Math.abs(x - (x0+x1)/2 + 11) < 0.5;
    box(x, y0, s*z, v, v, v, lane ? Q.teal : Q.acciaio, lane ? 2.4 : 0); box(x, y1, s*z, v, v, v, (z % 9) < 1.4 ? Q.luce : Q.ardesia, (z % 9) < 1.4 ? 2.8 : 0); }
  for (const x of [x0, x1]) for (let y = y0; y <= y1; y += v) for (let z = 66; z <= 104; z += v) box(x, y, s*z, v, v, v, Math.abs(y - (y0+y1)/2) < 0.8 ? Q.luce : Q.acciaio, Math.abs(y - (y0+y1)/2) < 0.8 ? 2.4 : 0);
  // due ante scorrevoli socchiuse e una palpebra corazzata che nasconde l'apertura dall'alto
  for (const [a, b] of [[x0, x0+15], [x1-15, x1]]) { slab((a+b)/2, (y0+y1)/2, s*106, b-a, y1-y0, 2.5, 1.1, null); for (let y = y0+1; y < y1; y += 1) box(a === x0 ? b : a, y, s*107.6, 0.9, 1, 0.9, Q.arancio, 1.8); }
  slab((x0+x1)/2, y1+4, s*112, x1-x0+22, 5, 20, 1.1, null); greebles(x0-8, x1+8, y1+6, s > 0 ? 104 : -120, s > 0 ? 120 : -104, 16, 0.45);
  slab((x0+x1)/2, y0-3, s*110, x1-x0+14, 3, 14, 1.1, Q.acciaio);
  // corridoio di avvicinamento e traffico in fila verso l'interno
  for (let z = 118; z < 240; z += 9) for (const x of [x0+17, x1-17]) box(x + (z-118)*0.06*(x < -338 ? -1 : 1), y0 - (z-118)*0.05, s*z, 0.9, 0.9, 0.9, Q.teal, 3.2*(1 - (z-118)/150));
  for (let i = 0; i < 9; i++) { const z = 112 + i*17; shuttle((x0+x1)/2 + R(-5, 5) - i*2.4, (y0+y1)/2 - 4 - i*1.2, s*z, R(0.9, 1.4)); }
  for (const [dx, z] of [[-38, 150], [16, 196], [-70, 232]]) { const p = [(x0+x1)/2 + dx, -52, s*z]; placeShip(p[0], p[1], p[2]); plume(p[0]-6, p[1], p[2], 1.1, 9, 2); }
}

// ---------- sala interna: 4,7 km × 1,7 km × 1,3 km (unità = 10 m) ----------
const HALL = { x0: -240, x1: 240, w: 85, h: 132 };
function interior() {
  const { x0, x1, w, h } = HALL, v = 0.8;
  for (let x = x0; x <= x1; x += v) for (let z = -w; z <= w; z += v) { // pavimento
    const az = Math.abs(z), lane = Math.abs(az - 13) < 0.55 || Math.abs(az - 31) < 0.45, mid = az < 0.6 && (x+900) % 9 < 5,
      pad = az > 34 && az < 66 && Math.abs(Math.hypot((x+900) % 30 - 15, az - 50) - 10) < 0.6, groove = (x+900) % 30 < 0.8 || (z+900) % 21 < 0.8;
    const c = lane ? Q.teal : mid ? Q.arancio : pad ? Q.giallo : groove ? Q.ardesia : mul(h2(x/30, z/21, 4) > 0.7 ? Q.bianco : Q.acciaio, 0.93 + 0.14*h2(x/1.6, z/1.6, 8));
    box(x, 0, z, v, v, v, c, lane ? ((x+900) % 12 < 8 ? 1.7 : 0.25) : mid ? 1.2 : pad ? 0.9 : 0);
    // soffitto con lunghe file di luci
    const strip = Math.abs((az % 24) - 12) < 0.9 && (x+900) % 40 > 6, beamC = (x+900) % 20 < 1.6;
    box(x, h, z, v, v, v, strip ? (az < 30 ? Q.gelo : Q.luce) : beamC ? Q.acciaio : Q.ardesia, strip ? 2.4 : 0);
  }
  for (const s of [-1, 1]) {
    for (let x = x0; x <= x1; x += v) for (let y = 0; y <= h; y += v) { // pareti abitate
      const row = y % 3.2, win = row > 2.2 && h2(x/0.85, y/3.2, s+5) > 0.70 && h2(x/17, y/18, s) > 0.3, pil = (x+900) % 30 < 2.2;
      box(x, y, s*w, v, v, v, win ? (h2(x/30, y/18, 12) > 0.82 ? Q.teal : Q.luce) : pil ? Q.grigio : row < 0.5 ? Q.acciaio : Q.ardesia, win ? 1.5 : 0); }
    for (let lv = 1; lv <= 5; lv++) { const y = lv*19, deep = 21 - lv*2.4;
      slab(0, y, s*(w - deep/2), x1-x0, 1.6, deep, 1.15, lv % 2 ? Q.acciaio : Q.grigio);
      for (let x = x0; x < x1; x += 1.1) { box(x, y-0.9, s*(w-deep-0.3), 1, 0.6, 0.6, lv === 3 ? Q.teal : Q.luce, (x+900+lv*5) % 15 < 10 ? 2 : 0.2); if ((x+900) % 3 < 1.1) box(x, y+1.8, s*(w-deep), 0.35, 2, 0.35, Q.grigio); }
      for (let x = x0+4; x < x1-4; x += R(7, 13)) { const r = rnd(); if (r > 0.5) shuttle(x, y+2, s*(w - deep*0.55), R(0.8, 1.2)); else if (r > 0.2) slab(x, y+2.4, s*(w-3), R(2, 7), R(2, 4), R(2, 4), 1, pick(), rnd() > 0.7 ? 0.5 : 0); } }
    // costoloni ad arco
    for (let x = x0+45; x < x1; x += 60) { slab(x, h/2, s*(w-22), 4, h, 3.4, 1.15, Q.acciaio); beam([x, h-34, s*(w-22)], [x, h-2, s*(w-52)], 4, Q.acciaio);
      for (let y = 6; y < h-34; y += 3) box(x-2.4, y, s*(w-22), 0.7, 1.7, 0.9, Q.teal, y % 24 < 15 ? 1.9 : 0); }
    // piazzole: Starship in piedi con torre di servizio (alte 120 m dentro una sala di 1,3 km)
    for (let x = x0+75; x < x1-20; x += 30) { if (h2(x, s, 2) > 0.8) continue; const px = x - ((x+900) % 30) + 15; placeShip(px, 1.4, s*50, true);
      for (let y = 0; y < (stato.fermo ? 0 : 15); y += 1) { box(px+4, y, s*50, 0.7, 1.05, 0.7, Q.arancio); if (y % 3 === 0) beam([px+4, y, s*50], [px+1, y+2, s*50], 0.35, Q.grigio); } if (!stato.fermo) box(px+4, 16, s*50, 0.8, 0.8, 0.8, Q.luce, 5); }
    for (let i = 0; i < 260; i++) { const x = R(x0+20, x1), z = s*R(18, 74); if (Math.abs(Math.abs(z) - 50) < 12) continue; slab(x, stato.fermo ? .7 : 1.6, z, R(1.5, 6) * (stato.fermo ? .35 : 1), R(1, 3.2) * (stato.fermo ? .22 : 1), R(1.2, 4) * (stato.fermo ? .35 : 1), 1, pick(), rnd() > 0.85 ? 0.5 : 0); }
    for (let i = 0; i < 60; i++) shuttle(R(x0+30, x1-30), 1.6, s*R(17, 34), R(0.7, 1.3));
  }
  // ponti sospesi e torre di controllo appesa
  for (const [x, y] of [[-5, 80], [95, 52], [155, 100]]) { slab(x, y, 0, 7, 2.4, 2*w-20, 1.1, Q.acciaio);
    for (let z = -w+10; z < w-10; z += 1.2) for (const dx of [-3.8, 3.8]) box(x+dx, y-0.6, z, 0.6, 0.7, 1, Q.luce, (z+900) % 11 < 7 ? 2 : 0);
    for (const z of [-30, 30]) beam([x, y, z], [x, h, z], 0.9, Q.grigio); }
  let y = h;
  for (const [sx, sy, sz] of [[10, 22, 10], [26, 6, 26], [36, 9, 36], [22, 6, 22], [8, 9, 8]]) { y -= sy; slab(55, y+sy/2, 0, sx, sy, sz, 1, null, sy < 10 ? 0.75 : 0.15); }
  // parete di fondo con portale verso la sala successiva
  for (let yy = 0; yy <= h; yy += v) for (let z = -w; z <= w; z += v) { const dz = Math.abs(z), open = dz < 38 && yy < 74 - Math.max(dz-22, 0)*1.1;
    if (open) { if (dz > 36 || yy > 72 - Math.max(dz-22, 0)*1.1) box(x1, yy, z, 1.4, 1.2, 1.2, Q.giallo, 2.6); continue; }
    const win = yy % 6 > 3.8 && h2(z/2, yy/6, 9) > 0.62; box(x1, yy, z, v, v, v, win ? Q.luce : (z+900) % 17 < 1.3 ? Q.acciaio : Q.ardesia, win ? 1.5 : 0); }
  for (let x = x1; x <= x1+150; x += 1.6) { for (let z = -38; z <= 38; z += 1.6) { box(x, 0, z, 1.6, 1.6, 1.6, Math.abs(Math.abs(z)-14) < 1 ? Q.teal : Q.acciaio, Math.abs(Math.abs(z)-14) < 1 ? 1.8 : 0); box(x, 75, z, 1.6, 1.6, 1.6, (x % 22) < 3 ? Q.luce : Q.ardesia, (x % 22) < 3 ? 2.5 : 0); }
    for (const z of [-39, 39]) for (let yy = 0; yy < 75; yy += 1.6) { const win = yy % 7 > 4.5 && h2(x/3, yy/7, z) > 0.55; box(x, yy, z, 1.6, 1.6, 1.6, win ? Q.luce : Q.ardesia, win ? 1.7 : 0); } }
  for (let yy = 0; yy < 75; yy += 1.4) for (let z = -39; z < 39; z += 1.4) box(x1+151, yy, z, 1.4, 1.4, 1.4, yy < 30 ? Q.gelo : Q.luce, (yy % 15 < 1.5 || (z+900) % 19 < 1.5) ? 0.25 : 1.7*Math.max(0.15, 1 - Math.hypot(z/44, (yy-20)/62)));
  // traffico in volo su corsie
  for (let i = 0; i < 150; i++) { const lane = i % 5, x = R(x0+110, x1+40), yy = [26, 44, 63, 90, 34][lane] + R(-3, 3), z = [-22, 18, -6, 26, 8][lane] + R(-4, 4); shuttle(x, yy, z, R(0.55, 1.1)); }
  // Starship in volo: una in primo piano per dare la misura, altre in profondità
  const keep = shipT; shipT = starshipTemplate(0.2); placeShip(-193, 47, -34); plume(-199.5, 47, -34, 1.1, 9, 2.5);
  shipT = starshipTemplate(0.5); for (const p of [[-112, 66, -27], [-40, 38, 12], [46, 70, -16], [120, 32, 22], [185, 55, -8]]) { placeShip(...p); plume(p[0]-6.5, p[1], p[2], 1.1, 8, 2); }
  shipT = keep;
}
// ---------- Starship + Super Heavy (unità = metri), solo il veicolo ----------
return { flagship, anello, secondary, tertiary, sentinel, interior, plume, GROUPS, SLIM };
}
