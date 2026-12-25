/* Rast · 05 · Logistički rast: populacija pred granicom.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/05-logisticki-rast.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Parametri modela: r, K, N0 i prikaz. */
  var meta = {
    slug: 'logisticki-rast',
    naslov: 'Logistički rast: populacija pred granicom',
    parametri: [
      { id: 'r', naziv: 'r — stopa rasta', vrsta: 'broj', min: 0.05, max: 3, korak: 0.01, podrazumevano: 0.5 },
      { id: 'K', naziv: 'K — nosivost sredine', vrsta: 'broj', min: 10, max: 500, korak: 1, podrazumevano: 100 },
      { id: 'N0', naziv: 'N₀ — početna brojnost', vrsta: 'broj', min: 1, max: 600, korak: 1, podrazumevano: 5 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'vreme', opcije: [{ vrednost: 'vreme', naziv: 'Kriva u vremenu' }, { vrednost: 'parabola', naziv: 'Brzina rasta prema brojnosti' }] }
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

  /* Funkcije modela iz ugovora. Parametre ne ograničavaju. */
  function izvod(N, p) {
    return p.r * N * (1 - N / p.K);
  }

  /* Tačno rešenje: N(t) = K / (1 + (K/N0 − 1)·e^(−rt)). */
  function tacno(t, p) {
    return p.K / (1 + (p.K / p.N0 - 1) * Math.exp(-p.r * t));
  }

  /* Klasični Runge–Kutta četvrtog reda: k1, k2, k3, k4; težine 1, 2, 2, 1; deljenje sa 6. */
  function resi(o) {
    var t = [], N = [], n = o.koraka, dt = o.dt, x = o.N0, i, k1, k2, k3, k4;
    for (i = 0; i <= n; i++) {
      t.push(i * dt);
      N.push(x);
      if (i === n) break;
      k1 = izvod(x, o);
      k2 = izvod(x + dt * k1 / 2, o);
      k3 = izvod(x + dt * k2 / 2, o);
      k4 = izvod(x + dt * k3, o);
      x = x + dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    }
    return { t: t, N: N };
  }

  /* Trenutak najbržeg rasta (prevoj) za 0 < N0 < K. */
  function prevoj(p) {
    return { t: Math.log(p.K / p.N0 - 1) / p.r, N: p.K / 2 };
  }

  /* ZAMENI crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  function svg(p) {
    var u = uredi(p), delovi = [], W = 1000, H = 700, M = 80, najv = Math.max(u.K, u.N0), n = 240, i, v, tacke = [], X, Y, ymax, fmax, fmin, tp, tg, T = 10 / u.r;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" fill="none" role="img">');
    if (u.prikaz === 'parabola') {
      delovi.push('<title>Parabola brzine rasta prema brojnosti, sa vrhom u polovini nosivosti.</title>');
      fmax = u.r * u.K / 4;
      fmin = Math.min(0, izvod(najv, u)) * 1.08;
      ymax = fmax * 1.12;
      X = function (N) { return M + (N / najv) * (W - 2 * M); };
      Y = function (d) { return H - M - ((d - fmin) / (ymax - fmin)) * (H - 2 * M); };
      delovi.push('<line x1="' + z(M) + '" y1="' + z(Y(0)) + '" x2="' + z(W - M) + '" y2="' + z(Y(0)) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(M) + '" y2="' + z(M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      for (i = 0; i <= n; i++) {
        v = najv * i / n;
        tacke.push(z(X(v)) + ' ' + z(Y(izvod(v, u))));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<circle cx="' + z(X(u.K / 2)) + '" cy="' + z(Y(fmax)) + '" r="11" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="3"/>');
    } else {
      delovi.push('<title>Logistička kriva brojnosti u vremenu, isprekidana granica nosivosti, tačka prevoja i tanja eksponencijalna kriva.</title>');
      ymax = najv * 1.08;
      X = function (t) { return M + (t / T) * (W - 2 * M); };
      Y = function (N) { return H - M - (N / ymax) * (H - 2 * M); };
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(W - M) + '" y2="' + z(H - M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(H - M) + '" x2="' + z(M) + '" y2="' + z(M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + z(M) + '" y1="' + z(Y(u.K)) + '" x2="' + z(W - M) + '" y2="' + z(Y(u.K)) + '" stroke="' + BOJE.pepeo + '" stroke-width="3" stroke-dasharray="16 12"/>');
      tg = Math.log(ymax / u.N0) / u.r;
      for (i = 0; i <= n; i++) {
        v = tg * i / n;
        tacke.push(z(X(v)) + ' ' + z(Y(u.N0 * Math.exp(u.r * v))));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.more + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>');
      tacke = [];
      for (i = 0; i <= n; i++) {
        v = T * i / n;
        tacke.push(z(X(v)) + ' ' + z(Y(tacno(v, u))));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>');
      if (u.N0 < u.K) {
        tp = Math.log(u.K / u.N0 - 1) / u.r;
        delovi.push('<circle cx="' + z(X(tp)) + '" cy="' + z(Y(u.K / 2)) + '" r="11" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="3"/>');
      }
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p);
    return [
      { naziv: 'Nosivost K', vrednost: String(u.K).replace('.', ',') },
      { naziv: 'Vreme prevoja', vrednost: u.N0 < u.K ? z(Math.log(u.K / u.N0 - 1) / u.r).replace('.', ',') : 'nema' },
      { naziv: 'Najveća brzina rasta', vrednost: z(u.r * u.K / 4).replace('.', ',') },
      { naziv: 'Vreme udvostručenja na početku', vrednost: z(Math.LN2 / u.r).replace('.', ',') }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, izvod: izvod, tacno: tacno, resi: resi, prevoj: prevoj };
});
