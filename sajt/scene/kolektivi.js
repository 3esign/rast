/* Rast · živa scena „kolektivi“ · jezgro 15-jato (red bez vođe).
 * Sto ptica u ravni bez zidova; svaka vidi samo susede i sledi razdvajanje, poravnanje i okupljanje.
 * Kamera prati težište jata, pa je smer kretanja vidljiv po tragovima. Zeleno = jedinka koja plovi sa srednjim smerom jata,
 * mastilo = još ide svojim putem, oker = ono što je dirnuto. Pomeraj prsta okreće bliske ptice ka prstu, pritisak ih razbija.
 * Stanje menja samo jezgro (M.korak) i dodir; vreme vodi okvir sajta. */
(function (koren) {
  'use strict';
  var N = 100, L = 2.5 * Math.sqrt(N), TRAG = 25, MIR = 200;
  var VID = { w: 1, h: 1 };   /* poslednja veličina platna iz crtaj: dodir zna gde je prst u svetu */

  function novoSeme(seme) {
    var x = ((seme | 0) * 1664525 + 1013904223) % 4294967296;
    return (x >>> 0) % 9999 + 1;
  }

  var S = {
    izdanje: '15-jato',

    /* Sve ptice u kvadratu L × L, svaka u slučajnom smeru (slučaj daje seme kroz jezgro). */
    pocetak: function (M, seme) {
      var q = { n: N, L: L, v0: 1, rs: 1, vmax: 1.5, dt: 0.1, r: 4, ws: 1.5, wa: 1, wc: 0.2, seme: seme };
      var j = M.pocetak(q), top = [], i;
      for (i = 0; i < j.length; i++) top.push(0);
      return { j: j, q: q, t: 0, seme: seme, cx: L / 2, cy: L / 2, raspon: L * 1.15, mir: 0, ist: [j], top: top, dirnut: null };
    },

    /* Jedan korak jezgra. Kamera (težište) i zum (raspon) idu za jatom; kad se jato sasvim umiri, kreće iz novog semena. */
    korak: function (M, s) {
      var sqrt = Math.sqrt;
      var j = M.korak(s.j, s.q), n = j.length, i, o, sx = 0, sy = 0, r2 = 0, cx, cy, cilj, mir, ist, top;
      for (i = 0; i < n; i++) { o = j[i]; sx += o.x; sy += o.y; }
      cx = n ? sx / n : s.cx; cy = n ? sy / n : s.cy;
      for (i = 0; i < n; i++) { o = j[i]; r2 += (o.x - cx) * (o.x - cx) + (o.y - cy) * (o.y - cy); }
      cilj = Math.min(s.q.L * 1.15, Math.max(14, 2.6 * (n ? sqrt(r2 / n) : 0) + 6));
      mir = M.poredak(j) >= 0.97 ? s.mir + 1 : 0;
      if (mir >= MIR) return S.pocetak(M, novoSeme(s.seme));
      ist = s.ist.slice(); ist.push(j); if (ist.length > TRAG) ist.shift();
      top = new Array(n);
      for (i = 0; i < n; i++) top[i] = (s.top[i] || 0) * 0.975;
      return {
        j: j, q: s.q, t: s.t + 1, seme: s.seme, cx: cx, cy: cy,
        raspon: s.raspon + (cilj - s.raspon) * 0.03, mir: mir, ist: ist, top: top, dirnut: s.dirnut
      };
    },

    /* x, y su u [0, 1] preko platna. Pomeraj: ptice u dometu okreću brzinu ka prstu. Pritisak: razbeže se od njega. */
    dodir: function (M, s, x, y, vrsta) {
      var sqrt = Math.sqrt, j = s.j, n = j.length, i, o, nova = [], top = [];
      var R = 0.45 * s.raspon, m = Math.min(VID.w, VID.h), pritisak = vrsta === 'pritisak';
      var u = Math.min(1, Math.max(0, x)), v = Math.min(1, Math.max(0, y));
      var wx = s.cx + (u - 0.5) * s.raspon * VID.w / m, wy = s.cy - (v - 0.5) * s.raspon * VID.h / m;
      for (i = 0; i < n; i++) {
        o = j[i];
        var dx = wx - o.x, dy = wy - o.y, d = sqrt(dx * dx + dy * dy), vx = o.vx, vy = o.vy, c = 0, b = 0, sp, t;
        if (d < R) {
          if (d > 1e-9) { c = dx / d; b = dy / d; }
          if (pritisak) { vx = -1.5 * c; vy = -1.5 * b; }
          else {
            sp = sqrt(vx * vx + vy * vy);
            if (sp < 0.2) { vx = c; vy = b; sp = 1; }
            else {
              vx = 0.35 * vx / sp + 0.65 * c; vy = 0.35 * vy / sp + 0.65 * b;
              t = sqrt(vx * vx + vy * vy) || 1;
              vx = vx / t * sp; vy = vy / t * sp;
            }
          }
        }
        nova.push({ x: o.x, y: o.y, vx: vx, vy: vy });
        top.push(d < R ? 1 : (s.top[i] || 0));
      }
      return {
        j: nova, q: s.q, t: s.t, seme: s.seme, cx: s.cx, cy: s.cy, raspon: s.raspon, mir: s.mir, ist: s.ist, top: top,
        dirnut: { x: wx, y: wy, t: s.t, vrsta: pritisak ? 'pritisak' : 'pomeraj' }
      };
    },

    crtaj: function (ctx, s, w, h, boje) {
      var sqrt = Math.sqrt, j = s.j, n = j.length, ist = s.ist || [j], top = s.top || [];
      var k = Math.min(w, h) / s.raspon, cx = w / 2, cy = h / 2, duz = Math.min(0.55 * k, 22), polu = 0.38 * duz;
      var i, t, o, x, y, px, py, mx = 0, my = 0, mm, c, b, sl, a, d, r, starost;
      VID.w = w; VID.h = h;
      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);

      for (i = 0; i < n; i++) { o = j[i]; mx += o.vx; my += o.vy; }
      mm = sqrt(mx * mx + my * my);

      /* Trag poslednjih stanja: svet u kome se jato kreće, pa se vidi kuda ide. */
      ctx.strokeStyle = boje.pepeo;
      ctx.lineWidth = Math.max(1, k * 0.03);
      ctx.lineJoin = 'round';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      for (i = 0; i < n; i++) {
        for (t = 0; t < ist.length; t++) {
          o = ist[t][i];
          if (!o) continue;
          px = cx + (o.x - s.cx) * k; py = cy - (o.y - s.cy) * k;
          if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      /* Ptice: trougao okrenut ka brzini. */
      for (sl = 0; sl < 3; sl++) {
        ctx.beginPath();
        for (i = 0; i < n; i++) {
          o = j[i];
          d = sqrt(o.vx * o.vx + o.vy * o.vy);
          a = d > 0 && mm > 0.2 ? (o.vx * mx + o.vy * my) / (d * mm) : -1;
          r = sl === 2 ? (top[i] || 0) : sl === 1 ? (a >= 0.7 && (top[i] || 0) < 0.04 ? 1 : 0) : ((top[i] || 0) < 0.04 && a < 0.7 ? 1 : 0);
          if (!r) continue;
          if (d > 0) { c = o.vx / d; b = o.vy / d; } else { c = 1; b = 0; }
          x = cx + (o.x - s.cx) * k; y = cy - (o.y - s.cy) * k;
          ctx.moveTo(x + duz * c, y - duz * b);
          ctx.lineTo(x - 0.62 * duz * c - polu * b, y + 0.62 * duz * b - polu * c);
          ctx.lineTo(x - 0.62 * duz * c + polu * b, y + 0.62 * duz * b + polu * c);
          ctx.closePath();
        }
        ctx.globalAlpha = sl === 2 ? 0.95 : 0.9;
        ctx.fillStyle = sl === 2 ? boje.oker : sl === 1 ? boje.list : boje.mastilo;
        ctx.fill();
      }

      /* Mesto dodira: prsten dometa; pritisak širi, pomeraj skuplja. */
      if (s.dirnut && s.t - s.dirnut.t < 90) {
        starost = (s.t - s.dirnut.t) / 90;
        r = 0.45 * s.raspon * k * (s.dirnut.vrsta === 'pritisak' ? 0.3 + 0.7 * starost : 1 - 0.45 * starost);
        x = cx + (s.dirnut.x - s.cx) * k; y = cy - (s.dirnut.y - s.cy) * k;
        ctx.globalAlpha = 0.85 * (1 - starost);
        ctx.strokeStyle = boje.oker;
        ctx.lineWidth = Math.max(1.5, k * 0.05);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 6.2832);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, Math.max(2, k * 0.12), 0, 6.2832);
        ctx.fillStyle = boje.oker;
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).kolektivi = S;
})(typeof self !== 'undefined' ? self : this);
