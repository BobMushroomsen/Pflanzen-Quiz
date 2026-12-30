// Packt den Stammbaum in eine einzige HTML-Datei: node werkzeuge/stammbaum/einzeldatei.js ziel.html
const fs = require('node:fs');
const path = require('node:path');
const ort = path.join(__dirname, '../../stammbaum');
const lies = (f) => fs.readFileSync(path.join(ort, f), 'utf8');
fs.writeFileSync(process.argv[2], lies('index.html')
  .replace(/ *<a id="zurApp".*\n/, '')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>\n${lies(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${lies(f)}</script>`));
