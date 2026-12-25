/* Rast · 06 · Epidemija: model SIR Kermaka i Makendrika.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/06-sir.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Parametri izdanja: četiri broja i jedan izbor. */
  var meta = {
    slug: 'sir',
    naslov: 'Epidemija: model SIR Kermaka i Makendrika',
    parametri: [
      { id: 'beta', naziv: 'Stopa zaražavanja β', vrsta: 'broj', min: 0.05, max: 2, korak: 0.05, podrazumevano: 0.5 },
      { id: 'gama', naziv: 'Stopa oporavka γ', vrsta: 'broj', min: 0.02, max: 1, korak: 0.02, podrazumevano: 0.2 },
      { id: 'i0', naziv: 'Početno zaraženi i₀', vrsta: 'broj', min: 0.0001, max: 0.2, korak: 0.0001, podrazumevano: 0.01 },
      { id: 'otporni', naziv: 'Početno otporni', vrsta: 'broj', min: 0, max: 0.9, korak: 0.05, podrazumevano: 0 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'vreme', opcije: [
        { vrednost: 'vreme', naziv: 'Tok u vremenu' },
        { vrednost: 'fazna', naziv: 'Fazna ravan' }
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

  /* Izvod sistema: [ds, di, dr] za osetljive s, zaražene i, oporavljene r; p = { beta, gama }. */
  function izvod(s, i, p) {
    var beta = p.beta, gama = p.gama;
    var novo = beta * s * i;
    return [-novo, novo - gama * i, gama * i];
  }

  /* Rešenje klasičnim Runge–Kutta četvrtog reda nad sve tri veličine.
     Vraća { t, s, i, r } sa koraka + 1 članova, t[k] = k·dt, r[0] = 1 − s0 − i0. */
  function resi(p) {
    var beta = p.beta, gama = p.gama, dt = p.dt, n = p.koraka;
    var t = [], s = [], i = [], r = [];
    var a = p.s0, b = p.i0, c = 1 - p.s0 - p.i0;
    var k1, k2, k3, k4, h = dt / 2, k;
    for (k = 0; k <= n; k++) {
      t.push(k * dt); s.push(a); i.push(b); r.push(c);
      if (k === n) break;
      k1 = izvod(a, b, p);
      k2 = izvod(a + h * k1[0], b + h * k1[1], p);
      k3 = izvod(a + h * k2[0], b + h * k2[1], p);
      k4 = izvod(a + dt * k3[0], b + dt * k3[1], p);
      a += dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      b += dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      c += dt / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
    }
    return { t: t, s: s, i: i, r: r };
  }

  /* Osnovni reproduktivni broj R₀ = β/γ. */
  function osnovniBroj(p) {
    return p.beta / p.gama;
  }

  /* Vrhunac epidemije: { s, i } u tački gde s pada na 1/R₀; ispod praga ostaje početno stanje. */
  function vrhunac(p) {
    var R0 = osnovniBroj(p), s0 = p.s0, i0 = p.i0, x = R0 * s0;
    if (x > 1) return { s: 1 / R0, i: s0 + i0 - (1 + Math.log(x)) / R0 };
    return { s: s0, i: i0 };
  }

  /* Konačni udeo osetljivih s∞: koren jednačine ln(s0/s∞) = R₀·(s0 + i0 − s∞)
     u (0, min(s0, 1/R₀)), polovljenjem intervala u 200 koraka. */
  function konacno(p) {
    var R0 = osnovniBroj(p), s0 = p.s0, i0 = p.i0;
    var gornja = Math.min(s0, 1 / R0), lo = 0, hi = gornja, sred, f, k;
    if (!(gornja > 0)) return 0;
    for (k = 0; k < 200; k++) {
      sred = (lo + hi) / 2;
      f = Math.log(s0 / sred) - R0 * (s0 + i0 - sred);
      if (f > 0) lo = sred; else hi = sred;
    }
    return (lo + hi) / 2;
  }

  /* Broj sa decimalnim zarezom, za tekst ispod slike i u naslovu. */
  function f(v, d) {
    if (Math.abs(v) < 0.5 * Math.pow(10, -d)) v = 0;
    return v.toFixed(d).replace('.', ',');
  }

  /* Uslovi modela iz uređenih parametara: s0 = 1 − otporni − i0, najmanje 0.0001. */
  function uslovi(u) {
    return { beta: u.beta, gama: u.gama, i0: u.i0, s0: Math.max(0.0001, 1 - u.otporni - u.i0) };
  }

  /* Rešenje sa dt = 0.1, skraćeno čim i posle vrhunca padne ispod 1e-4; najviše 4000 tačaka. */
  function simulacija(u) {
    var q = uslovi(u), najvise = 3999, r, k, kp, kraj;
    q.dt = 0.1;
    q.koraka = najvise;
    r = resi(q);
    kp = 0;
    for (k = 1; k <= najvise; k++) if (r.i[k] > r.i[kp]) kp = k;
    kraj = najvise;
    for (k = kp + 1; k <= najvise; k++) if (r.i[k] < 1e-4) { kraj = k; break; }
    return {
      q: q, R0: osnovniBroj(q), kp: kp, vrh: vrhunac(q), konac: konacno(q),
      t: r.t.slice(0, kraj + 1), s: r.s.slice(0, kraj + 1), i: r.i.slice(0, kraj + 1), r: r.r.slice(0, kraj + 1)
    };
  }

  /* Slika: udeo 0..1 u x ide od −45 do 45; y u slici ide nadole, pa matematičko y obrni (−y). */
  function X(v) { return -45 + 90 * v; }
  function Y(v) { return 40 - 80 * v; }

  /* Naslov slike rečima, sa β, γ i R₀ (R0 = β/γ). */
  function naslov(u, R0, opis) {
    return '<title>' + opis + '; β = ' + f(u.beta, 2) + ', γ = ' + f(u.gama, 2) + ', R₀ = ' + f(R0, 2) + ' (R0 = β/γ)</title>';
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y).
     Prag 1/R₀ iznad 1 (R₀ < 1) crta se na ivici polja, da linija uvek bude u slici. */
  function svg(p) {
    var u = uredi(p), m = simulacija(u), delovi = [], tacke = [], n = m.t.length, tmax = m.t[n - 1], prag, k;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100" fill="none" role="img">');
    prag = Math.min(1, 1 / m.R0);
    if (u.prikaz === 'fazna') {
      delovi.push(naslov(u, m.R0, 'Fazna ravan: zaraženi prema osetljivima, prag s = 1/R0, vrhunac i kraj'));
      for (k = 0; k < n; k++) tacke.push(z(X(m.s[k])) + ',' + z(Y(m.i[k])));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.rdja + '" stroke-width="1.4"/>');
      delovi.push('<line x1="' + z(X(prag)) + '" y1="-40" x2="' + z(X(prag)) + '" y2="40" stroke="' + BOJE.pepeo + '" stroke-width="0.8"/>');
      delovi.push('<circle cx="' + z(X(m.vrh.s)) + '" cy="' + z(Y(m.vrh.i)) + '" r="1.5" fill="' + BOJE.oker + '" stroke="' + BOJE.oker + '" stroke-width="0.6"/>');
      delovi.push('<circle cx="' + z(X(m.konac)) + '" cy="' + z(Y(0)) + '" r="1.5" fill="' + BOJE.more + '" stroke="' + BOJE.more + '" stroke-width="0.6"/>');
    } else {
      delovi.push(naslov(u, m.R0, 'Tok epidemije u vremenu: osetljivi plavo, zaraženi crveno, oporavljeni zeleno isprekidano'));
      delovi.push('<line x1="-45" y1="' + z(Y(prag)) + '" x2="45" y2="' + z(Y(prag)) + '" stroke="' + BOJE.pepeo + '" stroke-width="0.8"/>');
      for (k = 0; k < n; k++) tacke.push(z(X(m.t[k] / tmax)) + ',' + z(Y(m.s[k])));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.more + '" stroke-width="1.2"/>');
      tacke = [];
      for (k = 0; k < n; k++) tacke.push(z(X(m.t[k] / tmax)) + ',' + z(Y(m.i[k])));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.rdja + '" stroke-width="1.6"/>');
      tacke = [];
      for (k = 0; k < n; k++) tacke.push(z(X(m.t[k] / tmax)) + ',' + z(Y(m.r[k])));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="1.2" stroke-dasharray="3 2"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), m = simulacija(u), q = m.q;
    return [
      { naziv: 'Osnovni reproduktivni broj R₀', vrednost: f(m.R0, 2) },
      { naziv: 'Najveći udeo zaraženih', vrednost: f(100 * m.i[m.kp], 1) + ' % (dan ' + f(m.t[m.kp], 1) + ')' },
      { naziv: 'Konačni udeo osetljivih s∞', vrednost: f(100 * m.konac, 1) + ' %' },
      { naziv: 'Ukupno zaraženih', vrednost: f(100 * (q.s0 + q.i0 - m.konac), 1) + ' %' }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    izvod: izvod, resi: resi, osnovniBroj: osnovniBroj, vrhunac: vrhunac, konacno: konacno
  };
});
