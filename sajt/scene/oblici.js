/* Rast · živa scena „oblici“ · jezgro 13-voronoj (Voronoi + Lojdov korak).
 * Mesta iz slučajnog semena klize u težišta svojih ćelija i opuštaju se ka ravnomernom saću;
 * pritisak dodaje novo mesto, pomeraj vuče najbliže mesto za prstom.
 * Čista scena: stanje menja samo jezgro (M.lloyd) i dodir; vreme vodi okvir sajta. */
(function (koren) {
  'use strict';
  var OKVIR = { w: 16, h: 10 }, N = 24, NAJVISE = 60, PAUZA = 200, PRAG = 1e-7, HLAD = 0.975;
  var vid = { w: 1280, h: 800 };   /* poslednja veličina platna koju je video crtaj; dodir ne dobija w, h */

  function stezi(v, a, b) { return v < a ? a : (v > b ? b : v); }

  /* Okvir 16 × 10 prekriva platno: duža strana okvira ide uz dužu stranu platna, pa se na uspravnom platnu okreće. */
  function mapa(w, h) {
    var kL = Math.max(w / OKVIR.w, h / OKVIR.h), kP = Math.max(w / OKVIR.h, h / OKVIR.w), u = kP < kL, k = u ? kP : kL;
    return { k: k, u: u, ox: (w - (u ? OKVIR.h : OKVIR.w) * k) / 2, oy: (h - (u ? OKVIR.w : OKVIR.h) * k) / 2 };
  }
  function px(m, x, y) { return m.u ? m.ox + y * m.k : m.ox + x * m.k; }
  function py(m, x, y) { return m.u ? m.oy + x * m.k : m.oy + (OKVIR.h - y) * m.k; }

  /* Tačka platna (u, v u [0, 1]) -> tačka okvira, svedena na okvir. */
  function uOkvir(u, v) {
    var m = mapa(vid.w, vid.h);
    var X = stezi(u === u ? u : 0.5, 0, 1) * vid.w, Y = stezi(v === v ? v : 0.5, 0, 1) * vid.h;
    var x = m.u ? (Y - m.oy) / m.k : (X - m.ox) / m.k;
    var y = m.u ? (X - m.ox) / m.k : OKVIR.h - (Y - m.oy) / m.k;
    return { x: stezi(x === x ? x : OKVIR.w / 2, 0, OKVIR.w), y: stezi(y === y ? y : OKVIR.h / 2, 0, OKVIR.h) };
  }

  /* Ćelije svih mesta za crtež; crtaj nema M, pa ih držimo u stanju. */
  function celije(M, j) {
    var izlaz = [], i;
    for (i = 0; i < j.length; i++) izlaz.push(M.celija(i, j, OKVIR));
    return izlaz;
  }

  /* Mesto ne pada tačno na drugo (dva mesta na istom mestu daju istu ćeliju). */
  function razmakni(q, j, osim) {
    var p = { x: q.x, y: q.y }, n = j.length, i, dx, dy, pok = 0;
    for (i = 0; i < n && pok < 8; i++) {
      if (i === osim) continue;
      dx = p.x - j[i].x; dy = p.y - j[i].y;
      if (dx * dx + dy * dy < 1e-6) {
        p.x = stezi(p.x + 0.031, 0, OKVIR.w);
        p.y = stezi(p.y + 0.023, 0, OKVIR.h);
        pok++;
        i = -1;
      }
    }
    return p;
  }

  var S = {
    izdanje: '13-voronoj',

    /* Seme iz semena: N mesta u okviru, jezgro odmah radi prvi Lojdov korak. */
    pocetak: function (M, seme) {
      var sem = Math.round(seme), poc, j, top = [], i;
      if (!(sem >= 0)) sem = 1;
      poc = M.mesta({ n: N, seme: sem, w: OKVIR.w, h: OKVIR.h });
      j = M.lloyd(poc, OKVIR);
      for (i = 0; i < N; i++) top.push(0);
      return { j: j, pol: celije(M, j), poc: poc, top: top, seme: sem, mir: 0 };
    },

    /* Jedan Lojdov korak po sličici. Kad se ćelije umire (PAUZA sličica), kreće iz novog semena. */
    korak: function (M, s) {
      var stara = s.j, j = M.lloyd(stara, OKVIR), n = j.length, top = [], m = 0, i, dx, dy, d, mir;
      for (i = 0; i < n; i++) {
        dx = j[i].x - stara[i].x; dy = j[i].y - stara[i].y;
        d = dx * dx + dy * dy;
        if (d > m) m = d;
        d = (s.top[i] || 0) * HLAD;
        top.push(d < 0.01 ? 0 : d);
      }
      mir = m < PRAG ? s.mir + 1 : 0;
      if (mir >= PAUZA) {
        M.lloyd(stara, OKVIR);
        return S.pocetak(M, s.seme + 1);
      }
      return { j: j, pol: celije(M, j), poc: s.poc, top: top, seme: s.seme, mir: mir };
    },

    /* Pritisak dodaje mesto na dodiru (kad ih je već NAJVISE, najdalje mesto odlazi); pomeraj vuče najbliže mesto. */
    dodir: function (M, s, x, y, vrsta) {
      var stara = s.j, n = stara.length, j = [], top = [], i, k, d, dal = -1, dd = -1, q = uOkvir(x, y);
      for (i = 0; i < n; i++) {
        j.push({ x: stara[i].x, y: stara[i].y });
        top.push(s.top[i] || 0);
      }
      if (vrsta === 'pritisak') {
        if (n >= NAJVISE) {
          for (i = 0; i < n; i++) {
            d = (stara[i].x - q.x) * (stara[i].x - q.x) + (stara[i].y - q.y) * (stara[i].y - q.y);
            if (d > dd) { dd = d; dal = i; }
          }
          j.splice(dal, 1);
          top.splice(dal, 1);
        }
        j.push(razmakni(q, j, -1));
        top.push(1);
      } else {
        k = M.najblizi(q, stara);
        if (k >= 0 && k < n) {
          j[k] = razmakni(q, j, k);
          top[k] = 1;
        }
      }
      return { j: j, pol: celije(M, j), poc: s.poc, top: top, seme: s.seme, mir: s.mir };
    },

    /* Ćelije u jednoj zelenoj (gušće kad imaju manje strana), ivice mastilom, putanje mesta sive;
     * novo ili dirnuto mesto i njegova ćelija u okeru dok se ne ohladi. */
    crtaj: function (ctx, s, w, h, boje) {
      var T = s.j, pol = s.pol, poc = s.poc, top = s.top, n = T.length, m = mapa(w, h), k = m.k, i, a, p, q, str, v, r, dah;
      vid.w = w;
      vid.h = h;
      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);
      /* Predah pred novi početak: dok mir raste, slika lagano bledi. */
      dah = s.mir > PAUZA - 120 ? 1 - 0.6 * (s.mir - (PAUZA - 120)) / 120 : 1;
      ctx.lineWidth = Math.max(1, k * 0.022);
      ctx.strokeStyle = boje.mastilo;
      for (i = 0; i < n; i++) {
        p = pol[i];
        str = p ? p.length : 0;
        if (str < 3) continue;
        ctx.beginPath();
        ctx.moveTo(px(m, p[0].x, p[0].y), py(m, p[0].x, p[0].y));
        for (a = 1; a < str; a++) ctx.lineTo(px(m, p[a].x, p[a].y), py(m, p[a].x, p[a].y));
        ctx.closePath();
        ctx.globalAlpha = (str === 6 ? 0.24 : str === 5 ? 0.15 : str < 5 ? 0.36 : 0.08) * dah;
        ctx.fillStyle = boje.list;
        ctx.fill();
        v = top[i] || 0;
        if (v > 0) {
          ctx.globalAlpha = 0.75 * v * dah;
          ctx.fillStyle = boje.oker;
          ctx.fill();
        }
        ctx.globalAlpha = 0.8 * dah;
        ctx.stroke();
      }
      /* Putanja svakog mesta: odakle je krenulo. */
      ctx.strokeStyle = boje.pepeo;
      ctx.lineWidth = Math.max(1, k * 0.014);
      r = Math.max(1.5, k * 0.06);
      for (i = 0; i < n; i++) {
        if (i >= poc.length) break;
        q = poc[i];
        p = T[i];
        ctx.globalAlpha = 0.7 * dah;
        ctx.beginPath();
        ctx.moveTo(px(m, q.x, q.y), py(m, q.x, q.y));
        ctx.lineTo(px(m, p.x, p.y), py(m, p.x, p.y));
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(px(m, q.x, q.y), py(m, q.x, q.y), r, 0, 6.2832);
        ctx.stroke();
      }
      /* Mesta: mastilo; preko njega oker dok je mesto novo ili dirnuto. */
      r = Math.max(2, k * 0.085);
      for (i = 0; i < n; i++) {
        p = T[i];
        v = top[i] || 0;
        ctx.globalAlpha = dah;
        ctx.fillStyle = boje.mastilo;
        ctx.beginPath();
        ctx.arc(px(m, p.x, p.y), py(m, p.x, p.y), r, 0, 6.2832);
        ctx.fill();
        if (v > 0) {
          ctx.globalAlpha = v * dah;
          ctx.fillStyle = boje.oker;
          ctx.beginPath();
          ctx.arc(px(m, p.x, p.y), py(m, p.x, p.y), r * (1 + 0.9 * v), 0, 6.2832);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).oblici = S;
})(typeof self !== 'undefined' ? self : this);
