/* Rast · živa scena „populacije“ · jezgro 03-lotka-volterra (lovac i plen).
 * Stotinak populacija su tačke u ravni plen–lovac; svaka kruži oko ravnoteže po svojoj orbiti i ostavlja kratak trag.
 * Pritisak spušta novu populaciju na to mesto ravni: oker tačka i prsten, dok se ne uklopi među ostale.
 * Čista scena: stanje menja samo jezgro (M.izvod) i dodir; vreme vodi okvir sajta.
 * Orbite su zatvorene i model nikad ne miruje, pa scena ne kreće iz novog semena. */
(function (koren) {
  'use strict';
  var P = { alfa: 0.67, beta: 1.33, gama: 1, delta: 1 };
  var XMAX = 3.2, YMAX = 2.2;              /* ivice ravni (malo iznad najveće orbite) */
  var BROJ = 104, KORAKA = 4;              /* populacija na početku, RK4 koraka po sličici */
  var TRAG = 14, SVAKIH = 2;               /* tačaka traga, svaka koja sličica */
  var DT = 0.03, MLADOST = 400, PRSTEN = 70, MAKS = 150;
  var STARO = -1e9;                        /* oznaka za populaciju koja nije dodana dodirom */
  var PUNO = 6.283185307179586;

  /* Poslednja veličina platna (postavlja je crtaj): dodir po njoj zna gde je prst u ravni. */
  var platno = { w: 390, h: 700 };

  function lcg(x) { return (x * 1664525 + 1013904223) % 4294967296; }
  function semeBroj(seme) { var v = isFinite(seme) ? Math.floor(seme) : 7; return ((v % 9999) + 9999) % 9999 + 1; }
  function ogranici(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function razmera(w, h) { return Math.min(w / XMAX, h / YMAX); }

  /* Ravan → platno i natrag (x: plen, y: lovac). */
  function px(x, w, h) { return w / 2 + (x - XMAX / 2) * razmera(w, h); }
  function py(y, w, h) { return h / 2 - (y - YMAX / 2) * razmera(w, h); }
  function nazadX(u, w, h) { return XMAX / 2 + (u - 0.5) * w / razmera(w, h); }
  function nazadY(v, w, h) { return YMAX / 2 - (v - 0.5) * h / razmera(w, h); }

  /* Jedan RK4 korak jezgra: četiri poziva M.izvod. */
  function rk4(M, x, y, dt) {
    var a = M.izvod(x, y, P);
    var b = M.izvod(x + 0.5 * dt * a[0], y + 0.5 * dt * a[1], P);
    var c = M.izvod(x + 0.5 * dt * b[0], y + 0.5 * dt * b[1], P);
    var d = M.izvod(x + dt * c[0], y + dt * c[1], P);
    return [x + dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), y + dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])];
  }

  var S = {
    izdanje: '03-lotka-volterra',

    /* Početno stanje za seme: tačke oko ravnoteže u svim smerovima, sa različitim poluprečnicima.
       Pomeraj je u log-razmeri (množenje), pa su obe brojnosti uvek pozitivne i nijedna tačka ne pada pod ose. */
    pocetak: function (M, seme) {
      var rv = M.ravnoteza(P), r = lcg(semeBroj(seme) * 7919 + 13), j = [], trag = [], mladi = [], i, q, rr;
      for (i = 0; i < BROJ; i++) {
        r = lcg(r); q = PUNO * r / 4294967296;
        r = lcg(r); rr = 0.06 + 0.62 * Math.sqrt(r / 4294967296);
        j.push([rv.x * Math.exp(rr * 1.45 * Math.cos(q)), rv.y * Math.exp(rr * 1.25 * Math.sin(q))]);
        trag.push([]); mladi.push(STARO);
      }
      return { j: j, trag: trag, mladi: mladi, seme: semeBroj(seme), t: 0, prsten: null };
    },

    /* Sve populacije idu napred kroz jezgro; svaka druga sličica pamti tačku traga. */
    korak: function (M, s) {
      var n = s.j.length, j = new Array(n), trag = new Array(n), i, k, x, y, q, stari;
      for (i = 0; i < n; i++) {
        x = s.j[i][0]; y = s.j[i][1];
        for (k = 0; k < KORAKA; k++) { q = rk4(M, x, y, DT); x = q[0]; y = q[1]; }
        /* Sigurnosna mreža: brojnosti ostaju pozitivne i konačne. */
        if (!(x > 0.02)) x = 0.02; else if (!(x < 12)) x = 12;
        if (!(y > 0.02)) y = 0.02; else if (!(y < 12)) y = 12;
        j[i] = [x, y];
        stari = s.trag[i].slice();
        if (s.t % SVAKIH === 0) { stari.push(s.j[i][0], s.j[i][1]); if (stari.length > 2 * TRAG) stari.splice(0, 2); }
        trag[i] = stari;
      }
      return { j: j, trag: trag, mladi: s.mladi, seme: s.seme, t: s.t + 1, prsten: s.prsten };
    },

    /* Pritisak: nova populacija na mestu dodira, u okeru. Pomeraj: ništa. */
    dodir: function (M, s, x, y, vrsta) {
      if (vrsta !== 'pritisak') return { j: s.j, trag: s.trag, mladi: s.mladi, seme: s.seme, t: s.t, prsten: s.prsten };
      if (!isFinite(x)) x = 0.5;
      if (!isFinite(y)) y = 0.5;
      var mx = ogranici(nazadX(ogranici(x, 0, 1), platno.w, platno.h), 0.12, XMAX - 0.1);
      var my = ogranici(nazadY(ogranici(y, 0, 1), platno.w, platno.h), 0.12, YMAX - 0.1);
      var j = s.j.slice(), trag = s.trag.slice(), mladi = s.mladi.slice();
      j.push([mx, my]); trag.push([]); mladi.push(s.t);
      if (j.length > MAKS) { j.shift(); trag.shift(); mladi.shift(); }
      return { j: j, trag: trag, mladi: mladi, seme: s.seme, t: s.t, prsten: { x: mx, y: my, t: s.t } };
    },

    crtaj: function (ctx, s, w, h, boje) {
      platno.w = w; platno.h = h;
      var k = razmera(w, h), n = s.j.length, i, p, q, a, b, m, r, mlada;
      var o = Math.max(1, Math.min(w, h) / 130);
      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);

      /* Ose ravni i tačka ravnoteže. */
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = boje.pepeo; ctx.lineWidth = Math.max(1, o * 0.5); ctx.globalAlpha = 0.45;
      ctx.beginPath(); ctx.moveTo(px(0, w, h), py(0, w, h)); ctx.lineTo(px(XMAX, w, h), py(0, w, h)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(0, w, h), py(0, w, h)); ctx.lineTo(px(0, w, h), py(YMAX, w, h)); ctx.stroke();
      ctx.globalAlpha = 0.6; ctx.fillStyle = boje.rdja;
      ctx.beginPath(); ctx.arc(px(P.gama / P.delta, w, h), py(P.alfa / P.beta, w, h), Math.max(1.5, o * 1.4), 0, PUNO); ctx.fill();

      /* Tragovi: list, a trag nove populacije u okeru. */
      ctx.lineWidth = Math.max(1, o * 0.45);
      for (i = 0; i < n; i++) {
        q = s.trag[i]; m = q.length / 2;
        if (m < 2) continue;
        mlada = s.t - s.mladi[i] < MLADOST;
        ctx.beginPath(); ctx.moveTo(px(q[0], w, h), py(q[1], w, h));
        for (p = 1; p < m; p++) ctx.lineTo(px(q[2 * p], w, h), py(q[2 * p + 1], w, h));
        ctx.lineTo(px(s.j[i][0], w, h), py(s.j[i][1], w, h));
        ctx.strokeStyle = mlada ? boje.oker : boje.list;
        ctx.globalAlpha = mlada ? 0.9 : 0.25;
        ctx.stroke();
      }

      /* Populacije: list, a ona dodana dodirom u okeru dok je mlada. */
      r = Math.max(1.3, o * 0.9);
      ctx.fillStyle = boje.list; ctx.globalAlpha = 0.9;
      ctx.beginPath();
      for (i = 0; i < n; i++) {
        if (s.t - s.mladi[i] < MLADOST) continue;
        a = px(s.j[i][0], w, h); b = py(s.j[i][1], w, h);
        ctx.moveTo(a + r, b); ctx.arc(a, b, r, 0, PUNO);
      }
      ctx.fill();
      r = Math.max(2, o * 1.5);
      ctx.fillStyle = boje.oker; ctx.globalAlpha = 1;
      ctx.beginPath();
      for (i = 0; i < n; i++) {
        if (s.t - s.mladi[i] >= MLADOST) continue;
        a = px(s.j[i][0], w, h); b = py(s.j[i][1], w, h);
        ctx.moveTo(a + r, b); ctx.arc(a, b, r, 0, PUNO);
      }
      ctx.fill();

      /* Prsten oko mesta dodira: širi se i bledi. */
      if (s.prsten && s.t - s.prsten.t < PRSTEN) {
        p = (s.t - s.prsten.t) / PRSTEN;
        ctx.globalAlpha = 1 - p; ctx.strokeStyle = boje.oker; ctx.lineWidth = Math.max(1.5, o * 0.8);
        ctx.beginPath(); ctx.arc(px(s.prsten.x, w, h), py(s.prsten.y, w, h), (0.06 + 0.4 * p) * k, 0, PUNO); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).populacije = S;
})(typeof self !== 'undefined' ? self : this);
