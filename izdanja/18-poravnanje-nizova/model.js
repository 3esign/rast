/* Rast · 18 · Poravnanje nizova: koliko su dva zapisa slična.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/18-poravnanje-nizova.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Parovi nizova, boje slova i nijanse matrice. */
  var PAROVI = {
    klasican: ['GCATGCG', 'GATTACA'],
    slicni: ['ACGTACGTAC', 'ACGTCCGTAC'],
    umetak: ['ACGTGCATT', 'ACGTTTGCATT'],
    razlicit: ['AAAAAGGT', 'CCGGTTTA']
  };
  var SLOVA = { A: BOJE.more, C: BOJE.oker, G: BOJE.mahovina, T: BOJE.rdja };
  var NIJANSE = [BOJE.papir, BOJE.slama, BOJE.pepeo, BOJE.list];

  var meta = {
    slug: 'poravnanje-nizova',
    naslov: 'Poravnanje nizova: koliko su dva zapisa slična',
    parametri: [
      { id: 'par', naziv: 'Par nizova', vrsta: 'izbor', podrazumevano: 'klasican', opcije: [
        { vrednost: 'klasican', naziv: 'GCATGCG / GATTACA' },
        { vrednost: 'slicni', naziv: 'ACGTACGTAC / ACGTCCGTAC' },
        { vrednost: 'umetak', naziv: 'ACGTGCATT / ACGTTTGCATT' },
        { vrednost: 'razlicit', naziv: 'AAAAAGGT / CCGGTTTA' }
      ] },
      { id: 'm', naziv: 'm · nagrada za poklapanje', vrsta: 'broj', min: 1, max: 5, korak: 1, podrazumevano: 2 },
      { id: 'x', naziv: 'x · kazna za neslaganje', vrsta: 'broj', min: -5, max: 0, korak: 1, podrazumevano: -1 },
      { id: 'g', naziv: 'g · kazna za prazninu', vrsta: 'broj', min: -5, max: 0, korak: 1, podrazumevano: -2 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'matrica', opcije: [
        { vrednost: 'matrica', naziv: 'Matrica' },
        { vrednost: 'poravnanje', naziv: 'Poravnanje' }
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

  /* Isti broj za prikaz ispod slike, sa decimalnim zarezom. */
  function d(v) { return z(v).replace('.', ','); }

  /* Da li su dve vrednosti jednake u granici 1e-9. */
  function blizu(v, w) { return Math.abs(v - w) < 1e-9; }

  /* Bodovi jedne kolone: slovo nad slovom. */
  function sKolone(a, b, i, j, bodovi) { return a.charAt(i - 1) === b.charAt(j - 1) ? bodovi.m : bodovi.x; }

  /* F: najbolja ocena prvih i slova niza a i prvih j slova niza b. */
  function matrica(a, b, bodovi) {
    var n = a.length, k = b.length, g = bodovi.g, F = [], i, j, s;
    for (i = 0; i <= n; i++) {
      F.push([]);
      for (j = 0; j <= k; j++) F[i].push(0);
    }
    for (i = 1; i <= n; i++) F[i][0] = i * g;
    for (j = 1; j <= k; j++) F[0][j] = j * g;
    for (i = 1; i <= n; i++) {
      for (j = 1; j <= k; j++) {
        s = sKolone(a, b, i, j, bodovi);
        F[i][j] = Math.max(F[i - 1][j - 1] + s, F[i - 1][j] + g, F[i][j - 1] + g);
      }
    }
    return F;
  }

  /* Najbolja ocena celih nizova. */
  function ocena(a, b, bodovi) {
    var F = matrica(a, b, bodovi);
    return F[a.length][b.length];
  }

  /* Polja kroz koja ide povratak: od (|a|, |b|) do (0, 0), redom dijagonala, a iznad praznine, praznina iznad b. */
  function putanja(a, b, bodovi) {
    var F = matrica(a, b, bodovi), g = bodovi.g, i = a.length, j = b.length, tacke = [[i, j]];
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && blizu(F[i][j], F[i - 1][j - 1] + sKolone(a, b, i, j, bodovi))) { i--; j--; }
      else if (i > 0 && blizu(F[i][j], F[i - 1][j] + g)) i--;
      else j--;
      tacke.push([i, j]);
    }
    return tacke;
  }

  /* Jedno najbolje poravnanje: dve niske iste dužine sa '-' za praznine i njegova ocena. */
  function poravnaj(a, b, bodovi) {
    var F = matrica(a, b, bodovi), g = bodovi.g, i = a.length, j = b.length, A = '', B = '';
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && blizu(F[i][j], F[i - 1][j - 1] + sKolone(a, b, i, j, bodovi))) {
        A = a.charAt(i - 1) + A;
        B = b.charAt(j - 1) + B;
        i--;
        j--;
      } else if (i > 0 && blizu(F[i][j], F[i - 1][j] + g)) {
        A = a.charAt(i - 1) + A;
        B = '-' + B;
        i--;
      } else {
        A = '-' + A;
        B = b.charAt(j - 1) + B;
        j--;
      }
    }
    return { a: A, b: B, ocena: F[a.length][b.length] };
  }

  /* Broj različitih poravnanja sa najboljom ocenom: zbir puteva kroz polja koja daju istu ocenu. */
  function brojOptimalnih(a, b, bodovi) {
    var F = matrica(a, b, bodovi), g = bodovi.g, n = a.length, k = b.length, N = [], i, j, s;
    for (i = 0; i <= n; i++) {
      N.push([]);
      for (j = 0; j <= k; j++) N[i].push(0);
    }
    N[0][0] = 1;
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= k; j++) {
        if (i === 0 && j === 0) continue;
        s = 0;
        if (i > 0 && j > 0 && blizu(F[i][j], F[i - 1][j - 1] + sKolone(a, b, i, j, bodovi))) s += N[i - 1][j - 1];
        if (i > 0 && blizu(F[i][j], F[i - 1][j] + g)) s += N[i - 1][j];
        if (j > 0 && blizu(F[i][j], F[i][j - 1] + g)) s += N[i][j - 1];
        N[i][j] = s;
      }
    }
    return N[n][k];
  }

  /* Udeo kolona sa istim slovom (ne prazninom) u poravnanju; za prazno poravnanje 0. */
  function istovetnost(P) {
    var n = P.a.length, k = 0, i;
    if (!n) return 0;
    for (i = 0; i < n; i++) if (P.a.charAt(i) !== '-' && P.a.charAt(i) === P.b.charAt(i)) k++;
    return k / n;
  }

  /* Kvadrat u slici: pun ili isprekidan okvir (praznina). */
  function kvadrat(x, y, strana, boja) {
    if (boja) return '<rect x="' + z(x) + '" y="' + z(y) + '" width="' + z(strana) + '" height="' + z(strana) + '" fill="' + boja + '"/>';
    return '<rect x="' + z(x) + '" y="' + z(y) + '" width="' + z(strana) + '" height="' + z(strana) + '" stroke="' + BOJE.pepeo + '" stroke-width="0.9" stroke-dasharray="2 1.4"/>';
  }

  /* Matrica: polja u četiri nijanse po vrednosti F, slova uz gornju i levu ivicu, put povratka kroz centre. */
  function slikaMatrice(a, b, bodovi) {
    var F = matrica(a, b, bodovi), put = putanja(a, b, bodovi), n = a.length, k = b.length;
    var c = 10, u = 0.5, W = (k + 2) * c, H = (n + 2) * c, delovi = [], i, j, v, mn = F[0][0], mx = F[0][0], t, pts = [], q;
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= k; j++) {
        v = F[i][j];
        if (v < mn) mn = v;
        if (v > mx) mx = v;
      }
    }
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + z(W + 4) + ' ' + z(H + 4) + '" fill="none" role="img">');
    delovi.push('<title>Matrica poravnanja nizova ' + a + ' i ' + b + ', m = ' + z(bodovi.m) + ', x = ' + z(bodovi.x) + ', g = ' + z(bodovi.g) + ': put povratka od donjeg desnog do gornjeg levog polja</title>');
    for (i = 0; i <= n; i++) {
      for (j = 0; j <= k; j++) {
        v = F[i][j];
        t = mx - mn > 1e-9 ? (v - mn) / (mx - mn) : 0.5;
        delovi.push(kvadrat((j + 1) * c + u, (i + 1) * c + u, c - 2 * u, NIJANSE[t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3]));
      }
    }
    for (j = 1; j <= k; j++) delovi.push(kvadrat((j + 1) * c + u, u, c - 2 * u, SLOVA[b.charAt(j - 1)] || BOJE.pepeo));
    for (i = 1; i <= n; i++) delovi.push(kvadrat(u, (i + 1) * c + u, c - 2 * u, SLOVA[a.charAt(i - 1)] || BOJE.pepeo));
    for (q = 0; q < put.length; q++) pts.push(z((put[q][1] + 1.5) * c) + ',' + z((put[q][0] + 1.5) * c));
    delovi.push('<polyline points="' + pts.join(' ') + '" stroke="' + BOJE.mastilo + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>');
    q = put[0];
    delovi.push('<circle cx="' + z((q[1] + 1.5) * c) + '" cy="' + z((q[0] + 1.5) * c) + '" r="2.4" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="0.6"/>');
    q = put[put.length - 1];
    delovi.push('<circle cx="' + z((q[1] + 1.5) * c) + '" cy="' + z((q[0] + 1.5) * c) + '" r="2.4" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="0.6"/>');
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Poravnanje: dva reda kvadrata, između njih crta čija boja i debljina kažu vrstu kolone. */
  function slikaPoravnanja(a, b, bodovi) {
    var P = poravnaj(a, b, bodovi), A = P.a, B = P.b, L = Math.max(A.length, 1), c = 10, u = 0.5, razmak = 6, y2 = c + razmak;
    var W = L * c, H = 2 * c + razmak, delovi = [], i, x, ca, cb, boja, sirina, crta;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ' + z(W + 4) + ' ' + z(H + 4) + '" fill="none" role="img">');
    delovi.push('<title>Poravnanje nizova ' + a + ' i ' + b + ', m = ' + z(bodovi.m) + ', x = ' + z(bodovi.x) + ', g = ' + z(bodovi.g) + ': ocena ' + z(P.ocena) + '</title>');
    for (i = 0; i < A.length; i++) {
      ca = A.charAt(i);
      cb = B.charAt(i);
      x = i * c + u;
      delovi.push(kvadrat(x, u, c - 2 * u, SLOVA[ca] || null));
      delovi.push(kvadrat(x, y2 + u, c - 2 * u, SLOVA[cb] || null));
      if (ca === '-' || cb === '-') { boja = BOJE.pepeo; sirina = 0.8; crta = ' stroke-dasharray="1.5 1.2"'; }
      else if (ca === cb) { boja = BOJE.list; sirina = 2.6; crta = ''; }
      else { boja = BOJE.rdja; sirina = 1.4; crta = ''; }
      delovi.push('<line x1="' + z(i * c + c / 2) + '" y1="' + z(c - u) + '" x2="' + z(i * c + c / 2) + '" y2="' + z(y2 + u) + '" stroke="' + boja + '" stroke-width="' + z(sirina) + '"' + crta + '/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Cela slika za zadate parametre. */
  function svg(p) {
    var u = uredi(p), par = PAROVI[u.par] || PAROVI.klasican, bodovi = { m: u.m, x: u.x, g: u.g };
    return u.prikaz === 'poravnanje' ? slikaPoravnanja(par[0], par[1], bodovi) : slikaMatrice(par[0], par[1], bodovi);
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), par = PAROVI[u.par] || PAROVI.klasican, a = par[0], b = par[1], bodovi = { m: u.m, x: u.x, g: u.g };
    var P = poravnaj(a, b, bodovi), L = P.a.length, i, praznine = 0, neslaganja = 0, ca, cb;
    for (i = 0; i < L; i++) {
      ca = P.a.charAt(i);
      cb = P.b.charAt(i);
      if (ca === '-' || cb === '-') praznine++;
      else if (ca !== cb) neslaganja++;
    }
    return [
      { naziv: 'Ocena', vrednost: d(P.ocena) },
      { naziv: 'Istovetnost (%)', vrednost: d(Math.round(istovetnost(P) * 1000) / 10) },
      { naziv: 'Broj kolona', vrednost: String(L) },
      { naziv: 'Kolone sa prazninom', vrednost: String(praznine) },
      { naziv: 'Kolone sa neslaganjem', vrednost: String(neslaganja) },
      { naziv: 'Jednako dobrih poravnanja', vrednost: String(brojOptimalnih(a, b, bodovi)) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, matrica: matrica, ocena: ocena, poravnaj: poravnaj, brojOptimalnih: brojOptimalnih, istovetnost: istovetnost };
});
