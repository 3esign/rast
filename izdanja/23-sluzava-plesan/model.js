/* Rast · 23 · Mreža sluzave plesni: cevi debljaju gde teče više.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/23-sluzava-plesan.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'sluzava-plesan',
    naslov: 'Mreža sluzave plesni: cevi debljaju gde teče više',
    parametri: [
      { id: 'k', naziv: 'Veličina mreže', vrsta: 'broj', min: 5, max: 12, korak: 1, podrazumevano: 11, jedinica: 'čvorova u redu' },
      { id: 'hrana', naziv: 'Izvori hrane', vrsta: 'broj', min: 2, max: 5, korak: 1, podrazumevano: 5 },
      { id: 'koraka', naziv: 'Koraci', vrsta: 'broj', min: 0, max: 300, korak: 10, podrazumevano: 200 },
      { id: 'gama', naziv: 'Stepen γ', vrsta: 'broj', min: 0.5, max: 2, korak: 0.1, podrazumevano: 1.1 }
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

  /* ---------- Mreža i izvori hrane ---------- */

  /* Pravilna mreža k × k čvorova sa dijagonalama. Čvor j·k + i je u koloni i, vrsti j. */
  function graf(o) {
    var k = o.k, n = k * k, ivice = [], id, i, j;
    for (j = 0; j < k; j++) {
      for (i = 0; i < k; i++) {
        id = j * k + i;
        if (i < k - 1) ivice.push({ a: id, b: id + 1, L: 1 });
        if (j < k - 1) ivice.push({ a: id, b: id + k, L: 1 });
        if (i < k - 1 && j < k - 1) {
          ivice.push({ a: id, b: id + k + 1, L: Math.SQRT2 });
          ivice.push({ a: id + 1, b: id + k, L: Math.SQRT2 });
        }
      }
    }
    return { n: n, ivice: ivice };
  }

  /* Prvih m izvora hrane iz tablice razlomaka (širina, visina). */
  var RAZLOMCI = [[0.1, 0.15], [0.9, 0.2], [0.8, 0.9], [0.15, 0.8], [0.5, 0.5]];
  function hrana(k, m) {
    var niz = [], t, kolona, vrsta;
    for (t = 0; t < m; t++) {
      kolona = Math.round(RAZLOMCI[t][0] * (k - 1));
      vrsta = Math.round(RAZLOMCI[t][1] * (k - 1));
      niz.push(vrsta * k + kolona);
    }
    return niz;
  }

  /* Par izvor–ponor u koraku s: izvor je s-ti izvor hrane, ponor sledeći po krugu. */
  function par(h, s) {
    var m = h.length;
    return { izvor: h[s % m], ponor: h[(s + 1) % m] };
  }

  /* ---------- Pritisci i protoci ---------- */

  /* Pritisci čvorova: Kirhofove jednačine sa uzemljenim ponorom, Gausova eliminacija. */
  function pritisci(g, D, izvor, ponor, I) {
    var n = g.n, iv = g.ivice, m = iv.length, p = [], i, j, e, a, b, c, t, f, s;
    for (i = 0; i < n; i++) p[i] = 0;
    if (n <= 1) return p;

    /* Redni brojevi čvorova osim ponora (ponor je uzemljen, pa ne ulazi u sistem). */
    var red = [], N = 0;
    for (i = 0; i < n; i++) red[i] = i === ponor ? -1 : N++;

    var A = [], B = [];
    for (i = 0; i < N; i++) {
      A[i] = new Float64Array(N);
      B[i] = 0;
    }
    for (e = 0; e < m; e++) {
      a = iv[e].a; b = iv[e].b;
      if (a === b) continue;
      c = D[e] / iv[e].L;
      if (red[a] >= 0) { A[red[a]][red[a]] += c; if (red[b] >= 0) A[red[a]][red[b]] -= c; }
      if (red[b] >= 0) { A[red[b]][red[b]] += c; if (red[a] >= 0) A[red[b]][red[a]] -= c; }
    }
    if (izvor !== ponor && red[izvor] >= 0) B[red[izvor]] = I;

    var naj, priv, ri, rj;
    for (i = 0; i < N; i++) {
      naj = i;
      for (j = i + 1; j < N; j++) if (Math.abs(A[j][i]) > Math.abs(A[naj][i])) naj = j;
      if (A[naj][i] === 0) continue;
      if (naj !== i) {
        priv = A[i]; A[i] = A[naj]; A[naj] = priv;
        priv = B[i]; B[i] = B[naj]; B[naj] = priv;
      }
      ri = A[i];
      for (j = i + 1; j < N; j++) {
        f = A[j][i] / ri[i];
        if (f === 0) continue;
        rj = A[j];
        for (t = i + 1; t < N; t++) rj[t] -= f * ri[t];
        B[j] -= f * B[i];
      }
    }
    var x = [];
    for (i = N - 1; i >= 0; i--) {
      s = B[i];
      ri = A[i];
      for (j = i + 1; j < N; j++) s -= ri[j] * x[j];
      x[i] = ri[i] === 0 ? 0 : s / ri[i];
    }
    for (i = 0; i < n; i++) p[i] = red[i] < 0 ? 0 : x[red[i]];
    p[ponor] = 0;
    return p;
  }

  /* Protok kroz svaku cev: D·(p_a − p_b)/L, pozitivan od a ka b. */
  function protoci(g, D, p) {
    var iv = g.ivice, m = iv.length, Q = [], e;
    for (e = 0; e < m; e++) Q[e] = D[e] * (p[iv[e].a] - p[iv[e].b]) / iv[e].L;
    return Q;
  }

  /* Jedan korak prilagođavanja provodnosti. Ulazni nizovi ostaju netaknuti. */
  function korak(g, D, izvor, ponor, gama, dt) {
    var p = pritisci(g, D, izvor, ponor, 1);
    var Q = protoci(g, D, p);
    var m = g.ivice.length, D2 = [], e;
    for (e = 0; e < m; e++) D2[e] = Math.max(1e-6, D[e] + dt * (Math.pow(Math.abs(Q[e]), gama) - D[e]));
    return D2;
  }

  /* Cela simulacija: mreža, izvori hrane i provodnosti posle koraka koraka. */
  function simuliraj(o) {
    var g = graf({ k: o.k }), h = hrana(o.k, o.m), m = g.ivice.length, D = [], e, s, pr;
    for (e = 0; e < m; e++) D[e] = 1;
    for (s = 0; s < o.koraka; s++) {
      pr = par(h, s);
      D = korak(g, D, pr.izvor, pr.ponor, o.gama, 0.25);
    }
    return { g: g, D: D, hrana: h };
  }

  /* Indeksi cevi čija je provodnost bar prag, rastući. */
  function zive(g, D, prag) {
    var m = g.ivice.length, niz = [], e;
    for (e = 0; e < m; e++) if (D[e] >= prag) niz.push(e);
    return niz;
  }

  /* Da li su svi navedeni čvorovi u istoj komponenti mreže od navedenih cevi. */
  function povezano(g, ivice, cvorovi) {
    var n = g.n, roditelj = [], i, e, a, b, r0, iv = g.ivice;
    for (i = 0; i < n; i++) roditelj[i] = i;
    function nadji(x) {
      while (roditelj[x] !== x) { roditelj[x] = roditelj[roditelj[x]]; x = roditelj[x]; }
      return x;
    }
    for (i = 0; i < ivice.length; i++) {
      e = iv[ivice[i]];
      a = nadji(e.a); b = nadji(e.b);
      if (a !== b) roditelj[a] = b;
    }
    if (!cvorovi || cvorovi.length < 2) return true;
    r0 = nadji(cvorovi[0]);
    for (i = 1; i < cvorovi.length; i++) if (nadji(cvorovi[i]) !== r0) return false;
    return true;
  }

  /* ---------- Slika i očitavanje ---------- */

  /* Zajednički proračun za sliku i očitavanje. */
  function izracunaj(u) {
    var r = simuliraj({ k: u.k, m: u.hrana, koraka: u.koraka, gama: u.gama });
    var g = r.g, D = r.D, ziv = zive(g, D, 0.05), i, duzina = 0, zbir = 0;
    for (i = 0; i < ziv.length; i++) duzina += g.ivice[ziv[i]].L;
    for (i = 0; i < D.length; i++) zbir += D[i];
    return {
      g: g, D: D, hrana: r.hrana, ziv: ziv, duzina: duzina, zbir: zbir,
      spoji: povezano(g, ziv, r.hrana)
    };
  }

  function svg(p) {
    var u = uredi(p), delovi = [];
    var r = izracunaj(u), g = r.g, D = r.D, k = u.k, iv = g.ivice, m = iv.length;
    var MAR = 40, R = 520 / (k - 1), e, a, b, i, j, ziv, debljina;
    var zivSkup = {};
    for (i = 0; i < r.ziv.length; i++) zivSkup[r.ziv[i]] = true;

    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" fill="none" role="img">');
    delovi.push('<title>Mreža sluzave plesni: mreža ' + u.k + ' × ' + u.k + ', izvora hrane ' + u.hrana +
      ', koraka ' + u.koraka + ', γ = ' + String(u.gama).replace('.', ',') + '; žive cevi su deblje</title>');
    for (e = 0; e < m; e++) {
      a = iv[e].a; b = iv[e].b;
      i = a % k; j = Math.floor(a / k);
      delovi.push('<line x1="' + z(MAR + i * R) + '" y1="' + z(MAR + (k - 1 - j) * R) +
        '" x2="' + z(MAR + (b % k) * R) + '" y2="' + z(MAR + (k - 1 - Math.floor(b / k)) * R) +
        '" stroke="' + BOJE.pepeo + '" stroke-width="1.5" stroke-opacity="0.4"/>');
    }
    for (e = 0; e < m; e++) {
      if (!zivSkup[e]) continue;
      a = iv[e].a; b = iv[e].b;
      i = a % k; j = Math.floor(a / k);
      debljina = 2 + 12 * Math.sqrt(Math.min(1, D[e]));
      delovi.push('<line x1="' + z(MAR + i * R) + '" y1="' + z(MAR + (k - 1 - j) * R) +
        '" x2="' + z(MAR + (b % k) * R) + '" y2="' + z(MAR + (k - 1 - Math.floor(b / k)) * R) +
        '" stroke="' + BOJE.oker + '" stroke-width="' + z(debljina) + '" stroke-linecap="round"/>');
    }
    for (i = 0; i < r.hrana.length; i++) {
      a = r.hrana[i];
      ziv = Math.floor(a / k);
      delovi.push('<circle cx="' + z(MAR + (a % k) * R) + '" cy="' + z(MAR + (k - 1 - ziv) * R) +
        '" r="11" fill="' + BOJE.rdja + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Šest polja ispod slike; decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), r = izracunaj(u);
    return [
      { naziv: 'Ukupno cevi', vrednost: String(r.g.ivice.length) },
      { naziv: 'Živih cevi', vrednost: String(r.ziv.length) },
      { naziv: 'Dužina živih cevi', vrednost: r.duzina.toFixed(1).replace('.', ',') },
      { naziv: 'Zbir provodnosti', vrednost: r.zbir.toFixed(2).replace('.', ',') },
      { naziv: 'Hrana povezana', vrednost: r.spoji ? 'da' : 'ne' },
      { naziv: 'Izvora hrane', vrednost: String(r.hrana.length) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    graf: graf, hrana: hrana, par: par, pritisci: pritisci, protoci: protoci,
    korak: korak, simuliraj: simuliraj, zive: zive, povezano: povezano
  };
});
