const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const wurzel = path.join(__dirname, '..');
const lies = (f) => fs.readFileSync(path.join(wurzel, f), 'utf8');

test('alle Dateien von App und Stammbaum liegen im Offline-Speicher', () => {
  const liste = [...lies('sw.js').match(/DATEIEN = \[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
  for (const f of liste) assert.ok(fs.existsSync(path.join(wurzel, f)), `${f} fehlt`);
  for (const seite of ['index.html', 'stammbaum/index.html']) {
    assert.ok(liste.includes(seite));
    for (const [, f] of lies(seite).matchAll(/<(?:script src|link rel="stylesheet" href)="([^"]+)"/g)) {
      const pfad = path.posix.join(path.posix.dirname(seite), f);
      assert.ok(liste.includes(pfad), `${pfad} fehlt in sw.js`);
    }
  }
});
