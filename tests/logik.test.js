const test = require('node:test');
const assert = require('node:assert/strict');
globalThis.window = globalThis;
require('../logik.js');
require('../daten/pflanzen.js');
require('../daten/bilder.js');
const { LOGIK, PFLANZEN, BILDER } = globalThis;

test('unsichere Pflanzen kommen zuerst', () => {
  const p = ['a', 'b', 'c'].map((id) => ({ id }));
  assert.deepEqual(LOGIK.neueRunde(p, { a: 3, b: 0, c: 1 }, 2), ['b', 'c']);
});

test('nicht gewusste Karte kommt wieder und steigt in der Wiederholung nicht auf', () => {
  let s = { stand: { a: 2 }, runde: { offen: ['a', 'b'], gesamt: 2, verfehlt: [] } };
  s = LOGIK.bewerten(s.runde, s.stand, false);
  assert.deepEqual(s.runde.offen, ['b', 'a']);
  s = LOGIK.bewerten(s.runde, s.stand, true);
  s = LOGIK.bewerten(s.runde, s.stand, true);
  assert.deepEqual(s.runde.offen, []);
  assert.deepEqual(s.stand, { a: 0, b: 1 });
  assert.deepEqual(s.runde.verfehlt, ['a']);
});

test('jede Pflanze hat vollständige Angaben', () => {
  assert.equal(new Set(PFLANZEN.map((p) => p.id)).size, PFLANZEN.length);
  for (const p of PFLANZEN) {
    for (const f of ['de', 'lat', 'kategorie', 'familieDe', 'familieLat', 'ordnungDe', 'ordnungLat', 'verwendung', 'bluete', 'lebensraum', 'merkmale', 'unterschied']) assert.ok(p[f], `${p.id}: ${f}`);
    assert.match(p.quelle, /^https:\/\//);
    assert.ok([1, 2, 3].includes(p.stufe), p.id);
  }
});

test('jede Pflanze hat mindestens zwei Bilder mit Urheber und freier Lizenz', () => {
  for (const p of PFLANZEN) {
    const bilder = BILDER[p.id] ?? [];
    assert.ok(bilder.length >= 2, `${p.id}: ${bilder.length} Bilder`);
    for (const b of bilder) {
      assert.match(b.url, /^https:\/\//);
      assert.match(b.seite, /^https:\/\//);
      assert.ok(b.urheber, p.id);
      assert.match(b.lizenz, /^(CC0|CC BY|Public domain)/i);
      assert.doesNotMatch(b.lizenz, /NC|ND/);
      assert.ok(['ganz', 'blatt', 'bluete', 'frucht', 'rinde', 'winter', 'ansicht'].includes(b.teil));
    }
  }
});
