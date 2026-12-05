/demo-3d

OBIETTIVO
Un filmato spaziale cinematografico, epico, che ispira al futuro, costruito da codice in voxel
ma così fitto da sembrare ripreso dal vero. Lo spettatore non deve pensare "Minecraft":
i cubi devono comportarsi come i pixel di un video. Il filmato farà da base a un trailer.
Cartella: Desktop\Progresso IA\Vari\Flotta Stellare Voxel.
Leggi prima "[File Tecnici e Motore - Non toccare]\Passaggio-Consegne.md" e guarda le immagini lì elencate.

LA SCENA (un unico piano sequenza, 60-75 s, tagliato sul brano)
1. Apertura su una Starship, ripresa come se fosse la protagonista assoluta del film: lenta,
   vicina, ricca di dettaglio, partendo da un particolare nel vuoto.
2. Si allarga: compaiono altre Starship dello sciame.
3. La rivelazione: un'ombra gigantesca le inghiotte, oppure l'ammiraglia spunta da dietro.
   Si capisce che la Starship è un mezzo insignificante.
4. Zoom out e scorrimento di fianco dell'ammiraglia con grandangolo crescente; entrano
   secondaria, terziarie, sentinelle. La cinepresa segue una Starship fino all'ingresso
   nascosto, entra nella pancia e scopre lo spazio immenso dello spazioporto, poi riesce.
   Entrando, quella Starship si divide in stadio superiore e booster, che vanno a posarsi
   separatamente su due piazzole (culle ad anello, nessuna torre né braccio). Deve sembrare
   piccola rispetto all'ingresso, alto circa 280 m.
5. Picco su un tre quarti di poppa, poi la flotta completa: come un gruppo navale con la
   portaerei al centro dell'oceano, ma nello spazio.
Spirito da space opera alla Star Wars ma con identità propria: nessuna nave, logo o musica
di quella saga.

LA FLOTTA (silhouette riconoscibili anche in controluce)
| Categoria             | N.            | Lunghezza        |
|-----------------------|---------------|------------------|
| Ammiraglia (centro)   | 1             | circa 17 km      |
| Secondarie            | 2             | 2,6 km           |
| Terziarie             | 4             | 1,2 km           |
| Sentinelle            | 24            | 320 m            |
| Caccia lontani        | sciami        | circa 140 m      |
| Starship rifornitrici | circa 24 in volo, altre nei porti | 120 m |
Le Starship circondano l'ammiraglia: davanti, dietro, sopra, sotto, ai lati; alcune molto
vicine alla cinepresa (a scala reale, ingrandite solo dalla prospettiva).

SCALA
Proporzioni reali e un'unica unità di misura (metri). Starship 120 m senza base né torre.
Nessuna nave ingrandita per farla vedere. La stazza si legge da finestrini, moli, navette,
luci di servizio e dal parallasse.

STARSHIP
Solo il veicolo (booster Super Heavy e nave), mai la torre o il braccio metallico.
Riferimenti nella cartella "Foto di riferimento": acciaio inox a conci, scudo termico nero a
piastrelle esagonali, quattro alette, anello di separazione a traliccio, griglie di manovra,
creste inferiori, tubazioni, motori. L'esemplare di apertura è un modello eroe (circa 1 M
voxel, passo di pochi centimetri) che regge un primo piano a schermo intero; le altre hanno
livelli di dettaglio, mai versioni povere quando sono vicine.

AMMIRAGLIA (base quasi definitiva: "Concept-Flotta.png", concept 5)
Lunga, slanciata e mastodontica: circa 17 km dagli ugelli alla punta. Prua che si affusola in
una punta a lancia (lame con filetti turchesi, antenna con anelli luminosi); corpo a sezione
ottagonale leggermente schiacciata; due grandi anelli rotanti di gravità artificiale che la
avvolgono, con giardini e finestre; ponti di volo sopra poppa e prua; ponte di comando con
torre che scavalca gli anelli; un paio di piccole alette a poppa, con bordo arancio e un
motore ausiliario in punta; blocco motori esagonale con sette grandi ugelli, getti BLU
spettacolari. Niente pannelli solari o radianti gialli.

SPAZIOPORTI (riferimento: "Concept-Spazioporto.png")
Non sono vetrine sempre aperte: i fianchi sono chiusi da portelloni corazzati della stessa
pelle dello scafo. Si entra da un ingresso nascosto e piccolo rispetto alla nave (galleria,
porte scorrevoli socchiuse, palpebra corazzata, luci di avvicinamento, navette e Starship in
coda). Dentro, una sala immensa di circa 4,8 x 1,7 x 1,3 km: pareti abitate, balconate su
più livelli, arcate, piazzole con Starship in piedi e torri di servizio, corsie di volo,
ponti sospesi, torre di controllo, portale verso la sala successiva.

