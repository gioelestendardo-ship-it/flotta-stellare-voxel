// Unisce fotogrammi e brano in ../../Anteprima-Regia.mp4. Uso: node monta.mjs (dopo node film.mjs film)
import { copyFileSync, readdirSync, existsSync } from 'node:fs';
import { join, resolve, extname } from 'node:path';
import { esegui, QUI } from './esegui.mjs';
// node monta.mjs trailer -> ../../Trailer-Flotta-Stellare.mp4 (1080p); node monta.mjs 10 -> prova; senza argomenti -> regia grezza
const trailer = process.argv[2] === 'trailer', secondi = Number(process.argv[2]) || 0, nome = trailer ? 'Trailer-Flotta-Stellare' : secondi ? `Prova-Qualita-${secondi}s` : 'Anteprima-Regia';
const progetto = resolve(QUI, '..', '..'), cartella = resolve(QUI, '..', 'anteprima', trailer ? 'trailer' : secondi ? 'qualita' : 'fotogrammi');
const musica = join(progetto, 'Musica');
copyFileSync(join(musica, readdirSync(musica).find(f => f.endsWith('.mp3'))), join(cartella, 'brano.mp3'));
// la registrazione è in tempo reale: se il computer rallenta e salta dei fotogrammi si ripete
let r;
for (let giro = 1; giro <= 3; giro++) {
  r = await esegui('monta.html' + (trailer ? '?trailer=1' : secondi ? '?s=' + secondi : ''), cartella, 900);
  console.log(JSON.stringify(r));
  if (r.errore) process.exit(1);
  if (r.disegnati >= r.attesi * .997) break;
}
if (r.disegnati < r.attesi * .997) { console.log('INCOMPLETO: fotogrammi saltati, video non copiato'); process.exit(1); }
copyFileSync(join(cartella, r.nome), join(progetto, nome + extname(r.nome)));
console.log('fatto: ' + nome + extname(r.nome));
