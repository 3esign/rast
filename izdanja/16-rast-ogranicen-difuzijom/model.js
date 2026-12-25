/* Rast · 16 · Rast ograničen difuzijom: grane iz slučaja.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/16-rast-ogranicen-difuzijom.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'rast-ogranicen-difuzijom',
    naslov: 'Rast ograničen difuzijom: grane iz slučaja',
    parametri: [
      { id: 'cestica', naziv: 'Broj čestica', vrsta: 'broj', min: 100, max: 1500, korak: 100, podrazumevano: 800 },
      { id: 'lepljivost', naziv: 'Lepljivost', vrsta: 'broj', min: 0.2, max: 1, korak: 0.1, podrazumevano: 1 },
      { id: 'seme', naziv: 'Seme', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 3 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'klaster', opcije: [{ vrednost: 'klaster', naziv: 'Klaster' }, { vrednost: 'masa', naziv: 'Masa prema poluprečniku' }] }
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

  /* Ključ polja mreže kao broj: x · 2^23 + y (jedinstven dok je |y| < 2^22). */
  var K = 8388608;

  /* agregat({ cestica, seme, lepljivost }) → niz { x, y } po redosledu lepljenja, prvo seme. */
  function agregat(opcije) {
    var o = opcije || {};
    var cestica = o.cestica, seme = o.seme, lepljivost = o.lepljivost;
    var sqrt = Math.sqrt, imul = Math.imul, cos = Math.cos, sin = Math.sin, round = Math.round, floor = Math.floor;
    var DVA_PI = 2 * Math.PI;
    var tacke = [{ x: 0, y: 0 }];
    var klaster = new Set();
    klaster.add(0);
    var R = 0, rl, rk, x, y, nx, ny, ugao, smer, d;

    function mulberry32(a) {
      return function () {
        a |= 0; a = a + 0x6D2B79F5 | 0;
        var t = imul(a ^ a >>> 15, 1 | a);
        t = t + imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    var rnd = mulberry32(seme);

    while (tacke.length < cestica + 1) {
      rl = R + 5;
      rk = 2 * rl;
      ugao = DVA_PI * rnd();
      x = round(rl * cos(ugao));
      y = round(rl * sin(ugao));
      for (;;) {
        /* (1) dodir: izvlačenje, pa lepljenje ako je manje od lepljivosti */
        if (klaster.has(x * K + y + 1) || klaster.has(x * K + y - 1) || klaster.has(x * K + K + y) || klaster.has(x * K - K + y)) {
          if (rnd() < lepljivost) {
            klaster.add(x * K + y);
            tacke.push({ x: x, y: y });
            d = sqrt(x * x + y * y);
            if (d > R) R = d;
            break;
          }
        }
        /* (2) korak: 0 desno, 1 levo, 2 gore, 3 dole; u klaster se ne ulazi */
        smer = floor(4 * rnd());
        nx = smer === 0 ? x + 1 : smer === 1 ? x - 1 : x;
        ny = smer === 2 ? y + 1 : smer === 3 ? y - 1 : y;
        if (!klaster.has(nx * K + ny)) { x = nx; y = ny; }
        /* (3) predaleko: novo puštanje na istom krugu */
        if (sqrt(x * x + y * y) > rk) {
          ugao = DVA_PI * rnd();
          x = round(rl * cos(ugao));
          y = round(rl * sin(ugao));
        }
      }
    }
    return tacke;
  }

  /* Najveće √(x² + y²) u nizu tačaka. */
  function domet(tacke) {
    var naj = 0, i, t, d;
    for (i = 0; i < tacke.length; i++) {
      t = tacke[i];
      d = Math.sqrt(t.x * t.x + t.y * t.y);
      if (d > naj) naj = d;
    }
    return naj;
  }

  /* Broj tačaka sa √(x² + y²) ≤ r. */
  function masa(tacke, r) {
    var n = 0, i, t;
    for (i = 0; i < tacke.length; i++) {
      t = tacke[i];
      if (Math.sqrt(t.x * t.x + t.y * t.y) <= r) n++;
    }
    return n;
  }

  /* Nagib prave kroz (ln r, ln masa) za cele r od 2 do floor(domet / 2); 0 ako ih je manje od tri. */
  function dimenzija(tacke) {
    var rmax = Math.floor(domet(tacke) / 2);
    var n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, r, lx, ly;
    for (r = 2; r <= rmax; r++) {
      lx = Math.log(r);
      ly = Math.log(masa(tacke, r));
      n++;
      sx += lx; sy += ly; sxx += lx * lx; sxy += lx * ly;
    }
    if (n < 3) return 0;
    return (n * sxy - sx * sy) / (n * sxx - sx * sx);
  }

  /* Broj sa decimalnim zarezom i najviše dve decimale. */
  function br(v) { return String(Math.round(v * 100) / 100).replace('.', ','); }

  /* Klaster: svaka čestica je kvadrat 1 × 1 mreže, razmera uklopljena u viewBox, seme u sredini. */
  function crtajKlaster(tacke, delovi) {
    var n = tacke.length, naj = 0, s, i, d, t, deo;
    var boje = [BOJE.mastilo, BOJE.list, BOJE.mahovina, BOJE.oker, BOJE.rdja];
    var grupe = [[], [], [], [], []];
    for (i = 0; i < n; i++) {
      t = tacke[i];
      if (Math.abs(t.x) > naj) naj = Math.abs(t.x);
      if (Math.abs(t.y) > naj) naj = Math.abs(t.y);
    }
    s = 47 / Math.max(naj, 1);
    for (i = 0; i < n; i++) {
      t = tacke[i];
      deo = Math.min(4, Math.floor(i * 5 / n));
      grupe[deo].push('<rect x="' + z(t.x * s - s / 2) + '" y="' + z(-t.y * s - s / 2) + '" width="' + z(s) + '" height="' + z(s) + '"/>');
    }
    for (d = 0; d < 5; d++) {
      if (grupe[d].length) delovi.push('<g fill="' + boje[d] + '">' + grupe[d].join('') + '</g>');
    }
  }

  /* Masa: log-log tačke (ln r, ln masa), prava nagiba dimenzija i tanke prave nagiba 1 i 2. */
  function crtajMasu(tacke, delovi) {
    var R = domet(tacke), n = tacke.length;
    var rmax = Math.max(1, Math.floor(R)), rreg = Math.floor(R / 2);
    var lx = Math.log(rmax), ly = Math.log(n);
    var sx = lx > 0 ? 88 / lx : 1, sy = ly > 0 ? 80 / ly : 1;
    var X = function (v) { return -44 + v * sx; };
    var Y = function (v) { return 40 - v * sy; };
    var tackeLinije = [], r, k, x1, y1, x2, y2, xs, ys, D, m;

    /* ose */
    delovi.push('<g stroke="' + BOJE.pepeo + '" stroke-width="0.6">');
    delovi.push('<line x1="-44" y1="40" x2="44" y2="40"/>');
    delovi.push('<line x1="-44" y1="40" x2="-44" y2="-40"/>');
    delovi.push('</g>');

    /* tanke prave nagiba 1 i 2 kroz ishodište, odsečene na ivicama polja */
    delovi.push('<g stroke="' + BOJE.pepeo + '" stroke-width="0.5">');
    for (k = 1; k <= 2; k++) {
      x2 = Math.min(lx, ly / k);
      delovi.push('<line x1="' + z(X(0)) + '" y1="' + z(Y(0)) + '" x2="' + z(X(x2)) + '" y2="' + z(Y(k * x2)) + '"/>');
    }
    delovi.push('</g>');

    /* tačke (ln r, ln masa) za r = 1 … floor(domet) */
    for (r = 1; r <= rmax; r++) tackeLinije.push(z(X(Math.log(r))) + ',' + z(Y(Math.log(masa(tacke, r)))));
    delovi.push('<polyline points="' + tackeLinije.join(' ') + '" stroke="' + BOJE.mastilo + '" stroke-width="1.2"/>');

    /* prava nagiba dimenzija kroz sredinu tačaka regresije, od ln 2 do ln floor(domet / 2) */
    if (rreg >= 2) {
      xs = 0; ys = 0; m = 0;
      for (r = 2; r <= rreg; r++) { xs += Math.log(r); ys += Math.log(masa(tacke, r)); m++; }
      xs /= m; ys /= m;
      D = dimenzija(tacke);
      x1 = Math.log(2); x2 = Math.log(rreg);
      y1 = ys + D * (x1 - xs); y2 = ys + D * (x2 - xs);
      delovi.push('<line x1="' + z(X(x1)) + '" y1="' + z(Y(y1)) + '" x2="' + z(X(x2)) + '" y2="' + z(Y(y2)) + '" stroke="' + BOJE.rdja + '" stroke-width="1.2"/>');
    }
  }

  function svg(p) {
    var u = uredi(p), delovi = [], tacke;
    tacke = agregat({ cestica: Math.round(u.cestica), seme: u.seme, lepljivost: u.lepljivost });
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" fill="none" role="img">');
    if (u.prikaz === 'masa') {
      delovi.push('<title>Masa prema poluprečniku: klaster od ' + u.cestica + ' čestica, lepljivost ' + br(u.lepljivost) + ', seme ' + u.seme + '</title>');
      crtajMasu(tacke, delovi);
    } else {
      delovi.push('<title>Klaster od ' + u.cestica + ' čestica, lepljivost ' + br(u.lepljivost) + ', seme ' + u.seme + '</title>');
      crtajKlaster(tacke, delovi);
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Broj čestica, najveći poluprečnik, dimenzija, masa unutar polovine dometa i njen udeo. */
  function ocitaj(p) {
    var u = uredi(p);
    var tacke = agregat({ cestica: Math.round(u.cestica), seme: u.seme, lepljivost: u.lepljivost });
    var R = domet(tacke), unutra = masa(tacke, R / 2);
    return [
      { naziv: 'Broj čestica', vrednost: String(tacke.length - 1) },
      { naziv: 'Najveći poluprečnik', vrednost: br(R) },
      { naziv: 'Dimenzija', vrednost: br(dimenzija(tacke)) },
      { naziv: 'Masa unutar polovine dometa', vrednost: String(unutra) },
      { naziv: 'Udeo mase unutar polovine dometa', vrednost: br(unutra / tacke.length) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, agregat: agregat, domet: domet, masa: masa, dimenzija: dimenzija };
});
