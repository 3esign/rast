/* Rast · 20 · Krošnja kolonizacijom prostora: grane koje traže mesto.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/20-krosnja.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Parametri izdanja: n, dr, dk, e, koraka, seme i prikaz. */
  var meta = {
    slug: 'krosnja',
    naslov: 'Krošnja kolonizacijom prostora: grane koje traže mesto',
    parametri: [
      { id: 'n', naziv: 'Broj tačaka', vrsta: 'broj', min: 100, max: 600, korak: 50, podrazumevano: 300 },
      { id: 'dr', naziv: 'Domet uticaja', vrsta: 'broj', min: 0.4, max: 1.2, korak: 0.1, podrazumevano: 0.7 },
      { id: 'dk', naziv: 'Rastojanje ubijanja', vrsta: 'broj', min: 0.08, max: 0.3, korak: 0.02, podrazumevano: 0.14 },
      { id: 'e', naziv: 'Stepen pravila cevi', vrsta: 'broj', min: 1, max: 4, korak: 0.5, podrazumevano: 2 },
      { id: 'koraka', naziv: 'Najviše koraka', vrsta: 'broj', min: 10, max: 300, korak: 10, podrazumevano: 300 },
      { id: 'seme', naziv: 'Seme', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 7 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'krosnja', opcije: [{ vrednost: 'krosnja', naziv: 'Krošnja' }, { vrednost: 'tacke', naziv: 'Tačke' }] }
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

  /* U petljama: Math je spor u izolovanom okruženju provere. */
  var sqrt = Math.sqrt, pow = Math.pow;

  /* Fiksne vrednosti izdanja. */
  var D_KORAK = 0.05, DEBLO = 28, POLUA = 1.5, POLUB = 1.3, SREDISTE = 2.4;

  /* Jedini izvor slučaja u modelu. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }

  /* Oblak od n tačaka, ravnomerno po površini elipse sa središtem (0, cy). */
  function oblak(q) {
    var n = q.n, a = q.a, b = q.b, cy = q.cy, tacke = [], rnd = mulberry32(q.seme), i, g, r;
    for (i = 0; i < n; i++) {
      g = 2 * Math.PI * rnd();
      r = sqrt(rnd());
      tacke.push({ x: a * r * Math.cos(g), y: cy + b * r * Math.sin(g) });
    }
    return tacke;
  }

  /* Zadato deblo: m + 1 čvorova od (0, 0) naviše, korak D. */
  function stablo(m, D) {
    var cvorovi = [], k;
    for (k = 0; k <= m; k++) cvorovi.push({ x: 0, y: k * D, roditelj: k - 1 });
    return cvorovi;
  }

  /* Početno stanje: kopija čvorova i kopije tačaka kojima nijedan čvor nije bliži od dk. */
  function pocetak(tacke, cvorovi, dk) {
    var c = [], t = [], i, j, dx, dy, d2 = dk * dk, ok, p;
    for (i = 0; i < cvorovi.length; i++) c.push({ x: cvorovi[i].x, y: cvorovi[i].y, roditelj: cvorovi[i].roditelj });
    for (i = 0; i < tacke.length; i++) {
      p = tacke[i];
      ok = true;
      for (j = 0; j < c.length; j++) {
        dx = p.x - c[j].x; dy = p.y - c[j].y;
        if (dx * dx + dy * dy < d2) { ok = false; break; }
      }
      if (ok) t.push({ x: p.x, y: p.y });
    }
    return { cvorovi: c, tacke: t };
  }

  /* Jedan korak: pridruživanje, rast, ubijanje. Ulaz se ne menja. */
  function korak(stanje, q) {
    var D = q.D, dr2 = q.dr * q.dr, dk2 = q.dk * q.dk, pol = 0.25 * D * D;
    var stari = stanje.cvorovi, tacke = stanje.tacke, n = stari.length, m = tacke.length;
    var zx = [], zy = [], dodati = [], svi = [], zive = [];
    var i, j, k, px, py, dx, dy, d2, d, naj, najd, ax, ay, s, x, y, ok;

    for (j = 0; j < n; j++) { zx.push(0); zy.push(0); }

    /* 1. Pridruživanje: svaka tačka privlači samo najbliži čvor, i to samo u dometu dr. */
    for (i = 0; i < m; i++) {
      px = tacke[i].x; py = tacke[i].y;
      naj = -1; najd = Infinity;
      for (j = 0; j < n; j++) {
        dx = px - stari[j].x; dy = py - stari[j].y;
        d2 = dx * dx + dy * dy;
        if (d2 < najd) { najd = d2; naj = j; }
      }
      if (naj >= 0 && najd < dr2 && najd > 0) {
        d = sqrt(najd);
        zx[naj] += (px - stari[naj].x) / d;
        zy[naj] += (py - stari[naj].y) / d;
      }
    }

    /* 2. Rast: svi čvorovi rastu iz starog stanja; zauzet položaj (bliži od D/2 starom čvoru) se preskače. */
    for (j = 0; j < n; j++) {
      ax = zx[j]; ay = zy[j];
      s = sqrt(ax * ax + ay * ay);
      if (s < 0.2) continue;
      x = stari[j].x + D * ax / s;
      y = stari[j].y + D * ay / s;
      ok = true;
      for (k = 0; k < n; k++) {
        dx = x - stari[k].x; dy = y - stari[k].y;
        if (dx * dx + dy * dy < pol) { ok = false; break; }
      }
      if (ok) dodati.push({ x: x, y: y, roditelj: j });
    }

    for (j = 0; j < n; j++) svi.push({ x: stari[j].x, y: stari[j].y, roditelj: stari[j].roditelj });
    for (j = 0; j < dodati.length; j++) svi.push(dodati[j]);

    /* 3. Ubijanje: tek posle rasta, tačka nestaje ako joj je bilo koji čvor bliži od dk. */
    for (i = 0; i < m; i++) {
      px = tacke[i].x; py = tacke[i].y;
      ok = true;
      for (k = 0; k < svi.length; k++) {
        dx = px - svi[k].x; dy = py - svi[k].y;
        if (dx * dx + dy * dy < dk2) { ok = false; break; }
      }
      if (ok) zive.push({ x: px, y: py });
    }

    return { cvorovi: svi, tacke: zive };
  }

  /* Rast dok ima živih tačaka, dok koraka ne dostigne maxKoraka i dok korak dodaje čvor. */
  function raste(tacke, cvorovi, q) {
    var s = pocetak(tacke, cvorovi, q.dk), koraka = 0, pre;
    while (s.tacke.length > 0 && koraka < q.maxKoraka) {
      pre = s.cvorovi.length;
      s = korak(s, q);
      if (s.cvorovi.length === pre) break;
      koraka++;
    }
    return { cvorovi: s.cvorovi, tacke: s.tacke, koraka: koraka };
  }

  /* Pravilo cevi: list ima prečnik r0, grana (zbir r_dece^e)^(1/e). Od poslednjeg čvora ka prvom. */
  function precnik(cvorovi, q) {
    var r0 = q.r0, e = q.e, n = cvorovi.length, stepen = [], r = [], i, j, v, ima;
    for (i = 0; i < n; i++) stepen.push(0);
    for (i = n - 1; i >= 0; i--) {
      v = 0; ima = false;
      for (j = i + 1; j < n; j++) {
        if (cvorovi[j].roditelj === i) { v += stepen[j]; ima = true; }
      }
      if (ima) { r[i] = pow(v, 1 / e); stepen[i] = v; }
      else { r[i] = r0; stepen[i] = pow(r0, e); }
    }
    return r;
  }

  /* Ceo model za zadate parametre; račun se pamti za poslednje parametre (svg i ocitaj ga traže isti). */
  var kes = { kljuc: '', vrednost: null };
  function izracunaj(u) {
    var kljuc = [u.n, u.dr, u.dk, u.e, u.koraka, u.seme].join('|'), tacke, s;
    if (kes.kljuc === kljuc && kes.vrednost) return kes.vrednost;
    tacke = oblak({ n: Math.round(u.n), seme: Math.round(u.seme), a: POLUA, b: POLUB, cy: SREDISTE });
    s = raste(tacke, stablo(DEBLO, D_KORAK), { D: D_KORAK, dr: u.dr, dk: u.dk, maxKoraka: Math.round(u.koraka) });
    kes.kljuc = kljuc;
    kes.vrednost = { tacke: tacke, cvorovi: s.cvorovi, zive: s.tacke, precnici: precnik(s.cvorovi, { r0: 1, e: u.e }) };
    return kes.vrednost;
  }

  /* Slika: elipsa krune, tlo, tačke oblaka, grane (od poslednjeg čvora ka prvom) i vrhovi u prikazu krošnje. */
  function svg(p) {
    var u = uredi(p), m = izracunaj(u), delovi = [], tacke = m.tacke, zive = m.zive, cvorovi = m.cvorovi, n = cvorovi.length;
    var deca = [], i, j = 0, g, q, c, r, roditelj, ziva, prikazTacaka = u.prikaz === 'tacke';
    var X = function (x) { return 425 + 250 * x; }, Y = function (y) { return (3.85 - y) * 250; };

    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 1000" fill="none" role="img">');
    delovi.push('<title>Krošnja izrasla prema oblaku od ' + Math.round(u.n) + ' tačaka: domet ' + z(u.dr).replace('.', ',') +
      ', rastojanje ubijanja ' + z(u.dk).replace('.', ',') + ', stepen ' + z(u.e).replace('.', ',') + ', najviše ' +
      Math.round(u.koraka) + ' koraka, seme ' + Math.round(u.seme) + ', prikaz ' + (prikazTacaka ? 'tačke' : 'krošnja') + '</title>');

    q = [];
    for (i = 0; i < 72; i++) {
      g = 2 * Math.PI * i / 72;
      q.push(z(X(POLUA * Math.cos(g))) + ',' + z(Y(SREDISTE + POLUB * Math.sin(g))));
    }
    delovi.push('<polygon points="' + q.join(' ') + '" fill="' + BOJE.mahovina + '" fill-opacity="0.22" stroke="' + BOJE.mahovina + '" stroke-width="2" stroke-dasharray="8 8"/>');
    delovi.push('<line x1="' + z(X(-1.7)) + '" y1="' + z(Y(0)) + '" x2="' + z(X(1.7)) + '" y2="' + z(Y(0)) + '" stroke="' + BOJE.pepeo + '" stroke-width="3"/>');

    for (i = 0; i < tacke.length; i++) {
      q = tacke[i];
      ziva = j < zive.length && zive[j].x === q.x && zive[j].y === q.y;
      if (ziva) j++;
      delovi.push('<circle cx="' + z(X(q.x)) + '" cy="' + z(Y(q.y)) + '" r="' + (ziva ? '4' : '2.5') + '" fill="' + (ziva ? BOJE.oker : BOJE.pepeo) + '"/>');
    }

    for (i = 1; i < n; i++) deca[cvorovi[i].roditelj] = true;
    for (i = n - 1; i >= 1; i--) {
      c = cvorovi[i];
      roditelj = cvorovi[c.roditelj];
      r = prikazTacaka ? '2.5' : z(Math.min(18, 1.4 + 1.2 * m.precnici[i]));
      delovi.push('<line x1="' + z(X(roditelj.x)) + '" y1="' + z(Y(roditelj.y)) + '" x2="' + z(X(c.x)) + '" y2="' + z(Y(c.y)) +
        '" stroke="' + (deca[i] ? BOJE.mastilo : BOJE.list) + '" stroke-width="' + r + '" stroke-linecap="round"/>');
    }

    if (!prikazTacaka) {
      for (i = 1; i < n; i++) {
        if (!deca[i]) delovi.push('<circle cx="' + z(X(cvorovi[i].x)) + '" cy="' + z(Y(cvorovi[i].y)) + '" r="4.5" fill="' + BOJE.list + '"/>');
      }
    }

    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Brojevi ispod slike: čvorovi, vrhovi, račvanja, visina, širina, debljina debla. */
  function ocitaj(p) {
    var u = uredi(p), m = izracunaj(u), c = m.cvorovi, n = c.length, deca = [], vrhovi = 0, racvanja = 0, i;
    var maxY = -Infinity, minX = Infinity, maxX = -Infinity;
    function br(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }
    for (i = 1; i < n; i++) deca[c[i].roditelj] = (deca[c[i].roditelj] || 0) + 1;
    for (i = 0; i < n; i++) {
      if (c[i].y > maxY) maxY = c[i].y;
      if (c[i].x < minX) minX = c[i].x;
      if (c[i].x > maxX) maxX = c[i].x;
      if (i > 0 && !deca[i]) vrhovi++;
      if (deca[i] >= 2) racvanja++;
    }
    return [
      { naziv: 'Čvorova grana', vrednost: String(n) },
      { naziv: 'Vrhova', vrednost: String(vrhovi) },
      { naziv: 'Račvanja', vrednost: String(racvanja) },
      { naziv: 'Visina krošnje', vrednost: br(maxY) },
      { naziv: 'Širina krošnje', vrednost: br(maxX - minX) },
      { naziv: 'Debljina debla', vrednost: m.precnici[0].toFixed(2).replace('.', ',') }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, oblak: oblak, stablo: stablo, pocetak: pocetak, korak: korak, raste: raste, precnik: precnik };
});
