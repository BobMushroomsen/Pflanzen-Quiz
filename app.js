(function () {
  const { MAX_STUFE, neueRunde, bewerten } = window.LOGIK;
  const PFLANZEN = window.PFLANZEN;
  const BILDER = window.BILDER;
  const NACH_ID = new Map(PFLANZEN.map((p) => [p.id, p]));
  const KATEGORIEN = [
    ['laubbaum', 'Laubbäume'],
    ['nadelbaum', 'Nadelbäume'],
    ['strauch', 'Sträucher'],
    ['kletter', 'Kletterpflanzen'],
    ['einjaehrig', 'Einjährige Blumen und Kräuter'],
    ['zweijaehrig', 'Zweijährige Blumen und Kräuter'],
    ['mehrjaehrig', 'Mehrjährige Blumen und Kräuter'],
    ['gras', 'Gräser und Getreide'],
    ['farn', 'Farne und Schachtelhalme'],
    ['garten', 'Blumen (Garten und Balkon)'],
  ];
  const GRADE = [[1, 'leicht'], [2, 'mittel'], [3, 'schwer']];
  const TEILE = { ganz: 'Ganze Pflanze', blatt: 'Blatt', bluete: 'Blüte', frucht: 'Frucht', rinde: 'Rinde', winter: 'Winter', ansicht: 'Ansicht' };
  const RUNDEN = [10, 30, 50];
  const inhalt = document.getElementById('inhalt');

  function laden(name, ersatz) {
    try { return JSON.parse(localStorage.getItem(name)) ?? ersatz; } catch { return ersatz; }
  }
  function sichern(name, wert) {
    try { localStorage.setItem(name, JSON.stringify(wert)); } catch { /* privater Modus */ }
  }

  let stand = laden('pflanzen.stand', {});
  let auswahl = laden('pflanzen.kategorien', KATEGORIEN.map(([k]) => k));
  let grade = laden('pflanzen.grade', [1]);
  let nurGeprueft = laden('pflanzen.nurGeprueft', false);
  let laenge = laden('pflanzen.laenge', RUNDEN[0]);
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
    reiterZeigen(false);
    inhalt.replaceChildren(...kinder);
    window.scrollTo(0, 0);
    inhalt.focus({ preventScroll: true });
  }
  const extern = (href, text) => el('a', { href, target: '_blank', rel: 'noopener' }, text);
  const gewaehlt = () => PFLANZEN.filter((p) => auswahl.includes(p.kategorie) && grade.includes(p.stufe));

  // ---------- Start ----------
  function start() {
    const knopf = el('button', { class: 'haupt', type: 'button', onclick: () => neu(gewaehlt()) });
    const anzahl = el('p', { class: 'hinweis', 'aria-live': 'polite' });
    const alle = el('button', {
      class: 'textknopf', type: 'button',
      onclick: () => {
        auswahl = auswahl.length === KATEGORIEN.length ? [] : KATEGORIEN.map(([k]) => k);
        auffrischen();
      },
    });
    const schalter = (wert, liste, setzen) => el('input', {
      type: 'checkbox',
      onchange: (e) => {
        setzen(e.target.checked ? [...liste(), wert] : liste().filter((x) => x !== wert));
        auffrischen();
      },
    });
    const gradFelder = GRADE.map(([g, name]) => {
      const box = schalter(g, () => grade, (x) => { grade = x; });
      return { g, box, feld: el('label', { class: 'grad' }, box, el('strong', {}, String(g)), el('span', {}, name)) };
    });
    const katFelder = KATEGORIEN.map(([k, name]) => {
      const box = schalter(k, () => auswahl, (x) => { auswahl = x; });
      const zahl = el('span', { class: 'zahl' });
      return { k, box, zahl, feld: el('label', { class: 'kategorie' }, box, el('span', { class: 'name' }, name), zahl) };
    });
    const laengeFelder = RUNDEN.map((n) => el('label', { class: 'grad' },
      el('input', {
        type: 'radio', name: 'laenge', checked: laenge === n,
        onchange: () => {
          laenge = n;
          sichern('pflanzen.laenge', laenge);
          auffrischen();
        },
      }), el('strong', {}, String(n))));
    const pruefBox = el('input', {
      type: 'checkbox', checked: nurGeprueft,
      onchange: (e) => {
        nurGeprueft = e.target.checked;
        sichern('pflanzen.nurGeprueft', nurGeprueft);
      },
    });
    const ungeprueft = Object.values(BILDER).flat().filter((b) => b.ungeprueft).length;
    // Zahlen je Kategorie beziehen sich immer auf die gewählten Schwierigkeitsgrade.
    const auffrischen = () => {
      sichern('pflanzen.kategorien', auswahl);
      sichern('pflanzen.grade', grade);
      for (const f of gradFelder) f.box.checked = grade.includes(f.g);
      for (const f of katFelder) {
        const p = PFLANZEN.filter((x) => x.kategorie === f.k && grade.includes(x.stufe));
        const sicher = p.filter((x) => stand[x.id] === MAX_STUFE).length;
        f.box.checked = auswahl.includes(f.k);
        f.zahl.textContent = p.length ? `${sicher} von ${p.length} sicher` : 'keine Pflanzen';
      }
      alle.textContent = auswahl.length === KATEGORIEN.length ? 'Alle abwählen' : 'Alle auswählen';
      const n = gewaehlt().length;
      knopf.disabled = n === 0;
      knopf.textContent = n ? (n === 1 ? '1 Karte lernen' : `${Math.min(laenge, n)} Karten lernen`)
        : !grade.length ? 'Wähle einen Schwierigkeitsgrad'
          : !auswahl.length ? 'Wähle eine Kategorie' : 'Keine Pflanzen in dieser Auswahl';
      anzahl.textContent = `${n} ${n === 1 ? 'Pflanze' : 'Pflanzen'} in deiner Auswahl. Sicher heißt: in ${MAX_STUFE} Runden hintereinander gewusst.`;
    };
    auffrischen();
    zeigen(el('section', { class: 'start' },
      el('h1', {}, 'Was möchtest du lernen?'),
      el('fieldset', {}, el('legend', {}, 'Schwierigkeitsgrad'), el('div', { class: 'grade' }, ...gradFelder.map((f) => f.feld))),
      el('fieldset', {}, el('legend', {}, 'Pflanzen pro Runde'), el('div', { class: 'grade' }, ...laengeFelder)),
      el('fieldset', {}, el('legend', {}, 'Kategorien'), alle, ...katFelder.map((f) => f.feld)),
      ungeprueft ? el('fieldset', {}, el('legend', {}, 'Bilder'),
        el('label', { class: 'kategorie' }, pruefBox, el('span', { class: 'name' }, 'Ungeprüfte Bilder ausblenden'),
          el('span', { class: 'zahl' }, `${ungeprueft} Bilder sind noch nicht geprüft`))) : null,
      el('div', { class: 'startleiste' }, knopf, anzahl)));
    reiterZeigen(true);
  }

  // ---------- Bilder ----------
  function bildnachweis(b, mitQuelle) {
    return el('p', { class: 'nachweis' }, `Foto: ${b.urheber}, `,
      b.lizenzUrl ? extern(b.lizenzUrl, b.lizenz) : b.lizenz,
      mitQuelle ? ', ' : null, mitQuelle ? extern(b.seite, 'Bildquelle') : null);
  }

  // Hat eine Pflanze kein geprüftes Bild, bleiben die ungeprüften sichtbar.
  function bilderVon(p) {
    const alle = BILDER[p.id] ?? [];
    const geprueft = alle.filter((b) => !b.ungeprueft);
    return nurGeprueft && geprueft.length ? geprueft : alle.slice();
  }

  // verdeckt: Name und Quelllink bleiben weg, weil beides die Lösung verrät.
  function bilderschau(p, verdeckt) {
    let bilder = bilderVon(p);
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
        // Mit CORS geladen, sonst rechnet Chrome jedem gespeicherten Bild mehrere MB an.
        crossorigin: 'anonymous', src: b.url, draggable: 'false',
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
          b.ungeprueft ? el('span', { class: 'ungeprueft' }, 'ungeprüft') : null,
          bildnachweis(b, !verdeckt)));
      if (bilder.length > 1) {
        const naechstes = new Image();
        naechstes.crossOrigin = 'anonymous';
        naechstes.src = bilder[(i + 1) % bilder.length].url;
      }
    };
    const weiter = (d) => { i += d; zeichnen(); };
    zeichnen();
    return { knoten: rahmen, weiter };
  }

  // ---------- Steckbrief ----------
  function steckbrief(p) {
    const zeile = (name, ...wert) => el('div', {}, el('dt', {}, name), el('dd', {}, ...wert));
    const lat = (t) => el('i', { lang: 'la' }, t);
    const warnung = p.warnung ?? { ja: 'Giftig.', schwach: 'Schwach giftig.' }[p.giftig];
    // Der Name steht direkt in der Karte, damit er beim Scrollen bis zu ihrem Ende oben bleibt.
    return [el('div', { class: 'namenskopf' },
      el('h2', {}, p.de),
      el('p', { class: 'latein', lang: 'la' }, p.lat)),
    el('div', { class: 'steckbrief' },
      p.auch ? el('p', { class: 'auch' }, `Auch: ${p.auch}`) : null,
      el('dl', {},
        zeile('Familie', `${p.familieDe} (`, lat(p.familieLat), ')'),
        zeile('Ordnung', `${p.ordnungDe} (`, lat(p.ordnungLat), ')'),
        zeile('Merkmale', p.merkmale),
        zeile('Unterschied', p.unterschied),
        zeile('Lebensraum', p.lebensraum),
        zeile('Blütezeit', p.bluete),
        zeile('Verwendung', p.verwendung),
        p.essbar ? zeile('Essbar', p.essbar) : null,
        zeile('Schwierigkeit', `${p.stufe} (${GRADE[p.stufe - 1][1]})`)),
      warnung ? el('p', { class: 'warnung' }, el('strong', {}, 'Achtung: '), warnung) : null,
      p.essbar ? el('p', { class: 'hinweis' }, 'Angaben zu Essbarkeit und Unterschieden sind nicht vollständig geprüft. Nicht zum Sammeln verwenden.') : null,
      el('p', { class: 'quelle' },
        el('button', { class: 'textknopf', type: 'button', onclick: () => baumOeffnen(p.id) }, 'Im Stammbaum zeigen'),
        extern(p.quelle, 'Mehr auf Wikipedia')))];
  }

  // ---------- Stammbaum ----------
  // Liegt als Fenster über der App, damit eine laufende Runde erhalten bleibt.
  const BAUM = 'stammbaum/index.html';
  const fenster = document.getElementById('baumfenster');
  const reiter = document.getElementById('reiter');
  const reiterLernen = document.getElementById('reiterLernen');
  const reiterBaum = document.getElementById('reiterBaum');
  let aufStart = false;
  let vorher = null;

  function reiterZeigen(start) {
    aufStart = start;
    const baum = !fenster.hidden;
    reiter.hidden = !start && !baum;
    document.body.classList.toggle('mitreiter', !reiter.hidden);
    document.body.classList.toggle('mitbaum', baum);
    reiterLernen.textContent = start ? 'Lernen' : 'Zurück zum Steckbrief';
    reiterBaum.hidden = !start;
    reiterLernen.setAttribute('aria-current', String(!baum));
    reiterBaum.setAttribute('aria-current', String(baum));
    for (const n of [inhalt, document.querySelector('header')]) n.inert = baum;
  }
  function baumOeffnen(id) {
    if (!fenster.hidden) return;
    vorher = document.activeElement;
    const rahmen = el('iframe', { src: BAUM + (id ? `#${id}` : ''), title: 'Stammbaum der Pflanzen' });
    fenster.replaceChildren(rahmen);
    fenster.hidden = false;
    reiterZeigen(aufStart);
    rahmen.focus();
    // Eigener Eintrag im Verlauf: Die Zurück-Taste des Handys schließt den Stammbaum.
    history.pushState({ baum: true }, '');
  }
  function baumSchliessen() {
    if (fenster.hidden) return;
    fenster.hidden = true;
    fenster.replaceChildren();
    reiterZeigen(aufStart);
    vorher?.focus({ preventScroll: true });
  }
  reiterLernen.addEventListener('click', () => { if (!fenster.hidden) history.back(); });
  reiterBaum.addEventListener('click', () => baumOeffnen());
  window.addEventListener('popstate', baumSchliessen);

  // ---------- Lernrunde ----------
  function neu(pflanzen) {
    const ids = neueRunde(pflanzen, stand, laenge);
    runde = { alle: ids, offen: ids, gesamt: ids.length, verfehlt: [] };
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
      flaeche.replaceChildren(...steckbrief(p), el('details', { class: 'nochmal' }, el('summary', {}, 'Bilder noch einmal ansehen'), bilderschau(p, false).knoten));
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
    const gewusst = runde.alle.filter((id) => !runde.verfehlt.includes(id)).map((id) => NACH_ID.get(id));
    zeigen(el('section', { class: 'ergebnis' },
      el('h1', {}, `${gewusst.length} von ${runde.gesamt} auf Anhieb gewusst`),
      verfehlt.length ? el('h2', {}, `Noch üben (${verfehlt.length})`) : null,
      verfehlt.length ? liste(verfehlt) : null,
      gewusst.length ? el('h2', {}, `Gewusst (${gewusst.length})`) : null,
      gewusst.length ? liste(gewusst) : null,
      el('div', { class: 'leiste' },
        verfehlt.length ? el('button', { class: 'leise', type: 'button', onclick: () => neu(verfehlt) }, 'Nicht gewusste wiederholen') : null,
        el('button', { class: 'haupt', type: 'button', onclick: () => neu(gewaehlt()) }, 'Nächste Runde'))));
  }

  // ---------- Übersicht ----------
  function liste(pflanzen) {
    return el('ul', { class: 'liste' }, ...pflanzen.map((p) => el('li', {},
      el('button', { type: 'button', onclick: () => einzeln(p) }, el('span', {}, p.de), el('i', { lang: 'la' }, p.lat)))));
  }
  function uebersicht() {
    zeigen(el('section', { class: 'uebersicht' }, el('h1', {}, 'Alle Pflanzen'),
      ...KATEGORIEN.map(([k, name]) => {
        const p = PFLANZEN.filter((x) => x.kategorie === k).sort((x, y) => x.de.localeCompare(y.de, 'de'));
        return el('details', { class: 'gruppe' }, el('summary', {}, `${name} (${p.length})`), liste(p));
      })));
  }
  function einzeln(p) {
    zeigen(el('section', { class: 'lernen' },
      el('article', { class: 'karte' }, bilderschau(p, false).knoten, ...steckbrief(p)),
      el('div', { class: 'leiste' }, el('button', { class: 'leise', type: 'button', onclick: uebersicht }, 'Zurück zur Übersicht'))));
  }

  document.addEventListener('keydown', (e) => { if (tasten && fenster.hidden && !e.altKey && !e.ctrlKey && !e.metaKey) tasten(e); });
  // Nur unter einer https-Adresse möglich, nicht als lokale Datei.
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* App läuft auch ohne Speicher */ });
    navigator.storage?.persist?.();
  }

  document.getElementById('zurStart').addEventListener('click', start);
  document.getElementById('zurListe').addEventListener('click', uebersicht);
  start();
})();
