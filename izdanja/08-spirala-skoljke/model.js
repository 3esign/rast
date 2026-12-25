/* Rast · 08 · Spirala školjke: rast bez promene oblika.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/08-spirala-skoljke.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* 2 do 8 parametara. Broj: { id, naziv, vrsta: 'broj', min, max, korak, podrazumevano, jedinica? }.
     Izbor: { id, naziv, vrsta: 'izbor', podrazumevano, opcije: [{ vrednost, naziv }] }. */
  var meta = {
    slug: 'spirala-skoljke',
    naslov: 'Spirala školjke: rast bez promene oblika',
    parametri: [
      { id: 'W', naziv: 'Rast navoja W', vrsta: 'broj', min: 1.2, max: 12, korak: 0.1, podrazumevano: 2.5 },
      { id: 'D', naziv: 'Odnos ivica D', vrsta: 'broj', min: 0, max: 0.8, korak: 0.01, podrazumevano: 0.3 },
      { id: 'T', naziv: 'Pomak duž ose T', vrsta: 'broj', min: 0, max: 4, korak: 0.1, podrazumevano: 1.5 },
      { id: 'navoji', naziv: 'Broj navoja', vrsta: 'broj', min: 2, max: 8, korak: 1, podrazumevano: 5 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'puz', opcije: [{ vrednost: 'puz', naziv: 'Bočni pogled (puž)' }, { vrednost: 'spirala', naziv: 'Pogled odozgo (spirala)' }] }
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

  /* Broj sa zadatim brojem decimala i decimalnim zarezom, za tekst ispod slike i u naslovu slike. */
  function f(v, dec) { return v.toFixed(dec).replace('.', ','); }

  /* Poluprečnik kruga koji raste: ρ(θ) = r0·W^(θ/2π). Svaki pun krug uveća ga W puta. */
  function poluprecnik(theta, p) {
    return p.r0 * Math.pow(p.W, theta / (2 * Math.PI));
  }

  /* Rastojanje centra kruga od ose: R = ρ·(1 + D)/(1 − D), pa je unutrašnja ivica R − ρ
     prema spoljnoj R + ρ u odnosu D. */
  function poluprecnikCentra(rho, p) {
    return rho * (1 + p.D) / (1 - p.D);
  }

  /* Centar kruga: kruži oko ose y na rastojanju R i penje se duž nje za T·R. */
  function centar(theta, p) {
    var R = poluprecnikCentra(poluprecnik(theta, p), p);
    return { x: R * Math.cos(theta), y: p.T * R, z: R * Math.sin(theta) };
  }

  /* Tačka kruga u ravni koja sadrži osu: ugao φ od spoljne strane ka osi. */
  function tacka(theta, phi, p) {
    var rho = poluprecnik(theta, p), R = poluprecnikCentra(rho, p), r = R + rho * Math.cos(phi);
    return { x: r * Math.cos(theta), y: p.T * R + rho * Math.sin(phi), z: r * Math.sin(theta) };
  }

  /* Susedni navoji se preklapaju u ravnoj ljušturi (T = 0) kad je W·D < 1. */
  function preklapanje(p) {
    return p.W * p.D < 1;
  }

  /* Stalni ugao između poluprečnika i tangente spirale centara, u stepenima: arctg(2π/ln W). */
  function ugaoSpirale(p) {
    return Math.atan(2 * Math.PI / Math.log(p.W)) * 180 / Math.PI;
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  var SEG = 16;          /* dužina kruga preseka u tačkama */
  var KORAK = 15;        /* razmak krugova po uglu θ, u stepenima */
  var KORAK_OBRISA = 6;  /* razmak tačaka obrisa po uglu θ, u stepenima */
  var KORAK_IVICE = 4;   /* razmak tačaka ivica u pogledu odozgo, u stepenima */
  var NAGIB = 0.3;       /* nagib ose ka posmatraču u bočnom pogledu, u radijanima */
  var MARGINA = 60;      /* prazan prostor oko svih tačaka */
  var VELICINA = 1000;   /* duža strana slike, u jedinicama viewBox */

  function svg(p) {
    var u = uredi(p), delovi = [], n = Math.round(u.navoji), kraj = 2 * Math.PI * n;
    var q = { W: u.W, D: u.D, T: u.T, r0: Math.pow(u.W, -n) };   /* r0: poslednji navoj je jedinične veličine */
    var ca = Math.cos(NAGIB), sa = Math.sin(NAGIB);
    var nizovi = [], krugovi = [], obris = [], obris2 = [], usce = [], debeli = 6, tanki = 3;
    var i, j, k, K, th, ph, t, R, dR, Vx, Vy, A, B, mnX, mxX, mnY, mxY, s, W, H, X, Y, opis;
    if (u.prikaz === 'spirala') {
      var centri = [], unutra = [], spolja = [];
      K = Math.round(n * 360 / KORAK_IVICE);
      for (i = 0; i <= K; i++) {
        th = kraj * i / K;
        t = centar(th, q);
        centri.push([t.x, t.z]);
        t = tacka(th, Math.PI, q);
        unutra.push([t.x, t.z]);
        t = tacka(th, 0, q);
        spolja.push([t.x, t.z]);
      }
      nizovi = [centri, unutra, spolja];
      opis = 'Pogled odozgo duž ose: spirala centara, unutrašnja i spoljna ivica (W = ' + f(u.W, 2) + ', D = ' + f(u.D, 2) + ', ' + n + ' navoja; T ne menja ovaj pogled).';
    } else {
      K = Math.round(n * 360 / KORAK);
      for (i = 0; i <= K; i++) {
        th = kraj * i / K;
        krugovi.push([]);
        for (j = 0; j <= SEG; j++) {
          ph = 2 * Math.PI * j / SEG;
          t = tacka(th, ph, q);
          krugovi[i].push([t.x, t.y * ca - t.z * sa]);
        }
      }
      /* Obris: tačka kruga u kojoj je tangenta kruga paralelna kretanju centra u projekciji.
         Iz A·sin φ + B·cos φ = 0 bira se rešenje sa cos φ ≥ 0 (spoljna polovina kruga);
         drugo rešenje je φ + π. */
      K = Math.round(n * 360 / KORAK_OBRISA);
      for (i = 0; i <= K; i++) {
        th = kraj * i / K;
        R = poluprecnikCentra(poluprecnik(th, q), q);
        dR = R * Math.log(u.W) / (2 * Math.PI);
        Vx = dR * Math.cos(th) - R * Math.sin(th);
        Vy = ca * u.T * dR - sa * (dR * Math.sin(th) + R * Math.cos(th));
        A = -Math.cos(th) * Vy - Math.sin(th) * sa * Vx;
        B = -ca * Vx;
        ph = Math.atan2(-B, A);
        if (Math.cos(ph) < 0) ph += Math.PI;
        t = tacka(th, ph, q);
        obris.push([t.x, t.y * ca - t.z * sa]);
        t = tacka(th, ph + Math.PI, q);
        obris2.push([t.x, t.y * ca - t.z * sa]);
      }
      usce = krugovi[krugovi.length - 1];
      nizovi = krugovi.concat([obris, obris2, usce]);
      opis = 'Bočni pogled ljušture: krugovi preseka navoja od vrha ka ušću i spoljni obris (W = ' + f(u.W, 2) + ', D = ' + f(u.D, 2) + ', T = ' + f(u.T, 2) + ', ' + n + ' navoja).';
    }
    /* Okvir svih tačaka, sa marginom; duža strana je uvek VELICINA. */
    mnX = Infinity; mxX = -Infinity; mnY = Infinity; mxY = -Infinity;
    for (i = 0; i < nizovi.length; i++) {
      for (j = 0; j < nizovi[i].length; j++) {
        k = nizovi[i][j];
        if (k[0] < mnX) mnX = k[0];
        if (k[0] > mxX) mxX = k[0];
        if (k[1] < mnY) mnY = k[1];
        if (k[1] > mxY) mxY = k[1];
      }
    }
    s = VELICINA / Math.max(mxX - mnX, mxY - mnY);
    W = (mxX - mnX) * s + 2 * MARGINA;
    H = (mxY - mnY) * s + 2 * MARGINA;
    X = function (v) { return z(MARGINA + (v - mnX) * s); };
    Y = function (v) { return z(MARGINA + (mxY - v) * s); };
    function put(niz) {
      var dd = [], m;
      for (m = 0; m < niz.length; m++) dd.push(X(niz[m][0]) + ' ' + Y(niz[m][1]));
      return dd.join(' ');
    }
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + z(W) + ' ' + z(H) + '" fill="none" role="img">');
    delovi.push('<title>' + opis + '</title>');
    if (u.prikaz === 'spirala') {
      delovi.push('<polyline points="' + put(nizovi[0]) + '" stroke="' + BOJE.pepeo + '" stroke-width="' + tanki + '" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<polyline points="' + put(nizovi[1]) + '" stroke="' + BOJE.more + '" stroke-width="' + tanki + '" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<polyline points="' + put(nizovi[2]) + '" stroke="' + BOJE.mastilo + '" stroke-width="' + debeli + '" stroke-linejoin="round" stroke-linecap="round"/>');
    } else {
      /* U ravnoj ljušturi (T = 0) i drugi obris je spoljna ivica, pa je debeo; u visokoj je unutrašnji, pa je tanji. */
      var drugi = u.T < 1 ? debeli - (debeli - tanki) * u.T : tanki;
      for (i = 0; i < krugovi.length; i++) {
        delovi.push('<polygon points="' + put(krugovi[i]) + '" fill="' + BOJE.papir + '" stroke="' + BOJE.mahovina + '" stroke-width="' + tanki + '" stroke-linejoin="round"/>');
      }
      delovi.push('<polyline points="' + put(obris2) + '" stroke="' + BOJE.mastilo + '" stroke-width="' + z(drugi) + '" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<polyline points="' + put(obris) + '" stroke="' + BOJE.mastilo + '" stroke-width="' + debeli + '" stroke-linejoin="round" stroke-linecap="round"/>');
      delovi.push('<polygon points="' + put(usce) + '" stroke="' + BOJE.mastilo + '" stroke-width="' + debeli + '" stroke-linejoin="round"/>');
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), n = Math.round(u.navoji);
    return [
      { naziv: 'Rast navoja W', vrednost: f(u.W, 2) },
      { naziv: 'Ugao spirale', vrednost: f(ugaoSpirale(u), 1) + '°' },
      { naziv: 'Rast prečnika', vrednost: f(Math.pow(u.W, n), 2) + ' puta' },
      { naziv: 'Navoji se preklapaju', vrednost: preklapanje(u) ? 'da' : 'ne' }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    poluprecnik: poluprecnik, centar: centar, tacka: tacka, preklapanje: preklapanje, ugaoSpirale: ugaoSpirale
  };
});
