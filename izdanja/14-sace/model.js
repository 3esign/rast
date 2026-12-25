/* Rast · 14 · Saće: najkraći zid za istu površinu.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/14-sace.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'sace',
    naslov: 'Saće: najkraći zid za istu površinu',
    parametri: [
      { id: 'k', naziv: 'Pločica k × k', vrsta: 'broj', min: 2, max: 14, korak: 1, podrazumevano: 6 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'mreze', opcije: [{ vrednost: 'mreze', naziv: 'Tri mreže' }, { vrednost: 'celija', naziv: 'Jedna ćelija i njen obim' }] }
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
  /* Broj na četiri decimale, za debljinu linije. */
  function z4(v) { return String(Math.round(v * 10000) / 10000); }
  /* Broj za ispis ispod slike: decimalni zarez. */
  function ispis(v, d) { return v.toFixed(d).replace('.', ','); }

  var PI = Math.PI, SQ3 = Math.sqrt(3);

  /* ---- funkcije modela iz ugovora ---- */

  /* Stranica pravilnog n-tougla površine A. */
  function stranica(n, A) { return Math.sqrt(4 * A * Math.tan(PI / n) / n); }
  /* Obim pravilnog n-tougla površine A. */
  function obim(n, A) { return n * stranica(n, A); }
  /* Obim kruga površine A. */
  function obimKruga(A) { return 2 * Math.sqrt(PI * A); }
  /* Zid po jedinici površine u mreži koja popunjava ravan; null za mreže koje je ne popunjavaju. */
  function zidPoPovrsini(n, A) { return (n === 3 || n === 4 || n === 6) ? obim(n, A) / (2 * A) : null; }
  /* Za koliko je obim n-tougla veći od obima kruga iste površine (ne zavisi od A). */
  function visakSaKrugom(n) { return obim(n, 1) / obimKruga(1) - 1; }

  /* Mreža k × k ćelija površine A: ćelije (temena suprotno kazaljci) i svaki zid tačno jednom. */
  function mreza(n, A, k) {
    var s = stranica(n, A), h = s * SQ3 / 2, celije = [], i, j, m, c, u;
    function P(u, v) { return { x: j * s / 2 + u * s, y: v * h }; }
    if (n === 4) {
      for (j = 0; j < k; j++) for (i = 0; i < k; i++) {
        celije.push([{ x: i * s, y: j * s }, { x: (i + 1) * s, y: j * s }, { x: (i + 1) * s, y: (j + 1) * s }, { x: i * s, y: (j + 1) * s }]);
      }
    } else if (n === 6) {
      for (j = 0; j < k; j++) for (i = 0; i < k; i++) {
        c = [];
        for (m = 0; m < 6; m++) {
          u = PI / 6 + m * PI / 3;
          c.push({ x: 2 * h * i + (j % 2) * h + s * Math.cos(u), y: 1.5 * s * j + s * Math.sin(u) });
        }
        celije.push(c);
      }
    } else if (n === 3) {
      for (j = 0; j < k; j++) for (i = 0; i < k; i++) {
        celije.push([P(i, j), P(i + 1, j), P(i + 0.5, j + 1)]);
        celije.push([P(i + 1, j), P(i + 1.5, j + 1), P(i + 0.5, j + 1)]);
      }
    }
    return { celije: celije, zidovi: zidovi(celije) };
  }

  /* Svaka ivica ćelija tačno jednom; ivice su iste kad su im krajevi bliži od 1e-7. */
  function zidovi(celije) {
    var Q = 1e-6, tacke = [], kante = {}, vidjeno = {}, zidovi = [], i, m, a, b, ia, ib, klj, niz, t, dx, dy, k;
    function indeks(t) {
      var cx = Math.floor(t.x / Q), cy = Math.floor(t.y / Q);
      for (dx = -1; dx <= 1; dx++) for (dy = -1; dy <= 1; dy++) {
        niz = kante[(cx + dx) + '|' + (cy + dy)];
        if (niz) for (k = 0; k < niz.length; k++) {
          t2 = tacke[niz[k]];
          if ((t2.x - t.x) * (t2.x - t.x) + (t2.y - t.y) * (t2.y - t.y) < 1e-14) return niz[k];
        }
      }
      klj = cx + '|' + cy;
      if (!kante[klj]) kante[klj] = [];
      kante[klj].push(tacke.length);
      tacke.push(t);
      return tacke.length - 1;
    }
    var t2;
    for (i = 0; i < celije.length; i++) {
      t = celije[i];
      for (m = 0; m < t.length; m++) {
        a = t[m]; b = t[(m + 1) % t.length];
        ia = indeks(a); ib = indeks(b);
        if (ia === ib) continue;
        klj = ia < ib ? ia + '-' + ib : ib + '-' + ia;
        if (!vidjeno[klj]) { vidjeno[klj] = true; zidovi.push([a.x, a.y, b.x, b.y]); }
      }
    }
    return zidovi;
  }

  /* ---- crtež ---- */

  /* Pravougaoni okvir skupa temena. */
  function granice(celije) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, i, m, t;
    for (i = 0; i < celije.length; i++) for (m = 0; m < celije[i].length; m++) {
      t = celije[i][m];
      if (t.x < x0) x0 = t.x; if (t.x > x1) x1 = t.x;
      if (t.y < y0) y0 = t.y; if (t.y > y1) y1 = t.y;
    }
    return { x0: x0, y0: y0, w: x1 - x0, h: y1 - y0 };
  }

  /* Zatvorena putanja kroz temena, pomerena za (ox, oy) i sa obrnutim y. */
  function putanja(tacke, ox, oy) {
    var d = '', i;
    for (i = 0; i < tacke.length; i++) d += (i ? 'L' : 'M') + z(ox + tacke[i].x) + ' ' + z(-(oy + tacke[i].y));
    return d + 'Z';
  }

  function svgMreze(k) {
    var niz = [3, 4, 6], boje = [BOJE.rdja, BOJE.more, BOJE.list], mreze = [], delovi = [], m, i, cr, g, hmax = 0, sirina = 0, razmak, margina, x, yo, d, deb, w;
    for (m = 0; m < 3; m++) { cr = mreza(niz[m], 1, k); cr.g = granice(cr.celije); mreze.push(cr); if (cr.g.h > hmax) hmax = cr.g.h; }
    razmak = hmax * 0.22; margina = hmax * 0.07;
    for (m = 0; m < 3; m++) sirina += mreze[m].g.w + (m ? razmak : 0);
    deb = (sirina + 2 * margina) / 300;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + z(-margina) + ' ' + z(-hmax - margina) + ' ' + z(sirina + 2 * margina) + ' ' + z(hmax + 2 * margina) + '" fill="none" role="img">');
    delovi.push('<title>Tri mreže ' + k + ' × ' + k + ' ćelija površine 1: trouglovi, kvadrati i šestouglovi, svaka mreža u svojoj boji, zidovi punom linijom</title>');
    x = 0;
    for (m = 0; m < 3; m++) {
      cr = mreze[m]; g = cr.g; yo = (hmax - g.h) / 2 - g.y0;
      d = '';
      for (i = 0; i < cr.celije.length; i++) d += putanja(cr.celije[i], x - g.x0, yo);
      delovi.push('<path d="' + d + '" fill="' + boje[m] + '" fill-opacity="0.16" stroke="none"/>');
      d = '';
      for (i = 0; i < cr.zidovi.length; i++) {
        w = cr.zidovi[i];
        d += 'M' + z(x - g.x0 + w[0]) + ' ' + z(-(yo + w[1])) + 'L' + z(x - g.x0 + w[2]) + ' ' + z(-(yo + w[3]));
      }
      delovi.push('<path d="' + d + '" stroke="' + boje[m] + '" stroke-width="' + z4(deb) + '"/>');
      x += g.w + razmak;
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  function svgCelija() {
    var A = 1, obimi = [obim(3, A), obim(4, A), obim(6, A), obimKruga(A)];
    var pol = [stranica(3, A) / SQ3, stranica(4, A) * Math.SQRT1_2, stranica(6, A), Math.sqrt(A / PI)];
    var razmak = 5.3, donja = -1.5, margina = 0.25, vrh = pol[0], x0 = -obimi[0] / 2;
    var W = 3 * razmak + (obimi[0] + obimi[3]) / 2, H = vrh - donja, deb = (W + 2 * margina) / 300;
    var delovi = [], i, m, cx, t, d, boja;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + z(x0 - margina) + ' ' + z(-vrh - margina) + ' ' + z(W + 2 * margina) + ' ' + z(H + 2 * margina) + '" fill="none" role="img">');
    delovi.push('<title>Trougao, kvadrat, šestougao i krug površine 1; ispod svakog je njegov obim razvijen u duž</title>');
    for (i = 0; i < 4; i++) {
      cx = i * razmak; boja = i === 3 ? BOJE.rdja : BOJE.list;
      if (i === 3) {
        delovi.push('<circle cx="' + z(cx) + '" cy="0" r="' + z(pol[3]) + '" fill="' + boja + '" fill-opacity="0.16" stroke="' + boja + '" stroke-width="' + z4(deb) + '"/>');
      } else {
        t = [];
        for (m = 0; m < 3 + i; m++) {
          d = (i === 0 ? PI / 2 : i === 1 ? PI / 4 : PI / 6) + m * 2 * PI / (3 + i);
          t.push({ x: cx + pol[i] * Math.cos(d), y: pol[i] * Math.sin(d) });
        }
        delovi.push('<path d="' + putanja(t, 0, 0) + '" fill="' + boja + '" fill-opacity="0.16" stroke="' + boja + '" stroke-width="' + z4(deb) + '"/>');
      }
      delovi.push('<line x1="' + z(cx - obimi[i] / 2) + '" y1="' + z(-donja) + '" x2="' + z(cx + obimi[i] / 2) + '" y2="' + z(-donja) + '" stroke="' + BOJE.mastilo + '" stroke-width="' + z4(deb) + '"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  function svg(p) {
    var u = uredi(p);
    if (u.prikaz === 'celija') return svgCelija();
    return svgMreze(Math.max(1, Math.round(u.k)));
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    uredi(p);
    var z6 = zidPoPovrsini(6, 1), z4 = zidPoPovrsini(4, 1);
    return [
      { naziv: 'Obim trougla (A = 1)', vrednost: ispis(obim(3, 1), 4) },
      { naziv: 'Obim kvadrata (A = 1)', vrednost: ispis(obim(4, 1), 4) },
      { naziv: 'Obim šestougla (A = 1)', vrednost: ispis(obim(6, 1), 4) },
      { naziv: 'Obim kruga (A = 1)', vrednost: ispis(obimKruga(1), 4) },
      { naziv: 'Zid po površini, šestougao', vrednost: ispis(z6, 4) },
      { naziv: 'Ušteda zida prema kvadratu (%)', vrednost: ispis((1 - z6 / z4) * 100, 2) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, stranica: stranica, obim: obim, obimKruga: obimKruga, zidPoPovrsini: zidPoPovrsini, visakSaKrugom: visakSaKrugom, mreza: mreza };
});
