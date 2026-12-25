/* Rast · 22 · Veličina tela i metabolizam: potrošnja raste sporije od mase.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/22-metabolizam.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Slika uvek koristi ove vrednosti (nalog): B0 = 3, Mmin = 1, Mmax = 10000. */
  var B0 = 3, MMIN = 1, MMAX = 10000, LN10 = Math.log(10);
  var LM0 = Math.log(MMIN), LM1 = Math.log(MMAX);

  var meta = {
    slug: 'metabolizam',
    naslov: 'Veličina tela i metabolizam: potrošnja raste sporije od mase',
    parametri: [
      { id: 'b', naziv: 'Izložilac b', vrsta: 'broj', min: 0.5, max: 1.1, korak: 0.01, podrazumevano: 0.75 },
      { id: 'n', naziv: 'Broj tačaka n', vrsta: 'broj', min: 6, max: 200, korak: 1, podrazumevano: 40 },
      { id: 'sum', naziv: 'Rasipanje (sum)', vrsta: 'broj', min: 0, max: 0.6, korak: 0.01, podrazumevano: 0.15 },
      { id: 'seme', naziv: 'Seme generatora', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 11 },
      { id: 'reper', naziv: 'Pravci poređenja', vrsta: 'izbor', podrazumevano: 'dva', opcije: [{ vrednost: 'dva', naziv: 'Nagibi 2/3 i 1' }, { vrednost: 'nema', naziv: 'Bez njih' }] }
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

  /* B = B0 · M^b. */
  function potrosnja(M, B0, b) {
    return B0 * Math.pow(M, b);
  }

  /* Specifična potrošnja B/M = B0 · M^(b−1). */
  function specificna(M, B0, b) {
    return potrosnja(M, B0, b) / M;
  }

  /* Za koliko se puta poveća potrošnja kad se masa poveća k puta. */
  function faktor(k, b) {
    return Math.pow(k, b);
  }

  /* Sintetičke tačke: masa ravnomerno u ln M, ln B = ln B0 + b·ln M + sum·zz. */
  function tacke(opcije) {
    function mulberry32(a) {
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var x = Math.imul(a ^ a >>> 15, 1 | a);
        x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
        return ((x ^ x >>> 14) >>> 0) / 4294967296;
      };
    }
    var o = opcije || {};
    var n = o.n, B0 = o.B0, b = o.b, sum = o.sum, Mmin = o.Mmin, Mmax = o.Mmax;
    var rnd = mulberry32(o.seme);
    var ishod = [], i, u, r1, r2, lm, M, zz, B;
    for (i = 0; i < n; i++) {
      u = rnd(); r1 = rnd(); r2 = rnd();
      lm = Math.log(Mmin) + u * (Math.log(Mmax) - Math.log(Mmin));
      M = Math.exp(lm);
      zz = Math.sqrt(-2 * Math.log(1 - r1)) * Math.cos(2 * Math.PI * r2);
      B = B0 * Math.pow(M, b) * Math.exp(sum * zz);
      ishod.push({ M: M, B: B });
    }
    return ishod;
  }

  /* Obična linearna regresija y = ln B na x = ln M. */
  function regresija(tacke) {
    var n = tacke.length, i, x, y, sx = 0, sy = 0, sxx = 0, sxy = 0, syy = 0, xb, yb, b, rss;
    for (i = 0; i < n; i++) { sx += Math.log(tacke[i].M); sy += Math.log(tacke[i].B); }
    xb = sx / n; yb = sy / n;
    for (i = 0; i < n; i++) {
      x = Math.log(tacke[i].M) - xb; y = Math.log(tacke[i].B) - yb;
      sxx += x * x; sxy += x * y; syy += y * y;
    }
    b = sxy / sxx;
    rss = Math.max(0, syy - b * sxy);
    return {
      b: b,
      B0: Math.exp(yb - b * xb),
      r2: syy === 0 ? 1 : (sxy * sxy) / (sxx * syy),
      se: n > 2 ? Math.sqrt(rss / (n - 2) / sxx) : 0
    };
  }

  /* m + 1 tačaka zadatog zakona, ravnomerno u ln M. */
  function pravac(opcije) {
    var o = opcije || {};
    var B0 = o.B0, b = o.b, Mmin = o.Mmin, Mmax = o.Mmax, m = o.m;
    var ishod = [], j, M;
    for (j = 0; j <= m; j++) {
      M = Mmin * Math.pow(Mmax / Mmin, j / m);
      ishod.push({ M: M, B: potrosnja(M, B0, b) });
    }
    return ishod;
  }

  /* Zajednički podaci slike i očitavanja. */
  function izracunaj(p) {
    var u = uredi(p);
    var t = tacke({ n: Math.round(u.n), seme: Math.round(u.seme), B0: B0, b: u.b, sum: u.sum, Mmin: MMIN, Mmax: MMAX });
    return { u: u, t: t, r: regresija(t) };
  }

  /* Pano: x je ln M od LM0 do LM1, y je ln vrednosti; opseg y se zaokružuje na cele decenije. */
  function pano(yG, yD, vrednosti) {
    var mn = Infinity, mx = -Infinity, i, v, dlo, dhi, ylo, yhi;
    for (i = 0; i < vrednosti.length; i++) {
      v = vrednosti[i];
      if (v < mn) mn = v;
      if (v > mx) mx = v;
    }
    dlo = Math.floor(mn / LN10);
    dhi = Math.ceil(mx / LN10);
    if (dhi <= dlo) dhi = dlo + 1;
    ylo = (dlo - 0.3) * LN10;
    yhi = (dhi + 0.3) * LN10;
    return {
      yG: yG, yD: yD, dlo: dlo, dhi: dhi,
      X: function (lm) { return -46 + 92 * (lm - LM0) / (LM1 - LM0); },
      Y: function (ly) { return yD - (yD - yG) * (ly - ylo) / (yhi - ylo); }
    };
  }

  /* Dva dvostruko logaritamska dijagrama jedan iznad drugog; mreža na svakoj deceniji. */
  function svg(p) {
    var d = izracunaj(p), u = d.u, t = d.t, r = d.r, delovi = [];
    var i, k, x, y, lnB, gornjiV = [], donjiV = [], gornji, donji, lmS, yS, yS2, s, crta;
    for (i = 0; i < t.length; i++) { gornjiV.push(Math.log(t[i].B)); donjiV.push(Math.log(t[i].B) - Math.log(t[i].M)); }
    gornji = pano(-47, -3, gornjiV);
    donji = pano(3, 47, donjiV);

    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" fill="none" role="img">');
    delovi.push('<title>Dva dvostruko logaritamska dijagrama: potrošnja prema masi (gore) i specifična potrošnja prema masi (dole); zadati izložilac ' +
      String(u.b).replace('.', ',') + ', ' + t.length + ' tačaka, rasipanje ' + String(u.sum).replace('.', ',') + ', seme ' + Math.round(u.seme) +
      ', pravci poređenja ' + (u.reper === 'dva' ? 'uključeni' : 'isključeni') + '.</title>');

    /* Prava kroz (x1, y1)–(x2, y2) u ln koordinatama, odsečena na opseg y panoa. */
    function duz(pan, x1, y1, x2, y2, boja, sirina, crta) {
      var lo = (pan.dlo - 0.3) * LN10, hi = (pan.dhi + 0.3) * LN10, a = 0, b = 1, t1, t2, q, ax, ay, bx, by;
      if (y1 === y2) { if (y1 < lo || y1 > hi) return; }
      else {
        if ((y1 < lo && y2 < lo) || (y1 > hi && y2 > hi)) return;
        t1 = (lo - y1) / (y2 - y1); t2 = (hi - y1) / (y2 - y1);
        if (t1 > t2) { q = t1; t1 = t2; t2 = q; }
        a = Math.max(0, t1); b = Math.min(1, t2);
        if (a > b) return;
      }
      ax = x1 + (x2 - x1) * a; ay = y1 + (y2 - y1) * a;
      bx = x1 + (x2 - x1) * b; by = y1 + (y2 - y1) * b;
      delovi.push('<line x1="' + z(pan.X(ax)) + '" y1="' + z(pan.Y(ay)) + '" x2="' + z(pan.X(bx)) + '" y2="' + z(pan.Y(by)) +
        '" stroke="' + boja + '" stroke-width="' + sirina + '"' + (crta ? ' stroke-dasharray="' + crta + '"' : '') + '/>');
    }

    function mreza(pan) {
      for (k = 0; k <= 4; k++) {
        x = pan.X(k * LN10);
        delovi.push('<line x1="' + z(x) + '" y1="' + z(pan.yG) + '" x2="' + z(x) + '" y2="' + z(pan.yD) + '" stroke="' + BOJE.pepeo + '" stroke-width="0.15"/>');
      }
      for (k = pan.dlo; k <= pan.dhi; k++) {
        y = pan.Y(k * LN10);
        delovi.push('<line x1="-46" y1="' + z(y) + '" x2="46" y2="' + z(y) + '" stroke="' + BOJE.pepeo + '" stroke-width="0.15"/>');
      }
      delovi.push('<line x1="-46" y1="' + z(pan.yG) + '" x2="-46" y2="' + z(pan.yD) + '" stroke="' + BOJE.mastilo + '" stroke-width="0.3"/>');
      delovi.push('<line x1="-46" y1="' + z(pan.yD) + '" x2="46" y2="' + z(pan.yD) + '" stroke="' + BOJE.mastilo + '" stroke-width="0.3"/>');
    }

    function tackeNa(pan, vrednosti) {
      for (i = 0; i < t.length; i++) {
        delovi.push('<circle cx="' + z(pan.X(Math.log(t[i].M))) + '" cy="' + z(pan.Y(vrednosti[i])) + '" r="0.7" fill="' + BOJE.more + '"/>');
      }
    }

    /* Sredina procenjenog pravca (u ln M polovina opsega). */
    lmS = (LM0 + LM1) / 2;
    yS = Math.log(r.B0) + r.b * lmS;
    yS2 = yS - lmS;

    mreza(gornji);
    mreza(donji);
    if (u.reper === 'dva') {
      crta = '1.4 1';
      duz(gornji, LM0, yS + (2 / 3) * (LM0 - lmS), LM1, yS + (2 / 3) * (LM1 - lmS), BOJE.pepeo, '0.4', crta);
      duz(gornji, LM0, yS + 1 * (LM0 - lmS), LM1, yS + 1 * (LM1 - lmS), BOJE.pepeo, '0.4', crta);
      duz(donji, LM0, yS2 - (1 / 3) * (LM0 - lmS), LM1, yS2 - (1 / 3) * (LM1 - lmS), BOJE.pepeo, '0.4', crta);
      duz(donji, LM0, yS2, LM1, yS2, BOJE.pepeo, '0.4', crta);
    }
    tackeNa(gornji, gornjiV);
    tackeNa(donji, donjiV);
    /* Zadati zakon (oker) pa procenjeni pravac (rdja, tanji) preko njega. */
    duz(gornji, LM0, Math.log(B0) + u.b * LM0, LM1, Math.log(B0) + u.b * LM1, BOJE.oker, '0.8', '');
    duz(gornji, LM0, Math.log(r.B0) + r.b * LM0, LM1, Math.log(r.B0) + r.b * LM1, BOJE.rdja, '0.45', '');
    duz(donji, LM0, Math.log(B0) + (u.b - 1) * LM0, LM1, Math.log(B0) + (u.b - 1) * LM1, BOJE.oker, '0.8', '');
    duz(donji, LM0, Math.log(r.B0) + (r.b - 1) * LM0, LM1, Math.log(r.B0) + (r.b - 1) * LM1, BOJE.rdja, '0.45', '');

    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var d = izracunaj(p), u = d.u, r = d.r;
    function f(v, k) { return v.toFixed(k).replace('.', ','); }
    return [
      { naziv: 'Zadati izložilac', vrednost: f(u.b, 2) },
      { naziv: 'Procenjeni izložilac', vrednost: f(r.b, 3) },
      { naziv: 'Standardna greška', vrednost: f(r.se, 3) },
      { naziv: 'R²', vrednost: f(r.r2, 3) },
      { naziv: 'Procenjeno B₀', vrednost: f(r.B0, 2) },
      { naziv: 'Masa ×10: potrošnja ×', vrednost: f(faktor(10, r.b), 2) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, potrosnja: potrosnja, specificna: specificna, faktor: faktor, tacke: tacke, regresija: regresija, pravac: pravac };
});
