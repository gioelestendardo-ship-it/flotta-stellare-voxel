// Griglia di voxel a mattoni sparsi e impacchettamento in istanze da 4 byte.
const B = 32, LATO = 64; // mattone di memoria 32^3, blocco di disegno 64^3

export class Griglia {
  constructor(v) { this.v = v; this.mattoni = new Map(); this.k = NaN; this.m = null; }
  cella(i, j, k, val) {
    if (!val) return;
    const bi = i >> 5, bj = j >> 5, bk = k >> 5, key = ((bi + 1024) * 2048 + (bj + 1024)) * 2048 + (bk + 1024);
    if (key !== this.k) {
      let m = this.mattoni.get(key);
      if (!m) { m = { bi, bj, bk, d: new Uint16Array(B * B * B) }; this.mattoni.set(key, m); }
      this.k = key; this.m = m;
    }
    this.m.d[(i & 31) | ((j & 31) << 5) | ((k & 31) << 10)] = val;
  }
  punto(x, y, z, val) { const v = this.v; this.cella(Math.floor(x / v), Math.floor(y / v), Math.floor(z / v), val); }
  indici(a, b) { const i0 = Math.round(a / this.v); return [i0, Math.max(i0, Math.round(b / this.v) - 1)]; }
  // guscio di un parallelepipedo; mat(x, y, z) restituisce il valore di cella
  scatola(x0, y0, z0, x1, y1, z1, mat) {
    const v = this.v, [i0, i1] = this.indici(x0, x1), [j0, j1] = this.indici(y0, y1), [k0, k1] = this.indici(z0, z1);
    const f = typeof mat === 'function' ? mat : () => mat;
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const bordo = i === i0 || i === i1 || j === j0 || j === j1;
      for (let k = k0; k <= k1; k += bordo || k1 === k0 ? 1 : k1 - k0) this.cella(i, j, k, f((i + .5) * v, (j + .5) * v, (k + .5) * v));
    }
  }
  // superficie a rilievo su un piano perpendicolare a un asse: fn(u, w) -> [valore, altezza lungo la normale]
  rilievo(asse, segno, base, u0, u1, w0, w1, fn) {
    const v = this.v, [i0, i1] = this.indici(u0, u1), [j0, j1] = this.indici(w0, w1), nu = i1 - i0 + 1, nw = j1 - j0 + 1;
    const val = new Uint16Array(nu * nw), liv = new Int32Array(nu * nw);
    for (let a = 0; a < nu; a++) for (let b = 0; b < nw; b++) {
      const r = fn((i0 + a + .5) * v, (j0 + b + .5) * v), n = a * nw + b;
      if (!r) continue;
      val[n] = r[0]; liv[n] = Math.floor((base + segno * r[1]) / v - (segno > 0 ? .5 : -.5) + .5) * segno;
    }
    for (let a = 0; a < nu; a++) for (let b = 0; b < nw; b++) {
      const n = a * nw + b; if (!val[n]) continue;
      let min = liv[n];
      for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = a + da, q = b + db; if (p < 0 || q < 0 || p >= nu || q >= nw) continue; const m = p * nw + q; if (val[m] && liv[m] + 1 < min) min = liv[m] + 1; }
      for (let l = min; l <= liv[n]; l++) {
        const c = l * segno, u = i0 + a, w = j0 + b;
        if (asse === 0) this.cella(c, u, w, val[n]); else if (asse === 1) this.cella(u, c, w, val[n]); else this.cella(u, w, c, val[n]);
      }
    }
  }
  // superficie parametrica: p(s, t) con s,t in 0..1; mat(s, t) -> valore
  superficie(lunS, lunT, p, mat) {
    const passo = this.v * 0.55, ns = Math.max(1, Math.ceil(lunS / passo)), nt = Math.max(1, Math.ceil(lunT / passo));
    for (let a = 0; a <= ns; a++) for (let b = 0; b <= nt; b++) {
      const s = a / ns, t = b / nt, val = mat(s, t); if (!val) continue;
      const q = p(s, t); if (q) this.punto(q[0], q[1], q[2], val);
    }
  }
  trave(a, b, sez, val) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.ceil(Math.hypot(...d) / Math.min(this.v * .6, sez * .6));
    for (let i = 0; i <= n; i++) { const t = i / n; this.scatola(a[0] + d[0] * t - sez / 2, a[1] + d[1] * t - sez / 2, a[2] + d[2] * t - sez / 2, a[0] + d[0] * t + sez / 2, a[1] + d[1] * t + sez / 2, a[2] + d[2] * t + sez / 2, val); }
  }
  // impacchetta: x,y,z 6 bit ciascuno, palette 6 bit, tono 8 bit
  blocchi() {
    const gruppi = new Map();
    for (const m of this.mattoni.values()) {
      const key = `${m.bi >> 1},${m.bj >> 1},${m.bk >> 1}`;
      if (!gruppi.has(key)) gruppi.set(key, []);
      gruppi.get(key).push(m);
    }
    const out = [], v = this.v;
    let tmp = new Uint32Array(LATO ** 3);
    for (const lista of gruppi.values()) {
      let n = 0;
      for (const m of lista) {
        const d = m.d, ox = (m.bi & 1) * B, oy = (m.bj & 1) * B, oz = (m.bk & 1) * B;
        for (let c = 0; c < d.length; c++) {
          const val = d[c]; if (!val) continue;
          const x = c & 31, y = (c >> 5) & 31, z = c >> 10;
          // voxel chiuso su sei lati dentro il mattone: invisibile, scartato
          if (x && x < 31 && y && y < 31 && z && z < 31 && d[c - 1] && d[c + 1] && d[c - 32] && d[c + 32] && d[c - 1024] && d[c + 1024]) continue;
          tmp[n++] = ((x + ox) | ((y + oy) << 6) | ((z + oz) << 12) | ((val & 63) << 18) | ((val >> 8) << 24)) >>> 0;
        }
      }
      if (!n) continue;
      const m = lista[0], origine = [(m.bi >> 1) * LATO * v, (m.bj >> 1) * LATO * v, (m.bk >> 1) * LATO * v];
      out.push({ origine, dati: tmp.slice(0, n), n });
    }
    this.byteMattoni = this.mattoni.size * B ** 3 * 2;
    this.mattoni.clear(); this.m = null; this.k = NaN; tmp = null;
    return out;
  }
}
