/* Rast · 11 · Grej–Skotov model: pege koje se dele.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/11-grej-skot.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'grej-skot',
    naslov: 'Grej–Skotov model: pege koje se dele',
    parametri: [
      { id: 'F', naziv: 'Dovod F', vrsta: 'broj', min: 0.01, max: 0.07, korak: 0.001, podrazumevano: 0.037 },
      { id: 'k', naziv: 'Odvod k', vrsta: 'broj', min: 0.04, max: 0.07, korak: 0.001, podrazumevano: 0.065 },
      { id: 'velicina', naziv: 'Veličina mreže', vrsta: 'broj', min: 24, max: 64, korak: 4, podrazumevano: 48 },
      { id: 'koraka', naziv: 'Koraka', vrsta: 'broj', min: 500, max: 10000, korak: 500, podrazumevano: 6000 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'sara', opcije: [{ vrednost: 'sara', naziv: 'Šara v' }, { vrednost: 'mapa', naziv: 'Mapa F–k' }] }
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

  /* Broj za tekst: decimalni zarez. */
  function br(x, d) { return String(Number(x.toFixed(d))).replace('.', ','); }

  /* --- Funkcije modela iz ugovora (ne ograničavaju parametre). --- */

  /* Kriva u ravni F–k: k = √F/2 − F. Ispod nje postoje tri stanja, iznad samo (1, 0). */
  function granica(F) {
    return Math.sqrt(F) / 2 - F;
  }

  /* Stanja: uvek (1, 0); uz to gornje i donje netrivijalno kad je diskriminanta D ≥ 0. */
  function ravnoteze(p) {
    var F = p.F, k = p.k, s = F + k, D = 1 - 4 * s * s / F, out = [{ u: 1, v: 0 }], r, u1, u2;
    if (D >= 0) {
      r = Math.sqrt(D);
      u1 = (1 + r) / 2;
      u2 = (1 - r) / 2;
      out.push({ u: u1, v: s / u1 });
      out.push({ u: u2, v: s / u2 });
    }
    return out;
  }

  /* Izvodi reakcija po u i v: [[fu, fv], [gu, gv]]. */
  function jakobijan(p) {
    var F = p.F, k = p.k, u = p.u, v = p.v;
    return [[-v * v - F, -2 * u * v], [v * v, 2 * u * v - (F + k)]];
  }

  /* Najveći realni deo sopstvene vrednosti matrice J − q²·diag(Du, Dv). */
  function rast(q, p) {
    var J = jakobijan(p), qq = q * q;
    var a = J[0][0] - qq * p.Du, b = J[0][1], c = J[1][0], d = J[1][1] - qq * p.Dv;
    var s = (a - d) / 2, disk = s * s + b * c;
    return (a + d) / 2 + (disk > 0 ? Math.sqrt(disk) : 0);
  }

  /* Jedan Ojlerov korak na mreži n × n, indeks i = y·n + x, periodične ivice, Laplasijan iz pet tačaka. */
  function korak(u, v, p) {
    var n = p.n, F = p.F, k = p.k, Du = p.Du, Dv = p.Dv, dt = p.dt, ih2 = 1 / (p.h * p.h);
    var m = n * n, nu = new Array(m), nv = new Array(m), x, y, i, l, r, g, d, uu, vv;
    for (y = 0; y < n; y++) {
      g = ((y + n - 1) % n) * n;
      d = ((y + 1) % n) * n;
      for (x = 0; x < n; x++) {
        l = y * n + (x + n - 1) % n;
        r = y * n + (x + 1) % n;
        i = y * n + x;
        uu = u[i];
        vv = v[i];
        nu[i] = uu + dt * (Du * (u[l] + u[r] + u[g + x] + u[d + x] - 4 * uu) * ih2 - uu * vv * vv + F * (1 - uu));
        nv[i] = vv + dt * (Dv * (v[l] + v[r] + v[g + x] + v[d + x] - 4 * vv) * ih2 + uu * vv * vv - (F + k) * vv);
      }
    }
    return { u: nu, v: nv };
  }

  /* Polje posle `koraka` koraka; za 0 vraća kopiju početka. */
  function simuliraj(p) {
    var m = p.n * p.n, u = new Array(m), v = new Array(m), i, s;
    for (i = 0; i < m; i++) {
      u[i] = p.u0 ? p.u0[i] : 1;
      v[i] = p.v0 ? p.v0[i] : 0;
    }
    for (i = 0; i < p.koraka; i++) {
      s = korak(u, v, p);
      u = s.u;
      v = s.v;
    }
    return { u: u, v: v };
  }

  /* --- Slika --- */

  /* Deterministički heš u [−1, 1): isti indeks i seme daju uvek isti broj. */
  function hes(i, seme) {
    var x = (Math.imul(i + 1, 2654435761) ^ Math.imul(seme + 7, 40503)) >>> 0;
    x ^= x >>> 15;
    x = Math.imul(x, 2246822519) >>> 0;
    x ^= x >>> 13;
    x = Math.imul(x, 3266489917) >>> 0;
    x ^= x >>> 16;
    return x / 2147483648 - 1;
  }

  /* Početak šare: (1, 0), pet kvadrata 5 × 5 sa (0,5; 0,25), pa poremećaj 0,01·h. */
  function seme(n) {
    var m = n * n, u = new Array(m), v = new Array(m), i, j, c, cx, cy, x, y;
    var centri = [[0.5, 0.5], [0.2, 0.25], [0.8, 0.3], [0.3, 0.8], [0.75, 0.75]];
    for (i = 0; i < m; i++) { u[i] = 1; v[i] = 0; }
    for (c = 0; c < centri.length; c++) {
      cx = Math.round(centri[c][0] * n);
      cy = Math.round(centri[c][1] * n);
      for (j = -2; j <= 2; j++) {
        for (i = -2; i <= 2; i++) {
          x = (cx + i + n) % n;
          y = (cy + j + n) % n;
          u[y * n + x] = 0.5;
          v[y * n + x] = 0.25;
        }
      }
    }
    for (i = 0; i < m; i++) {
      u[i] += 0.01 * hes(i, 1);
      v[i] = Math.max(0, v[i] + 0.01 * hes(i, 2));
    }
    return { u: u, v: v };
  }

  /* Polje v posle zadatog broja koraka; drži koraka·n² ≤ 4·10⁷ i gasi denormalne brojeve. */
  function polje(n, koraka, F, k) {
    var m = n * n, s = seme(n), u = s.u, v = s.v, i, j, r;
    var najvise = Math.floor(4e7 / m), p = { F: F, k: k, Du: 0.16, Dv: 0.08, n: n, h: 1, dt: 1 };
    var broj = Math.max(0, Math.min(koraka, najvise));
    for (j = 0; j < broj; j++) {
      r = korak(u, v, p);
      u = r.u;
      v = r.v;
      for (i = 0; i < m; i++) if (v[i] < 1e-150) v[i] = 0;
    }
    return { v: v, koraka: broj };
  }

  /* Šara: polje v u pet nivoa od papira do mastila; susedna polja istog nivoa u redu su jedan rect. */
  function slikaSare(u, delovi) {
    var n = u.velicina, r = polje(n, u.koraka, u.F, u.k), v = r.v, m = n * n, i, x, y, najvece = 0, skala, nivo, boja, run;
    var niz = [BOJE.papir, BOJE.slama, BOJE.mahovina, BOJE.list, BOJE.mastilo], str = 10 * n + 20, sir = 10 * n;
    for (i = 0; i < m; i++) if (isFinite(v[i]) && v[i] > najvece) najvece = v[i];
    skala = Math.max(0.25, najvece);
    delovi.push('<title>Šara v na mreži ' + n + ' × ' + n + ' posle ' + r.koraka + ' koraka: F = ' + br(u.F, 3) + ', k = ' + br(u.k, 3) + '</title>');
    delovi.push('<rect x="10" y="10" width="' + sir + '" height="' + sir + '" fill="' + BOJE.papir + '"/>');
    for (nivo = 1; nivo < 5; nivo++) {
      boja = niz[nivo];
      delovi.push('<g fill="' + boja + '" stroke="' + boja + '" stroke-width="0.5">');
      for (y = 0; y < n; y++) {
        run = 0;
        for (x = 0; x <= n; x++) {
          if (x < n && isFinite(v[y * n + x]) && Math.min(4, Math.floor(5 * v[y * n + x] / skala)) === nivo) run++;
          else {
            if (run > 0) delovi.push('<rect x="' + z(10 + (x - run) * 10) + '" y="' + z(10 + (n - 1 - y) * 10) + '" width="' + z(run * 10) + '" height="10"/>');
            run = 0;
          }
        }
      }
      delovi.push('</g>');
    }
    delovi.push('<rect x="10" y="10" width="' + sir + '" height="' + sir + '" stroke="' + BOJE.pepeo + '" stroke-width="2"/>');
    return str;
  }

  /* Mapa F–k: kriva k = √F/2 − F, ispod nje oblast sa tri stanja, tačka (F, k). */
  function slikaMape(u, delovi) {
    var str = 400, x0 = 34, x1 = 386, y0 = 290, y1 = 14, F, tacke = [], i, k;
    function fx(F) { return x0 + (F - 0.01) / 0.06 * (x1 - x0); }
    function fy(k) { return y0 - (k - 0.04) / 0.03 * (y0 - y1); }
    delovi.push('<title>Mapa F–k: kriva k = √F/2 − F, ispod nje oblast sa tri stanja; tačka F = ' + br(u.F, 3) + ', k = ' + br(u.k, 3) + '</title>');
    delovi.push('<rect x="' + x0 + '" y="' + y1 + '" width="' + (x1 - x0) + '" height="' + (y0 - y1) + '" fill="' + BOJE.papir + '"/>');
    for (i = 0; i <= 120; i++) {
      F = 0.01 + i * 0.0005;
      tacke.push(z(fx(F)) + ' ' + z(fy(granica(F))));
    }
    delovi.push('<path d="M' + z(fx(0.01)) + ' ' + z(y0) + ' L' + tacke.join(' L') + ' L' + z(fx(0.07)) + ' ' + z(y0) + ' Z" fill="' + BOJE.slama + '"/>');
    delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>');
    for (i = 0; i <= 6; i++) delovi.push('<line x1="' + z(fx(0.01 + i * 0.01)) + '" y1="' + y0 + '" x2="' + z(fx(0.01 + i * 0.01)) + '" y2="' + (y0 + 7) + '" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
    for (i = 0; i <= 3; i++) {
      k = 0.04 + i * 0.01;
      delovi.push('<line x1="' + (x0 - 7) + '" y1="' + z(fy(k)) + '" x2="' + x0 + '" y2="' + z(fy(k)) + '" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
    }
    delovi.push('<rect x="' + x0 + '" y="' + y1 + '" width="' + (x1 - x0) + '" height="' + (y0 - y1) + '" stroke="' + BOJE.mastilo + '" stroke-width="2"/>');
    delovi.push('<circle cx="' + z(fx(u.F)) + '" cy="' + z(fy(u.k)) + '" r="7" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="2"/>');
    return str;
  }

  function svg(p) {
    var u = uredi(p), delovi = [], str;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" fill="none" role="img">');
    str = u.prikaz === 'mapa' ? slikaMape(u, delovi) : slikaSare(u, delovi);
    delovi[0] = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + str + ' ' + str + '" fill="none" role="img">';
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), g = granica(u.F), st = ravnoteze({ F: u.F, k: u.k }), sedlo = st.length > 1 ? st[1] : null;
    return [
      { naziv: 'Granica k', vrednost: br(g, 4) },
      { naziv: 'Ispod granice', vrednost: u.k < g ? 'da' : 'ne' },
      { naziv: 'Broj stanja', vrednost: String(st.length) },
      { naziv: 'Sedlo u', vrednost: sedlo ? br(sedlo.u, 4) : 'nema' },
      { naziv: 'Sedlo v', vrednost: sedlo ? br(sedlo.v, 4) : 'nema' }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    granica: granica, ravnoteze: ravnoteze, jakobijan: jakobijan, rast: rast, korak: korak, simuliraj: simuliraj
  };
});
