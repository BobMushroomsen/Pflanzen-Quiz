# Pflanzen lernen

Lernkarten mit Fotos von 360 Pflanzen in zehn Kategorien und drei Schwierigkeitsgraden. Bilder durchklicken, Karte umdrehen, dann nach rechts (gewusst) oder links (nicht gewusst) wischen. Eine Runde hat 10, 30 oder 50 Pflanzen.

## Starten

`index.html` im Browser öffnen. Es gibt nichts zu installieren. Für die Bilder ist eine Internetverbindung nötig. Der Lernstand bleibt im jeweiligen Browser gespeichert. Unter einer https-Adresse speichert die App angesehene Bilder auf dem Gerät und läuft dann auch offline (`sw.js`).

Als eine einzige Datei zum Weitergeben: `node werkzeuge/einzeldatei.js pflanzen-lernen.html`

## Aufbau

- `daten/pflanzen.js`: Steckbriefe mit Link zu Wikipedia
- `daten/bilder.js`: Bildadressen, Urheber, Lizenz und Bildquelle, keine Bilddateien
- `logik.js`: Reihenfolge und Bewertung der Karten
- `app.js`, `style.css`: Oberfläche

Pflanze ergänzen: Eintrag in `daten/pflanzen.js` anlegen und unter derselben `id` mindestens zwei Bilder in `daten/bilder.js` eintragen. Danach prüfen mit `node --test tests/logik.test.js`.

## Bilder

Alle Fotos werden direkt von Wikimedia Commons und iNaturalist geladen und stehen unter CC0, CC BY oder CC BY-SA. Urheber und Lizenz stehen unter jedem Bild. Bilder mit `ungeprueft: true` hat noch niemand angesehen. Die App kennzeichnet sie, bis das Feld entfernt wird.

## Stammbaum

`stammbaum/index.html` zeigt die Verwandtschaft der 360 Pflanzen als zoombaren Stammbaum. Er liest `daten/pflanzen.js` und `daten/bilder.js` mit und öffnet sich in der Lern-App über den Reiter „Stammbaum“ auf der Startseite und über „Im Stammbaum zeigen“ in jedem Steckbrief. Quellen: APG IV, PPG I, iNaturalist, Wikidata, Wikimedia Commons und Auszüge aus der deutschen Wikipedia (CC BY-SA 4.0, je Pflanze verlinkt). Datenaufbau: `werkzeuge/stammbaum/README.md`. Einzeldatei: `node werkzeuge/stammbaum/einzeldatei.js ziel.html`
