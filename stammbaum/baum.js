'use strict';
{
const S = window.STAMMBAUM, $ = id => document.getElementById(id);
const PFL = Object.fromEntries(window.PFLANZEN.map(p => [p.id, p])), BILDER = window.BILDER;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const RANG = { kingdom: 'Reich', phylum: 'Abteilung', class: 'Klasse', order: 'Ordnung', family: 'Familie', subfamily: 'Unterfamilie', genus: 'Gattung', species: 'Art', clade: 'Klade' };
const SPALTE = { family: 1, subfamily: 2, genus: 3, species: 4 };
const FILTER = { acker: 'Ackerkulturen', gemuese: 'Gemüse', obst: 'Obst und Nüsse', wild: 'Wildpflanzen', heil: 'Heilpflanzen', gift: 'Giftpflanzen', zier: 'Zierpflanzen', gehoelz: 'Gehölze', heimisch: 'In Deutschland heimisch', landw: 'Landwirtschaftlich relevant' };
const TEIL = { ganz: 'Gesamtansicht', ansicht: 'Ansicht', blatt: 'Blatt', bluete: 'Blüte', frucht: 'Frucht', rinde: 'Rinde', winter: 'Winterzustand' };
// Farbgruppen: jeder Ast erbt die Gruppe des tiefsten hier genannten Vorfahren.
const GRUPPE = { Polypodiopsida: 'farn', Acrogymnospermae: 'nackt', Magnoliopsida: 'basal', Monokotyledonen: 'mono', Eudikotyledonen: 'eudi', Superrosidae: 'rosid', Superasteridae: 'nelke', Asteridae: 'aster' };
const GNAME = { farn: 'Farne', nackt: 'Nacktsamer', basal: 'Seerosen und Magnoliiden', mono: 'Einkeimblättrige', eudi: 'Frühe Eudikotyledonen', rosid: 'Superrosiden', nelke: 'Nelkenartige', aster: 'Asteriden' };
// Kladen, deren Name direkt am Ast steht.
const AMAST = { Polypodiopsida: 'Farne', Acrogymnospermae: 'Nacktsamer', Magnoliopsida: 'Bedecktsamer', Magnoliidae: 'Magnoliiden', Monokotyledonen: 'Einkeimblättrige', Eudikotyledonen: 'Eudikotyledonen', Rosidae: 'Rosiden', Asteridae: 'Asteriden', Spermatophyta: 'Samenpflanzen', Lamiidae: 'Lamiiden', Campanulidae: 'Campanuliden', Fabidae: 'Fabiden', Malvidae: 'Malviden' };

// ---------- Daten ----------
const ALLE = [], NACH = new Map();
(function bau(n, el, g) {
  n.el = el; n.g = GRUPPE[n.n] || g; n.i = ALLE.push(n) - 1;
  n.key = n.r === 'species' ? n.id : n.n.replace(/[^A-Za-z]+/g, '-').replace(/-$/, '');
  if (n.r === 'kingdom') n.g = 'wurzel';
  NACH.set(n.key, n);
  if (n.r === 'species') { n.p = PFL[n.id]; n.a = S.arten[n.id]; n.t = new Set(n.a.t); n.arten = [n]; }
  else { n.k.forEach(c => bau(c, n, n.g)); n.arten = n.k.flatMap(c => c.arten); }
  n.k ||= [];
})(S.baum, null, 'wurzel');
const WURZEL = S.baum, pfadVon = n => { const p = []; for (; n; n = n.el) p.unshift(n); return p; };
const vater = (n, r) => { for (; n; n = n.el) if (n.r === r) return n; };
const kreuzung = n => n.r === 'clade' && n.n.includes(' + ');
const lat = n => ['genus', 'species'].includes(n.r) ? `<i>${esc(n.n)}</i>` : esc(n.n);

// ---------- Zustand ----------
const offen = new Set(ALLE.filter(n => ['kingdom', 'phylum', 'class', 'clade'].includes(n.r)));
const filter = new Set();
let wahl = null, passt = new Set(ALLE), sicht = { x: 0, y: 0, k: 1 }, lage = new Map(), breite = {};
const schmal = () => $('buehne').clientWidth < 700;
const kinder = n => n.k.filter(c => passt.has(c));
const zahl = n => n.arten.reduce((s, a) => s + passt.has(a), 0);

function filtern() {
  passt = new Set();
  for (const a of WURZEL.arten) if ([...filter].every(f => a.t.has(f))) for (let n = a; n; n = n.el) passt.add(n);
  $('leer').hidden = passt.size > 0;
}

// ---------- Anordnung ----------
const ZEILE = 30; let maxT = 14;
const FSP = () => innerWidth < 700 ? 12 : Math.max(28, Math.min(58, innerWidth * .4 / maxT));
function anordnen() {
  lage = new Map(); let y = 0;
  const tiefe = (n, d) => { n.tf = d; let m = d; if (n.r !== 'order') for (const c of kinder(n)) m = Math.max(m, tiefe(c, d + 1)); return m; };
  const max = passt.has(WURZEL) ? tiefe(WURZEL, 0) : 0; maxT = Math.max(max, 6);
  const xO = max * FSP() + 10;
  const w = { order: 0, family: 0, subfamily: 0, genus: 0, species: 0 };
  const geh = n => {
    const ks = offen.has(n) ? kinder(n) : [];
    if (w[n.r] !== undefined) w[n.r] = Math.max(w[n.r], textbreite(n));
    if (!ks.length) { lage.set(n, { y: y * ZEILE }); y++; }
    else { ks.forEach(geh); lage.set(n, { y: (lage.get(ks[0]).y + lage.get(ks.at(-1)).y) / 2 }); }
  };
  if (passt.has(WURZEL)) geh(WURZEL);
  const xs = { order: xO }; let x = xO;
  let vor = 'order';
  for (const r of ['family', 'subfamily', 'genus', 'species']) { if (w[r]) { x += w[vor] + 54; vor = r; } xs[r] = x; }
  breite = { xs, w, ende: x + (w[vor] || 0), hoehe: y * ZEILE };
  for (const [n, l] of lage) l.x = xs[n.r] ?? n.tf * FSP();
}
const mess = document.createElement('canvas').getContext('2d'), mb = new Map();
function beschriftung(n) {
  if (n.r === 'species') return [n.d, n.n];
  if (n.r === 'genus') return [n.n, n.d];
  if (n.r === 'subfamily') return [n.n, ''];
  return [n.d || n.n, n.d ? n.n : ''];
}
function textbreite(n) {
  if (mb.has(n)) return mb.get(n);
  const [a, b] = beschriftung(n);
  mess.font = '600 14px system-ui, sans-serif'; let w = mess.measureText(a).width;
  mess.font = 'italic 13px Georgia, serif'; w += b ? mess.measureText(b).width + 8 : 0;
  w += n.r === 'species' ? 12 : 44; mb.set(n, w); return w;
}

// ---------- Zeichnen ----------
const ruhig = matchMedia('(prefers-reduced-motion: reduce)');
const el = new Map(), kn = $('knoten'), ae = $('aeste'), NS = 'http://www.w3.org/2000/svg';
function zeichnen(anker) {
  const alt = anker && lage.get(anker) && { ...lage.get(anker) }, vorher = lage;
  anordnen();
  if (alt && lage.has(anker)) { sicht.x += (alt.x - lage.get(anker).x) * sicht.k; sicht.y += (alt.y - lage.get(anker).y) * sicht.k; }
  const aktiv = new Set(wahl ? pfadVon(wahl) : []);
  const linien = { }; let hell = '';
  for (const [n, l] of lage) {
    if (!n.el || !lage.has(n.el)) continue;
    const v = lage.get(n.el), vx = v.x + (SPALTE[n.r] ? textbreite(n.el) + 14 : 0);
    const kx = SPALTE[n.r] ? vx + 8 : v.x, d = `M${vx} ${v.y}H${kx}V${l.y}H${l.x}`;
    linien[n.g] = (linien[n.g] || '') + d; if (aktiv.has(n)) hell += d;
  }
  ae.innerHTML = Object.entries(linien).map(([g, d]) => `<path class="ast g-${g}" d="${d}"/>`).join('') + (hell ? `<path class="ast aktiv g-${wahl.g}" d="${hell}"/>` : '');
  for (const [n, e] of el) if (!lage.has(n)) { e.remove(); el.delete(n); }
  for (const [n, l] of lage) {
    let e = el.get(n);
    if (!e) {
      e = document.createElementNS(NS, 'g'); e.setAttribute('role', 'treeitem'); e.dataset.i = n.i; e.tabIndex = -1; el.set(n, e);
      const s = vorher.get(n.el) || lage.get(n.el); if (s && !ruhig.matches) { e.style.transform = `translate(${s.x}px,${s.y}px)`; e.style.opacity = 0; }
      e.innerHTML = knotenHtml(n);
    }
    kn.append(e);
    const z = zahl(n), auf = offen.has(n), hat = n.k.length > 0;
    e.setAttribute('class', `kn r-${n.r} g-${n.g}${auf ? ' auf' : ''}${n === wahl ? ' wahl' : ''}`);
    e.setAttribute('aria-level', pfadVon(n).length); e.setAttribute('aria-selected', n === wahl);
    if (hat) e.setAttribute('aria-expanded', auf);
    e.setAttribute('aria-label', `${RANG[n.r]} ${n.d ? n.d + ', ' : ''}${n.n}${hat ? `, ${z} Pflanzen` : ''}`);
    const t = e.querySelector('.anz'); if (t) t.textContent = z;
  }
  kladenNamen();
  const erst = el.get(wahl) || el.get(WURZEL); if (erst) erst.tabIndex = 0;
  void kn.getBoundingClientRect();
  for (const [n, l] of lage) { const s = el.get(n).style; s.transform = `translate(${l.x}px,${l.y}px)`; s.opacity = 1; }
  if (anker) { document.body.classList.add('gleitet'); clearTimeout(zeichnen.t); zeichnen.t = setTimeout(() => document.body.classList.remove('gleitet'), 320); }
  spalten(); schieben();
  $('aufknopf').textContent = ALLE.some(n => n.r === 'order' && offen.has(n) && passt.has(n)) ? 'Zuklappen' : 'Familien öffnen';
}
function knotenHtml(n) {
  const titel = `<title>${esc(RANG[n.r])}: ${esc(n.d || n.n)}</title>`;
  if (!(n.r in { order: 1, ...SPALTE })) {
    const name = n.r === 'kingdom' ? '' : AMAST[n.n];
    return `${titel}<circle class="treffer" r="13"/><circle class="punkt" r="${name ? 5 : 3.5}"/>${name ? `<text class="klade" x="-7" y="-8" text-anchor="end">${esc(name)}</text>` : ''}`;
  }
  const [a, b] = beschriftung(n), latein = n.r === 'genus' ? ['lat', 'zusatz'] : ['name', 'lat'];
  const w = textbreite(n);
  return `${titel}<rect class="flaeche" x="-8" y="-14" width="${w + 14}" height="28" rx="6"/><circle class="punkt" r="4"/>` +
    `<text x="11" y="5"><tspan class="${latein[0]}">${esc(a)}</tspan>${b ? `<tspan class="${latein[1]}" dx="7">${esc(b)}</tspan>` : ''}</text>` +
    (n.r === 'species' ? '' : `<text class="anz" x="${w - 4}" y="5" text-anchor="end"></text>`);
}
// Kladennamen nur zeigen, wo sie weder links herausragen noch einander oder einen Knoten überdecken.
function kladenNamen() {
  const da = [];
  for (const [n, l] of [...lage].filter(([n]) => AMAST[n.n]).sort((a, b) => b[0].arten.length - a[0].arten.length)) {
    const t = el.get(n).querySelector('.klade'), w = textbreiteRoh(AMAST[n.n]), x1 = l.x - 6, x0 = x1 - w;
    const stoert = innerWidth < 700 || x0 < -RAND() || da.some(d => x0 < d[1] + 4 && x1 > d[0] - 4 && Math.abs(l.y - d[2]) < 16);
    t.style.display = stoert ? 'none' : ''; if (!stoert) da.push([x0, x1, l.y]);
  }
}
const RAND = () => innerWidth < 700 ? 8 : 60;
const textbreiteRoh = t => { mess.font = '650 12.5px system-ui, sans-serif'; return mess.measureText(t).width; };
function schieben() {
  $('welt').setAttribute('transform', `translate(${sicht.x} ${sicht.y}) scale(${sicht.k})`);
  for (const s of $('spalten').children) s.style.transform = `translateX(${breite.xs[s.dataset.r] * sicht.k + sicht.x}px)`;
}
function spalten() {
  $('spalten').innerHTML = ['order', 'family', 'subfamily', 'genus', 'species'].filter(r => breite.w[r]).map(r => `<span data-r="${r}">${RANG[r]}</span>`).join('');
}
const grenz = k => Math.min(2.5, Math.max(.15, k));
function zoom(f, cx, cy) { const k = grenz(sicht.k * f); f = k / sicht.k; sicht.x = cx - (cx - sicht.x) * f; sicht.y = cy - (cy - sicht.y) * f; sicht.k = k; schieben(); }
// Rechter Rand des freien Bereichs: am großen Bildschirm liegt die Tafel neben dem Baum, am Handy darunter.
function frei() { const b = $('buehne'); return { w: b.clientWidth, h: b.clientHeight }; }
function ganz() {
  const f = frei(), k = grenz(Math.min(f.w / (breite.ende + 50 + RAND()), (f.h - 90) / (breite.hoehe + 10), 1.15));
  sicht = { k, x: 12 + RAND() * k, y: 44 + ZEILE / 2 * k }; schieben();
}
function start() {
  const f = frei();
  if (schmal()) sicht = { k: .92, x: 14, y: 60 };
  else { const k = Math.min(1, Math.max(.72, (f.h - 90) / breite.hoehe)); sicht = { k, x: 12 + RAND() * k, y: 52 }; }
  schieben();
}
function insBild(n, mitKindern) {
  const l = lage.get(n); if (!l) return; const f = frei();
  let x0 = l.x, x1 = l.x + textbreite(n), y0 = l.y, y1 = l.y;
  if (mitKindern && offen.has(n)) for (const c of kinder(n)) { const m = lage.get(c); x1 = Math.max(x1, m.x + textbreite(c)); y0 = Math.min(y0, m.y); y1 = Math.max(y1, m.y); }
  if (sicht.k < .7) { const k = .9; sicht.k = k; sicht.x = 40 - x0 * k; sicht.y = f.h / 2 - l.y * k; }
  const k = sicht.k, r = 30, u = f.h - (document.querySelector('.werkzeug').offsetHeight ? 110 : 20);
  if (x1 * k + sicht.x > f.w - r) sicht.x = f.w - r - x1 * k;
  // Passt beides nicht nebeneinander (Handy), haben die aufgeklappten Kinder Vorrang vor dem Elternnamen.
  const xk = mitKindern && offen.has(n) && kinder(n).length ? Math.min(...kinder(n).map(c => lage.get(c).x)) : x0;
  const links = (x1 - x0) * k > f.w - 2 * r ? xk - 40 : x0;
  if (links * k + sicht.x < r) sicht.x = r - links * k;
  if (y1 * k + sicht.y > u) sicht.y = u - y1 * k;
  if (y0 * k + sicht.y < 50) sicht.y = 50 - y0 * k;
  const ly = l.y * k + sicht.y; if (ly < 50) sicht.y += 50 - ly; if (ly > u) sicht.y -= ly - u;
  document.body.classList.add('gleitet'); schieben(); clearTimeout(zeichnen.t); zeichnen.t = setTimeout(() => document.body.classList.remove('gleitet'), 320);
}

// ---------- Auswahl ----------
function oeffneBis(n) { for (let v = n.el; v; v = v.el) offen.add(v); }
function waehle(n, { klappen = true, hash = true, fokus = false } = {}) {
  if (!n) return;
  if (!passt.has(n)) { filter.clear(); filterbild(); filtern(); }
  oeffneBis(n);
  if (n.k.length && klappen) {
    if (n === wahl && offen.has(n) && n.r !== 'kingdom' && !$('tafel').hidden) offen.delete(n);
    else { offen.add(n); if (n.r === 'family') for (const c of n.k) { offen.add(c); if (n.arten.length <= 14) c.k.forEach(d => offen.add(d)); } if (n.r === 'subfamily' && n.arten.length <= 14) n.k.forEach(d => offen.add(d)); }
  }
  wahl = n; tafel(n); pfad(); zeichnen(n); insBild(n, true);
  if (hash) history.replaceState(null, '', '#' + n.key);
  if (fokus) el.get(n)?.focus({ preventScroll: true });
}
function pfad() {
  const p = pfadVon(wahl || WURZEL).filter(n => !kreuzung(n));
  $('pfad').innerHTML = p.map(n => `<button data-i="${n.i}" class="${n.r === 'clade' ? 'neben' : ''}" ${n === wahl ? 'aria-current="true"' : ''}><small>${RANG[n.r]}</small>${n.r === 'species' ? `${esc(n.d)} <i>${esc(n.n)}</i>` : n.r === 'genus' ? lat(n) : esc(n.d || n.n)}</button>`).join('<span aria-hidden="true">›</span>');
  $('pfad').scrollLeft = 1e5;
}

// ---------- Bilder ----------
const klein = u => u.replace(/\/\d+px-/, '/250px-').replace(/\/large\.(\w+)$/, '/small.$1');
const mittel = u => u.replace(/\/large\.(\w+)$/, '/medium.$1');
const nachweis = b => `Foto: ${esc(b.urheber)}, <a href="${esc(b.lizenzUrl)}" target="_blank" rel="noopener">${esc(b.lizenz)}</a>, <a href="${esc(b.seite)}" target="_blank" rel="noopener">Quelle</a>${b.ungeprueft ? ', ungeprüft' : ''}`;
const bildVon = (id, teil) => { const b = BILDER[id] || []; for (const t of [].concat(teil)) { const x = b.find(b => b.teil === t && !b.ungeprueft) || b.find(b => b.teil === t); if (x) return x; } return b[0]; };
const foto = (b, alt, marke, gross) => `<figure class="foto"><button class="bildknopf" data-gross="${esc(b.url)}" data-alt="${esc(alt)}" aria-label="${esc(alt)} vergrößern"><img loading="lazy" crossorigin="anonymous" src="${esc(gross ? mittel(b.url) : klein(b.url))}" data-ersatz="${esc(b.url)}" alt="${esc(alt)}">${marke ? `<span class="marke">${esc(marke)}</span>` : ''}</button><figcaption>${nachweis(b)}</figcaption></figure>`;
const zeichnung = (a, name) => `<figure class="foto tafelbild"><button class="bildknopf" data-gross="${esc(a.z[0])}" data-alt="Zeichnung ${esc(name)}" aria-label="Zeichnung vergrößern"><img loading="lazy" crossorigin="anonymous" src="${esc(a.z[0])}" width="${a.z[2]}" height="${a.z[3]}" alt="Historische botanische Zeichnung: ${esc(name)}"></button><figcaption>${esc(name)}. Historische Bildtafel, gemeinfrei, <a href="${esc(a.z[1])}" target="_blank" rel="noopener">Wikimedia Commons</a></figcaption></figure>`;

// ---------- Tafel ----------
const zeile = (t, w) => w ? `<dt>${t}</dt><dd>${w}</dd>` : '';
const datum = s => s ? s.split('-').reverse().map(Number).join('.') : '';
const wiki = t => 'https://de.wikipedia.org/wiki/' + encodeURIComponent(t.replace(/ /g, '_'));
const aus = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`;
function einordnung(n) {
  return '<ol class="ordn">' + pfadVon(n).filter(x => x !== n && !kreuzung(x)).map(x => `<li><small>${RANG[x.r]}</small><span><button class="link" data-i="${x.i}">${esc(x.d || x.n)}</button>${x.d && x.d !== x.n ? ' ' + lat(x) : ''}</span></li>`).join('') + '</ol>';
}
function dbLinks(d, name) {
  const q = encodeURIComponent(name), l = [];
  l.push(aus(d.powo ? 'https://powo.science.kew.org/taxon/' + d.powo : 'https://powo.science.kew.org/results?q=' + q, 'Plants of the World Online'));
  l.push(aus(d.wfo ? 'https://www.worldfloraonline.org/taxon/' + d.wfo : 'https://www.worldfloraonline.org/search?query=' + q, 'World Flora Online'));
  l.push(aus(d.gbif ? 'https://www.gbif.org/species/' + d.gbif : 'https://www.gbif.org/species/search?q=' + q, 'GBIF'));
  l.push(aus(d.col ? 'https://www.catalogueoflife.org/data/taxon/' + d.col : 'https://www.catalogueoflife.org/data/search?q=' + q, 'Catalogue of Life'));
  return `<ul class="links">${l.map(x => `<li>${x}</li>`).join('')}</ul>`;
}
const kopf = (n, unter) => `<div class="tkopf g-${n.g}"><div><small>${n.r === 'clade' ? 'Verwandtschaftsgruppe (Klade)' : RANG[n.r]}</small><h2>${n.r === 'genus' ? `<i>${esc(n.n)}</i>` : esc(n.d || n.n)}</h2><p>${unter}</p></div><button class="zu" data-w="zu" aria-label="Informationen schließen">×</button></div>`;
function reiter(liste) {
  return `<div class="reiter" role="tablist">${liste.map(([id, t], i) => `<button role="tab" id="rt-${id}" aria-controls="rp-${id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t}</button>`).join('')}</div>` +
    liste.map(([id, , h], i) => `<div role="tabpanel" class="blatt" id="rp-${id}" aria-labelledby="rt-${id}" ${i ? 'hidden' : ''}>${h}</div>`).join('');
}
function galerie(n) {
  return `<label class="galsuche"><span>In ${n.arten.length} Pflanzen suchen</span><input type="search" id="galerie-suche" autocomplete="off"></label><div class="galerie" id="galerie">${karten(n, '')}</div>`;
}
function karten(n, q) {
  q = norm(q);
  const l = n.arten.filter(a => passt.has(a) && (!q || a.such.includes(q)));
  const aus = n.arten.length - n.arten.filter(a => passt.has(a)).length;
  return (l.map(a => { const b = bildVon(a.id, ['bluete', 'ansicht', 'ganz']); return `<button class="karte" data-i="${a.i}"><img loading="lazy" crossorigin="anonymous" src="${esc(klein(b.url))}" data-ersatz="${esc(b.url)}" alt=""><span><b>${esc(a.d)}</b><i>${esc(a.n)}</i><small>${esc(b.urheber)}, ${esc(b.lizenz)}</small></span></button>`; }).join('') || '<p>Keine Pflanze gefunden.</p>') +
    (aus ? `<p class="hinweis">${aus} weitere Pflanzen sind durch den Filter ausgeblendet.</p>` : '');
}
function tafel(n) {
  const T = $('tafel'); T.hidden = false; document.body.classList.add('tafelauf');
  T.innerHTML = n.r === 'species' ? artTafel(n) : n.r === 'family' ? famTafel(n) : gruppenTafel(n);
  T.scrollTop = 0;
}
function famTafel(n) {
  const f = S.familien[n.n], ord = n.el, geschw = ord.k.filter(x => x !== n), fehlt = (ord.alle || []).filter(x => !ord.k.some(k => k.n === x));
  const fotos = [], benutzt = new Set(), bekannt = [...n.arten].sort((a, b) => a.p.stufe - b.p.stufe);
  for (const t of ['bluete', 'blatt', 'frucht', 'ganz', 'rinde']) {
    const a = bekannt.find(a => !benutzt.has(a) && (BILDER[a.id] || []).some(b => b.teil === t && !b.ungeprueft)) || bekannt.find(a => (BILDER[a.id] || []).some(b => b.teil === t));
    if (a && fotos.length < 4) { benutzt.add(a); fotos.push(foto(bildVon(a.id, t), `${TEIL[t]} von ${a.d}`, `${n.g === 'farn' && t === 'bluete' ? 'Ansicht' : TEIL[t]}: ${a.d}`)); }
  }
  const z = n.arten.filter(a => a.a.z).slice(0, 2), blueten = f.fo !== '-';
  const ueber = `<div class="fotos">${fotos.join('')}</div>
    <dl class="kennzahl"><div><dt>Gattungen weltweit</dt><dd>${esc(f.ga)}</dd></div><div><dt>Arten weltweit</dt><dd>${esc(f.ar)}</dd></div><div><dt>In dieser App</dt><dd>${n.arten.length}</dd></div></dl>
    <dl class="werte">${zeile('Geografische Verbreitung', esc(f.v))}${zeile('Typische Standorte', esc(f.s))}${zeile('Verwechslungsgefahr', esc(f.x))}</dl>
    <h3>Evolutionäre Verwandtschaft</h3><p>${esc(f.e)}</p>
    ${geschw.length ? `<p>In derselben Ordnung (${esc(ord.d)}): ${geschw.map(g => `<button class="link" data-i="${g.i}">${esc(g.d)}</button>`).join(', ')}.</p>` : ''}
    ${fehlt.length ? `<p class="hinweis">Weitere Familien dieser Ordnung ohne Pflanze in der App: ${esc(fehlt.join(', '))}.</p>` : ''}
    <h3>Taxonomische Einordnung</h3>${einordnung(n)}`;
  const merk = `<dl class="werte">${zeile('Morphologie', esc(f.m))}${zeile('Vegetative Merkmale: Blattform und Blattstellung', esc(f.b))}${zeile(blueten ? 'Generative Merkmale: Blütenaufbau' : 'Generative Merkmale', esc(f.g))}</dl>
    ${blueten ? `<h3>Blütenformel</h3><p class="formel">${Bluete.formelHtml(f.fo)}</p><div class="diagramme">${Bluete.zeichne(f.fo)}</div>${Bluete.legende(f.fo)}
    <p class="hinweis">Diagramm schematisch aus der Formel gezeichnet. Bei Spannen ist die höhere Zahl dargestellt, ∞ steht für viele. Klammern: verwachsen, eckige Klammern: Staubblätter mit der Krone verbunden. Strich unter der Zahl: Fruchtknoten oberständig, darüber: unterständig. Gestrichelt: Symmetrieebene.</p>` : '<p class="hinweis">Blütenformel und Blütendiagramm entfallen, weil diese Familie keine Blüten im Sinn der Bedecktsamer bildet.</p>'}
    <dl class="werte">${zeile('Fruchttypen', esc(f.f))}${zeile('Typische Inhaltsstoffe', esc(f.i))}</dl>
    ${z.length ? `<h3>Botanische Zeichnungen</h3><div class="fotos">${z.map(a => zeichnung(a.a, a.d)).join('')}</div>` : '<p class="hinweis">Für diese Familie ist keine frei lizenzierte botanische Zeichnung eingebunden.</p>'}`;
  const nutz = `<dl class="werte">${zeile('Ökologische Bedeutung', esc(f.o))}${zeile('Landwirtschaft und Wirtschaft', esc(f.l))}${zeile('Typische Nutzpflanzen', esc(f.n))}${zeile('Typische Wildpflanzen', esc(f.d))}${zeile('Typische Zierpflanzen', esc(f.z))}</dl>`;
  const quell = `<p>Die Kurztexte sind für diese Anwendung formuliert. Gattungs- und Artenzahlen ${f.wt ? `wurden mit dem Wikipedia-Artikel ${aus(wiki(f.wt), f.wt)} (Fassung vom ${datum(f.ws)}) abgeglichen; als Richtwert bezeichnete Zahlen sind gerundet` : 'folgen PPG I'}. Die übrigen Angaben sind botanisches Lehrbuchwissen und nicht einzeln belegt.</p>
    <p>Umfang der Familie und Stellung im Stammbaum: ${n.g === 'farn' ? 'PPG I (2016)' : n.g === 'nackt' ? 'Christenhusz et al. (2011)' : 'APG IV (2016)'}.</p>
    ${n.n === 'Adoxaceae' ? '<p><b>Synonym:</b> Viburnaceae. Unter diesem Namen führen viele Datenbanken die Familie heute.</p>' : ''}
    <h3>In Datenbanken nachschlagen</h3>${dbLinks(f, n.n)}<p class="hinweis">Aktualisierungsstand der Anwendung: ${datum(S.meta.stand)}</p>`;
  return kopf(n, `${esc(n.n)}${n.n === 'Adoxaceae' ? ' (Syn. Viburnaceae)' : ''}`) + reiter([['ueber', 'Überblick', ueber], ['merk', 'Merkmale', merk], ['nutz', 'Bedeutung', nutz], ['arten', `Arten (${zahl(n)})`, galerie(n)], ['quell', 'Quellen', quell]]);
}
function artTafel(n) {
  const p = n.p, a = n.a, bs = BILDER[n.id] || [], fam = vater(n, 'family');
  const syn = [];
  if (a.akz) syn.push(`Bei iNaturalist geführt als <i>${esc(a.akz)}</i>`);
  const gift = p.giftig === 'ja' ? 'Giftig' : p.giftig === 'schwach' ? 'Schwach giftig' : '';
  const profil = `<div class="fotos streifen">${bs.map(b => foto(b, `${TEIL[b.teil] || 'Foto'}: ${n.d}`, TEIL[b.teil], true)).join('')}</div>
    <p class="marken">${[...n.t].map(t => `<span>${FILTER[t]}</span>`).join('')}</p>
    ${p.warnung ? `<p class="warnung">${esc(p.warnung)}</p>` : ''}
    <dl class="werte">${zeile('Morphologische Merkmale', esc(p.merkmale))}${zeile('Blütezeit', esc(p.bluete))}${zeile('Verbreitung', a.v ? esc(a.v) + (a.vr ? ' <small>(eigene Kurzangabe)</small>' : ` <small>(${aus(wiki(a.wt), 'Wikipedia')})</small>`) : 'In den eingebundenen Quellen nicht angegeben.')}
    ${zeile('Lebensraum', esc(p.lebensraum))}${zeile('Standortansprüche', a.s ? esc(a.s) + ` <small>(${aus(wiki(a.wt), 'Wikipedia')})</small>` : '')}
    ${zeile('Nutzung', esc(p.verwendung) + (a.n ? `. ${esc(a.n)} <small>(${aus(wiki(a.wt), 'Wikipedia')})</small>` : ''))}
    ${zeile('Giftigkeit und Inhaltsstoffe', [gift, a.c ? `${esc(a.c)} <small>(${aus(wiki(a.wt), 'Wikipedia')})</small>` : ''].filter(Boolean).join('. '))}
    ${zeile('Besonderheiten und Unterschiede', esc(p.unterschied))}${zeile('Leicht zu verwechseln mit', esc(p.verwechslung))}</dl>`;
  const einord = einordnung(n) + `<dl class="werte">${zeile('Tribus', a.tr ? esc(a.tr) + ' <small>(iNaturalist)</small>' : '')}${zeile('Auch genannt', esc(p.auch))}${zeile('Wissenschaftliche Synonyme', syn.join('') || 'Keine Abweichung zwischen App und iNaturalist')}</dl>
    ${verwandte(n)}${a.z ? `<h3>Botanische Zeichnung</h3><div class="fotos">${zeichnung(a, n.d)}</div>` : ''}`;
  const quell = `<p>Merkmale, Blütezeit, Lebensraum und Verwechslungen stammen aus der Lern-App „Pflanzen lernen“. Als Wikipedia gekennzeichnete Abschnitte sind gekürzte Auszüge aus ${aus(wiki(a.wt), a.wt)} (Fassung vom ${datum(a.ws)}, Autorinnen und Autoren siehe dort, Lizenz ${aus('https://creativecommons.org/licenses/by-sa/4.0/deed.de', 'CC BY-SA 4.0')}).</p>
    <p>„Heimisch“ folgt der iNaturalist-Artenliste für Deutschland und schließt alteingebürgerte Arten ein. Einzelne Einträge sind redaktionell korrigiert.</p>
    <p>Bildrechte stehen unter jedem Foto. Bitte nichts anhand dieser Anwendung zum Essen sammeln.</p>
    <h3>In Datenbanken nachschlagen</h3>${dbLinks(a, a.akz && !a.powo ? a.akz : n.n)}<ul class="links">${a.i ? `<li>${aus('https://www.inaturalist.org/taxa/' + a.i, 'iNaturalist')}</li>` : ''}${a.fw ? `<li>${aus('https://www.floraweb.de/php/artenhome.php?suchnr=' + a.fw, 'FloraWeb')}</li>` : ''}</ul><p class="hinweis">Aktualisierungsstand der Anwendung: ${datum(S.meta.stand)}</p>`;
  return kopf(n, `<i>${esc(n.n)}</i>, <button class="link" data-i="${fam.i}">${esc(fam.d)}</button>`) + reiter([['profil', 'Profil', profil], ['ordn', 'Verwandtschaft', einord], ['quell', 'Quellen', quell]]);
}
function verwandte(n) {
  let v = n.el; while (v && v.arten.length < 2) v = v.el;
  const l = v.arten.filter(x => x !== n).slice(0, 8);
  return `<h3>Nächste Verwandte in der App</h3><p>Gemeinsame Gruppe: <button class="link" data-i="${v.i}">${esc(v.d || v.n)}</button> (${RANG[v.r]})</p><ul class="links">${l.map(x => `<li><button class="link" data-i="${x.i}">${esc(x.d)}</button> <i>${esc(x.n)}</i></li>`).join('')}</ul>`;
}
const HINWEIS = {
  Cupressales: 'Viele Datenbanken und die Lern-App führen diese Familien unter den Kiefernartigen (Pinales).',
  'COM-Klade': 'Die Stellung dieser Gruppe ist umstritten: Plastiden-Gene sprechen für die Fabiden, Kern-Gene eher für die Malviden. Hier wie in APG IV bei den Fabiden.',
  Boraginales: 'Hier mit einer weit gefassten Familie Boraginaceae wie in APG IV. Einige Arbeiten teilen sie in mehrere Familien.',
  Mesangiospermae: 'Die Reihenfolge der Verzweigungen zwischen Magnoliiden, Einkeimblättrigen und Eudikotyledonen ist nicht abschließend geklärt. Der Baum zeigt sie deshalb als gemeinsamen Verzweigungspunkt.',
  Magnoliopsida: 'Als Klasse nach Ruggiero et al. (2015). APG IV vergibt oberhalb der Ordnung keine Rangstufen.',
  Lamiidae: 'Die Verzweigungsfolge dieser Ordnungen ist unsicher und deshalb als gemeinsamer Punkt gezeigt.',
  Kerncampanuliden: 'Die Verzweigungsfolge dieser Ordnungen ist hier vereinfacht als gemeinsamer Punkt gezeigt.'
};
function gruppenTafel(n) {
  const ks = n.k, fehlt = (n.alle || []).filter(x => !ks.some(k => k.n === x));
  const art = c => c.r === 'clade' ? 'Klade' : RANG[c.r];
  const ueber = `${kreuzung(n) ? '<p>Unbenannter Verzweigungspunkt: Alle folgenden Gruppen gehen auf einen gemeinsamen Vorfahren zurück.</p>' : ''}
    ${HINWEIS[n.n] ? `<p>${HINWEIS[n.n]}</p>` : ''}
    <h3>${n.r === 'order' ? 'Familien' : n.r === 'genus' ? 'Arten' : 'Untergeordnete Gruppen'}</h3>
    <ul class="gruppen">${ks.map(c => `<li><button data-i="${c.i}" class="g-${c.g}"><b>${c.r === 'genus' ? lat(c) : esc(c.d || c.n)}</b> ${c.d || c.r === 'genus' ? (c.r === 'genus' ? esc(c.d) : c.d === c.n || kreuzung(c) ? '' : lat(c)) : ''}<small>${art(c)}, ${c.arten.length === 1 ? '1 Pflanze' : c.arten.length + ' Pflanzen'}</small></button></li>`).join('')}</ul>
    ${fehlt.length ? `<p class="hinweis">Nach ${n.g === 'farn' ? 'PPG I' : 'APG IV'} gehören auch diese Familien dazu, sie haben aber keine Pflanze in der App: ${esc(fehlt.join(', '))}.</p>` : ''}
    <h3>Einordnung</h3>${n.el ? einordnung(n) : '<p>Oberste Ebene. Gezeigt sind nur Gruppen mit Pflanzen aus der Lern-App; Moose, Bärlapppflanzen und Algen fehlen.</p>'}`;
  const quell = `<p>Verwandtschaft der Bedecktsamer: ${aus('https://doi.org/10.1111/boj.12385', 'APG IV (2016)')}. Farne: ${aus('https://doi.org/10.1111/jse.12229', 'PPG I (2016)')}. Nacktsamer: ${aus('https://doi.org/10.11646/phytotaxa.19.1.3', 'Christenhusz et al. (2011)')}. Höhere Rangstufen: ${aus('https://doi.org/10.1371/journal.pone.0119248', 'Ruggiero et al. (2015)')}.</p>
    <p>Unterfamilien und Tribus: iNaturalist, ergänzt nach den Wikipedia-Familienartikeln.</p><p>Die Astlängen haben keine Bedeutung, nur die Reihenfolge der Verzweigungen zählt.</p><p class="hinweis">Aktualisierungsstand der Anwendung: ${datum(S.meta.stand)}</p>`;
  return kopf(n, n.d && n.d !== n.n && n.r !== 'genus' && !kreuzung(n) ? lat(n) : esc(n.r === 'genus' ? n.d : `${n.arten.length} Pflanzen`)) + reiter([['ueber', 'Überblick', ueber], ['arten', `Pflanzen (${zahl(n)})`, galerie(n)], ['quell', 'Quellen', quell]]);
}

// ---------- Suche ----------
const norm = s => String(s || '').toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f×]/g, '').replace(/[-\s]+/g, ' ').trim();
for (const n of ALLE) { n.namen = [n.d, n.n, ...(n.p ? [n.p.auch, n.a.akz] : []), ...(n.n === 'Adoxaceae' ? ['Viburnaceae'] : [])].filter(Boolean); n.such = norm(n.namen.join(' | ')); }
let treffer = [], tIdx = -1;
function suchen() {
  const q = norm($('suche').value), dicht = q.replace(/ /g, '');
  const rang = { family: 0, species: 1, order: 2, genus: 3, subfamily: 4, class: 5, clade: 6 };
  treffer = q.length < 2 ? [] : ALLE.filter(n => !kreuzung(n) && (n.such.includes(q) || n.such.replace(/ /g, '').includes(dicht))).map(n => {
    const ns = n.namen.map(norm); return [ns.some(x => x === q) ? 0 : ns.some(x => x.startsWith(q)) ? 1 : ns.some(x => x.includes(' ' + q)) ? 2 : 3, rang[n.r] ?? 7, n];
  }).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].n.localeCompare(b[2].n)).slice(0, 12).map(x => x[2]);
  tIdx = treffer.length ? 0 : -1; trefferbild(q);
}
function trefferbild(q) {
  const u = $('treffer'); u.hidden = q.length < 2; $('suche').setAttribute('aria-expanded', !u.hidden);
  u.innerHTML = treffer.map((n, i) => { const s = n.p && [n.p.auch, n.a.akz].filter(x => x && norm(x).includes(q) && !norm(n.d + n.n).includes(q))[0]; return `<li role="option" id="t${i}" aria-selected="${i === tIdx}" data-i="${n.i}" class="g-${n.g}"><b>${n.r === 'genus' ? lat(n) : esc(n.d || n.n)}</b> ${n.r === 'genus' ? esc(n.d) : n.d ? lat(n) : ''}<small>${RANG[n.r]}${s ? `, auch: ${esc(s)}` : ''}</small></li>`; }).join('') || '<li class="nichts">Nichts gefunden. Der Stammbaum enthält nur die 360 Pflanzen der Lern-App.</li>';
  if (tIdx >= 0) $('suche').setAttribute('aria-activedescendant', 't' + tIdx); else $('suche').removeAttribute('aria-activedescendant');
}
function sucheZu() { $('treffer').hidden = true; $('suche').setAttribute('aria-expanded', false); }
$('suche').addEventListener('input', suchen);
$('suche').addEventListener('focus', () => { if ($('suche').value) suchen(); });
$('suche').addEventListener('keydown', e => {
  if (e.key === 'Escape') return sucheZu();
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (treffer.length) { tIdx = (tIdx + (e.key === 'ArrowDown' ? 1 : -1) + treffer.length) % treffer.length; trefferbild(norm($('suche').value)); $('t' + tIdx).scrollIntoView({ block: 'nearest' }); } }
  if (e.key === 'Enter' && treffer[tIdx]) { gefunden(treffer[tIdx]); }
});
function gefunden(n) { sucheZu(); $('suche').value = ''; $('suche').blur(); if (n === wahl) offen.delete(n); waehle(n); }
$('treffer').addEventListener('pointerdown', e => e.preventDefault());
$('treffer').addEventListener('click', e => { const l = e.target.closest('[data-i]'); if (l) gefunden(ALLE[l.dataset.i]); });
$('suche').addEventListener('blur', () => setTimeout(sucheZu, 100));

// ---------- Filter ----------
function filterbild() {
  const basis = WURZEL.arten.filter(a => [...filter].every(f => a.t.has(f)));
  $('filter').innerHTML = Object.entries(FILTER).map(([k, t]) => { const z = basis.filter(a => a.t.has(k)).length; return `<button data-f="${k}" aria-pressed="${filter.has(k)}" ${z || filter.has(k) ? '' : 'disabled'}>${t} <span>${z}</span></button>`; }).join('') + (filter.size ? '<button class="weg" data-w="filterweg">Filter löschen</button>' : '');
  $('filterknopf').textContent = filter.size ? `Filter (${filter.size})` : 'Filter';
}
function filterNeu() {
  filterbild(); filtern();
  if (filter.size && passt.has(WURZEL) && zahl(WURZEL) <= 45) ALLE.forEach(n => passt.has(n) && n.k.length && offen.add(n));
  else ALLE.forEach(n => ['order', 'family', 'subfamily', 'genus'].includes(n.r) && !pfadVon(wahl).includes(n) && offen.delete(n));
  if (wahl && !passt.has(wahl)) { zuTafel(); }
  else if (wahl) { const r = document.querySelector('.reiter [aria-selected=true]')?.id; tafel(wahl); if (r) $(r)?.click(); }
  zeichnen(); start();
}
$('filter').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f; filter.has(f) ? filter.delete(f) : filter.add(f); filterNeu(); $('filter').querySelector(`[data-f=${f}]`).focus(); });
$('filterknopf').addEventListener('click', () => { const a = document.body.classList.toggle('filterauf'); $('filterknopf').setAttribute('aria-expanded', a); });

// ---------- Knöpfe ----------
function zuTafel() { $('tafel').hidden = true; document.body.classList.remove('tafelauf'); const n = wahl; wahl = null; pfad(); history.replaceState(null, '', location.pathname + location.search); return n; }
const TUN = {
  plus: () => zoom(1.3, $('buehne').clientWidth / 2, $('buehne').clientHeight / 2), minus: () => zoom(1 / 1.3, $('buehne').clientWidth / 2, $('buehne').clientHeight / 2), ganz,
  auf() { const os = ALLE.filter(n => n.r === 'order'); const zu = os.some(n => offen.has(n) && passt.has(n)); ALLE.forEach(n => { if (n.r in { order: 1, ...SPALTE }) offen.delete(n); }); if (!zu) os.forEach(n => offen.add(n)); zeichnen(); start(); },
  filterweg() { filter.clear(); filterNeu(); }, zu() { const n = zuTafel(); zeichnen(n); el.get(n)?.focus({ preventScroll: true }); }
};
document.addEventListener('click', e => {
  const w = e.target.closest('[data-w]'); if (w) return TUN[w.dataset.w]();
  const g = e.target.closest('[data-gross]'); if (g) return lupe(g);
  const t = e.target.closest('[role=tab]'); if (t) return reiterWahl(t);
  const i = e.target.closest('#tafel [data-i], #pfad [data-i], #legende [data-i]'); if (i) { const n = ALLE[i.dataset.i]; if (n === wahl) offen.delete(n); waehle(n); if (e.target.closest('#tafel')) $('tafel').focus({ preventScroll: true }); }
});
function reiterWahl(t) { for (const x of t.parentNode.children) { const a = x === t; x.setAttribute('aria-selected', a); x.tabIndex = a ? 0 : -1; $(x.getAttribute('aria-controls')).hidden = !a; } t.scrollIntoView({ block: 'nearest', inline: 'nearest' }); $('tafel').scrollTop = 0; }
$('tafel').addEventListener('keydown', e => { if (e.target.role === 'tab' || e.target.getAttribute('role') === 'tab') { const d = { ArrowRight: 'nextElementSibling', ArrowLeft: 'previousElementSibling' }[e.key]; const z = d && e.target[d]; if (z) { z.focus(); reiterWahl(z); } } if (e.key === 'Escape') TUN.zu(); });
$('tafel').addEventListener('input', e => { if (e.target.id === 'galerie-suche') $('galerie').innerHTML = karten(wahl, e.target.value); });
document.addEventListener('error', e => { if (e.target.tagName === 'IMG') { const z = e.target.dataset.ersatz; if (z) { delete e.target.dataset.ersatz; if (z !== e.target.src) { e.target.src = z; return; } } e.target.closest('.foto,.karte,#lupe')?.classList.add('fehlt'); } }, true);
let lupeVon;
function lupe(g) { lupeVon = g; const l = $('lupe'); l.className = ''; l.hidden = false; l.innerHTML = `<button aria-label="Bild schließen">×</button><img crossorigin="anonymous" src="${esc(g.dataset.gross)}" alt="${esc(g.dataset.alt)}"><p>${esc(g.dataset.alt)}</p><div class="nachweis">${g.parentNode.querySelector('figcaption').innerHTML}</div>`; l.firstChild.focus(); }
const lupeZu = () => { $('lupe').hidden = true; lupeVon?.focus(); };
$('lupe').addEventListener('click', e => { if (!e.target.closest('a')) lupeZu(); });
$('lupe').addEventListener('keydown', e => { if (e.key === 'Escape') lupeZu(); if (e.key === 'Tab') { const f = [...$('lupe').querySelectorAll('button,a')], i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } });

// ---------- Bewegen: Maus, Finger, Tastatur ----------
const B = $('baum'), finger = new Map(); let gezogen = false, abstand = 0;
const ort = e => { const r = B.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
B.addEventListener('pointerdown', e => { if (!finger.size) gezogen = false; finger.set(e.pointerId, [...ort(e), ...ort(e)]); abstand = 0; });
addEventListener('pointermove', e => {
  const f = finger.get(e.pointerId); if (!f) return; const [x, y] = ort(e);
  if (!gezogen && Math.hypot(x - f[2], y - f[3]) > 6) { gezogen = true; f[0] = x; f[1] = y; try { B.setPointerCapture(e.pointerId); } catch {} return; }
  if (finger.size === 1 && gezogen) { sicht.x += x - f[0]; sicht.y += y - f[1]; schieben(); }
  f[0] = x; f[1] = y;
  if (finger.size === 2) { gezogen = true; const [a, b] = [...finger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (abstand) zoom(d / abstand, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); abstand = d; }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { finger.delete(e.pointerId); abstand = 0; });
B.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = ort(e); if (e.ctrlKey || e.metaKey || (e.deltaMode === 0 && Math.abs(e.deltaY) >= 80 && !e.deltaX) || e.deltaMode) zoom(Math.exp(-Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * (e.deltaMode ? 20 : 1), 120) * .0016), x, y); else { sicht.x -= e.deltaX; sicht.y -= e.deltaY; schieben(); } }, { passive: false });
B.addEventListener('click', e => { if (gezogen) return; const k = e.target.closest('.kn'); if (k) waehle(ALLE[k.dataset.i], { fokus: true }); });
B.addEventListener('keydown', e => {
  const k = e.target.closest('.kn'); if (!k) return; const n = ALLE[k.dataset.i], reihe = [...lage.keys()].sort((a, b) => lage.get(a).y - lage.get(b).y || lage.get(a).x - lage.get(b).x);
  let z; const auf = offen.has(n) && n.k.length;
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return waehle(n, { fokus: true }); }
  if (e.key === 'ArrowDown') z = reihe.filter(x => lage.get(x).x === lage.get(n).x || x.r === n.r).find(x => lage.get(x).y > lage.get(n).y);
  else if (e.key === 'ArrowUp') z = reihe.filter(x => lage.get(x).x === lage.get(n).x || x.r === n.r).reverse().find(x => lage.get(x).y < lage.get(n).y);
  else if (e.key === 'ArrowRight') { if (auf) z = kinder(n)[0]; else if (n.k.length) { offen.add(n); zeichnen(n); z = n; } }
  else if (e.key === 'ArrowLeft') { if (auf && n.r in { order: 1, ...SPALTE }) { offen.delete(n); zeichnen(n); z = n; } else z = n.el; }
  else return;
  e.preventDefault(); if (z) { for (const x of el.values()) x.tabIndex = -1; const y = el.get(z); y.tabIndex = 0; insBild(z); y.focus({ preventScroll: true }); }
});

// ---------- Los ----------
$('legende').innerHTML = Object.entries(GNAME).map(([g, t]) => { const n = ALLE.find(x => GRUPPE[x.n] === g); return `<button data-i="${n.i}" class="g-${g}">${t}</button>`; }).join('');
function ausHash() { const n = NACH.get(decodeURIComponent(location.hash.slice(1))); if (n && n !== wahl) { waehle(n, { hash: false }); return true; } }
addEventListener('hashchange', ausHash);
let bw = 0; new ResizeObserver(() => { const w = $('buehne').clientWidth; if (bw && Math.abs(w - bw) > 1) { zeichnen(); if (wahl) insBild(wahl); } bw = w; }).observe($('buehne'));
if (window.parent !== window) document.body.classList.add('imfenster');
filterbild(); filtern(); pfad(); zeichnen(); start(); ausHash();
}
