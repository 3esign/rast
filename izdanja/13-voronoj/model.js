/* Rast · 13 · Voronojeve ćelije: prostor podeljen po blizini.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/13-voronoj.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Okvir je uvek 16 × 10. */
  var OKVIR = { w: 16, h: 10 };

  var meta = {
    slug: 'voronoj',
    naslov: 'Voronojeve ćelije: prostor podeljen po blizini',
    parametri: [
      { id: 'n', naziv: 'Broj mesta', vrsta: 'broj', min: 3, max: 60, korak: 1, podrazumevano: 24 },
      { id: 'seme', naziv: 'Seme', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 7 },
      { id: 'lloyd', naziv: 'Lojdovi koraci', vrsta: 'broj', min: 0, max: 12, korak: 1, podrazumevano: 0 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'celije', opcije: [
        { vrednost: 'celije', naziv: 'Ćelije' },
        { vrednost: 'putanje', naziv: 'Putanje mesta' }
      ] }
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

  /* Generator iz ugovora. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }

  /* n mesta u pravougaoniku: prvo x, pa y, iz istog generatora. */
  function mesta(o) {
    var n = o.n, w = o.w, h = o.h, rnd = mulberry32(o.seme), s = [], i, x, y;
    for (i = 0; i < n; i++) {
      x = rnd() * w;
      y = rnd() * h;
      s.push({ x: x, y: y });
    }
    return s;
  }

  /* Površina po vezicama; pozitivna za temena suprotno kazaljci. */
  function povrsina(m) {
    var s = 0, n = m.length, i, a, b;
    for (i = 0; i < n; i++) {
      a = m[i]; b = m[(i + 1) % n];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  }

  /* Težište po vezicama (ne srednja vrednost temena). */
  function tezista(m) {
    var n = m.length, s = 0, tx = 0, ty = 0, x = 0, y = 0, i, a, b, k;
    for (i = 0; i < n; i++) { x += m[i].x; y += m[i].y; }
    for (i = 0; i < n; i++) {
      a = m[i]; b = m[(i + 1) % n];
      k = a.x * b.y - b.x * a.y;
      s += k; tx += (a.x + b.x) * k; ty += (a.y + b.y) * k;
    }
    if (Math.abs(s) < 1e-14) return { x: n ? x / n : 0, y: n ? y / n : 0 };
    return { x: tx / (3 * s), y: ty / (3 * s) };
  }

  /* Poluravan a·x + b·y ≤ c: zadržava deo mnogougla, suprotno kazaljci. */
  function seci(pol, a, b, c) {
    var izlaz = [], n = pol.length, i, p, q, dp, dq, t;
    for (i = 0; i < n; i++) {
      p = pol[i]; q = pol[(i + 1) % n];
      dp = a * p.x + b * p.y - c;
      dq = a * q.x + b * q.y - c;
      if (dp <= 0) izlaz.push(p);
      if ((dp < 0 && dq > 0) || (dp > 0 && dq < 0)) {
        t = dp / (dp - dq);
        izlaz.push({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t });
      }
    }
    return izlaz;
  }

  /* Izbacuje uzastopna temena bliža od 1e-9 (i poslednje od prvog). */
  function ocisti(pol) {
    var izlaz = [], n = pol.length, i, p, q, dx, dy;
    for (i = 0; i < n; i++) {
      p = pol[i];
      if (izlaz.length) {
        q = izlaz[izlaz.length - 1];
        dx = p.x - q.x; dy = p.y - q.y;
        if (dx * dx + dy * dy < 1e-18) continue;
      }
      izlaz.push(p);
    }
    while (izlaz.length > 1) {
      p = izlaz[0]; q = izlaz[izlaz.length - 1];
      dx = p.x - q.x; dy = p.y - q.y;
      if (dx * dx + dy * dy < 1e-18) izlaz.pop(); else break;
    }
    return izlaz;
  }

  /* Ćelija mesta i: pravougaonik isečen poluravnima (sⱼ − sᵢ)·q ≤ (|sⱼ|² − |sᵢ|²)/2. */
  function celija(i, mesta, okvir) {
    var w = okvir.w, h = okvir.h, si = mesta[i], sj, a, b, c, j;
    var pol = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }];
    for (j = 0; j < mesta.length; j++) {
      if (j === i) continue;
      sj = mesta[j];
      a = sj.x - si.x; b = sj.y - si.y;
      c = (sj.x * sj.x + sj.y * sj.y - si.x * si.x - si.y * si.y) / 2;
      pol = seci(pol, a, b, c);
      if (pol.length < 3) break;
    }
    return ocisti(pol);
  }

  /* Indeks najbližeg mesta; pri jednakosti manji indeks. */
  function najblizi(q, mesta) {
    var naj = -1, d = Infinity, i, dx, dy, dd;
    for (i = 0; i < mesta.length; i++) {
      dx = q.x - mesta[i].x; dy = q.y - mesta[i].y;
      dd = dx * dx + dy * dy;
      if (dd < d) { d = dd; naj = i; }
    }
    return naj;
  }

  /* E = Σᵢ ∫ |q − sᵢ|² dA: trouglovi iz temena 0 svake ćelije. */
  function energija(mesta, okvir) {
    var e = 0, i, k, pol, s, a, b, c, ax, ay, bx, by, cx, cy, sx, sy, p;
    for (i = 0; i < mesta.length; i++) {
      pol = celija(i, mesta, okvir);
      if (pol.length < 3) continue;
      s = mesta[i];
      a = pol[0];
      ax = a.x - s.x; ay = a.y - s.y;
      for (k = 1; k + 1 < pol.length; k++) {
        b = pol[k]; c = pol[k + 1];
        bx = b.x - s.x; by = b.y - s.y;
        cx = c.x - s.x; cy = c.y - s.y;
        p = ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2;
        sx = ax + bx + cx; sy = ay + by + cy;
        e += p / 12 * (ax * ax + ay * ay + bx * bx + by * by + cx * cx + cy * cy + sx * sx + sy * sy);
      }
    }
    return e;
  }

  /* Lojdov korak: svako mesto u težište svoje ćelije, istim redom. */
  function lloyd(mesta, okvir) {
    var izlaz = [], i, pol;
    for (i = 0; i < mesta.length; i++) {
      pol = celija(i, mesta, okvir);
      izlaz.push(pol.length ? tezista(pol) : { x: mesta[i].x, y: mesta[i].y });
    }
    return izlaz;
  }

  /* Ceo proračun slike: mesta kroz korake, ćelije na kraju, energija na početku i na kraju. */
  function izracunaj(u) {
    var n = Math.round(u.n), koraka = Math.round(u.lloyd);
    var s = mesta({ n: n, seme: Math.round(u.seme), w: OKVIR.w, h: OKVIR.h });
    var e0 = energija(s, OKVIR), putanja = [s], poligoni = [], i, k, pol;
    for (k = 0; k < koraka; k++) { s = lloyd(s, OKVIR); putanja.push(s); }
    var e1 = energija(s, OKVIR);
    for (i = 0; i < s.length; i++) poligoni.push(celija(i, s, OKVIR));
    return { n: n, koraka: koraka, putanja: putanja, mesta: s, poligoni: poligoni, e0: e0, e1: e1 };
  }

  /* Boja ćelije po broju strana: ≤ 4, 5, 6, ≥ 7. */
  function bojaStrana(k) {
    return k <= 4 ? BOJE.more : k === 5 ? BOJE.mahovina : k === 6 ? BOJE.oker : BOJE.rdja;
  }

  /* Tačke mnogougla za sliku: y ide nadole, pa se matematičko y obrne. */
  function tacke(pol) {
    var t = [], i;
    for (i = 0; i < pol.length; i++) t.push(z(pol[i].x) + ',' + z(-pol[i].y));
    return t.join(' ');
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  function svg(p) {
    var u = uredi(p), r = izracunaj(u), delovi = [], i, k, pol, s, a, b, put;
    var W = OKVIR.w, H = OKVIR.h;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-0.8 ' + z(-H - 0.8) + ' ' + z(W + 1.6) + ' ' + z(H + 1.6) + '" fill="none" role="img">');
    delovi.push('<title>Voronojeve ćelije u pravougaoniku 16 × 10: ' + r.n + ' mesta, seme ' + Math.round(u.seme) + ', ' +
      r.koraka + ' Lojdovih koraka, prikaz ' + (u.prikaz === 'putanje' ? 'putanja mesta' : 'ćelija') + '</title>');
    delovi.push('<rect x="0" y="' + z(-H) + '" width="' + z(W) + '" height="' + z(H) + '" fill="' + BOJE.papir + '"/>');
    if (u.prikaz === 'putanje') {
      for (i = 0; i < r.poligoni.length; i++) {
        pol = r.poligoni[i];
        if (pol.length < 3) continue;
        delovi.push('<polygon points="' + tacke(pol) + '" fill="' + BOJE.slama + '" fill-opacity="0.22" stroke="' + BOJE.pepeo + '" stroke-width="0.05"/>');
      }
      for (i = 0; i < r.n; i++) {
        put = [];
        for (k = 0; k < r.putanja.length; k++) {
          s = r.putanja[k][i];
          put.push(z(s.x) + ',' + z(-s.y));
        }
        if (put.length > 1) delovi.push('<polyline points="' + put.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="0.07"/>');
      }
      for (i = 0; i < r.n; i++) {
        a = r.putanja[0][i];
        delovi.push('<circle cx="' + z(a.x) + '" cy="' + z(-a.y) + '" r="0.3" stroke="' + BOJE.rdja + '" stroke-width="0.07"/>');
      }
      for (i = 0; i < r.n; i++) {
        b = r.mesta[i];
        delovi.push('<circle cx="' + z(b.x) + '" cy="' + z(-b.y) + '" r="0.14" fill="' + BOJE.rdja + '"/>');
      }
    } else {
      for (i = 0; i < r.poligoni.length; i++) {
        pol = r.poligoni[i];
        if (pol.length < 3) continue;
        delovi.push('<polygon points="' + tacke(pol) + '" fill="' + bojaStrana(pol.length) + '" fill-opacity="0.4" stroke="' + BOJE.mastilo + '" stroke-width="0.06"/>');
      }
      for (i = 0; i < r.n; i++) {
        s = r.mesta[i];
        delovi.push('<circle cx="' + z(s.x) + '" cy="' + z(-s.y) + '" r="0.14" fill="' + BOJE.mastilo + '"/>');
      }
    }
    delovi.push('<rect x="0" y="' + z(-H) + '" width="' + z(W) + '" height="' + z(H) + '" stroke="' + BOJE.mastilo + '" stroke-width="0.14"/>');
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Broj na zadat broj decimala, sa decimalnim zarezom. */
  function br(v, d) {
    var t = String(Math.round(v * Math.pow(10, d)) / Math.pow(10, d));
    if (t.indexOf('e') >= 0) t = v.toFixed(d);
    return t.replace('.', ',');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), r = izracunaj(u), sest = 0, i;
    for (i = 0; i < r.poligoni.length; i++) if (r.poligoni[i].length === 6) sest++;
    return [
      { naziv: 'Broj ćelija', vrednost: String(r.n) },
      { naziv: 'Srednja površina', vrednost: br(OKVIR.w * OKVIR.h / r.n, 2) },
      { naziv: 'Energija na početku', vrednost: br(r.e0, 2) },
      { naziv: 'Energija na kraju', vrednost: br(r.e1, 2) },
      { naziv: 'Odnos kraj/početak', vrednost: br(r.e0 > 0 ? r.e1 / r.e0 : 0, 3) },
      { naziv: 'Šestostrane ćelije', vrednost: String(sest) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    mesta: mesta, povrsina: povrsina, tezista: tezista, celija: celija,
    najblizi: najblizi, energija: energija, lloyd: lloyd
  };
});
