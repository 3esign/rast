/* Rast · 09 · Hardi–Vajnbergova ravnoteža: geni koji se ne gube.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/09-hardi-vajnberg.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* 2 do 8 parametara. Broj: { id, naziv, vrsta: 'broj', min, max, korak, podrazumevano, jedinica? }.
     Izbor: { id, naziv, vrsta: 'izbor', podrazumevano, opcije: [{ vrednost, naziv }] }. */
  var meta = {
    slug: 'hardi-vajnberg',
    naslov: 'Hardi–Vajnbergova ravnoteža: geni koji se ne gube',
    parametri: [
      { id: 'p0', naziv: 'Početna učestalost p₀', vrsta: 'broj', min: 0.01, max: 0.99, korak: 0.01, podrazumevano: 0.2 },
      { id: 'wAA', naziv: 'Prilagođenost AA', vrsta: 'broj', min: 0.1, max: 1, korak: 0.01, podrazumevano: 0.8 },
      { id: 'wAa', naziv: 'Prilagođenost Aa', vrsta: 'broj', min: 0.1, max: 1, korak: 0.01, podrazumevano: 1 },
      { id: 'waa', naziv: 'Prilagođenost aa', vrsta: 'broj', min: 0.1, max: 1, korak: 0.01, podrazumevano: 0.6 },
      { id: 'generacije', naziv: 'Broj generacija', vrsta: 'broj', min: 10, max: 500, korak: 1, podrazumevano: 100 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'tok', opcije: [{ vrednost: 'tok', naziv: 'Tok p kroz generacije' }, { vrednost: 'trougao', naziv: 'De Finetijev trougao' }] }
    ],
    precice: []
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

  /* Broj sa zadatim brojem decimala i decimalnim zarezom, za tekst ispod slike i u naslovu slike. */
  function f(v, dec) { return v.toFixed(dec).replace('.', ','); }

  /* Udeli genotipova pri slučajnom ukrštanju: p², 2pq, q² (q = 1 − p). */
  function genotipovi(p) {
    var q = 1 - p;
    return { AA: p * p, Aa: 2 * p * q, aa: q * q };
  }

  /* Učestalost alela A: p = (2·AA + Aa) / (2·(AA + Aa + aa)); g mogu biti udeli ili brojevi jedinki. */
  function ucestalost(g) {
    return (2 * g.AA + g.Aa) / (2 * (g.AA + g.Aa + g.aa));
  }

  /* Udeli odraslih u sledećoj generaciji: potomci p², 2pq, q² pomnoženi sa w, pa svedeni na zbir 1.
     Bez w nema odabira. */
  function generacija(g, w) {
    var t = genotipovi(ucestalost(g)), aa = t.AA, Aa = t.Aa, bb = t.aa, s;
    if (w) { aa *= w.AA; Aa *= w.Aa; bb *= w.aa; }
    s = aa + Aa + bb;
    return { AA: aa / s, Aa: Aa / s, aa: bb / s };
  }

  /* Niz p kroz generacije (generacija + 1 članova): p′ = (p²·wAA + pq·wAa) / w̄,
     w̄ = p²·wAA + 2pq·wAa + q²·waa. */
  function tok(o) {
    var w = o.w || { AA: 1, Aa: 1, aa: 1 }, n = Math.max(0, Math.round(o.generacija)) || 0, niz = [o.p0], p = o.p0, q, wb, i;
    for (i = 0; i < n; i++) {
      q = 1 - p;
      wb = p * p * w.AA + 2 * p * q * w.Aa + q * q * w.aa;
      p = (p * p * w.AA + p * q * w.Aa) / wb;
      niz.push(p);
    }
    return niz;
  }

  /* Unutrašnja ravnoteža p* = (waa − wAa) / (wAA − 2·wAa + waa) kad je heterozigot prilagođeniji
     od oba homozigota; inače null. */
  function ravnoteza(w) {
    if (!(w.Aa > w.AA && w.Aa > w.aa)) return null;
    return (w.aa - w.Aa) / (w.AA - 2 * w.Aa + w.aa);
  }

  /* Σ (opaženo − očekivano)² / očekivano; očekivani brojevi su p², 2pq, q² puta ukupan broj, p iz istih brojeva. */
  function hiKvadrat(broj) {
    var n = broj.AA + broj.Aa + broj.aa, t = genotipovi(ucestalost(broj));
    var ops = [broj.AA, broj.Aa, broj.aa], cek = [t.AA * n, t.Aa * n, t.aa * n], s = 0, i, d;
    for (i = 0; i < 3; i++) {
      if (cek[i] === 0) { if (ops[i] !== 0) s = Infinity; continue; }
      d = ops[i] - cek[i];
      s += d * d / cek[i];
    }
    return s;
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  var W = 1000, H = 700, M = 80;   /* okvir slike i margina */
  var STR = 620;                    /* stranica de Finetijevog trougla */
  var KORAK = 120;                  /* tačaka na paraboli ravnoteže */
  var TACAKA = 40;                  /* najviše tačaka sastava u trouglu; ostale su spojene linijom */

  function svg(p) {
    var u = uredi(p), delovi = [], w = { AA: u.wAA, Aa: u.wAa, aa: u.waa }, n = Math.round(u.generacije);
    var niz = tok({ p0: u.p0, w: w, generacija: n }), ps = ravnoteza(w), tacke = [], opis, i, j, g, X, Y, X0, Y0, hh, K;
    opis = 'p₀ = ' + f(u.p0, 2) + ', wAA = ' + f(u.wAA, 2) + ', wAa = ' + f(u.wAa, 2) + ', waa = ' + f(u.waa, 2) + ', ' + n + ' generacija';
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" fill="none" role="img">');
    if (u.prikaz === 'trougao') {
      /* Temena: AA dole levo, Aa gore, aa dole desno. Tačka sastava (AA, Aa, aa) sa zbirom 1:
         x = aa + Aa/2, y = Aa·visina. */
      X0 = (W - STR) / 2; Y0 = H - M; hh = STR * Math.sqrt(3) / 2;
      X = function (v) { return X0 + STR * (v.aa + v.Aa / 2); };
      Y = function (v) { return Y0 - hh * v.Aa; };
      delovi.push('<title>De Finetijev trougao sa temenima AA, Aa, aa: parabola ravnoteže i putanja sastava populacije kroz generacije (' + opis + ').</title>');
      delovi.push('<polygon points="' + z(X0) + ' ' + z(Y0) + ' ' + z(X0 + STR / 2) + ' ' + z(Y0 - hh) + ' ' + z(X0 + STR) + ' ' + z(Y0) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5" stroke-linejoin="round"/>');
      for (i = 0; i <= KORAK; i++) {
        g = genotipovi(i / KORAK);
        tacke.push(z(X(g)) + ' ' + z(Y(g)));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>');
      tacke = [];
      for (i = 0; i < niz.length; i++) {
        g = genotipovi(niz[i]);
        tacke.push(z(X(g)) + ' ' + z(Y(g)));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.more + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>');
      K = Math.min(n, TACAKA);
      for (j = 0; j <= K; j++) {
        g = genotipovi(niz[Math.round(j * n / K)]);
        delovi.push('<circle cx="' + z(X(g)) + '" cy="' + z(Y(g)) + '" r="7" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="2"/>');
      }
      delovi.push('<circle cx="' + z(X0) + '" cy="' + z(Y0) + '" r="9" fill="' + BOJE.mastilo + '"/>');
      delovi.push('<circle cx="' + z(X0 + STR / 2) + '" cy="' + z(Y0 - hh) + '" r="9" fill="' + BOJE.mastilo + '"/>');
      delovi.push('<circle cx="' + z(X0 + STR) + '" cy="' + z(Y0) + '" r="9" fill="' + BOJE.mastilo + '"/>');
    } else {
      X = function (t) { return M + (t / n) * (W - 2 * M); };
      Y = function (v) { return H - M - v * (H - 2 * M); };
      delovi.push('<title>Tok učestalosti alela A kroz generacije: puna kriva sa odabirom, isprekidana prava bez odabira' + (ps === null ? '' : ', tanka horizontala na unutrašnjoj ravnoteži') + ' (' + opis + ').</title>');
      delovi.push('<line x1="' + M + '" y1="' + (H - M) + '" x2="' + (W - M) + '" y2="' + (H - M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + M + '" y1="' + (H - M) + '" x2="' + M + '" y2="' + M + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + M + '" y1="' + z(Y(u.p0)) + '" x2="' + (W - M) + '" y2="' + z(Y(u.p0)) + '" stroke="' + BOJE.pepeo + '" stroke-width="3" stroke-dasharray="16 12"/>');
      if (ps !== null) delovi.push('<line x1="' + M + '" y1="' + z(Y(ps)) + '" x2="' + (W - M) + '" y2="' + z(Y(ps)) + '" stroke="' + BOJE.oker + '" stroke-width="2"/>');
      for (i = 0; i < niz.length; i++) tacke.push(z(X(i)) + ' ' + z(Y(niz[i])));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), w = { AA: u.wAA, Aa: u.wAa, aa: u.waa }, niz = tok({ p0: u.p0, w: w, generacija: Math.round(u.generacije) });
    var pk = niz[niz.length - 1], q = 1 - pk, ps = ravnoteza(w);
    return [
      { naziv: 'Početno p₀', vrednost: f(u.p0, 2) },
      { naziv: 'p na kraju', vrednost: f(pk, 3) },
      { naziv: 'Ravnoteža p*', vrednost: ps === null ? 'nema' : f(ps, 3) },
      { naziv: 'Udeo heterozigota na kraju', vrednost: f(2 * pk * q, 3) },
      { naziv: 'Prosečna prilagođenost na kraju', vrednost: f(pk * pk * w.AA + 2 * pk * q * w.Aa + q * q * w.aa, 3) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    genotipovi: genotipovi, ucestalost: ucestalost, generacija: generacija, tok: tok, ravnoteza: ravnoteza, hiKvadrat: hiKvadrat
  };
});
