/* Rast · 01 · Filotaksija (Vogel 1979).
 * k-to seme: ugao k·α, rastojanje od središta c·√k. Čiste funkcije: bez mreže, sata, slučaja i DOM-a. */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var FI = (1 + Math.sqrt(5)) / 2;
  var ZLATNI_UGAO = 360 * (1 - 1 / FI);
  var RAD = Math.PI / 180;
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', pepeo: '#8a938c' };
  var PORODICE = [BOJE.list, BOJE.oker, BOJE.more, BOJE.rdja];
  var FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597];

  var meta = {
    slug: 'filotaksija',
    naslov: 'Filotaksija: glavica suncokreta',
    parametri: [
      { id: 'n', naziv: 'Broj semena', vrsta: 'broj', min: 50, max: 2000, korak: 10, podrazumevano: 600 },
      { id: 'ugao', naziv: 'Ugao između dva uzastopna semena', vrsta: 'broj', min: 130, max: 145, korak: 0.01, podrazumevano: ZLATNI_UGAO, jedinica: '°' },
      { id: 'seme', naziv: 'Veličina semena', vrsta: 'broj', min: 0.2, max: 1, korak: 0.05, podrazumevano: 0.6 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'semena', opcije: [
        { vrednost: 'semena', naziv: 'Semena' },
        { vrednost: 'spirale', naziv: 'Semena i spirale' },
        { vrednost: 'veze', naziv: 'Samo spirale' }
      ] }
    ],
    precice: [
      { naziv: 'Zlatni ugao', vrednosti: { ugao: ZLATNI_UGAO } },
      { naziv: '137,3°', vrednosti: { ugao: 137.3 } },
      { naziv: '5/13 kruga', vrednosti: { ugao: 360 * 5 / 13 } }
    ]
  };

  function uredi(p) {
    var u = {}, i, q, v;
    p = p || {};
    for (i = 0; i < meta.parametri.length; i++) {
      q = meta.parametri[i];
      v = p[q.id];
      if (q.vrsta === 'broj') {
        v = typeof v === 'number' && isFinite(v) ? Math.min(q.max, Math.max(q.min, v)) : q.podrazumevano;
      } else if (!q.opcije.some(function (o) { return o.vrednost === v; })) {
        v = q.podrazumevano;
      }
      u[q.id] = v;
    }
    u.n = Math.round(u.n);
    return u;
  }

  /* Vogelov model. p: { n, ugao (stepeni), c }. Bez ograničenja opsega: ovo je sama definicija. */
  function tacke(p) {
    var n = Math.round(p.n), a = p.ugao * RAD, c = p.c === undefined ? 1 : p.c, out = [], k, r;
    for (k = 1; k <= n; k++) {
      r = c * Math.sqrt(k);
      out.push({ k: k, x: r * Math.cos(k * a), y: r * Math.sin(k * a) });
    }
    return out;
  }

  function susedi(T) {
    var n = T.length, out = new Array(n), i, j, dx, dy, d, best, bj;
    for (i = 0; i < n; i++) {
      best = Infinity; bj = -1;
      for (j = 0; j < n; j++) {
        if (j === i) continue;
        dx = T[i].x - T[j].x; dy = T[i].y - T[j].y; d = dx * dx + dy * dy;
        if (d < best) { best = d; bj = j; }
      }
      out[i] = bj;
    }
    return out;
  }

  /* Za svako seme: razlika rednog broja do najbližeg suseda. */
  function razlikeSuseda(p) {
    var s = susedi(tacke(p));
    return s.map(function (j, i) { return Math.abs(j - i); });
  }

  function boja(razlika) {
    var i = FIB.indexOf(razlika);
    return i < 0 ? BOJE.pepeo : PORODICE[i % PORODICE.length];
  }
  function z(v) { return String(Math.round(v * 100) / 100); }

  function svg(p) {
    var u = uredi(p), R = 10, T = tacke({ n: u.n, ugao: u.ugao, c: R });
    var rs = u.seme * R * 0.78, rub = R * Math.sqrt(u.n) + R, i, d;
    var sus = u.prikaz === 'semena' ? null : susedi(T), poBoji = {}, delovi = [];
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + z(-rub) + ' ' + z(-rub) + ' ' + z(2 * rub) + ' ' + z(2 * rub) + '" fill="none" role="img">');
    delovi.push('<title>Filotaksija: ' + u.n + ' semena, ugao ' + z(u.ugao) + ' stepeni</title>');
    if (sus) {
      for (i = 0; i < T.length; i++) {
        d = boja(Math.abs(sus[i] - i));
        (poBoji[d] = poBoji[d] || []).push('M' + z(T[i].x) + ' ' + z(-T[i].y) + 'L' + z(T[sus[i]].x) + ' ' + z(-T[sus[i]].y));
      }
      delovi.push('<g stroke-width="' + z(R * 0.22) + '" stroke-linecap="round">');
      Object.keys(poBoji).sort().forEach(function (b) { delovi.push('<path stroke="' + b + '" d="' + poBoji[b].join('') + '"/>'); });
      delovi.push('</g>');
    }
    if (u.prikaz !== 'veze') {
      delovi.push('<g fill="' + (sus ? BOJE.mastilo : BOJE.list) + '">');
      for (i = 0; i < T.length; i++) delovi.push('<circle cx="' + z(T[i].x) + '" cy="' + z(-T[i].y) + '" r="' + z(sus ? rs * 0.55 : rs) + '"/>');
      delovi.push('</g>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  function ocitaj(p) {
    var u = uredi(p), R = razlikeSuseda({ n: u.n, ugao: u.ugao, c: 1 }), br = {}, i, kljucevi, sviFib = true;
    for (i = Math.floor(u.n / 4); i < Math.floor(3 * u.n / 4); i++) br[R[i]] = (br[R[i]] || 0) + 1;
    kljucevi = Object.keys(br).map(Number).sort(function (a, b) { return br[b] - br[a]; }).slice(0, 3).sort(function (a, b) { return a - b; });
    kljucevi.forEach(function (k) { if (FIB.indexOf(k) < 0) sviFib = false; });
    return [
      { naziv: 'Ugao', vrednost: u.ugao.toFixed(4).replace('.', ',') + '°' },
      { naziv: 'Odstupanje od zlatnog ugla', vrednost: (u.ugao - ZLATNI_UGAO).toFixed(4).replace('.', ',').replace('-', '−') + '°' },
      { naziv: 'Redni brojevi najbližih suseda razlikuju se za', vrednost: kljucevi.join(', ') },
      { naziv: 'To su Fibonačijevi brojevi', vrednost: sviFib ? 'da' : 'ne' }
    ];
  }

  return { meta: meta, ZLATNI_UGAO: ZLATNI_UGAO, tacke: tacke, razlikeSuseda: razlikeSuseda, svg: svg, ocitaj: ocitaj };
});
