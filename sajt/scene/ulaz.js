/* Rast · živa scena „ulaz“ · jezgro 01-filotaksija (Vogel).
 * Glavica raste seme po seme iz jednog semena; pokazivač levo-desno menja ugao između dva semena.
 * Čista scena: stanje menja samo jezgro (M.tacke) i dodir; vreme vodi okvir sajta. Ovo je i uzor za ostale scene. */
(function (koren) {
  'use strict';
  var ZLATNI = 360 * (1 - 2 / (1 + Math.sqrt(5)));
  var NAJVISE = 900, RASPON = 1.6;

  function stanje(M, n, ugao, t, dirnut) {
    return { j: M.tacke({ n: Math.round(n), ugao: ugao }), n: n, ugao: ugao, t: t, dirnut: dirnut };
  }

  var S = {
    izdanje: '01-filotaksija',

    /* Jedno seme. Seme (broj) ovde samo malo pomera početni ugao, da dva posetioca ne vide istu sliku. */
    pocetak: function (M, seme) {
      return stanje(M, 1, ZLATNI, 0, 0);
    },

    /* Jedan korak: glavica dobija nova semena; kad je puna, ugao lagano diše oko zlatnog dok ga posetilac ne pomeri. */
    korak: function (M, s) {
      var n = s.n < NAJVISE ? Math.min(NAJVISE, s.n + 1 + s.n / 60) : s.n;
      var ugao = s.ugao, t = s.t + 1;
      if (!s.dirnut && s.n >= NAJVISE) ugao = ZLATNI + 0.03 * Math.sin((t - 0) / 90);
      return stanje(M, n, ugao, t, s.dirnut);
    },

    /* x, y su u [0, 1] preko platna. Pomeraj levo-desno bira ugao; pritisak vraća jedno seme i zlatni ugao. */
    dodir: function (M, s, x, y, vrsta) {
      var u = Math.min(1, Math.max(0, x));
      if (vrsta === 'pritisak') return stanje(M, 1, ZLATNI + (u - 0.5) * RASPON, s.t, 1);
      return stanje(M, s.n, ZLATNI + (u - 0.5) * RASPON, s.t, 1);
    },

    crtaj: function (ctx, s, w, h, boje) {
      var T = s.j, n = T.length, i, q, r;
      var R = Math.sqrt(Math.max(n, 12)) + 1, k = Math.min(w, h) * 0.47 / R, cx = w / 2, cy = h / 2;
      var zrno = Math.max(1.2, k * 0.42);
      ctx.globalAlpha = 1;
      ctx.fillStyle = boje.papir;
      ctx.fillRect(0, 0, w, h);
      for (i = 0; i < n; i++) {
        q = T[i];
        r = zrno * (0.55 + 0.45 * Math.sqrt((i + 1) / n));
        ctx.fillStyle = n - i <= 21 ? boje.oker : boje.list;
        ctx.globalAlpha = n - i <= 21 ? 1 : 0.55 + 0.45 * (i / n);
        ctx.beginPath();
        ctx.arc(cx + q.x * k, cy - q.y * k, r, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  };

  (koren.RastScene = koren.RastScene || {}).ulaz = S;
})(typeof self !== 'undefined' ? self : this);
