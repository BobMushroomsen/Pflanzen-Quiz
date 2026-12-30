# Daten des Stammbaums erzeugen

`bauen.py` schreibt `stammbaum/daten.js`. Von Hand gepflegt werden:

- `rueckgrat.txt`: Verzweigungen bis zur Ordnung und alle Familien je Ordnung (APG IV, PPG I, Christenhusz et al. 2011)
- `fam1.txt`, `fam2.txt`: Familienprofile. Kopfzeile: `# Name|Gattungen|Arten|Blütenformel`. Kürzel: v Verbreitung, s Standorte, m Morphologie, b Blätter, g Blüte, f Früchte, i Inhaltsstoffe, o Ökologie, l Landwirtschaft, n Nutzpflanzen, z Zierpflanzen, d Wildpflanzen, x Verwechslung, e Verwandtschaft
- `tags.py`: Regeln für die Filtergruppen

Vorher im selben Ordner `data/` füllen: `app.json` (Inhalt von `daten/pflanzen.js` als JSON), danach `harvest.py` und `art.py` (iNaturalist), `wt.py` (Wikipedia), `ids.py` (Wikidata), `thome.py` (Wikimedia Commons).
