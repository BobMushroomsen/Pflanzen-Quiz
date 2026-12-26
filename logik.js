// Reine Lernlogik ohne Oberfläche, damit sie sich einzeln testen lässt.
(function (ziel) {
  const MAX_STUFE = 3;

  function mischen(liste, zufall = Math.random) {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(zufall() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Unsichere Pflanzen zuerst, innerhalb einer Stufe gemischt.
  function neueRunde(pflanzen, stand, anzahl, zufall) {
    const stufe = (p) => stand[p.id] ?? 0;
    return mischen(pflanzen, zufall)
      .sort((a, b) => stufe(a) - stufe(b))
      .slice(0, anzahl)
      .map((p) => p.id);
  }

  // Gewusst: eine Stufe höher. Nicht gewusst: zurück auf 0, Karte kommt ans Ende.
  // In der Wiederholung steigt die Stufe nicht mehr.
  function bewerten(runde, stand, gewusst) {
    const [id, ...rest] = runde.offen;
    const wiederholt = runde.verfehlt.includes(id);
    const neuerStand = { ...stand };
    if (!gewusst) neuerStand[id] = 0;
    else if (!wiederholt) neuerStand[id] = Math.min(MAX_STUFE, (stand[id] ?? 0) + 1);
    return {
      stand: neuerStand,
      runde: {
        ...runde,
        offen: gewusst ? rest : [...rest, id],
        verfehlt: gewusst || wiederholt ? runde.verfehlt : [...runde.verfehlt, id],
      },
    };
  }

  ziel.LOGIK = { MAX_STUFE, mischen, neueRunde, bewerten };
})(typeof window === 'undefined' ? globalThis : window);
