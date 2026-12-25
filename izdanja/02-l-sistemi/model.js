/* Rast · 02 · L-sistemi: biljka kao prepisivanje.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/02-l-sistemi.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Ugrađeni sistemi: aksiom, pravila, ugao i najveći broj koraka.
   * maxKoraka je granica pri kojoj crtež još uvek ima manje od 20.000 odsečaka. */
  var SISTEMI = [
    { id: 'koh', naziv: 'Kohova kriva', aksiom: 'F', pravila: { F: 'F+F-F-F+F' }, ugao: 90, maxKoraka: 5 },
    { id: 'biljka', naziv: 'Biljka', aksiom: 'X', pravila: { X: 'F[+X][-X]FX', F: 'FF' }, ugao: 25, maxKoraka: 7 },
    { id: 'klas', naziv: 'Klas', aksiom: 'X', pravila: { X: 'F+[[X]-X]-F[-FX]+X', F: 'FF' }, ugao: 25, maxKoraka: 6 },
    { id: 'grm', naziv: 'Grm', aksiom: 'F', pravila: { F: 'FF-[-F+F+F]+[+F-F-F]' }, ugao: 22.5, maxKoraka: 4 },
    { id: 'drvo', naziv: 'Drvo', aksiom: 'X', pravila: { X: 'F-[[X]+X]+F[+FX]-X', F: 'FF' }, ugao: 22.5, maxKoraka: 5 }
  ];

  function sistem(id) {
    for (var i = 0; i < SISTEMI.length; i++) if (SISTEMI[i].id === id) return SISTEMI[i];
    return SISTEMI[1];
  }

  /* sistem: izbor; koraka: broj (svaki sistem ga sam ograničava); ugao: stepeni. */
  var meta = {
    slug: 'l-sistemi',
    naslov: 'L-sistemi: biljka kao prepisivanje',
    parametri: [
      { id: 'sistem', naziv: 'Sistem', vrsta: 'izbor', podrazumevano: 'biljka',
        opcije: SISTEMI.map(function (s) { return { vrednost: s.id, naziv: s.naziv }; }) },
      { id: 'koraka', naziv: 'Broj koraka prepisivanja', vrsta: 'broj', min: 1, max: 7, korak: 1, podrazumevano: 6 },
      { id: 'ugao', naziv: 'Ugao skretanja', vrsta: 'broj', min: 0, max: 180, korak: 0.5, podrazumevano: 25, jedinica: '°' }
    ],
    precice: SISTEMI.map(function (s) {
      return { naziv: s.naziv, vrednosti: { sistem: s.id, ugao: s.ugao, koraka: s.maxKoraka } };
    })
  };

  /* Vrednosti van opsega ili pogrešne vrste svodi na opseg; svg() i ocitaj() uvek polaze odavde. */
  function uredi(p) {
    var u = {}, i, q, v;
    p = p || {};
    for (i = 0; i < meta.parametri.length; i++) {
      q = meta.parametri[i];
      v = p[q.id];
      if (q.vrsta === 'broj') v = typeof v === 'number' && isFinite(v) ? Math.min(q.max, Math.max(q.min, v)) : q.podrazumevano;
      else if (!q.opcije.some(function (o) { return o.vrednost === v; })) v = q.podrazumevano;
      u[q.id] = v;
    }
    return u;
  }

  /* Broj na dve decimale, za koordinate u slici. */
  function z(v) { return String(Math.round(v * 100) / 100); }

  /* Zaokruživanje na 1e-12: uglovi deljivi sa 90° daju tačne cele brojeve, a ne 6,1e-17. */
  function cisti(v) { return Math.round(v * 1e12) / 1e12 + 0; }

  function jeBroj(v) { return typeof v === 'number' && isFinite(v); }

  /* Prepisivanje: u svakom koraku svi simboli se zamenjuju istovremeno, simbol bez pravila ostaje.
   * n = 0 vraća aksiom. Prosleđena pravila se ne menjaju. */
  function prepisi(aksiom, pravila, n) {
    var s = aksiom == null ? '' : String(aksiom);
    var r = pravila && typeof pravila === 'object' ? pravila : {};
    var k = jeBroj(n) && n > 0 ? Math.floor(n) : 0, i, j, c, zam, out;
    for (i = 0; i < k; i++) {
      out = '';
      for (j = 0; j < s.length; j++) {
        c = s.charAt(j);
        zam = Object.prototype.hasOwnProperty.call(r, c) ? r[c] : null;
        out += typeof zam === 'string' ? zam : c;
      }
      s = out;
    }
    return s;
  }

  /* Kornjača sa dubinom zagrada (dubina služi samo za bojenje): polazi iz (0, 0), y ide nagore.
   * F i G: napred uz crtanje; f: napred bez crtanja; +: ulevo; -: udesno; [ i ]: zapamti i vrati. */
  function hodaj(niz, opcije) {
    var o = opcije || {};
    var ugao = jeBroj(o.ugao) ? o.ugao : 0, korak = jeBroj(o.korak) ? o.korak : 1;
    var smer = jeBroj(o.pocetniSmer) ? o.pocetniSmer : 90, s = niz == null ? '' : String(niz);
    var x = 0, y = 0, stek = [], segmenti = [], dubine = [], dubina = 0, i, c, t, nx, ny, rad;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (c === 'F' || c === 'G' || c === 'f') {
        rad = smer * Math.PI / 180;
        nx = cisti(x + korak * cisti(Math.cos(rad)));
        ny = cisti(y + korak * cisti(Math.sin(rad)));
        if (c !== 'f') { segmenti.push([x, y, nx, ny]); dubine.push(dubina); }
        x = nx; y = ny;
      } else if (c === '+') smer = cisti(smer + ugao);
      else if (c === '-') smer = cisti(smer - ugao);
      else if (c === '[') { stek.push([x, y, smer, dubina]); dubina++; }
      else if (c === ']' && stek.length) { t = stek.pop(); x = t[0]; y = t[1]; smer = t[2]; dubina = t[3]; }
    }
    return { segmenti: segmenti, dubine: dubine, kraj: { x: x, y: y, smer: cisti(((smer % 360) + 360) % 360) } };
  }

  /* Ugovor: { segmenti: [[x1, y1, x2, y2], …], kraj: { x, y, smer } }. */
  function kornjaca(niz, opcije) {
    var r = hodaj(niz, opcije);
    return { segmenti: r.segmenti, kraj: r.kraj };
  }

  /* Iz parametara: niz posle stvarnog broja koraka i njegovi odsečci. */
  function crtanje(p) {
    var u = uredi(p), s = sistem(u.sistem);
    var n = Math.max(0, Math.min(Math.floor(u.koraka), s.maxKoraka));
    var niz = prepisi(s.aksiom, s.pravila, n);
    var r = hodaj(niz, { ugao: u.ugao, korak: 1, pocetniSmer: 90 });
    return { u: u, s: s, n: n, niz: niz, segmenti: r.segmenti, dubine: r.dubine };
  }

  /* Deblo u mastilu, grane u zelenoj, najtanje grančice u svetlijoj zelenoj. */
  function bojaDubine(d) { return d === 0 ? BOJE.mastilo : d < 3 ? BOJE.list : BOJE.mahovina; }

  function svg(p) {
    var c = crtanje(p), seg = c.segmenti, delovi = [], poBoji = {}, i, x1, y1, x2, y2;
    var minX = 0, minY = 0, maxX = 0, maxY = 0;
    if (seg.length) {
      minX = maxX = seg[0][0]; minY = maxY = seg[0][1];
      for (i = 0; i < seg.length; i++) {
        x1 = seg[i][0]; y1 = seg[i][1]; x2 = seg[i][2]; y2 = seg[i][3];
        if (x1 < minX) minX = x1; if (x2 < minX) minX = x2;
        if (x1 > maxX) maxX = x1; if (x2 > maxX) maxX = x2;
        if (y1 < minY) minY = y1; if (y2 < minY) minY = y2;
        if (y1 > maxY) maxY = y1; if (y2 > maxY) maxY = y2;
      }
    }
    var sir = maxX - minX, vis = maxY - minY, vel = Math.max(sir, vis, 1);
    var m = Math.max(vel * 0.04, 0.25), w = Math.max(vel / 400, 0.125);
    for (i = 0; i < seg.length; i++) {
      (poBoji[bojaDubine(c.dubine[i])] = poBoji[bojaDubine(c.dubine[i])] || [])
        .push('M' + z(seg[i][0]) + ' ' + z(-seg[i][1]) + 'L' + z(seg[i][2]) + ' ' + z(-seg[i][3]));
    }
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + z(minX - m) + ' ' + z(-maxY - m) + ' ' +
      z(sir + 2 * m) + ' ' + z(vis + 2 * m) + '" fill="none" role="img">');
    delovi.push('<title>' + c.s.naziv + ': ' + c.n + ' koraka, ugao ' + z(c.u.ugao) + '°, ' + seg.length + ' odsečaka</title>');
    Object.keys(poBoji).sort().forEach(function (boja) {
      delovi.push('<path stroke="' + boja + '" stroke-width="' + z(w) + '" stroke-linecap="round" d="' + poBoji[boja].join('') + '"/>');
    });
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var c = crtanje(p);
    return [
      { naziv: 'Broj simbola u nizu', vrednost: String(c.niz.length) },
      { naziv: 'Broj odsečaka', vrednost: String(c.segmenti.length) },
      { naziv: 'Stvarni broj koraka', vrednost: String(c.n) }
    ];
  }

  return { meta: meta, prepisi: prepisi, kornjaca: kornjaca, svg: svg, ocitaj: ocitaj };
});