PALETTE, SFONDO E LUCE
Riferimento principale: il concept 5 e l'ultima immagine d'ispirazione dell'utente
(portaerei spaziale scura con due anelli; se presente, "Foto di riferimento\ispirazione-portaerei.webp").
Scafo antracite e canna di fucile, tocchi arancio e bronzo, interni ambra, filetti turchesi,
verde dei giardini, motori blu con nucleo bianco. Sole caldo, duro e radente fuori campo in
alto, riempimento freddo debole, metallo che riflette. Spazio desolato quasi nero con
stelle fitte e una fascia stellare tenue. NESSUN pianeta, anello planetario, luna o
orizzonte (nell'immagine d'ispirazione il pianeta va ignorato).

RESA: SI CAPISCE CHE È VOXEL, MA I BLOCCHI SI NOTANO APPENA
- Il criterio è l'effetto visivo, non il numero: i 20 milioni totali e i 5 milioni
  sull'ammiraglia erano indicativi. Usare quanti ne servono, di più o di meno.
- Obiettivo a 1080p: lato proiettato di un voxel circa 1-2 pixel nelle viste ampie e mai
  oltre 3-4 pixel nei primi piani; da fermo si percepisce la grana a cubi sui bordi e sui
  rilievi, in movimento sembra un filmato.
- Evitare l'effetto scacchiera: le tinte dei pannelli non devono formare quadrettoni
  casuali; pannellature grandi e coerenti, variazioni di tono lievi.
- Supersampling o accumulo di campioni contro sfarfallio e moiré; ombre a più livelli,
  occlusione ambientale, materiali distinti (inox, piastrelle, scafo, vetro, ugelli),
  profondità di campo, motion blur, grana leggera, esposizione da cinepresa.
- Alla tappa 0 mostrare lo stesso dettaglio a tre densità affiancate: sceglie l'utente.

TECNICA
- Render offline a fotogrammi deterministici (window.renderFrame(i), seed fisso), non in
  tempo reale. PC: NVIDIA GTX 1650 Max-Q 4 GB: forzare la scheda NVIDIA (la prova ha usato
  la Intel integrata). Istanze compatte (circa 12-16 byte), blocchi per zona, scarto di ciò
  che è fuori campo, livelli di dettaglio, camera in coordinate relative per evitare tremolii.
- Prima di tutto un banco di prova a più densità (il concept 5, circa 7,4 M voxel fuori e
  1,4 M nello spazioporto, si genera sul PC in pochi secondi), con memoria e secondi per fotogramma.
- 1920x1080, 30 fps. 4K solo se il banco di prova lo consente.
- Librerie e ffmpeg (non presente nel PATH): chiedere conferma prima di scaricare.
- Il codice del concept in "concept" è solo una prova: riusare il metodo, non il disegno.

MUSICA
"Interstellar - Main Theme (epic instrumental piano cover)" nella cartella Musica (4:47).
Analizzare il brano e far cadere la rivelazione su un suo crescendo. Solo musica: nessun
effetto sonoro, volume mai abbassato.

TAPPE (fermarsi e aspettare l'OK a ogni cancello)
0. Banco di prova: motore più leggero, tre densità a confronto, memoria e tempi. STOP.
1. Regia grezza: cinepresa sui modelli attuali a bassa qualità, 60-75 s sul brano. STOP.
2. Modelli finali (Starship eroe, flotta, spazioporto), dettagliati dove la cinepresa guarda,
   con una scala comparata di tutte le categorie. STOP.
3. Anteprima circa 20% finita (apertura e rivelazione) con musica. STOP.
4. Flotta completa, filmato intero, poi eventuale /trailer.
Prima di ogni tappa: ricordare di controllare il limite Pro e stimare il consumo.

GIUDICI ESTERNI (script, non opinioni)
- Conteggio dei voxel per nave e totale, dichiarato com'è (nessuna cifra obbligatoria).
- Controllo delle lunghezze reali e dei rapporti di scala.
- Dimensione proiettata dei voxel per ogni inquadratura.
- Luminosità: meno del 2% di pixel bruciati; il nero dello spazio resta nero.
- Sfarfallio fra fotogrammi consecutivi; 0 parti staccate non volute; navi senza collisioni.
- audit_media.py sul video finale.
- Avversario: guardare i fotogrammi a pieno schermo e cercare ciò che fa "gioco a cubi",
  ripetizioni visibili, scala falsa, colori fuori palette, effetto scacchiera.

GUSTI GIÀ NOTI
Piaciuti: voli lungo lo scafo, confronto di stazza lungo e in crescendo.
Da evitare: primi piani su pezzi poveri di dettaglio, cali di volume.

NON FARE
Non somigliare a Minecraft; non gonfiare il conteggio con voxel interni invisibili;
non dichiarare numeri non misurati.
