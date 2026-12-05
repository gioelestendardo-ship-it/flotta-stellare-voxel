// Render di tutto il trailer a 1080p con sorveglianza: riparte dal primo fotogramma mancante e riavvia Edge se si blocca. Uso: node render.mjs
import { existsSync, readdirSync, statSync } from 'node:fs';
import { spawn, execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';
import { QUI } from './esegui.mjs';
import { DURATA, FPS } from './regia.js';

const cartella = resolve(QUI, '..', 'anteprima', 'trailer'), totale = DURATA * FPS;
const mancante = () => { for (let i = 0; i < totale; i++) if (!existsSync(join(cartella, `f${String(i).padStart(5, '0')}.jpg`))) return i; return totale; };
const pausa = ms => new Promise(r => setTimeout(r, ms));
const chiudiEdge = () => { try { execFileSync('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process -Filter \"Name='msedge.exe'\" | Where-Object { $_.CommandLine -like '*flotta-*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"], { stdio: 'ignore' }); } catch { /* nulla da chiudere */ } };

for (let giro = 1; giro <= 30; giro++) {
  const n = mancante(); if (n >= totale) break;
  // si rifà anche l'ultimo scritto: se il blocco è avvenuto durante la scrittura potrebbe essere monco
  const da = Math.max(0, n - 1);
  console.log(new Date().toLocaleTimeString('it'), 'giro', giro, 'dal fotogramma', da);
  const figlio = spawn(process.execPath, [join(QUI, 'film.mjs'), 'trailer', String(da)], { stdio: 'inherit' });
  let finito = false; figlio.on('exit', () => finito = true);
  let visto = n, quando = Date.now();
  while (!finito) {
    await pausa(10000);
    const ora = mancante();
    if (ora > visto) { visto = ora; quando = Date.now(); }
    else if (visto < totale && Date.now() - quando > 240000) { console.log('fermo da 4 minuti al fotogramma', ora, ': riavvio'); figlio.kill(); chiudiEdge(); await pausa(3000); break; }
  }
}
const n = mancante();
console.log(n >= totale ? `completo: ${totale} fotogrammi` : `INCOMPLETO: manca il fotogramma ${n}`);
if (n < totale) process.exit(1);
