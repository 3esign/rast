/* Rast · 03 · Lovac i plen: jednačine Lotke i Volterre.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/03-lotka-volterra.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'lotka-volterra',
    naslov: 'Lovac i plen: jednačine Lotke i Volterre',
    parametri: [
      { id: 'alfa', naziv: 'Alfa — rast plena', vrsta: 'broj', min: 0.1, max: 3, korak: 0.01, podrazumevano: 0.67 },
      { id: 'beta', naziv: 'Beta — susreti', vrsta: 'broj', min: 0.1, max: 3, korak: 0.01, podrazumevano: 1.33 },
      { id: 'gama', naziv: 'Gama — smrt lovca', vrsta: 'broj', min: 0.1, max: 3, korak: 0.01, podrazumevano: 1 },
      { id: 'delta', naziv: 'Delta — rast lovca', vrsta: 'broj', min: 0.1, max: 3, korak: 0.01, podrazumevano: 1 },
      { id: 'x0', naziv: 'Početni plen', vrsta: 'broj', min: 0.1, max: 5, korak: 0.05, podrazumevano: 1.2 },
      { id: 'y0', naziv: 'Početni lovac', vrsta: 'broj', min: 0.1, max: 5, korak: 0.05, podrazumevano: 1 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'faza', opcije: [{ vrednost: 'faza', naziv: 'Fazna ravan' }, { vrednost: 'vreme', naziv: 'Tok u vremenu' }] }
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

  /* Broj na dve decimale sa decimalnim zarezom, za očitavanje. */
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); }

  /* Brzine plena i lovca. */
  function izvod(x, y, p) {
    return [p.alfa * x - p.beta * x * y, p.delta * x * y - p.gama * y];
  }

  /* Klasični Runge–Kutta četvrtog reda, fiksni korak. */
  function resi(o) {
    var n = o.koraka, dt = o.dt, x = o.x0, y = o.y0, t = [0], xs = [x], ys = [y], i, a, b, c, d;
    for (i = 0; i < n; i++) {
      a = izvod(x, y, o);
      b = izvod(x + 0.5 * dt * a[0], y + 0.5 * dt * a[1], o);
      c = izvod(x + 0.5 * dt * b[0], y + 0.5 * dt * b[1], o);
      d = izvod(x + dt * c[0], y + dt * c[1], o);
      x += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]);
      y += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
      t.push((i + 1) * dt);
      xs.push(x);
      ys.push(y);
    }
    return { t: t, x: xs, y: ys };
  }

  /* Tačka u kojoj obe brzine iščezavaju. */
  function ravnoteza(p) {
    return { x: p.gama / p.delta, y: p.alfa / p.beta };
  }

  /* Veličina koja se duž orbite ne menja. */
  function ocuvano(x, y, p) {
    return p.delta * x - p.gama * Math.log(x) + p.beta * y - p.alfa * Math.log(y);
  }

  /* Simulacija za crtež i očitavanje: korak se bira po brzini polja, a tačnost se proverava
     kroz očuvanu veličinu (dok odstupanje ne padne ispod 0,2 % energije orbite). */
  function simuliraj(u) {
    var q = { alfa: u.alfa, beta: u.beta, gama: u.gama, delta: u.delta, x0: u.x0, y0: u.y0 };
    var rv = ravnoteza(q), stop = u.alfa + u.gama + u.beta * u.y0 + u.delta * u.x0;
    var dt = Math.min(0.02, 0.08 / stop), N = 4000, r, i, k, d, v0, e, raspon;
    v0 = ocuvano(u.x0, u.y0, q);
    e = v0 - ocuvano(rv.x, rv.y, q);
    for (k = 0; k < 14; k++) {
      q.dt = dt;
      q.koraka = N;
      r = resi(q);
      raspon = 0;
      for (i = 0; i <= N; i += 10) {
        d = Math.abs(ocuvano(r.x[i], r.y[i], q) - v0);
        if (!isFinite(d)) raspon = Infinity;
        else if (d > raspon) raspon = d;
      }
      if (raspon <= 0.002 * e) break;
      dt = dt / 2;
    }
    return r;
  }

  /* Prvi povratak na početnu tačku (indeks), ili -1 ako ga u simulaciji nema. */
  function povratak(r, u) {
    var n = r.x.length - 1, i, d, dmax = 0, i0, eps;
    for (i = 0; i <= n; i++) {
      d = Math.sqrt((r.x[i] - r.x[0]) * (r.x[i] - r.x[0]) + (r.y[i] - r.y[0]) * (r.y[i] - r.y[0]));
      if (d > dmax) dmax = d;
    }
    i0 = Math.ceil(0.7 * 2 * Math.PI / Math.sqrt(u.alfa * u.gama) / (r.t[1] - r.t[0]));
    eps = 0.01 * dmax;
    for (i = i0; i <= n; i++) {
      d = Math.sqrt((r.x[i] - r.x[0]) * (r.x[i] - r.x[0]) + (r.y[i] - r.y[0]) * (r.y[i] - r.y[0]));
      if (d <= eps) return i;
    }
    return -1;
  }

  /* Crtež: fazna ravan (osa x je plen, osa y lovac) ili tok u vremenu. */
  function svg(p) {
    var u = uredi(p), r = simuliraj(u), n = r.x.length - 1, delovi = [], W = 1000, H = 700, M = 40;
    var i, m, ic, xmax = 0, ymax = 0, vmax, tacke, zadnja, s, opis;
    for (i = 0; i <= n; i++) {
      if (r.x[i] > xmax) xmax = r.x[i];
      if (r.y[i] > ymax) ymax = r.y[i];
    }
    ic = povratak(r, u);
    opis = 'alfa ' + f2(u.alfa) + ', beta ' + f2(u.beta) + ', gama ' + f2(u.gama) + ', delta ' + f2(u.delta) + ', početni plen ' + f2(u.x0) + ', početni lovac ' + f2(u.y0);
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" fill="none" role="img">');

    if (u.prikaz === 'faza') {
      delovi.push('<title>Fazna ravan: plen na vodoravnoj osi, lovac na uspravnoj; ' + opis + '</title>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(W - M) + '" y2="' + z(H - M) + '" stroke="' + BOJE.pepeo + '" stroke-width="1.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(M) + '" y2="' + z(M) + '" stroke="' + BOJE.pepeo + '" stroke-width="1.5"/>');
      tacke = [];
      zadnja = '';
      for (i = 0; i <= (ic > 0 ? ic : n); i++) {
        s = z(M + r.x[i] / xmax * (W - 2 * M)) + ',' + z(H - M - r.y[i] / ymax * (H - 2 * M));
        if (s !== zadnja) { tacke.push(s); zadnja = s; }
      }
      if (ic > 0) tacke.push(z(M + r.x[0] / xmax * (W - 2 * M)) + ',' + z(H - M - r.y[0] / ymax * (H - 2 * M)));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<circle cx="' + z(M + u.gama / u.delta / xmax * (W - 2 * M)) + '" cy="' + z(H - M - u.alfa / u.beta / ymax * (H - 2 * M)) + '" r="8" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="2"/>');
      delovi.push('<circle cx="' + z(M + r.x[0] / xmax * (W - 2 * M)) + '" cy="' + z(H - M - r.y[0] / ymax * (H - 2 * M)) + '" r="6" fill="' + BOJE.more + '" stroke="' + BOJE.papir + '" stroke-width="2"/>');
    } else {
      m = ic > 0 ? Math.min(n, 3 * ic) : n;
      vmax = Math.max(xmax, ymax);
      delovi.push('<title>Tok u vremenu: punom linijom plen, crtkanom lovac; ' + opis + '</title>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(W - M) + '" y2="' + z(H - M) + '" stroke="' + BOJE.pepeo + '" stroke-width="1.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(M) + '" y2="' + z(M) + '" stroke="' + BOJE.pepeo + '" stroke-width="1.5"/>');
      tacke = [];
      zadnja = '';
      for (i = 0; i <= m; i++) {
        s = z(M + r.t[i] / r.t[m] * (W - 2 * M)) + ',' + z(H - M - r.x[i] / vmax * (H - 2 * M));
        if (s !== zadnja) { tacke.push(s); zadnja = s; }
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>');
      tacke = [];
      zadnja = '';
      for (i = 0; i <= m; i++) {
        s = z(M + r.t[i] / r.t[m] * (W - 2 * M)) + ',' + z(H - M - r.y[i] / vmax * (H - 2 * M));
        if (s !== zadnja) { tacke.push(s); zadnja = s; }
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.rdja + '" stroke-width="2.5" stroke-dasharray="10 7" stroke-linejoin="round" stroke-linecap="round"/>');
    }

    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), r = simuliraj(u), rv = ravnoteza(u), i, xmax = 0, ymax = 0;
    for (i = 0; i < r.x.length; i++) {
      if (r.x[i] > xmax) xmax = r.x[i];
      if (r.y[i] > ymax) ymax = r.y[i];
    }
    return [
      { naziv: 'Ravnoteža, plen', vrednost: f2(rv.x) },
      { naziv: 'Ravnoteža, lovac', vrednost: f2(rv.y) },
      { naziv: 'Period malih oscilacija', vrednost: f2(2 * Math.PI / Math.sqrt(u.alfa * u.gama)) },
      { naziv: 'Najveći plen', vrednost: f2(xmax) },
      { naziv: 'Najveći lovac', vrednost: f2(ymax) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, izvod: izvod, resi: resi, ravnoteza: ravnoteza, ocuvano: ocuvano };
});
