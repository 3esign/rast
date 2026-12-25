/* Rast · živa scena „sare“ · jezgro 11-grej-skot (Grej–Skot).
 * Pege autokatalizatora v niču iz semena, rastu i dele se dok ne ispune polje; prst seje v (i troši u) u poljima kroz koja prolazi.
 * Čista scena: stanje menja samo jezgro (M.korak) i dodir; vreme vodi okvir sajta. */
(function (koren) {
  'use strict';
  var N = 128, KORACI = 8, KOLONA = 6, REDA = 4, SEMENA = KOLONA * REDA, PAUZA = 200, PRAG = 1e-5;
  var P = { F: 0.037, k: 0.065, Du: 0.16, Dv: 0.08, n: N, h: 1, dt: 1 };
  var vid = { w: 1, h: 1 };   /* poslednja veličina platna koju je video crtaj; dodir ne dobija w, h */
  var pomocno = null, pomocniKontekst = null, pomocnaSlika = null;   /* pomoćno platno n × n za glatko uvećanje (pravi se jednom) */
  var bafer = null;           /* 4·N·N bajtova boje tekuće sličice; isti niz za pomoćno platno i za rezervu */
  var zaokruzi = Math.round, apsolut = Math.abs;   /* izvučeno iz globalnog opsega: u petlji preko 16 384 polja to je osetno brže */

  /* Slučaj samo iz semena (LCG, 32 bita). */
  function generator(seme) {
    var x = (Math.imul(seme | 0, 2654435761) ^ 0x9e3779b9) >>> 0;
    return function () { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return x / 4294967296; };
  }

  /* Sveže polje: (1, 0) i SEMENA kvadrata 5 × 5 sa (0,5; 0,25) na ravnomerno razmaknutim, semenom pomerenim mestima (KOLONA × REDA). */
  function sveze(seme) {
    var m = N * N, u = new Array(m), v = new Array(m), r = generator(seme), i, a, b, cx, cy, x, y, k;
    for (i = 0; i < m; i++) { u[i] = 1; v[i] = 0; }
    for (i = 0; i < SEMENA; i++) {
      a = i % KOLONA;
      b = (i / KOLONA) | 0;
      cx = Math.floor((a + 0.2 + 0.6 * r()) / KOLONA * N);
      cy = Math.floor((b + 0.2 + 0.6 * r()) / REDA * N);
      for (y = -2; y <= 2; y++) {
        for (x = -2; x <= 2; x++) {
          k = ((cy + y + N) % N) * N + (cx + x + N) % N;
          u[k] = 0.5;
          v[k] = 0.25;
        }
      }
    }
    return { u: u, v: v };
  }

  function praznaMaska() {
    var m = N * N, a = new Array(m), i;
    for (i = 0; i < m; i++) a[i] = 0;
    return a;
  }

  /* Prst: u poljima oko (gx, gy) seje v = 0,25 i troši u na 0,5; maska pamti dirnuta polja. */
  function posej(u, v, maska, gx, gy, r) {
    var x, y, i;
    for (y = -r; y <= r; y++) {
      for (x = -r; x <= r; x++) {
        if (x * x + y * y > r * r + 1) continue;
        i = ((gy + y + N) % N) * N + (gx + x + N) % N;
        if (u[i] > 0.5) u[i] = 0.5;
        if (v[i] < 0.25) v[i] = 0.25;
        maska[i] = 1;
      }
    }
  }

  /* Koordinata u [0, 1] preko platna -> polje mreže; mreža je kvadrat koji pokriva platno, pa se višak odseca. */
  function celija(t, w) {
    var str = Math.max(vid.w, vid.h), k = (t * w - (w - str) / 2) / (str / N);
    k = k === k ? k : 0.5;
    return Math.min(N - 1, Math.max(0, Math.floor(k)));
  }

  var S = {
    izdanje: '11-grej-skot',

    /* Seme iz semena: SEMENA pega na razmaknutim mestima; jezgro odmah radi prvi korak. */
    pocetak: function (M, seme) {
      var j = sveze(seme);
      return { j: M.korak(j.u, j.v, P), seme: seme, t: 0, mir: 0, maska: praznaMaska(), px: -1, py: -1 };
    },

    /* KORACI koraka Grej–Skota u lancu po sličici. Kad se šara umiri (PAUZA sličica), kreće iz novog semena. */
    korak: function (M, s) {
      var j = s.j, m = N * N, i, r, a = 0, v0 = j.v, mir = s.mir, seme = s.seme;
      r = M.korak(j.u, j.v, P);
      for (i = 0; i < m; i++) a += apsolut(r.v[i] - v0[i]);
      a /= m;
      mir = a >= PRAG ? 0 : mir + 1;
      if (mir >= PAUZA) {
        j = sveze(seme + 1);
        return { j: M.korak(j.u, j.v, P), seme: seme + 1, t: 0, mir: 0, maska: praznaMaska(), px: -1, py: -1 };
      }
      for (i = 1; i < KORACI; i++) r = M.korak(r.u, r.v, P);
      return { j: r, seme: seme, t: s.t + 1, mir: mir, maska: s.maska, px: s.px, py: s.py };
    },

    /* Pomeraj seje stazu između prethodnog i novog polja; pritisak seje veći krug. Dirnuta polja ostaju obeležena u maski.
     * Poluprečnik je N/32 (pomeraj) i N/16 (pritisak): isti udeo platna kao na mreži 64. */
    dodir: function (M, s, x, y, vrsta) {
      var u = s.j.u.slice(), v = s.j.v.slice(), maska = s.maska.slice();
      var gx = celija(x, vid.w), gy = celija(y, vid.h), px = s.px, py = s.py, d, k, r = vrsta === 'pritisak' ? N / 16 : N / 32;
      if (vrsta === 'pritisak' || px < 0) {
        posej(u, v, maska, gx, gy, r);
      } else {
        d = Math.max(Math.abs(gx - px), Math.abs(gy - py));
        for (k = 1; k <= d; k++) posej(u, v, maska, Math.round(px + (gx - px) * k / d), Math.round(py + (gy - py) * k / d), r);
      }
      return { j: { u: u, v: v }, seme: s.seme, t: s.t, mir: s.mir, maska: maska, px: gx, py: gy };
    },

    /* Polje v u neprekidnoj boji: q = v / naj u [0, 1] klizi kroz paletu papir → slama → mahovina → list → mastilo
     * (linearna mešavina susednih boja, bez stepenica); dirnuto polje (maska, v > 0,12) meša se ka okeru.
     * Mreža je kvadrat preko platna, polja su jednaka u obe ose. */
    crtaj: function (ctx, s, w, h, boje) {
      var n = N, m = n * n, v = s.j.v, maska = s.maska, i, x, y, q, p, c, t, u, a, b, cr, cg, cb, naj = 0.25, j = 0;
      var str = Math.max(w, h), k = str / n, ox = (w - str) / 2, oy = (h - str) / 2;
      var sl, d, pal, dok, ok, or, og, ob;
      vid.w = w;
      vid.h = h;
      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);
      for (i = 0; i < m; i++) if (v[i] > naj) naj = v[i];
      if (!bafer) bafer = new Uint8ClampedArray(4 * m);
      d = bafer;
      pal = [boje.rgb.papir, boje.rgb.slama, boje.rgb.mahovina, boje.rgb.list, boje.rgb.mastilo];
      ok = boje.rgb.oker;
      or = ok[0]; og = ok[1]; ob = ok[2];
      for (i = 0; i < m; i++) {
        q = v[i] / naj;
        q = q > 0 ? (q < 1 ? q : 1) : 0;              /* 0 za NaN i negativne, inače najviše 1 */
        p = q * 4;                                     /* položaj u paleti: 0 = papir, 4 = mastilo */
        c = p > 3 ? 3 : p | 0;
        t = p - c;
        a = pal[c];
        b = pal[c + 1];
        cr = a[0] + (b[0] - a[0]) * t;
        cg = a[1] + (b[1] - a[1]) * t;
        cb = a[2] + (b[2] - a[2]) * t;
        if (maska[i] && v[i] > 0.12) {
          u = (v[i] - 0.12) * 8;                       /* udeo okera: 0 kod v = 0,12, punih 0,8 od v = 0,22 */
          u = u < 0.8 ? u : 0.8;
          cr += (or - cr) * u;
          cg += (og - cg) * u;
          cb += (ob - cb) * u;
        }
        d[j] = cr;
        d[j + 1] = cg;
        d[j + 2] = cb;
        d[j + 3] = 255;
        j += 4;
      }
      /* Glatko: sličica n × n se upisuje u pomoćno platno i uvećava na glavno. */
      dok = ctx.canvas && ctx.canvas.ownerDocument;
      if (dok && dok.createElement && ctx.drawImage) {
        try {
          if (!pomocno) {
            pomocno = dok.createElement('canvas');
            pomocno.width = n;
            pomocno.height = n;
            pomocniKontekst = pomocno.getContext('2d');
            pomocnaSlika = pomocniKontekst.createImageData(n, n);
          }
          pomocnaSlika.data.set(d);
          pomocniKontekst.putImageData(pomocnaSlika, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(pomocno, 0, 0, n, n, ox, oy, str, str);
          return;
        } catch (e) { pomocno = null; pomocniKontekst = null; pomocnaSlika = null; }
      }
      /* Rezerva kad nema dokumenta: sličica na glavno platno pa uvećanje sa njega; ako ni to ne radi, pravougaonici. */
      if (ctx.createImageData && ctx.putImageData && ctx.drawImage && ctx.canvas) {
        try {
          sl = ctx.createImageData(n, n);
          sl.data.set(d);
          ctx.putImageData(sl, 0, 0);
          ctx.imageSmoothingEnabled = true;
          ctx.drawImage(ctx.canvas, 0, 0, n, n, ox, oy, str, str);
          return;
        } catch (e) { sl = null; }
      }
      for (y = 0; y < n; y++) {
        for (x = 0; x < n; x++) {
          j = 4 * (y * n + x);
          ctx.fillStyle = 'rgb(' + d[j] + ',' + d[j + 1] + ',' + d[j + 2] + ')';
          ctx.fillRect(ox + x * k, oy + y * k, k + 0.6, k + 0.6);
        }
      }
    }
  };

  (koren.RastScene = koren.RastScene || {}).sare = S;
})(typeof self !== 'undefined' ? self : this);
