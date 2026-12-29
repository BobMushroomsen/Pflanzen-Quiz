const test = require('node:test');
const assert = require('node:assert');
global.window = {};
require('../daten/pflanzen.js');
require('../stammbaum/daten.js');
const Bluete = require('../stammbaum/bluete.js');
const { baum, familien, arten } = window.STAMMBAUM;
const arr = [];
(function geh(n, pfad) { arr.push({ n, pfad }); (n.k || []).forEach((k) => geh(k, [...pfad, n])); })(baum, []);

test('jede Pflanze der Lern-App steht genau einmal im Baum, unter ihrer Familie', () => {
  const imBaum = arr.filter((x) => x.n.r === 'species');
  assert.equal(imBaum.length, window.PFLANZEN.length);
  assert.equal(new Set(imBaum.map((x) => x.n.id)).size, window.PFLANZEN.length);
  for (const p of window.PFLANZEN) {
    const x = imBaum.find((y) => y.n.id === p.id);
    assert.equal(x.pfad.find((v) => v.r === 'family').n, p.familieLat, p.lat);
    assert.ok(arten[p.id].v, 'Verbreitung fehlt: ' + p.lat);
  }
});

test('Ordnungen stimmen mit der Lern-App überein', () => {
  for (const p of window.PFLANZEN) {
    const o = arr.find((y) => y.n.id === p.id).pfad.find((v) => v.r === 'order').n;
    if (['Cupressaceae', 'Taxaceae'].includes(p.familieLat)) assert.equal(o, 'Cupressales');
    else assert.equal(o, p.ordnungLat, p.lat);
  }
});

test('jede Familie hat ein vollständiges Profil und eine lesbare Blütenformel', () => {
  for (const { n } of arr.filter((x) => x.n.r === 'family')) {
    for (const k of ['ga', 'ar', 'fo', ...'vsmbgfiolnzdxe']) assert.ok(familien[n.n][k], `${n.n}: ${k} fehlt`);
    const f = familien[n.n].fo;
    if (f === '-') continue;
    for (const b of Bluete.lesen(f)) for (const k of b.kreise) assert.ok(Bluete.zahlen(k.w).every((z) => z >= 0 && z <= 14), n.n + ' ' + f);
    assert.doesNotMatch(Bluete.zeichne(f), /NaN|undefined/);
  }
});
