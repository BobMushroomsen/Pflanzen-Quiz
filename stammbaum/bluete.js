// Blütenformel lesen, setzen und als schematisches Blütendiagramm zeichnen.
// Schreibweise: * radiär, v zygomorph, + disymmetrisch; ( ) verwachsen; [ ] Krone und Staubblätter verbunden;
// G_ oberständig, G^ unterständig; oo viele; ! Kreis steht vor dem vorigen; "m:" und "w:" trennen männliche und weibliche Blüten.
window.Bluete = (() => {
  const SYM = { '*': 'radiär', 'v': 'zygomorph', '+': 'disymmetrisch' };
  const ORGAN = { K: 'Kelchblätter', C: 'Kronblätter', P: 'Blütenhüllblätter', A: 'Staubblätter', G: 'Fruchtblätter' };
  function lesen(formel) {
    if (!formel || formel === '-') return [];
    return formel.split(';').map(teil => {
      teil = teil.trim();
      const m = teil.match(/^([mw]):\s*/); if (m) teil = teil.slice(m[0].length);
      const sym = SYM[teil[0]] ? teil[0] : '*';
      const kreise = [...teil.matchAll(/([KCPAG])([_^]?)([^\sKCPAG\[\]]+)/g)].map(x => ({ o: x[1], lage: x[2], w: x[3] }));
      return { g: m ? m[1] : '', sym, roh: teil.replace(/^[*v+]\s*/, ''), kreise };
    });
  }
  const zeig = s => s.replace(/oo/g, '∞').replace('!', '');
  function formelHtml(formel) {
    return lesen(formel).map(b => (b.g ? (b.g === 'm' ? '♂ ' : '♀ ') : '') + ({ '*': '✶', 'v': '↓', '+': '✢' })[b.sym] + ' ' +
      b.roh.replace(/([KCPAG])([_^]?)([^\sKCPAG\[\]]+)/g, (_, o, l, w) =>
        `${o}<sub class="${l === '_' ? 'ober' : l === '^' ? 'unter' : ''}">${zeig(w)}</sub>`)).join(' &nbsp; ');
  }
  // "3+3" -> [3,3]; "4–5" -> [5]; "oo" -> viele
  function zahlen(w) {
    return w.replace(/[()!]/g, '').split('+').map(z => {
      const t = z.split('–').map(x => x === 'oo' ? Infinity : +x);
      return t.length > 1 && t[1] === Infinity ? (t[0] >= 5 ? 14 : t[0] >= 2 ? 8 : 5) : t[t.length - 1] === Infinity ? 14 : t[t.length - 1];
    });
  }
  const P = (r, a) => [100 + r * Math.sin(a), 100 - r * Math.cos(a)].map(x => x.toFixed(1)).join(' ');
  const bogen = (r, a, b) => `M${P(r, a)}A${r} ${r} 0 ${b - a > Math.PI ? 1 : 0} 1 ${P(r, b)}`;
  function diagramm(b) {
    let s = '<circle cx="100" cy="6" r="4" class="achse"/>', r = 82, nr = 0, phase = Math.PI;
    for (const k of b.kreise) {
      if (k.o === 'G') continue;
      const verw = /\(/.test(k.w);
      for (const n of zahlen(k.w)) {
        if (!n) continue;
        const viel = n > 12, schritt = 2 * Math.PI / n;
        // Kreise wechseln ab; vierzählige Kreise nicht radiärer Blüten stehen diagonal zur Symmetrieebene.
        const vor = k.w.includes('!') ? nr - 1 : nr;
        phase = Math.PI + (n === 4 && b.sym !== '*' ? Math.PI / 4 : vor % 2 ? Math.PI / n : 0);
        for (let i = 0; i < n; i++) {
          const a = phase + i * schritt;
          if (k.o === 'A') {
            const rr = viel ? r - (i % 2) * 11 : r;
            const [x, y] = P(rr, a).split(' ').map(Number);
            s += `<g class="staub" transform="translate(${x} ${y}) rotate(${(a * 180 / Math.PI).toFixed(0)})"><ellipse cx="-3.2" rx="3.4" ry="4.6"/><ellipse cx="3.2" rx="3.4" ry="4.6"/></g>`;
          } else s += `<path class="${k.o === 'K' ? 'kelch' : k.o === 'P' ? 'hulle' : 'krone'}" d="${bogen(r, a - Math.min(schritt * .4, 1), a + Math.min(schritt * .4, 1))}"/>`;
        }
        if (verw) s += `<circle cx="100" cy="100" r="${r}" class="ring ${k.o}"/>`;
        nr++; r -= viel && k.o === 'A' ? 23 : 15;
      }
    }
    const g = b.kreise.find(k => k.o === 'G');
    if (g) {
      const n = Math.min(zahlen(g.w)[0], 14), eins = /\(/.test(g.w), R = Math.max(Math.min(r, 26), 13);
      if (eins || n === 1) {
        s += `<circle cx="100" cy="100" r="${R}" class="frucht"/>`;
        for (let i = 0; i < n; i++) {
          const a = i * 2 * Math.PI / n + Math.PI / n;
          if (n > 1) s += `<path class="wand" d="M100 100L${P(R, a)}"/>`;
          const [x, y] = P(n === 1 ? 0 : R * .55, a + Math.PI / n).split(' '); s += `<circle cx="${x}" cy="${y}" r="${n > 8 ? 1.4 : 2.4}" class="same"/>`;
        }
      } else for (let i = 0; i < n; i++) {
        const [x, y] = P(n > 7 ? R * (i % 2 ? .9 : .45) : R * .65, i * 2 * Math.PI / n).split(' ');
        s += `<circle cx="${x}" cy="${y}" r="${n > 7 ? 4 : 6.5}" class="frucht"/><circle cx="${x}" cy="${y}" r="1.6" class="same"/>`;
      }
    }
    if (b.sym === 'v') s += '<path class="spiegel" d="M100 14V190"/>';
    if (b.sym === '+') s += '<path class="spiegel" d="M100 14V190M12 100H188"/>';
    const titel = (b.g === 'm' ? 'Männliche Blüte, ' : b.g === 'w' ? 'Weibliche Blüte, ' : 'Blüte, ') + SYM[b.sym];
    return `<figure class="diagramm"><svg viewBox="0 0 200 200" role="img" aria-label="Blütendiagramm: ${titel}">${s}</svg><figcaption>${titel}</figcaption></figure>`;
  }
  function legende(formel) {
    const da = [...new Set(lesen(formel).flatMap(b => b.kreise.filter(k => k.w !== '0').map(k => k.o)))];
    const kl = { K: 'kelch', C: 'krone', P: 'hulle', A: 'staub', G: 'frucht' };
    return '<ul class="dlegende">' + da.map(o => `<li><svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5" class="${kl[o]}"/></svg>${o} = ${ORGAN[o]}</li>`).join('') + '</ul>';
  }
  return { lesen, formelHtml, legende, zahlen, zeichne: f => lesen(f).map(diagramm).join('') };
})();
if (typeof module !== 'undefined') module.exports = window.Bluete;
