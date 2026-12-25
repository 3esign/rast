/* Rast · 21 · Preobražaji oblika: kad se krivi mreža, krivi se i oblik.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/21-preobrazaji-oblika.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'preobrazaji-oblika',
    naslov: 'Preobražaji oblika: kad se krivi mreža, krivi se i oblik',
    parametri: [
      { id: 'vrsta', naziv: 'Preobražaj', vrsta: 'izbor', podrazumevano: 'kvadratni', opcije: [
        { vrednost: 'smicanje', naziv: 'Smicanje' },
        { vrednost: 'istezanje', naziv: 'Istezanje' },
        { vrednost: 'kvadratni', naziv: 'Kvadratni' },
        { vrednost: 'polarni', naziv: 'Polarni' }
      ] },
      { id: 'jacina', naziv: 'Jačina t', vrsta: 'broj', min: 0, max: 1, korak: 0.05, podrazumevano: 0.6 },
      { id: 'gustina', naziv: 'Gustina mreže', vrsta: 'broj', min: 1, max: 4, korak: 1, podrazumevano: 2 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'oba', opcije: [
        { vrednost: 'oba', naziv: 'Pre i posle' },
        { vrednost: 'posle', naziv: 'Samo posle' }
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

  /* ---- Funkcije modela (ugovor). Parametre ne ograničavaju. ---- */

  /* Obris: zatvorena kriva po obrascu iz naloga, k = 0 … n − 1, bez ponavljanja prve tačke. */
  function obris(n) {
    var tacke = [], k, th, c, s;
    for (k = 0; k < n; k++) {
      th = 2 * Math.PI * k / n;
      c = Math.cos(th);
      s = Math.sin(th);
      tacke.push({ x: 1.5 * (c - s * s / Math.sqrt(2)), y: 1.5 * c * s });
    }
    return tacke;
  }

  /* Preobražaj cele ravni: tačka posle preslikavanja. Nepoznata vrsta daje identitet. */
  function preobrazaj(vrsta, t, tacka) {
    var x = tacka.x, y = tacka.y, r, a, c, s;
    if (vrsta === 'smicanje') return { x: x + 2 * t * y, y: y };
    if (vrsta === 'istezanje') return { x: x * (1 + t), y: y / (1 + t) };
    if (vrsta === 'kvadratni') return { x: x, y: y + 0.25 * t * x * x };
    if (vrsta === 'polarni') {
      r = Math.sqrt(x * x + y * y);
      a = 0.5 * t * r;
      c = Math.cos(a);
      s = Math.sin(a);
      return { x: x * c - y * s, y: x * s + y * c };
    }
    return { x: x, y: y };
  }

  /* Obrnut preobražaj: inverz(vrsta, t, preobrazaj(vrsta, t, p)) daje p. */
  function inverz(vrsta, t, tacka) {
    var x = tacka.x, y = tacka.y, r, a, c, s;
    if (vrsta === 'smicanje') return { x: x - 2 * t * y, y: y };
    if (vrsta === 'istezanje') return { x: x / (1 + t), y: y * (1 + t) };
    if (vrsta === 'kvadratni') return { x: x, y: y - 0.25 * t * x * x };
    if (vrsta === 'polarni') {
      r = Math.sqrt(x * x + y * y);
      a = -0.5 * t * r;
      c = Math.cos(a);
      s = Math.sin(a);
      return { x: x * c - y * s, y: x * s + y * c };
    }
    return { x: x, y: y };
  }

  /* Preobraženi obris: svaka tačka obrisa kroz isti preobražaj, istim redom. */
  function oblik(p) {
    var tacke = obris(p.n), iz = [], i;
    for (i = 0; i < tacke.length; i++) iz.push(preobrazaj(p.vrsta, p.t, tacke[i]));
    return iz;
  }

  /* Mreža [−2, 2] × [−1, 1] posle preobražaja: uspravne i vodoravne linije, svaka sa m + 1 tačaka. */
  function mreza(p) {
    var uspravne = [], vodoravne = [], i, j, niz;
    for (i = 0; i <= p.nx; i++) {
      niz = [];
      for (j = 0; j <= p.m; j++) niz.push(preobrazaj(p.vrsta, p.t, { x: -2 + 4 * i / p.nx, y: -1 + 2 * j / p.m }));
      uspravne.push(niz);
    }
    for (i = 0; i <= p.ny; i++) {
      niz = [];
      for (j = 0; j <= p.m; j++) niz.push(preobrazaj(p.vrsta, p.t, { x: -2 + 4 * j / p.m, y: -1 + 2 * i / p.ny }));
      vodoravne.push(niz);
    }
    return { uspravne: uspravne, vodoravne: vodoravne };
  }

  /* Površina mnogougla po obrascu vezica; pozitivna za temena suprotno kazaljci. */
  function povrsina(tacke) {
    var s = 0, i, n = tacke.length, a, b;
    for (i = 0; i < n; i++) {
      a = tacke[i];
      b = tacke[(i + 1) % n];
      s += a.x * b.y - b.x * a.y;
    }
    return s / 2;
  }

  /* ---- Crtež ---- */

  var N_TACKAKA = 240, M_POLJA = 48;

  /* Uključuje tačke u okvir; y u slici ide nadole, pa se matematičko y obrće pri zapisu. */
  function uokvir(tacke, k) {
    var i, t;
    for (i = 0; i < tacke.length; i++) {
      t = tacke[i];
      if (t.x < k.minX) k.minX = t.x;
      if (t.x > k.maxX) k.maxX = t.x;
      if (t.y < k.minY) k.minY = t.y;
      if (t.y > k.maxY) k.maxY = t.y;
    }
  }

  function polilinija(niz) {
    var s = [], i;
    for (i = 0; i < niz.length; i++) s.push(z(niz[i].x) + ',' + z(-niz[i].y));
    return s.join(' ');
  }

  function putanja(tacke) {
    var s = [], i;
    for (i = 0; i < tacke.length; i++) s.push((i ? 'L' : 'M') + z(tacke[i].x) + ' ' + z(-tacke[i].y));
    return s.join('') + 'Z';
  }

  function linije(m, boja, debljina) {
    var s = [], i, j;
    for (i = 0; i < m.uspravne.length; i++) s.push('<polyline points="' + polilinija(m.uspravne[i]) + '" stroke="' + boja + '" stroke-width="' + z(debljina) + '"/>');
    for (j = 0; j < m.vodoravne.length; j++) s.push('<polyline points="' + polilinija(m.vodoravne[j]) + '" stroke="' + boja + '" stroke-width="' + z(debljina) + '"/>');
    return s;
  }

  function nazivVrste(vrsta) {
    var opcije = meta.parametri[0].opcije, i;
    for (i = 0; i < opcije.length; i++) if (opcije[i].vrednost === vrsta) return opcije[i].naziv;
    return vrsta;
  }

  function svg(p) {
    var u = uredi(p), delovi = [], k = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    var nx = Math.round(4 * u.gustina), ny = Math.round(2 * u.gustina), oba = u.prikaz === 'oba';
    var pre = obris(N_TACKAKA), posle = oblik({ vrsta: u.vrsta, t: u.jacina, n: N_TACKAKA });
    var mPre = mreza({ vrsta: u.vrsta, t: 0, nx: nx, ny: ny, m: M_POLJA });
    var mPosle = mreza({ vrsta: u.vrsta, t: u.jacina, nx: nx, ny: ny, m: M_POLJA });
    var margina = 0.15, sirina, visina, jed, i;

    uokvir(pre, k);
    uokvir(posle, k);
    for (i = 0; i < mPre.uspravne.length; i++) uokvir(mPre.uspravne[i], k);
    for (i = 0; i < mPre.vodoravne.length; i++) uokvir(mPre.vodoravne[i], k);
    for (i = 0; i < mPosle.uspravne.length; i++) uokvir(mPosle.uspravne[i], k);
    for (i = 0; i < mPosle.vodoravne.length; i++) uokvir(mPosle.vodoravne[i], k);
    sirina = k.maxX - k.minX + 2 * margina;
    visina = k.maxY - k.minY + 2 * margina;
    jed = sirina / 210;

    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + z(k.minX - margina) + ' ' + z(-k.maxY - margina) + ' ' + z(sirina) + ' ' + z(visina) + '" fill="none" role="img">');
    delovi.push('<title>Preobražena mreža i obris: ' + nazivVrste(u.vrsta) + ', jačina ' + String(u.jacina).replace('.', ',') + ', gustina ' + u.gustina + ', prikaz ' + (oba ? 'pre i posle' : 'samo posle') + '</title>');
    if (oba) {
      delovi = delovi.concat(linije(mPre, BOJE.pepeo, 0.55 * jed));
      delovi.push('<path d="' + putanja(pre) + '" stroke="' + BOJE.pepeo + '" stroke-width="' + z(0.6 * jed) + '"/>');
    }
    delovi = delovi.concat(linije(mPosle, BOJE.more, jed));
    delovi.push('<path d="' + putanja(posle) + '" fill="' + BOJE.slama + '" fill-opacity="0.55" stroke="' + BOJE.rdja + '" stroke-width="' + z(1.6 * jed) + '"/>');
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* ---- Očitavanje ---- */

  function dec(v, d) { return v.toFixed(d).replace('.', ','); }

  function odnos(tacke) {
    var k = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    uokvir(tacke, k);
    return (k.maxX - k.minX) / (k.maxY - k.minY);
  }

  function ocitaj(p) {
    var u = uredi(p), pre = obris(N_TACKAKA), posle = oblik({ vrsta: u.vrsta, t: u.jacina, n: N_TACKAKA });
    return [
      { naziv: 'Preobražaj', vrednost: nazivVrste(u.vrsta) },
      { naziv: 'Jačina t', vrednost: String(Math.round(u.jacina * 100) / 100).replace('.', ',') },
      { naziv: 'Površina pre', vrednost: dec(povrsina(pre), 3) },
      { naziv: 'Površina posle', vrednost: dec(povrsina(posle), 3) },
      { naziv: 'Širina/visina pre', vrednost: dec(odnos(pre), 2) },
      { naziv: 'Širina/visina posle', vrednost: dec(odnos(posle), 2) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    obris: obris, preobrazaj: preobrazaj, inverz: inverz, oblik: oblik, mreza: mreza, povrsina: povrsina
  };
});
