/* Rast · 07 · Tjuringove šare: reakcija i difuzija.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/07-tjuring.md */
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
    slug: 'tjuring',
    naslov: 'Tjuringove šare: reakcija i difuzija',
    parametri: [
      { id: 'a', naziv: 'Dovod a', vrsta: 'broj', min: 0.02, max: 0.4, korak: 0.01, podrazumevano: 0.1 },
      { id: 'b', naziv: 'Dovod b', vrsta: 'broj', min: 0.5, max: 2, korak: 0.05, podrazumevano: 0.9 },
      { id: 'd', naziv: 'Odnos difuzije d', vrsta: 'broj', min: 1, max: 40, korak: 0.5, podrazumevano: 12 },
      { id: 'velicina', naziv: 'Mreža n', vrsta: 'broj', min: 24, max: 64, korak: 4, podrazumevano: 40, jedinica: 'polja' },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'sara', opcije: [{ vrednost: 'sara', naziv: 'Šara u' }, { vrednost: 'kriva', naziv: 'Kriva rast(k)' }] }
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

  /* Ravnoteža Schnakenbergove reakcije: u* = a + b, v* = b / (a + b)². */
  function ravnoteza(p) {
    var s = p.a + p.b;
    return { u: s, v: p.b / (s * s) };
  }

  /* Izvodi reakcija u ravnoteži: [[fu, fv], [gu, gv]]. */
  function jakobijan(p) {
    var a = p.a, b = p.b, s = a + b;
    return [[(b - a) / s, s * s], [-2 * b / s, -(s * s)]];
  }

  /* Najveći realni deo sopstvene vrednosti matrice [[fu − k², fv], [gu, gv − d·k²]]. */
  function rast(k, p) {
    var J = jakobijan(p), k2 = k * k;
    var m00 = J[0][0] - k2, m01 = J[0][1], m10 = J[1][0], m11 = J[1][1] - p.d * k2;
    var tr = m00 + m11, det = m00 * m11 - m01 * m10, disk = tr * tr - 4 * det;
    return disk >= 0 ? (tr + Math.sqrt(disk)) / 2 : tr / 2;
  }

  /* Jedan Ojlerov korak na mreži n × n, indeks i = y·n + x, periodične ivice,
     Laplasijan iz pet tačaka / h². Ulazne nizove ne menja. */
  function korak(u, v, p) {
    var n = p.n, h2 = p.h * p.h, dt = p.dt, a = p.a, b = p.b, d = p.d;
    var u1 = new Array(u.length), v1 = new Array(v.length);
    var x, y, i, l, r, g, dd, red, t, su, sv, lu, lv;
    for (y = 0; y < n; y++) {
      red = y * n;
      g = ((y + n - 1) % n) * n;
      dd = ((y + 1) % n) * n;
      for (x = 0; x < n; x++) {
        l = (x + n - 1) % n;
        r = (x + 1) % n;
        i = red + x;
        su = u[i];
        sv = v[i];
        lu = (u[red + l] + u[red + r] + u[g + x] + u[dd + x] - 4 * su) / h2;
        lv = (v[red + l] + v[red + r] + v[g + x] + v[dd + x] - 4 * sv) / h2;
        t = su * su * sv;
        u1[i] = su + dt * (a - su + t + lu);
        v1[i] = sv + dt * (b - t + d * lv);
      }
    }
    return { u: u1, v: v1 };
  }

  /* `koraka` poziva korak; za koraka = 0 vraća kopiju početka. */
  function simuliraj(p) {
    var u = p.u0.slice(), v = p.v0.slice(), i, s;
    for (i = 0; i < p.koraka; i++) {
      s = korak(u, v, p);
      u = s.u;
      v = s.v;
    }
    return { u: u, v: v };
  }

  /* Prag odnosa difuzije d_c: najmanji d za koji neki talas raste. Iz uslova
     (d·fu + gv)² = 4·d·(fu·gv − fv·gu), to jest fu²·d² − 2·P·d + gv² = 0, P = fu·gv − 2·fv·gu.
     Bez praga (fu ≤ 0, P ≤ 0 ili nema realnog korena) → Infinity. */
  function prag(p) {
    var J = jakobijan(p), fu = J[0][0], fv = J[0][1], gu = J[1][0], gv = J[1][1];
    var P = fu * gv - 2 * fv * gu, disk;
    if (!(fu > 0) || !(P > 0)) return Infinity;
    disk = P * P - fu * fu * gv * gv;
    return disk < 0 ? Infinity : (P + Math.sqrt(disk)) / (fu * fu);
  }

  /* Talasni broj najvećeg rasta: grubi koraci od 0 do 2, pa zlatni presek u okolini. */
  function kmax(p) {
    var N = 120, naj = { k: 0, r: rast(0, p) }, i, k, r, a, b, c, d, e, f2, zl = 0.6180339887498949;
    for (i = 1; i <= N; i++) {
      k = 2 * i / N;
      r = rast(k, p);
      if (r > naj.r) naj = { k: k, r: r };
    }
    a = Math.max(0, naj.k - 2 / N);
    b = Math.min(2, naj.k + 2 / N);
    c = b - (b - a) * zl;
    d = a + (b - a) * zl;
    e = rast(c, p);
    f2 = rast(d, p);
    for (i = 0; i < 40; i++) {
      if (e > f2) { b = d; d = c; f2 = e; c = b - (b - a) * zl; e = rast(c, p); }
      else { a = c; c = d; e = f2; d = a + (b - a) * zl; f2 = rast(d, p); }
    }
    k = (a + b) / 2;
    return { k: k, r: rast(k, p) };
  }

  /* Sopstveni deterministički generator: heš od indeksa polja, u [−1, 1). Nikad Math.random. */
  function poremecaj(i) {
    var h = (Math.imul(i, 2654435761) + 1013904223) | 0;
    h = Math.imul((h >>> 16) ^ h, 2246822519);
    h = Math.imul((h >>> 13) ^ h, 3266489917);
    h = (h >>> 16) ^ h;
    return (h >>> 0) / 2147483648 - 1;
  }

  /* Stabilan korak vremena: najviše 0,2/(1 + d) i najviše 0,02. */
  function dtZa(d) { return Math.min(0.02, 0.2 / (1 + d)); }

  /* Vreme simulacije: do t = 200, ali najviše KORAKA koraka (mreža 64 i d = 40 tražile bi 41.000). */
  var KORAKA = 4000;
  function koraciZa(dt) { return Math.min(KORAKA, Math.ceil(200 / dt)); }

  /* Polje u posle simulacije: ravnoteža plus poremećaj od 1 % (u i v sa različitim heševima).
     Za male vrednosti a reakcija je brza (v* = b/(a+b)² raste, a ravnoteža postaje nestabilna i
     polje zaokreće), pa korak 0,02 može da odvede polje u beskonačnost. Tada se korak prepolovi
     i simulacija ponovi od početka; posle osam pokušaja vraća se početno polje. */
  var GRANICA = 1000;
  function sara(q) {
    var n = Math.round(q.velicina), rv = ravnoteza(q), u0 = [], v0 = [], i, dt = dtZa(q.d), koraka, s, los, pokusaj;
    for (i = 0; i < n * n; i++) {
      u0.push(rv.u * (1 + 0.01 * poremecaj(2 * i)));
      v0.push(rv.v * (1 + 0.01 * poremecaj(2 * i + 1)));
    }
    for (pokusaj = 0; pokusaj < 8; pokusaj++) {
      koraka = koraciZa(dt);
      s = simuliraj({ a: q.a, b: q.b, d: q.d, n: n, h: 1, dt: dt, koraka: koraka, u0: u0, v0: v0 });
      los = false;
      for (i = 0; i < s.u.length; i++) {
        if (!(Math.abs(s.u[i]) <= GRANICA && Math.abs(s.v[i]) <= GRANICA)) { los = true; break; }
      }
      if (!los) return { u: s.u, koraka: koraka, pocetno: false };
      dt = dt / 2;
    }
    return { u: u0, koraka: 0, pocetno: true };
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  function svg(p) {
    var u = uredi(p), delovi = [], W = 1000, H = 700, M = 80, n, i, k, kp, r, r0, k0, X, Y, tacke, gornji, donji, mx, boje, lo, hi, pod, rv, dc, polje, celija, sir, x0, y0;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" fill="none" role="img">');
    if (u.prikaz === 'kriva') {
      n = 200;
      X = function (kk) { return M + (kk / 2) * (W - 2 * M); };
      mx = kmax(u);
      lo = 0;
      for (i = 0; i <= n; i++) lo = Math.min(lo, rast(2 * i / n, u));
      lo *= 1.05;
      hi = Math.max(0.02, mx.r) * 1.15;
      Y = function (rr) { var t = H - M - ((rr - lo) / (hi - lo)) * (H - 2 * M); return t < M ? M : t > H - M ? H - M : t; };
      delovi.push('<title>Kriva brzine rasta rast(k) za k od 0 do 2: nulta linija, naglašen deo iznad nule i tačka najvećeg rasta (a = ' + f(u.a, 2) + ', b = ' + f(u.b, 2) + ', d = ' + f(u.d, 1) + ').</title>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(Y(0)) + '" x2="' + z(W - M) + '" y2="' + z(Y(0)) + '" stroke="' + BOJE.pepeo + '" stroke-width="2"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(M) + '" y2="' + z(M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(W - M) + '" y2="' + z(H - M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      tacke = [];
      gornji = [];
      donji = [];
      r0 = rast(0, u);
      for (i = 0; i <= n; i++) {
        k = 2 * i / n;
        kp = i ? k - 2 / n : 0;
        r = rast(k, u);
        tacke.push(z(X(k)) + ' ' + z(Y(r)));
        if (r0 >= 0) gornji.push(z(X(kp)) + ' ' + z(Y(r0)));
        if (r0 <= 0) donji.push(z(X(kp)) + ' ' + z(Y(r0)));
        if ((r0 > 0 && r < 0) || (r0 < 0 && r > 0)) {
          /* presek sa nulom, da naglašeni deo počinje i prestaje tačno na nultoj liniji */
          k0 = k - (2 / n) * r / (r - r0);
          gornji.push(z(X(k0)) + ' ' + z(Y(0)));
          donji.push(z(X(k0)) + ' ' + z(Y(0)));
        }
        if (r >= 0) gornji.push(z(X(k)) + ' ' + z(Y(r)));
        if (r <= 0) donji.push(z(X(k)) + ' ' + z(Y(r)));
        r0 = r;
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.pepeo + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>');
      if (donji.length > 1) delovi.push('<polyline points="' + donji.join(' ') + '" stroke="' + BOJE.mastilo + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>');
      if (gornji.length > 1) delovi.push('<polyline points="' + gornji.join(' ') + '" stroke="' + BOJE.rdja + '" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<circle cx="' + z(X(mx.k)) + '" cy="' + z(Y(mx.r)) + '" r="11" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="3"/>');
    } else {
      n = Math.round(u.velicina);
      rv = ravnoteza(u);
      dc = prag(u);
      polje = sara(u);
      lo = Infinity;
      hi = -Infinity;
      for (i = 0; i < polje.u.length; i++) {
        if (polje.u[i] < lo) lo = polje.u[i];
        if (polje.u[i] > hi) hi = polje.u[i];
      }
      /* Nivoi idu od najmanje do najveće vrednosti u na slici. Ako je raspon manji od 2,5 % ravnoteže
         (d ispod praga, ili šara još nije narasla), nivoi se mere u prozoru oko ravnoteže, pa slika
         pošteno pokazuje skoro ravnomerno polje umesto da šum razvuče na sve nivoe. */
      pod = 0.025 * rv.u;
      if (hi - lo < pod) { lo = rv.u - pod / 2; hi = rv.u + pod / 2; }
      celija = Math.floor(Math.min(W, H) / n);
      sir = celija * n;
      x0 = Math.round((W - sir) / 2);
      y0 = Math.round((H - sir) / 2);
      boje = [BOJE.papir, BOJE.slama, BOJE.mahovina, BOJE.list, BOJE.mastilo];
      delovi.push('<title>Šara polja u na mreži ' + n + ' × ' + n + ' posle ' + polje.koraka + ' koraka (a = ' + f(u.a, 2) + ', b = ' + f(u.b, 2) + ', d = ' + f(u.d, 1) + ')' + (polje.pocetno ? '; simulacija nije ostala konačna ni sa prepolovljenim korakom, pa je prikazan početak' : (u.d > dc ? '' : '; d nije iznad praga, pa je polje skoro ravnomerno')) + '.</title>');
      for (i = 0; i < polje.u.length; i++) {
        k = Math.min(boje.length - 1, Math.max(0, Math.floor(((polje.u[i] - lo) / (hi - lo)) * boje.length)));
        delovi.push('<rect x="' + (x0 + (i % n) * celija) + '" y="' + (y0 + Math.floor(i / n) * celija) + '" width="' + celija + '" height="' + celija + '" fill="' + boje[k] + '"/>');
      }
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), rv = ravnoteza(u), dc = prag(u), mx = kmax(u), iznad = u.d > dc;
    return [
      { naziv: 'Ravnoteža u*', vrednost: f(rv.u, 3) },
      { naziv: 'Ravnoteža v*', vrednost: f(rv.v, 3) },
      { naziv: 'Prag d_c', vrednost: isFinite(dc) ? f(dc, 2) : 'nema' },
      { naziv: 'Najbrži talas k_max', vrednost: iznad ? f(mx.k, 3) : 'nema' },
      { naziv: 'Talasna dužina 2π/k_max', vrednost: iznad ? f(2 * Math.PI / mx.k, 2) : 'nema' },
      { naziv: 'd iznad praga', vrednost: iznad ? 'da' : 'ne' }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    ravnoteza: ravnoteza, jakobijan: jakobijan, rast: rast, korak: korak, simuliraj: simuliraj
  };
});
