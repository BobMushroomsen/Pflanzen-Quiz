(function () {
  const { MAX_STUFE, neueRunde, bewerten } = window.LOGIK;
  const PFLANZEN = window.PFLANZEN;
  const BILDER = window.BILDER;
  const NACH_ID = new Map(PFLANZEN.map((p) => [p.id, p]));
  const KATEGORIEN = [
    ['baum', 'Bäume'],
    ['strauch', 'Sträucher'],
    ['einjaehrig', 'Einjährige Blumen und Kräuter'],
    ['mehrjaehrig', 'Mehrjährige Blumen und Kräuter'],
  ];
  const TEILE = { ganz: 'Ganze Pflanze', blatt: 'Blatt', bluete: 'Blüte', frucht: 'Frucht', rinde: 'Rinde', winter: 'Winter' };
  const RUNDE = 10;
  const inhalt = document.getElementById('inhalt');

  function laden(name, ersatz) {
    try { return JSON.parse(localStorage.getItem(name)) ?? ersatz; } catch { return ersatz; }
  }
  function sichern(name, wert) {
    try { localStorage.setItem(name, JSON.stringify(wert)); } catch { /* privater Modus */ }
  }

  let stand = laden('pflanzen.stand', {});
  let auswahl = laden('pflanzen.auswahl', KATEGORIEN.map(([k]) => k));
  let runde = null;
  let tasten = null;

  function el(tag, attrs = {}, ...kinder) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v === true) n.setAttribute(k, '');
      else if (v !== false && v != null) n.setAttribute(k, v);
    }
    n.append(...kinder.filter((x) => x != null));
    return n;
  }
  function zeigen(...kinder) {
    tasten = null;
    inhalt.replaceChildren(...kinder);
    window.scrollTo(0, 0);
    inhalt.focus({ preventScroll: true });
  }
  const extern = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
  const gewaehlt = () => PFLANZEN.filter((p) => auswahl.includes(p.kategorie));

  // ---------- Start ----------
  function start() {
    const knopf = el('button', { class: 'haupt', type: 'button', onclick: () => neu(gewaehlt()) });
    const auffrischen = () => {
      const n = gewaehlt().length;
      knopf.disabled = n === 0;
      knopf.textContent = n === 0 ? 'Wähle eine Kategorie' : `${Math.min(RUNDE, n)} Karten lernen`;
    };
    const felder = KATEGORIEN.map(([k, name]) => {
      const alle = PFLANZEN.filter((p) => p.kategorie === k);
      const sicher = alle.filter((p) => stand[p.id] === MAX_STUFE).length;
      const box = el('input', {
        type: 'checkbox', checked: auswahl.includes(k),
        onchange: (e) => {
          auswahl = e.target.checked ? [...auswahl, k] : auswahl.filter((x) => x !== k);
          sichern('pflanzen.auswahl', auswahl);
          auffrischen();
        },
      });
      return el('label', { class: 'kategorie' }, box, el('span', { class: 'name' }, name),
        el('span', { class: 'zahl' }, `${sicher} von ${alle.length} sicher`));
    });
    auffrischen();
    zeigen(el('section', { class: 'start' },
      el('h1', {}, 'Was möchtest du lernen?'),
      el('fieldset', {}, el('legend', {}, 'Kategorien'), ...felder),
      knopf,
      el('p', { class: 'hinweis' }, `Eine Pflanze gilt als sicher, wenn du sie in ${MAX_STUFE} Runden hintereinander gewusst hast.`)));
  }

  // ---------- Bilder ----------
  function bildnachweis(b, mitQuelle) {
    return el('p', { class: 'nachweis' }, `Foto: ${b.urheber}, `,
      b.lizenzUrl ? extern(b.lizenzUrl, b.lizenz) : b.lizenz,
      mitQuelle ? ', ' : null, mitQuelle ? extern(b.seite, 'Bildquelle') : null);
  }

  // verdeckt: Name und Quelllink bleiben weg, weil beides die Lösung verrät.
  function bilderschau(p, verdeckt) {
    let bilder = (BILDER[p.id] ?? []).slice();
    let i = 0;
    const rahmen = el('div', { class: 'schau' });
    const zeichnen = () => {
      if (!bilder.length) {
        rahmen.replaceChildren(el('p', { class: 'leer' }, 'Für diese Pflanze lässt sich gerade kein Bild laden. Prüfe deine Internetverbindung.'));
        return;
      }
      i = (i + bilder.length) % bilder.length;
      const b = bilder[i];
      const teil = TEILE[b.teil];
      const img = el('img', {
        src: b.url, draggable: 'false',
        alt: verdeckt ? `Bild ${i + 1}: ${teil}` : `${p.de}: ${teil}`,
        // Einmal neu versuchen, dann das Bild überspringen.
        onerror: () => {
          if (!img.dataset.versuch) {
            img.dataset.versuch = '1';
            setTimeout(() => { img.src = b.url; }, 1500);
            return;
          }
          bilder = bilder.filter((x) => x !== b);
          if (img.isConnected) zeichnen();
        },
      });
      const pfeil = (richtung, zeichen, text) => el('button', {
        class: `pfeil ${richtung < 0 ? 'zurueck' : 'vor'}`, type: 'button', 'aria-label': text,
        onclick: (e) => { e.stopPropagation(); weiter(richtung); },
      }, zeichen);
      rahmen.replaceChildren(
        el('div', { class: 'bild' }, img,
          bilder.length > 1 ? pfeil(-1, '‹', 'Voriges Bild') : null,
          bilder.length > 1 ? pfeil(1, '›', 'Nächstes Bild') : null),
        el('div', { class: 'unterschrift' },
          el('span', { class: 'teil', 'aria-live': 'polite' }, `${teil} (${i + 1} von ${bilder.length})`),
          bildnachweis(b, !verdeckt)));
      if (bilder.length > 1) new Image().src = bilder[(i + 1) % bilder.length].url;
    };
    const weiter = (d) => { i += d; zeichnen(); };
    zeichnen();
    return { knoten: rahmen, weiter };
  }

  // ---------- Steckbrief ----------
  function steckbrief(p) {
    const zeile = (name, ...wert) => el('div', {}, el('dt', {}, name), el('dd', {}, ...wert));
    const lat = (t) => el('i', { lang: 'la' }, t);
    return el('div', { class: 'steckbrief' },
      el('h2', {}, p.de),
      el('p', { class: 'latein', lang: 'la' }, p.lat),
      el('dl', {},
        zeile('Familie', `${p.familieDe} (`, lat(p.familieLat), ')'),
        zeile('Ordnung', `${p.ordnungDe} (`, lat(p.ordnungLat), ')'),
        zeile('Blütezeit', p.bluete),
        zeile('Merkmale', p.merkmale),
        zeile('Verwendung', p.verwendung)),
      p.warnung ? el('p', { class: 'warnung' }, el('strong', {}, 'Achtung: '), p.warnung) : null,
      el('p', { class: 'quelle' }, extern(p.quelle, 'Mehr auf Wikipedia')));
  }

  // ---------- Lernrunde ----------
  function neu(pflanzen) {
    const ids = neueRunde(pflanzen, stand, RUNDE);
    runde = { offen: ids, gesamt: ids.length, verfehlt: [] };
    karte();
  }

  function karte() {
    if (!runde.offen.length) return ergebnis();
    const p = NACH_ID.get(runde.offen[0]);
    const schau = bilderschau(p, true);
    const flaeche = el('article', { class: 'karte' }, schau.knoten);
    const leiste = el('div', { class: 'leiste' });
    const erledigt = runde.gesamt - runde.offen.length;
    let offen = false;
    let fertig = false;

    const umdrehen = () => {
      if (offen) return;
      offen = true;
      flaeche.replaceChildren(steckbrief(p), el('details', {}, el('summary', {}, 'Bilder noch einmal ansehen'), bilderschau(p, false).knoten));
      flaeche.classList.add('rueckseite');
      leiste.replaceChildren(
        el('button', { class: 'nein', type: 'button', onclick: () => werten(false) }, 'Nicht gewusst'),
        el('button', { class: 'ja', type: 'button', onclick: () => werten(true) }, 'Gewusst'));
      window.scrollTo(0, 0);
    };
    const werten = (gewusst) => {
      if (fertig) return;
      fertig = true;
      ({ stand, runde } = bewerten(runde, stand, gewusst));
      sichern('pflanzen.stand', stand);
      flaeche.classList.add(gewusst ? 'weg-rechts' : 'weg-links');
      setTimeout(karte, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180);
    };

    leiste.append(el('button', { class: 'haupt', type: 'button', onclick: umdrehen }, 'Karte umdrehen'));
    wischen(flaeche, {
      zieht: (dx) => {
        if (!offen) return;
        flaeche.style.transform = dx ? `translateX(${dx}px) rotate(${dx / 40}deg)` : '';
        flaeche.dataset.urteil = Math.abs(dx) < 40 ? '' : dx > 0 ? 'ja' : 'nein';
      },
      fertig: (richtung) => (offen ? werten(richtung > 0) : schau.weiter(-richtung)),
    });

    zeigen(el('section', { class: 'lernen' },
      el('div', { class: 'fortschritt' },
        el('progress', { max: runde.gesamt, value: erledigt, 'aria-label': 'Fortschritt' }),
        el('span', {}, `${erledigt} von ${runde.gesamt}`)),
      flaeche, leiste));
    tasten = (e) => {
      if (e.key === 'ArrowLeft') offen ? werten(false) : schau.weiter(-1);
      else if (e.key === 'ArrowRight') offen ? werten(true) : schau.weiter(1);
      else if (e.key === ' ' && !e.target.closest('button, a, summary, input')) umdrehen();
      else return;
      e.preventDefault();
    };
  }

  function wischen(n, { zieht, fertig }) {
    let x0 = null;
    let y0 = 0;
    let dx = 0;
    n.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button, a, summary, details')) return;
      x0 = e.clientX; y0 = e.clientY; dx = 0;
    });
    n.addEventListener('pointermove', (e) => {
      if (x0 === null) return;
      dx = e.clientX - x0;
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(e.clientY - y0)) return;
      if (!n.hasPointerCapture(e.pointerId)) n.setPointerCapture(e.pointerId);
      zieht(dx);
    });
    const ende = (e) => {
      if (x0 === null) return;
      x0 = null;
      const weit = e.type === 'pointerup' && Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(e.clientY - y0);
      zieht(0);
      if (weit) fertig(Math.sign(dx));
    };
    n.addEventListener('pointerup', ende);
    n.addEventListener('pointercancel', ende);
  }

  function ergebnis() {
    const verfehlt = runde.verfehlt.map((id) => NACH_ID.get(id));
    const richtig = runde.gesamt - verfehlt.length;
    zeigen(el('section', { class: 'ergebnis' },
      el('h1', {}, `${richtig} von ${runde.gesamt} auf Anhieb gewusst`),
      verfehlt.length ? el('h2', {}, 'Diese Pflanzen noch üben') : null,
      verfehlt.length ? liste(verfehlt) : null,
      el('div', { class: 'leiste' },
        verfehlt.length ? el('button', { class: 'leise', type: 'button', onclick: () => neu(verfehlt) }, 'Nur diese wiederholen') : null,
        el('button', { class: 'haupt', type: 'button', onclick: () => neu(gewaehlt()) }, 'Nächste Runde'))));
  }

  // ---------- Übersicht ----------
  function liste(pflanzen) {
    return el('ul', { class: 'liste' }, ...pflanzen.map((p) => el('li', {},
      el('button', { type: 'button', onclick: () => einzeln(p) }, el('span', {}, p.de), el('i', { lang: 'la' }, p.lat)))));
  }
  function uebersicht() {
    zeigen(el('section', { class: 'uebersicht' }, el('h1', {}, 'Alle Pflanzen'),
      ...KATEGORIEN.flatMap(([k, name]) => [
        el('h2', {}, name),
        liste(PFLANZEN.filter((p) => p.kategorie === k).sort((a, b) => a.de.localeCompare(b.de, 'de'))),
      ])));
  }
  function einzeln(p) {
    zeigen(el('section', { class: 'lernen' },
      el('article', { class: 'karte' }, bilderschau(p, false).knoten, steckbrief(p)),
      el('div', { class: 'leiste' }, el('button', { class: 'leise', type: 'button', onclick: uebersicht }, 'Zurück zur Übersicht'))));
  }

  document.addEventListener('keydown', (e) => { if (tasten && !e.altKey && !e.ctrlKey && !e.metaKey) tasten(e); });
  document.getElementById('zurStart').addEventListener('click', start);
  document.getElementById('zurListe').addEventListener('click', uebersicht);
  start();
})();
