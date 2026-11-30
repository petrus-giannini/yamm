# yamm — Yet Another Mind Map

**EN** · [IT](#italiano)

A serverless Progressive Web App for building mind maps as force-directed graphs, made for phones. Built with D3.js; no backend, no account, works offline.

## Features

- **Node info**: each node has an info field in Markdown (links, bold, line breaks, lists…), shown in a scrollable box and edited with a double click / double tap.
- **Graph editing**: add, rename and delete nodes; add and remove links. Edit mode (✎) adds a node where you tap and links or unlinks two nodes by tapping them. In view mode you can still add (+) and delete nodes.
- **Groups**: create, rename and recolour groups (24 suggested colours or a custom one). A group can be deleted only when it has no nodes. Tap a group in the legend to highlight its nodes.
- **Detail panel**: vertical lists with search and "Show all"; the panel can be collapsed to a bar.
- **Undo** for every change.
- **Persistence**: the map is saved on the device and reopens where you left it.
- **JSON**: save and open maps as `.json` files.
- **Peer-to-peer exchange via QR**: the sending phone shows a looping sequence of QR codes with the compressed map, and the receiving phone reads them with the camera. Fully offline, no server. The map can also be sent through the system share sheet (Bluetooth on Android, AirDrop on iPhone); on Android the installed app can receive shared files directly.
- Light and dark theme, Roboto font.

## Install

Publish the folder on any static HTTPS host (e.g. GitHub Pages). All paths are relative, so a subfolder works. Open the site on the phone and choose **Add to Home screen**.

HTTPS is required for the service worker (offline use, installation) and for the camera (QR receive).

## Files

| File | Content |
|---|---|
| `index.html`, `style.css`, `app.js` | page, styles, application |
| `graph.json` | demo map (Les Misérables) |
| `manifest.webmanifest`, `sw.js` | PWA manifest and service worker |
| `vendor/` | D3.js, qrcode-generator, jsQR, marked, DOMPurify |
| `icons/` | app icons |

## Map format

```json
{
  "format": "yamm", "version": 1, "name": "My map",
  "groups": [{"id": 1, "name": "Ideas", "color": "#4fc3f7"}],
  "nodes":  [{"id": "n1", "label": "Start", "group": 1, "info": "**Markdown** text", "x": 0, "y": 0}],
  "links":  [{"source": "n1", "target": "n2", "value": 1}]
}
```

Files saved with the earlier name (`"format": "mappe-a-grafo"`) and the older format `{nodes: [{id, group}], links}` are also accepted. `color`, `info`, `x` and `y` are optional.

## License

GNU GPL v3 or later (GPL-3.0-or-later), see `COPYING`.
Bundled libraries: [D3.js](https://d3js.org) (ISC), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0), [marked](https://marked.js.org) (MIT), [DOMPurify](https://github.com/cure53/DOMPurify) (Apache-2.0 / MPL-2.0).

---

<a id="italiano"></a>

# yamm — Yet Another Mind Map

[EN](#yamm--yet-another-mind-map) · **IT**

Una Progressive Web App senza server per costruire mappe mentali come grafi a forze, pensata per il telefono. Realizzata con D3.js; niente backend, niente account, funziona offline.

## Funzionalità

- **Informazioni sul nodo**: ogni nodo ha un campo informazioni in Markdown (link, grassetto, a capo, elenchi…), mostrato in un riquadro scorrevole e modificabile con doppio clic / doppio tocco.
- **Modifica del grafo**: aggiungi, rinomina ed elimina nodi; aggiungi e togli collegamenti. In modalità modifica (✎) un tocco nel vuoto crea un nodo e toccando due nodi li colleghi o scolleghi. Anche in consultazione puoi aggiungere (+) ed eliminare nodi.
- **Gruppi**: crea, rinomina e ricolora i gruppi (24 colori proposti o uno personalizzato). Un gruppo si elimina solo quando non ha più nodi. Toccando un gruppo nella legenda ne evidenzi i nodi.
- **Pannello di dettaglio**: elenchi verticali con ricerca e "Mostra tutti"; il pannello si riduce a una barra.
- **Annulla** su ogni modifica.
- **Permanenza**: la mappa resta salvata nel telefono e si riapre dove l'hai lasciata.
- **JSON**: salva e apri le mappe come file `.json`.
- **Scambio peer-to-peer via QR**: il telefono che invia mostra una sequenza ciclica di codici QR con la mappa compressa, quello che riceve li legge con la fotocamera. Tutto offline, senza server. La mappa si può inviare anche dal menu Condividi del sistema (Bluetooth su Android, AirDrop su iPhone); su Android l'app installata riceve direttamente i file condivisi.
- Tema chiaro e scuro, font Roboto.

## Installazione

Pubblica la cartella su un qualsiasi hosting statico in HTTPS (es. GitHub Pages). Tutti i percorsi sono relativi, quindi va bene anche una sottocartella. Apri il sito sul telefono e scegli **Aggiungi a schermata Home**.

L'HTTPS serve per il service worker (uso offline, installazione) e per la fotocamera (ricezione via QR).

## File

| File | Contenuto |
|---|---|
| `index.html`, `style.css`, `app.js` | pagina, stili, applicazione |
| `graph.json` | mappa demo (Les Misérables) |
| `manifest.webmanifest`, `sw.js` | manifest PWA e service worker |
| `vendor/` | D3.js, qrcode-generator, jsQR, marked, DOMPurify |
| `icons/` | icone dell'app |

## Formato della mappa

Vedi l'esempio JSON nella sezione inglese. Sono accettati anche i file salvati con il nome precedente (`"format": "mappe-a-grafo"`) e il vecchio formato `{nodes: [{id, group}], links}`. `color`, `info`, `x` e `y` sono facoltativi.

## Licenza

GNU GPL v3 o successiva (GPL-3.0-or-later), vedi `COPYING`.
Librerie incluse: D3.js (ISC), qrcode-generator (MIT), jsQR (Apache-2.0), marked (MIT), DOMPurify (Apache-2.0 / MPL-2.0).
