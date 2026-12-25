/* Rast · živa scena „biljke“ · jezgro 20-krosnja (kolonizacija prostora).
 * Krošnja raste ka oblaku tačaka privlačenja; pritisak dodaje grumen novih tačaka oko prsta, pa grane krenu tamo.
 * Čista scena: stanje menja samo jezgro (M.korak) i dodir; vreme vodi okvir sajta. */
(function (koren) {
  'use strict';

  /* Fiksne vrednosti izdanja (korak D, deblo, elipsa krune) i podrazumevani parametri (n, dr, dk, e). */
  var D = 0.05, DEBLO = 28, A = 1.5, B = 1.3, CY = 2.4;
  var N = 300, DR = 0.7, DK = 0.14, E = 2;
  var PAUZA = 200;      /* koraka bez rasta pre novog semena */
  var MLADOST = 200;    /* koraka koliko grane izrasle posle dodira ostaju u okeru */
  var PRSTEN = 70;      /* koraka koliko se vidi prsten oko mesta dodira */
  var GRANICA = 0.3;    /* koliko grumen sme da izađe iz elipse krune */
  var MLAD = 36, MALI = 4;   /* tačaka u grumenu: pritisak, pomeraj */
  var POLU = 0.24, POLU_MALI = 0.1;
  var PUNO = 6.283185307179586;

  /* Poslednja veličina platna (postavlja je crtaj): dodir po njoj zna gde je prst u prostoru modela. */
  var platno = { w: 390, h: 700 };

  /* Slučaj samo iz semena: mali sopstveni generator. */
  function lcg(x) { return (x * 1664525 + 1013904223) % 4294967296; }

  function semeBroj(seme) {
    var v = isFinite(seme) ? Math.floor(seme) : 7;
    return ((v % 9999) + 9999) % 9999 + 1;
  }

  /* Jedinica modela u pikselima: cela krošnja staje u platno. */
  function razmera(w, h) { return Math.min(w / 3.4, h / 3.95); }

  /* Početno stanje za seme: oblak tačaka, zadato deblo, tačke blizu debla već nestale. */
  function napravi(M, seme, t) {
    var j = M.pocetak(M.oblak({ n: N, seme: seme, a: A, b: B, cy: CY }), M.stablo(DEBLO, D), DK);
    return {
      j: j, q: { D: D, dr: DR, dk: DK }, seme: seme, rnd: lcg(seme * 7919 + 13), t: t, mir: 0,
      oblak: j.tacke, broj: j.tacke.length, deb: M.precnik(j.cvorovi, { r0: 1, e: E }),
      novo: 0, tdir: -1000000, prsten: null
    };
  }

  var S = {
    izdanje: '20-krosnja',

    pocetak: function (M, seme) {
      return napravi(M, semeBroj(seme), 0);
    },

    /* Jedan korak jezgra. Kad 200 koraka ništa ne raste i nijedna tačka ne nestane, kreće novo seme. */
    korak: function (M, s) {
      var j = M.korak(s.j, s.q), t = s.t + 1, mir = 0, deb = s.deb;
      if (j.cvorovi.length === s.j.cvorovi.length && j.tacke.length === s.j.tacke.length) mir = s.mir + 1;
      if (mir > PAUZA) {
        var n = napravi(M, (s.seme * 37 + 11) % 9999 + 1, t);
        n.j = M.korak(n.j, n.q);
        return n;
      }
      if (t % 3 === 0) deb = M.precnik(j.cvorovi, { r0: 1, e: E });
      return {
        j: j, q: s.q, seme: s.seme, rnd: s.rnd, t: t, mir: mir, oblak: s.oblak, broj: s.broj, deb: deb,
        novo: s.novo, tdir: s.tdir, prsten: s.prsten
      };
    },

    /* Pritisak: grumen novih tačaka privlačenja oko prsta. Pomeraj: nekoliko tačaka, kao trag prsta. */
    dodir: function (M, s, x, y, vrsta) {
      if (!isFinite(x)) x = 0.5;
      if (!isFinite(y)) y = 0.5;
      var u = Math.min(1, Math.max(0, x)), v = Math.min(1, Math.max(0, y));
      var k = razmera(platno.w, platno.h);
      var mx = (u - 0.5) * platno.w / k, my = (0.5 - v) * platno.h / k + 1.85;
      var ex = mx / (A + GRANICA), ey = (my - CY) / (B + GRANICA), d = Math.sqrt(ex * ex + ey * ey);
      if (d > 1) { mx = mx / d; my = CY + (my - CY) / d; }
      var dodatih = s.j.tacke.length - s.broj, pritisak = vrsta === 'pritisak';
      var broj = pritisak ? (dodatih < 420 ? MLAD : 6) : (dodatih < 150 ? MALI : 0);
      var pol = pritisak ? POLU : POLU_MALI;
      var r = s.rnd, tacke = s.j.tacke.slice(), i, g, q;
      for (i = 0; i < broj; i++) {
        r = lcg(r); g = PUNO * r / 4294967296;
        r = lcg(r); q = pol * Math.sqrt(r / 4294967296);
        tacke.push({ x: mx + q * Math.cos(g), y: my + q * Math.sin(g) });
      }
      return {
        j: { cvorovi: s.j.cvorovi.slice(), tacke: tacke }, q: s.q, seme: s.seme, rnd: r, t: s.t, mir: 0,
        oblak: s.oblak, broj: s.broj, deb: s.deb,
        novo: broj ? s.j.cvorovi.length : s.novo, tdir: broj ? s.t : s.tdir,
        prsten: { x: mx, y: my, t: s.t, r: pol }
      };
    },

    crtaj: function (ctx, s, w, h, boje) {
      var k = razmera(w, h), ox = w / 2, oy = h / 2 + 1.85 * k;
      platno.w = w; platno.h = h;
      var j = s.j, cv = j.cvorovi, tk = j.tacke, n = cv.length, m = tk.length, deb = s.deb, i, q, c, p, r, sir, kanta, kljuc, t, crta;
      var novo = s.t - s.tdir < MLADOST ? s.novo : n, deca = [], kante = [];

      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);

      /* Elipsa krune: prostor koji grane traže. */
      ctx.beginPath();
      for (i = 0; i <= 72; i++) {
        q = PUNO * (i % 72) / 72;
        p = ox + A * k * Math.cos(q); r = oy - (CY + B * Math.sin(q)) * k;
        if (i === 0) ctx.moveTo(p, r); else ctx.lineTo(p, r);
      }
      ctx.globalAlpha = 0.12; ctx.fillStyle = boje.mahovina; ctx.fill();
      ctx.globalAlpha = 0.5; ctx.strokeStyle = boje.mahovina; ctx.lineWidth = 1; ctx.stroke();

      /* Tlo. */
      ctx.globalAlpha = 1; ctx.strokeStyle = boje.pepeo; ctx.lineWidth = Math.max(1.5, 3 * k / 250);
      ctx.beginPath(); ctx.moveTo(ox - 1.7 * k, oy); ctx.lineTo(ox + 1.7 * k, oy); ctx.stroke();

      /* Tačke: ceo početni oblak (pojedene su blede), žive tačke oblaka, tačke dodane dodirom u okeru. */
      q = Math.max(1, 2.5 * k / 250);
      ctx.globalAlpha = 0.28; ctx.fillStyle = boje.pepeo;
      ctx.beginPath();
      for (i = 0; i < s.oblak.length; i++) {
        p = ox + s.oblak[i].x * k; r = oy - s.oblak[i].y * k;
        ctx.moveTo(p + q, r); ctx.arc(p, r, q, 0, PUNO);
      }
      ctx.fill();
      q = Math.max(1.2, 4 * k / 250);
      ctx.globalAlpha = 0.8; ctx.fillStyle = boje.mahovina;
      ctx.beginPath();
      for (i = 0; i < m && i < s.broj; i++) {
        p = ox + tk[i].x * k; r = oy - tk[i].y * k;
        ctx.moveTo(p + q, r); ctx.arc(p, r, q, 0, PUNO);
      }
      ctx.fill();
      q = Math.max(1.8, 5 * k / 250);
      ctx.globalAlpha = 1; ctx.fillStyle = boje.oker;
      ctx.beginPath();
      for (i = s.broj; i < m; i++) {
        p = ox + tk[i].x * k; r = oy - tk[i].y * k;
        ctx.moveTo(p + q, r); ctx.arc(p, r, q, 0, PUNO);
      }
      ctx.fill();

      /* Grane: debljina iz pravila cevi (M.precnik), u koracima od pola piksela; mastilo za grane, list za vrhove, oker za nove. */
      for (i = 1; i < n; i++) deca[cv[i].roditelj] = true;
      for (i = n - 1; i >= 1; i--) {
        sir = Math.min(18, 1.4 + 1.2 * (deb[i] === undefined ? 1 : deb[i])) * k / 250;
        kljuc = Math.max(1, Math.round(sir * 2));
        kanta = kante[kljuc] || (kante[kljuc] = [[], [], []]);
        kanta[i >= novo ? 2 : (deca[i] ? 0 : 1)].push(i);
      }
      ctx.lineCap = 'round';
      for (kljuc = 0; kljuc < kante.length; kljuc++) {
        kanta = kante[kljuc];
        if (!kanta) continue;
        for (t = 0; t < 3; t++) {
          crta = kanta[t];
          if (!crta.length) continue;
          ctx.strokeStyle = t === 0 ? boje.mastilo : (t === 1 ? boje.list : boje.oker);
          ctx.lineWidth = kljuc / 2;
          ctx.beginPath();
          for (i = 0; i < crta.length; i++) {
            c = cv[crta[i]]; p = cv[c.roditelj];
            ctx.moveTo(ox + p.x * k, oy - p.y * k); ctx.lineTo(ox + c.x * k, oy - c.y * k);
          }
          ctx.stroke();
        }
      }

      /* Vrhovi grana. */
      q = Math.max(1.5, 4.5 * k / 250);
      for (t = 1; t < 3; t++) {
        ctx.fillStyle = t === 1 ? boje.list : boje.oker;
        ctx.beginPath(); crta = 0;
        for (i = 1; i < n; i++) {
          if (deca[i] || (i >= novo) !== (t === 2)) continue;
          p = ox + cv[i].x * k; r = oy - cv[i].y * k;
          ctx.moveTo(p + q, r); ctx.arc(p, r, q, 0, PUNO); crta++;
        }
        if (crta) ctx.fill();
      }

      /* Prsten oko mesta dodira: širi se i bledi. */
      if (s.prsten && s.t - s.prsten.t < PRSTEN) {
        t = (s.t - s.prsten.t) / PRSTEN;
        ctx.globalAlpha = 1 - t; ctx.strokeStyle = boje.oker; ctx.lineWidth = Math.max(1.5, 3 * k / 250);
        ctx.beginPath(); ctx.arc(ox + s.prsten.x * k, oy - s.prsten.y * k, (s.prsten.r + 0.5 * t) * k, 0, PUNO); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).biljke = S;
})(typeof self !== 'undefined' ? self : this);
