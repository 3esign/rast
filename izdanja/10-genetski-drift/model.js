/* Rast · 10 · Genetski drift: slučaj u maloj populaciji.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/10-genetski-drift.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'genetski-drift',
    naslov: 'Genetski drift: slučaj u maloj populaciji',
    parametri: [
      { id: 'n', naziv: 'Broj kopija gena n', vrsta: 'broj', min: 4, max: 200, korak: 1, podrazumevano: 20, jedinica: 'kopija' },
      { id: 'p0', naziv: 'Početna učestalost p₀', vrsta: 'broj', min: 0.05, max: 0.95, korak: 0.05, podrazumevano: 0.5 },
      { id: 'generacije', naziv: 'Broj generacija', vrsta: 'broj', min: 10, max: 400, korak: 1, podrazumevano: 100, jedinica: 'generacija' },
      { id: 'putanje', naziv: 'Broj putanja', vrsta: 'broj', min: 1, max: 24, korak: 1, podrazumevano: 8 },
      { id: 'seme', naziv: 'Seme', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 1 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'putanje', opcije: [{ vrednost: 'putanje', naziv: 'Putanje' }, { vrednost: 'raspodela', naziv: 'Raspodela kroz vreme' }] }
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

  /* Broj sa decimalnim zarezom, za očitavanje. */
  function f(v, d) { return v.toFixed(d).replace('.', ','); }

  /* --- Funkcije modela iz ugovora. Ne ograničavaju parametre. --- */

  /* ln k! za k do n; za stabilan binomni koeficijent. */
  var kesFakt = [0];
  function lnFakt(n) {
    var k = kesFakt.length;
    for (; k <= n; k++) kesFakt.push(kesFakt[k - 1] + Math.log(k));
    return kesFakt[n];
  }

  /* Matrica prelaza (n + 1) × (n + 1): red i, kolona j je C(n, j)·(i/n)^j·(1 − i/n)^(n − j).
     Računa se kroz logaritme (stabilno za n do 400); 0 i n su upijajuća stanja.
     Pamte se najviše četiri matrice. */
  var kesPrelaz = [];
  function prelaz(n) {
    var M = [], i, j, red, p, q, lp, lq, lf, v, k;
    for (k = 0; k < kesPrelaz.length; k++) if (kesPrelaz[k].n === n) return kesPrelaz[k].M;
    lf = lnFakt(n);
    for (i = 0; i <= n; i++) {
      red = [];
      if (i === 0 || i === n) {
        for (j = 0; j <= n; j++) red.push(j === (i === 0 ? 0 : n) ? 1 : 0);
      } else {
        p = i / n; q = 1 - p; lp = Math.log(p); lq = Math.log(q);
        for (j = 0; j <= n; j++) {
          v = Math.exp(lf - lnFakt(j) - lnFakt(n - j) + j * lp + (n - j) * lq);
          red.push(v < 1e-300 ? 0 : v);
        }
      }
      M.push(red);
    }
    kesPrelaz.push({ n: n, M: M });
    if (kesPrelaz.length > 4) kesPrelaz.shift();
    return M;
  }

  /* Niz od generacija + 1 vektora verovatnoća dužine n + 1: prvi ima 1 na mestu i0,
     svaki sledeći je prethodni pomnožen matricom prelaza. Pamti se samo poslednji poziv. */
  var kesRasp = { kljuc: '', niz: null };
  function raspodela(o) {
    var kljuc = o.n + '|' + o.i0 + '|' + o.generacija, M, niz, pi = [], red, i, j, k, s;
    if (kesRasp.kljuc === kljuc) return kesRasp.niz;
    M = prelaz(o.n);
    for (i = 0; i <= o.n; i++) pi.push(i === o.i0 ? 1 : 0);
    niz = [pi];
    for (k = 0; k < o.generacija; k++) {
      red = [];
      for (j = 0; j <= o.n; j++) {
        s = 0;
        for (i = 0; i <= o.n; i++) s += pi[i] * M[i][j];
        red.push(s);
      }
      pi = red;
      niz.push(pi);
    }
    kesRasp.kljuc = kljuc; kesRasp.niz = niz;
    return niz;
  }

  /* Σ πᵢ·2·(i/n)·(1 − i/n). */
  function heterozigotnost(pi, n) {
    var s = 0, i, p;
    for (i = 0; i < pi.length; i++) { p = i / n; s += pi[i] * 2 * p * (1 - p); }
    return s;
  }

  /* Verovatnoća da je u toj generaciji alel A ustaljen (j = n), odnosno izgubljen (j = 0). */
  function fiksacija(o) {
    var niz = raspodela(o), poslednji = niz[niz.length - 1];
    return { A: poslednji[o.n], a: poslednji[0] };
  }

  /* Jedini generator slučajnih brojeva u modelu (prepisano iz ugovora). */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }

  /* Niz celih brojeva kopija A (generacija + 1 članova), prvi Math.round(p0·n).
     U svakoj generaciji n izvlačenja rnd() < i/n; rnd se pravi jednom na početku. */
  function putanja(o) {
    var n = o.n, g = o.generacija, i = Math.round(o.p0 * n), niz = [i], rnd = mulberry32(o.seme), k, t, uspesi;
    for (k = 0; k < g; k++) {
      uspesi = 0;
      for (t = 0; t < n; t++) if (rnd() < i / n) uspesi++;
      i = uspesi;
      niz.push(i);
    }
    return niz;
  }

  /* --- Slika i očitavanje --- */
  var W = 1000, H = 700, M = 80;   /* okvir slike i margina */
  var REDOVA = 8;                  /* redova u prikazu raspodele */
  var KOLONA = 60;                 /* najviše stubića u jednom redu; za veće n kolone se grupišu */
  var TACAKA = 200;                /* najviše tačaka u jednoj putanji */

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  function svg(p) {
    var u = uredi(p), delovi = [], n = Math.round(u.n), g = Math.round(u.generacije), broj = Math.round(u.putanje), seme = Math.round(u.seme);
    var i0 = Math.round(u.p0 * n), opis, X, Y, i, j, k, t, tacke, gornji, donji, korak, niz, osnov, vrh, G, nb, sir, vis, x, h, pi;
    opis = 'n = ' + n + ', p₀ = ' + f(u.p0, 2) + ', ' + g + ' generacija, ' + broj + ' putanja, seme ' + seme;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + H + '" fill="none" role="img">');
    if (u.prikaz === 'raspodela') {
      /* Raspodela kroz vreme: REDOVA jednako razmaknutih generacija, svaka u svom redu;
         stubići su verovatnoće po broju kopija j, grupisane u najviše KOLONA kolona. */
      delovi.push('<title>Raspodela broja kopija alela A kroz generacije: ' + REDOVA + ' redova stubića verovatnoće po broju kopija, od početne generacije na vrhu do poslednje na dnu; isprekidana vertikala je početna učestalost (' + opis + ').</title>');
      niz = raspodela({ n: n, i0: i0, generacija: g });
      G = Math.max(1, Math.ceil((n + 1) / KOLONA));
      nb = Math.ceil((n + 1) / G);
      sir = (W - 2 * M) / nb;
      vis = (H - 2 * M) / REDOVA;
      /* Zajednička skala: najveća verovatnoća grupe u redovima posle početnog
         (u početnom redu je uvek 1, pa se taj red seče na visinu reda). */
      vrh = 0;
      for (k = 1; k < REDOVA; k++) {
        pi = niz[Math.round(k * g / (REDOVA - 1))];
        for (i = 0; i < nb; i++) {
          h = 0;
          for (j = i * G; j < Math.min(n + 1, (i + 1) * G); j++) h += pi[j];
          if (h > vrh) vrh = h;
        }
      }
      if (!(vrh > 0)) vrh = 1;
      for (k = 0; k < REDOVA; k++) {
        pi = niz[Math.round(k * g / (REDOVA - 1))];
        osnov = M + (k + 1) * vis - 6;
        for (i = 0; i < nb; i++) {
          h = 0;
          for (j = i * G; j < Math.min(n + 1, (i + 1) * G); j++) h += pi[j];
          h = Math.min(1, h / vrh) * (vis - 12);
          if (h > 0.05) delovi.push('<rect x="' + z(M + i * sir) + '" y="' + z(osnov - h) + '" width="' + z(Math.max(0.5, sir - 1.5)) + '" height="' + z(h) + '" fill="' + BOJE.list + '"/>');
        }
        delovi.push('<line x1="' + M + '" y1="' + z(osnov) + '" x2="' + (W - M) + '" y2="' + z(osnov) + '" stroke="' + BOJE.pepeo + '" stroke-width="1"/>');
      }
      x = M + (i0 / n) * (W - 2 * M);
      delovi.push('<line x1="' + z(x) + '" y1="' + M + '" x2="' + z(x) + '" y2="' + (H - M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2" stroke-dasharray="10 8"/>');
    } else {
      /* Putanje: tanke linije učestalosti A, pojas p₀ ± σₜ, horizontala na p₀ i kriva Hₜ/H₀. */
      delovi.push('<title>Putanje učestalosti alela A kroz generacije: ' + broj + ' tankih putanja, pojas p₀ ± σₜ, isprekidana horizontala na p₀ i deblja kriva Hₜ/H₀ (' + opis + ').</title>');
      X = function (v) { return M + (v / g) * (W - 2 * M); };
      Y = function (v) { return H - M - v * (H - 2 * M); };
      delovi.push('<line x1="' + M + '" y1="' + (H - M) + '" x2="' + (W - M) + '" y2="' + (H - M) + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      delovi.push('<line x1="' + M + '" y1="' + (H - M) + '" x2="' + M + '" y2="' + M + '" stroke="' + BOJE.mastilo + '" stroke-width="2.5"/>');
      gornji = []; donji = [];
      for (t = 0; t <= g; t++) {
        osnov = Math.sqrt(u.p0 * (1 - u.p0) * (1 - Math.pow(1 - 1 / n, t)));
        gornji.push(z(X(t)) + ' ' + z(Y(Math.min(1, u.p0 + osnov))));
        donji.push(z(X(t)) + ' ' + z(Y(Math.max(0, u.p0 - osnov))));
      }
      delovi.push('<polygon points="' + gornji.concat(donji.reverse()).join(' ') + '" fill="' + BOJE.slama + '"/>');
      delovi.push('<line x1="' + M + '" y1="' + z(Y(u.p0)) + '" x2="' + (W - M) + '" y2="' + z(Y(u.p0)) + '" stroke="' + BOJE.pepeo + '" stroke-width="2.5" stroke-dasharray="16 12"/>');
      korak = Math.max(1, Math.ceil(g / TACAKA));
      for (k = 0; k < broj; k++) {
        niz = putanja({ n: n, p0: u.p0, generacija: g, seme: seme + k });
        tacke = [];
        for (t = 0; t <= g; t += korak) tacke.push(z(X(t)) + ' ' + z(Y(niz[t] / n)));
        if (g % korak !== 0) tacke.push(z(X(g)) + ' ' + z(Y(niz[g] / n)));
        delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>');
      }
      tacke = [];
      for (t = 0; t <= g; t += korak) tacke.push(z(X(t)) + ' ' + z(Y(Math.pow(1 - 1 / n, t))));
      if (g % korak !== 0) tacke.push(z(X(g)) + ' ' + z(Y(Math.pow(1 - 1 / n, g))));
      delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.rdja + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), n = Math.round(u.n), g = Math.round(u.generacije), i0 = Math.round(u.p0 * n);
    var niz = raspodela({ n: n, i0: i0, generacija: g }), H0 = heterozigotnost(niz[0], n), Ht = heterozigotnost(niz[g], n);
    /* Kad je početna populacija monomorfna (H₀ = 0), odnos nije određen modelom, pa se uzima zakon opadanja. */
    var odnos = H0 > 1e-12 ? Math.min(1, Math.max(0, Ht / H0)) : Math.pow(1 - 1 / n, g);
    var fiks = fiksacija({ n: n, i0: i0, generacija: g });
    return [
      { naziv: 'Broj kopija gena n', vrednost: String(n) },
      { naziv: 'Početna učestalost p₀', vrednost: f(u.p0, 2) },
      { naziv: 'Hₜ/H₀ na kraju', vrednost: f(odnos, 3) },
      { naziv: 'Ustaljenje A na kraju', vrednost: f(fiks.A, 3) },
      { naziv: 'Gubitak A na kraju', vrednost: f(fiks.a, 3) },
      { naziv: 'Polovina vremena opadanja (generacije)', vrednost: f(Math.LN2 / -Math.log(1 - 1 / n), 1) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    prelaz: prelaz, raspodela: raspodela, heterozigotnost: heterozigotnost, fiksacija: fiksacija, putanja: putanja
  };
});
