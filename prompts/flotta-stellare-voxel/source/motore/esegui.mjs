// Apre una pagina del motore in Edge senza finestra, riceve immagini e misure, chiude sempre il browser.
import http from 'node:http';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { spawn, execFile, execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, basename, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const QUI = resolve(fileURLToPath(new URL('.', import.meta.url)));
const TIPI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const pausa = ms => new Promise(r => setTimeout(r, ms));

// MOTIVAZIONE: Edge rilancia sé stesso, quindi il PID avviato non basta: nella prova del concept erano rimasti 180 processi che occupavano la memoria video.
async function chiudi(profilo) {
  try {
    const [porta, percorso] = readFileSync(join(profilo, 'DevToolsActivePort'), 'utf8').trim().split('\n');
    const ws = new WebSocket(`ws://127.0.0.1:${porta}${percorso}`);
    await Promise.race([new Promise(r => { ws.onopen = () => { ws.send(JSON.stringify({ id: 1, method: 'Browser.close' })); }; ws.onclose = r; ws.onerror = r; }), pausa(4000)]);
  } catch { /* porta non disponibile: si passa alla chiusura forzata */ }
  await pausa(600);
  try {
    execFileSync('powershell', ['-NoProfile', '-Command', `Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like '*${basename(profilo)}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`], { stdio: 'ignore' });
  } catch { /* nulla da chiudere */ }
  try { rmSync(profilo, { recursive: true, force: true, maxRetries: 8, retryDelay: 300 }); } catch { /* file ancora occupati */ }
}

export async function esegui(pagina, cartellaUscita, secondiMassimi = 600) {
  mkdirSync(cartellaUscita, { recursive: true });
  const profilo = mkdtempSync(join(tmpdir(), 'flotta-'));
  let fine; const attesa = new Promise(r => { fine = r; });
  const server = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x');
    if (q.method === 'POST') {
      const parti = []; q.on('data', d => parti.push(d));
      q.on('end', () => { const corpo = Buffer.concat(parti); r.end('ok');
        if (u.pathname === '/file') writeFileSync(join(cartellaUscita, basename(u.searchParams.get('nome'))), corpo);
        else if (u.pathname === '/fine') fine(JSON.parse(corpo.toString())); });
      return;
    }
    const percorso = decodeURIComponent(u.pathname), radice = percorso.startsWith('/uscita/') ? resolve(cartellaUscita) : QUI;
    const f = resolve(radice, '.' + percorso.replace('/uscita/', '/'));
    if (!f.startsWith(radice + sep) || !existsSync(f)) { r.statusCode = 404; return r.end(); }
    r.setHeader('content-type', TIPI[extname(f)] || 'application/octet-stream'); r.end(readFileSync(f));
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const edge = join(process.env['ProgramFiles(x86)'], 'Microsoft', 'Edge', 'Application', 'msedge.exe');
  let vram = 0;
  const sonda = setInterval(() => execFile('nvidia-smi', ['--query-gpu=memory.used', '--format=csv,noheader,nounits'], (e, out) => { if (!e) vram = Math.max(vram, parseInt(out) || 0); }), 400);
  spawn(edge, ['--headless=new', '--no-first-run', '--disable-extensions', `--user-data-dir=${profilo}`, '--use-angle=d3d11', '--ignore-gpu-blocklist',
    '--force_high_performance_gpu', '--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-gpu-watchdog', '--enable-precise-memory-info', '--remote-debugging-port=0', `http://127.0.0.1:${server.address().port}/${pagina}`], { stdio: 'ignore' });
  let scadenza;
  const esito = await Promise.race([attesa, new Promise(r => { scadenza = setTimeout(() => r({ errore: 'tempo scaduto' }), secondiMassimi * 1000); })]);
  clearTimeout(scadenza); clearInterval(sonda);
  await chiudi(profilo); server.closeAllConnections(); server.close();
  return { ...esito, MBschedaVideoPicco: vram };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(await esegui(process.argv[2], resolve(process.argv[3] ?? join(QUI, '..', 'banco'))));
}
