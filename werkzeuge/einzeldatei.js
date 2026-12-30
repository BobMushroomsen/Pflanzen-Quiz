// Packt die App in eine einzige HTML-Datei: node werkzeuge/einzeldatei.js ziel.html
const fs = require('node:fs');
const path = require('node:path');
const wurzel = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(wurzel, f), 'utf8');
const html = lies('index.html')
  .replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\n/g, '')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>\n${lies(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${lies(f)}</script>`);
// Der Stammbaum ist nicht mit eingepackt, die Einzeldatei zeigt ihn aus dem Netz.
const netz = 'https://bobmushroomsen.github.io/Pflanzen-Quiz/stammbaum/index.html';
fs.writeFileSync(process.argv[2], html.replace("'stammbaum/index.html'", () => `'${netz}'`));
