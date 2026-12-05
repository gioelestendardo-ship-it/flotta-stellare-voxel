// Giudice: distanza dal voxel più vicino (fino a un raggio dato) per punti che si muovono vicino agli scafi.
export function distanza({ m, pos, z }, p, raggio) {
  const q = [p[0] - pos[0], p[1] - pos[1], (p[2] - pos[2]) * z], v = m.passo, L = 64 * v;
  let min = raggio * raggio, trovato = false;
  for (const b of m.blocchi) {
    const o = b.origine; let fuori = 0;
    for (let a = 0; a < 3; a++) { const d = Math.max(o[a] - q[a], 0, q[a] - o[a] - L); fuori += d * d; }
    if (fuori >= min) continue;
    for (const d of b.dati) {
      const x = o[0] + ((d & 63) + .5) * v - q[0], y = o[1] + (((d >> 6) & 63) + .5) * v - q[1], w = o[2] + (((d >> 12) & 63) + .5) * v - q[2], r = x * x + y * y + w * w;
      if (r < min) { min = r; trovato = true; }
    }
  }
  return trovato ? Math.sqrt(min) : raggio;
}
