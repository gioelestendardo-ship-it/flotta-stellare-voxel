// Piccoli robot tipo Optimus (alti 1,76 m): danno la scala umana accanto a Starship e spazioporto. Fronte verso +Z.
import { Griglia } from '../lib/voxel.js';
import { V } from '../lib/base.js';

const pezzo = (M, fn) => { const g = new Griglia(.045); fn(g, (x0, y0, z0, x1, y1, z1, c, t = 1) => g.scatola(x0, y0, z0, x1, y1, z1, V(c, t))); return M.carica(g.blocchi(), .045); };

export function creaOptimus(M) {
  const busto = pezzo(M, (g, s) => {
    s(-.17, .9, -.1, .17, 1.03, .1, 'ardesia', 1.2); s(-.1, 1.02, -.08, .1, 1.12, .08, 'scuro');
    s(-.22, 1.1, -.13, .22, 1.5, .13, 'bianco', 1.15); s(-.07, 1.3, .13, .07, 1.37, .16, 'freddo');
    s(-.05, 1.49, -.05, .05, 1.56, .05, 'ardesia'); s(-.11, 1.54, -.11, .11, 1.77, .1, 'bianco', 1.15); s(-.09, 1.57, .1, .09, 1.73, .13, 'ardesia', .8);
  });
  const gamba = pezzo(M, (g, s) => {
    s(-.08, -.45, -.08, .08, 0, .08, 'bianco', 1.1); s(-.06, -.53, -.06, .06, -.45, .06, 'ardesia', 1.2);
    s(-.07, -.87, -.07, .07, -.53, .07, 'bianco', 1.1); s(-.08, -.94, -.08, .08, -.86, .17, 'ardesia');
  });
  const braccio = pezzo(M, (g, s) => {
    s(-.055, -.31, -.055, .055, .03, .055, 'bianco', 1.1); s(-.045, -.37, -.045, .045, -.31, .045, 'ardesia', 1.2);
    s(-.05, -.64, -.05, .05, -.37, .05, 'bianco', 1.1); s(-.045, -.76, -.045, .045, -.64, .045, 'ardesia');
  });
  // robot che cammina avanti e indietro lungo un tratto; verso = direzione di marcia nel mondo, sul piano
  return function robot(lista, partenza, verso, lungo, fase) {
    const parti = [busto, gamba, gamba, braccio, braccio].map(geo => M.oggetto(geo));
    lista.push(...parti);
    const l = Math.hypot(verso[0], verso[1]), f = [verso[0] / l, 0, verso[1] / l];
    return T => {
      const giro = ((T * 1.05 + fase * 7) % (2 * lungo) + 2 * lungo) % (2 * lungo), avanti = giro < lungo, d = avanti ? giro : 2 * lungo - giro, s = avanti ? 1 : -1;
      const Z = [f[0] * s, 0, f[2] * s], X = [Z[2], 0, -Z[0]], Y = [0, 1, 0], passo = Math.sin(T * 5.4 + fase * 9);
      const base = [partenza[0] + f[0] * d, partenza[1] + Math.abs(Math.cos(T * 5.4 + fase * 9)) * .035, partenza[2] + f[2] * d];
      parti[0].assi = [X, Y, Z]; parti[0].pos = base;
      [[-.1, .94, .5], [.1, .94, -.5], [-.29, 1.45, -.42], [.29, 1.45, .42]].forEach(([x, y, amp], i) => {
        const a = passo * amp, c = Math.cos(a), n = Math.sin(a);
        parti[i + 1].assi = [X, [Z[0] * n, c, Z[2] * n], [Z[0] * c, -n, Z[2] * c]];
        parti[i + 1].pos = [base[0] + X[0] * x, base[1] + y, base[2] + X[2] * x];
      });
    };
  };
}
