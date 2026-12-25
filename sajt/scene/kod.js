/* Rast · živa scena „kod“ · jezgro 17-genetski-kod.
 * Traka iRNK u bojama baza teče u tri reda kao zmija; ispod svakog kodona je njegova aminokiselina.
 * Svakih nekoliko koraka jedna baza mutira (M.zameni), čitanje (M.prevedi) menja lanac ili ga prekine na stop kodonu.
 * Pritisak menja bazu pod prstom. Stanje menja samo jezgro i dodir; slučaj samo iz semena. */
(function (koren) {
  'use strict';
  var BAZE = 'UCAG';
  var BOJA_BAZE = ['list', 'more', 'oker', 'rdja'];
  var GRUPE = ['*', 'DE', 'KRH', 'STCYNQ'];
  var BOJA_GRUPE = ['pepeo', 'more', 'oker', 'mahovina', 'slama'];
  var REDOVA = 3, PO_REDU = 12, MARG_X = 0.03, MARG_Y = 0.02;
  var KORAK_MUT = 24, NAJVISE_MUT = 40, PAUZA = 200, POSLE_DODIRA = 140, MOD = 4294967296;

  function sledeci(x) { return (x * 1664525 + 1013904223) % MOD; }
  function grupa(slovo) { var i = GRUPE.indexOf(slovo); return i < 0 ? 4 : i; }

  /* Nov niz iz semena: prvi kodon AUG, ostalo iz semena; svaka baza prolazi kroz jezgro.
   * Polazni niz ne staje na stop kodonu: treću bazu pomeramo dok čitanje ne prođe. */
  function noviNiz(M, x) {
    var j = 'UUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUUU', i, b, p;
    for (i = 0; i < j.length; i++) {
      x = sledeci(x);
      b = i < 3 ? 'AUG'.charAt(i) : BAZE.charAt(Math.floor(x / MOD * 4));
      j = M.zameni(j, i, b);
      for (p = 0; p < 3 && i % 3 === 2 && M.prevedi(j, 0).kraj === 'stop'; p++) {
        b = BAZE.charAt((BAZE.indexOf(b) + 1) % 4);
        j = M.zameni(j, i, b);
      }
    }
    return { j: j, x: x };
  }

  /* Stanje: j je mRNK (ono što vraća M.zameni), niz i kraj su čitanje (M.prevedi), ostalo vodi scena. */
  function slozi(M, j, o) {
    var p = M.prevedi(j, 0), s = { j: j, niz: p.niz, kraj: p.kraj }, k;
    for (k in o) s[k] = o[k];
    return s;
  }

  /* Mesto baze (0..35) ispod tačke (x, y) u [0, 1]; redovi se čitaju naizmenično. */
  function mesto(x, y, n) {
    var r, c;
    if (!(x >= 0)) x = 0;
    if (x > 1) x = 1;
    if (!(y >= 0)) y = 0;
    if (y > 1) y = 1;
    r = Math.min(REDOVA - 1, Math.max(0, Math.floor((y - MARG_Y) / (1 - 2 * MARG_Y) * REDOVA)));
    c = Math.min(PO_REDU - 1, Math.max(0, Math.floor((x - MARG_X) / (1 - 2 * MARG_X) * PO_REDU)));
    return Math.min(n - 1, r * PO_REDU + (r % 2 === 0 ? c : PO_REDU - 1 - c));
  }

  var S = {
    izdanje: '17-genetski-kod',

    pocetak: function (M, seme) {
      var x = Math.floor(Math.abs(+seme)) % MOD, n;
      if (!isFinite(x)) x = 1;
      n = noviNiz(M, x);
      return slozi(M, n.j, { x: n.x, t: 0, br: 0, mut: -1, tm: 0, dir: 0, pok: -1, tiho: 0, pauza: 0, seme: x, star: '' });
    },

    /* Jedan korak: čita niz; svakih KORAK_MUT koraka menja jednu bazu. Kad lanac stane na stop kodonu,
     * scena miruje oko 200 koraka (čitanje i dalje teče), pa krene iz novog semena. */
    korak: function (M, s) {
      var j = s.j, x = s.x, t = s.t + 1, br = s.br, mut = s.mut, tm = s.tm, dir = s.dir;
      var tiho = s.tiho, pauza = s.pauza, star = s.star, seme = s.seme, p, k, b, q;
      p = M.prevedi(j, 0);
      tiho = p.kraj === 'stop' ? tiho + 1 : 0;
      if (pauza > 0) pauza--;
      else if (p.kraj !== 'stop' && br < NAJVISE_MUT && t % KORAK_MUT === 0) {
        x = sledeci(x); k = Math.floor(x / MOD * j.length);
        x = sledeci(x); b = BAZE.indexOf(j.charAt(k)) + 1 + Math.floor(x / MOD * 3);
        star = p.niz;
        j = M.zameni(j, k, BAZE.charAt(b % 4));
        br++; mut = k; tm = t; dir = 0;
      }
      if (tiho >= PAUZA || br >= NAJVISE_MUT) {
        x = sledeci(x); seme = x;
        q = noviNiz(M, x); j = q.j; x = q.x;
        br = 0; mut = -1; tm = t; dir = 0; tiho = 0; pauza = 0; star = '';
      }
      return slozi(M, j, { x: x, t: t, br: br, mut: mut, tm: tm, dir: dir, pok: s.pok, tiho: tiho, pauza: pauza, seme: seme, star: star });
    },

    /* Pritisak: baza pod prstom postaje sledeća u nizu U, C, A, G. Pomeraj samo označi bazu. */
    dodir: function (M, s, x, y, vrsta) {
      var i = mesto(x, y, s.j.length), j, p;
      if (vrsta !== 'pritisak') {
        return slozi(M, s.j, { x: s.x, t: s.t, br: s.br, mut: s.mut, tm: s.tm, dir: s.dir, pok: i, tiho: s.tiho, pauza: s.pauza, seme: s.seme, star: s.star });
      }
      j = M.zameni(s.j, i, BAZE.charAt((BAZE.indexOf(s.j.charAt(i)) + 1) % 4));
      p = M.prevedi(j, 0);
      return slozi(M, j, { x: s.x, t: s.t, br: s.br, mut: i, tm: s.t, dir: 1, pok: i, tiho: p.kraj === 'stop' ? s.tiho : 0, pauza: POSLE_DODIRA, seme: s.seme, star: s.niz });
    },

    crtaj: function (ctx, s, w, h, boje) {
      var j = s.j, n = j.length, niz = s.niz, L = niz.length, stop = s.kraj === 'stop';
      var zadnji = stop ? L : L - 1, cit = Math.floor(s.t / 4) % ((zadnji + 1) || 1);
      var bw = (w - 2 * MARG_X * w) / PO_REDU, bh = (h - 2 * MARG_Y * h) / REDOVA;
      var th = bh * 0.13, tw = Math.min(bw * 0.7, th * 2.2), rk = Math.max(0.5, Math.min(bh * 0.19, bw * 1.15));
      var i, k, a, x, y, star = s.star, mut = s.mut, traj = s.dir ? POSLE_DODIRA : KORAK_MUT, staro;
      function xm(i) { var r = Math.floor(i / PO_REDU), q = i % PO_REDU; return MARG_X * w + (r % 2 === 0 ? q : PO_REDU - 1 - q) * bw + bw / 2; }
      function ym(i, f) { return MARG_Y * h + Math.floor(i / PO_REDU) * bh + bh * f; }

      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);

      /* nit trake */
      ctx.strokeStyle = boje.pepeo;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(xm(0), ym(0, 0.09));
      for (i = 1; i < n; i++) ctx.lineTo(xm(i), ym(i, 0.09));
      ctx.stroke();

      /* baze: one iza stop kodona se ne čitaju */
      for (i = 0; i < n; i++) {
        ctx.globalAlpha = Math.floor(i / 3) <= zadnji ? 1 : 0.28;
        ctx.fillStyle = boje[BOJA_BAZE[BAZE.indexOf(j.charAt(i))]];
        ctx.fillRect(xm(i) - tw / 2, ym(i, 0.09) - th / 2, tw, th);
      }

      /* zagrade kodona; podebljana je ona koja se upravo čita */
      ctx.strokeStyle = boje.mastilo;
      for (k = 0; k * 3 + 2 < n; k++) {
        ctx.globalAlpha = k > zadnji ? 0.12 : k === cit ? 1 : 0.35;
        ctx.lineWidth = k === cit ? 3 : 1.5;
        ctx.beginPath();
        ctx.moveTo(xm(k * 3), ym(k * 3, 0.2));
        ctx.lineTo(xm(k * 3 + 2), ym(k * 3, 0.2));
        ctx.stroke();
      }

      /* lanac aminokiselina */
      ctx.lineWidth = 2;
      for (k = 0; k < L - 1; k++) {
        ctx.globalAlpha = k + 1 <= cit ? 1 : 0.35;
        ctx.beginPath();
        ctx.moveTo(xm(k * 3 + 1), ym(k * 3, 0.56));
        ctx.lineTo(xm(k * 3 + 4), ym(k * 3 + 3, 0.56));
        ctx.stroke();
      }
      if (stop && L > 0) {
        ctx.strokeStyle = boje.rdja;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(xm((L - 1) * 3 + 1), ym((L - 1) * 3, 0.56));
        ctx.lineTo(xm(L * 3 + 1), ym(L * 3, 0.56));
        ctx.stroke();
      }
      ctx.strokeStyle = boje.mastilo;
      for (k = 0; k < L; k++) {
        ctx.globalAlpha = k <= cit ? 1 : 0.4;
        ctx.fillStyle = boje[BOJA_GRUPE[grupa(niz.charAt(k))]];
        ctx.beginPath();
        ctx.arc(xm(k * 3 + 1), ym(k * 3, 0.56), rk * (k === cit ? 1.18 : 1), 0, 6.2832);
        ctx.fill();
        ctx.globalAlpha *= 0.3;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      /* stop kodon: prsten bez aminokiseline */
      if (stop) {
        x = xm(L * 3 + 1);
        y = ym(L * 3, 0.56);
        ctx.globalAlpha = L === cit ? 1 : 0.6;
        ctx.fillStyle = boje.pepeo;
        ctx.beginPath();
        ctx.arc(x, y, rk * 0.45, 0, 6.2832);
        ctx.fill();
        ctx.strokeStyle = boje.rdja;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(x, y, rk * (L === cit ? 1.15 : 0.9), 0, 6.2832);
        ctx.stroke();
      }

      /* poslednja izmena: okvir oko baze, nit do kodona i prsten oko aminokiseline koja se promenila */
      if (mut >= 0 && mut < n && s.t - s.tm < traj) {
        a = 1 - (s.t - s.tm) / traj;
        k = Math.floor(mut / 3);
        ctx.strokeStyle = boje.mastilo;
        ctx.globalAlpha = a;
        ctx.lineWidth = s.dir ? 3 : 1.5;
        ctx.strokeRect(xm(mut) - tw / 2 - 3, ym(mut, 0.09) - th / 2 - 3, tw + 6, th + 6);
        if (k <= zadnji) {
          x = xm(k * 3 + 1);
          y = ym(k * 3, 0.56);
          ctx.globalAlpha = a * 0.7;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(xm(mut), ym(mut, 0.09) + th / 2 + 3);
          ctx.lineTo(x, y - rk);
          ctx.stroke();
          staro = star !== '' && star.charAt(k) !== niz.charAt(k);
          if ((k < L && staro) || (stop && k === L && star.length > L)) {
            ctx.globalAlpha = a;
            ctx.lineWidth = s.dir ? 3.5 : 2;
            ctx.beginPath();
            ctx.arc(x, y, rk * (stop && k === L ? 1.45 : 1.4), 0, 6.2832);
            ctx.stroke();
          }
        }
      }

      /* baza pod pokazivačem */
      if (s.pok >= 0 && s.pok < n && s.pok !== mut) {
        ctx.strokeStyle = boje.mastilo;
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(xm(s.pok) - tw / 2 - 2, ym(s.pok, 0.09) - th / 2 - 2, tw + 4, th + 4);
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).kod = S;
})(typeof self !== 'undefined' ? self : this);
