// node film.mjs prova 1,5,9 [pieni] [q]  |  node film.mjs film  (regia grezza 360p)
// node film.mjs trailer [da]  -> tutto il film a 1080p (riparte dal fotogramma "da")  |  node film.mjs qualita 10  -> solo i primi 10 s
import { resolve } from 'node:path';
import { esegui, QUI } from './esegui.mjs';
const [modo, tempi, pieni] = process.argv.slice(2);
const q = modo === 'qualita' || modo === 'trailer' || process.argv[5] === 'q';
const intero = modo === 'film' || modo === 'trailer';
const uscita = resolve(QUI, '..', 'anteprima', modo === 'film' ? 'fotogrammi' : modo === 'trailer' ? 'trailer' : modo === 'qualita' ? 'qualita' : 'prove');
const pagina = (intero ? 'film.html?film=1' + (modo === 'trailer' && tempi ? '&da=' + tempi : '') : modo === 'qualita' ? `film.html?film=1&s=${tempi || 10}` : `film.html?t=${tempi}${pieni ? '&pieni=1' : ''}`) + (q ? '&q=1' : '');
const r = await esegui(pagina, uscita, modo === 'trailer' ? 14400 : intero || modo === 'qualita' ? 3600 : 600);
console.log(JSON.stringify(r));
if (r.errore) process.exit(1);
