/* Rast · 17 · Genetski kod: tri slova za jednu aminokiselinu.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/17-genetski-kod.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'genetski-kod',
    naslov: 'Genetski kod: tri slova za jednu aminokiselinu',
    parametri: [
      { id: 'okvir', naziv: 'Okvir čitanja', vrsta: 'broj', min: 0, max: 2, korak: 1, podrazumevano: 0 },
      { id: 'poz', naziv: 'Mesto izmene', vrsta: 'broj', min: 0, max: 35, korak: 1, podrazumevano: 12, jedinica: 'baza' },
      { id: 'mutacija', naziv: 'Izmena', vrsta: 'izbor', podrazumevano: 'zamena', opcije: [
        { vrednost: 'nema', naziv: 'nema' },
        { vrednost: 'zamena', naziv: 'zamena baze' },
        { vrednost: 'umetanjeA', naziv: 'umetanje A ispred mesta' },
        { vrednost: 'brisanje', naziv: 'brisanje baze' },
        { vrednost: 'umetanjeAAA', naziv: 'umetanje AAA ispred mesta' }
      ] },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'tabela', opcije: [
        { vrednost: 'tabela', naziv: 'tabela' },
        { vrednost: 'citanje', naziv: 'čitanje' }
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

  /* ---- Model: standardni genetski kod ---- */

  var BAZE = 'UCAG'; /* redosled slova u kodu: U = 0, C = 1, A = 2, G = 3 */
  var KOD = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
  var NIZ = 'AUGGCUUGGAAACGUUAUGGUCACCAGGAUUUCAAA'; /* polazni niz, stalan */

  /* Slovo aminokiseline (ili '*') za kodon; null za sve što nije tačno tri slova iz U, C, A, G. */
  function aminokiselina(kodon) {
    var i, k, n = 0;
    if (typeof kodon !== 'string' || kodon.length !== 3) return null;
    for (i = 0; i < 3; i++) {
      k = BAZE.indexOf(kodon.charAt(i));
      if (k < 0) return null;
      n = n * 4 + k;
    }
    return KOD.charAt(n);
  }

  /* Kodoni zadatog slova, po redu iz koda; nepoznato slovo daje prazan niz. */
  function kodoni(slovo) {
    var out = [], i;
    if (typeof slovo !== 'string' || slovo.length !== 1) return out;
    for (i = 0; i < 64; i++) {
      if (KOD.charAt(i) === slovo) out.push(BAZE.charAt(i >> 4) + BAZE.charAt((i >> 2) & 3) + BAZE.charAt(i & 3));
    }
    return out;
  }

  /* Slovo -> broj kodona (20 aminokiselina i stop). */
  function degeneracija() {
    var d = {}, i, s;
    for (i = 0; i < 64; i++) {
      s = KOD.charAt(i);
      d[s] = (d[s] || 0) + 1;
    }
    return d;
  }

  /* Čitanje trojki od mesta okvir; stop prekida i ne ulazi u niz. */
  function prevedi(mrna, okvir) {
    var niz = '', kraj = 'kraj', i, a, o;
    if (typeof mrna !== 'string') return { niz: niz, kraj: kraj };
    o = typeof okvir === 'number' && isFinite(okvir) ? Math.max(0, Math.floor(okvir)) : 0;
    for (i = o; i + 3 <= mrna.length; i += 3) {
      a = aminokiselina(mrna.substr(i, 3));
      if (a === '*') { kraj = 'stop'; break; }
      niz += a === null ? '?' : a;
    }
    return { niz: niz, kraj: kraj };
  }

  /* Cela mesta: od 0. */
  function mesto(mrna, poz) {
    if (typeof poz !== 'number' || !isFinite(poz)) return 0;
    return Math.min(mrna.length, Math.max(0, Math.floor(poz)));
  }

  function zameni(mrna, poz, baza) {
    if (typeof mrna !== 'string') return '';
    if (typeof baza !== 'string' || baza.length !== 1 || BAZE.indexOf(baza) < 0) return mrna;
    if (typeof poz !== 'number' || !isFinite(poz) || Math.floor(poz) !== poz || poz < 0 || poz >= mrna.length) return mrna;
    return mrna.slice(0, poz) + baza + mrna.slice(poz + 1);
  }

  function umetni(mrna, poz, baze) {
    if (typeof mrna !== 'string') return '';
    if (typeof baze !== 'string') baze = baze === null || baze === undefined ? '' : String(baze);
    return mrna.slice(0, mesto(mrna, poz)) + baze + mrna.slice(mesto(mrna, poz));
  }

  function obrisi(mrna, poz, duzina) {
    var p;
    if (typeof mrna !== 'string') return '';
    p = mesto(mrna, poz);
    if (typeof duzina !== 'number' || !isFinite(duzina)) duzina = 0;
    return mrna.slice(0, p) + mrna.slice(p + Math.max(0, Math.floor(duzina)));
  }

  /* Vrsta zamene jedne baze na mestu 0, 1 ili 2. */
  function vrstaZamene(kodon, mesto, baza) {
    var a = aminokiselina(kodon), b, novi;
    if (a === null) return 'nema';
    if (mesto !== 0 && mesto !== 1 && mesto !== 2) return 'nema';
    if (typeof baza !== 'string' || baza.length !== 1 || BAZE.indexOf(baza) < 0) return 'nema';
    if (kodon.charAt(mesto) === baza) return 'nema';
    novi = kodon.slice(0, mesto) + baza + kodon.slice(mesto + 1);
    b = aminokiselina(novi);
    if (a === b) return 'tiha';
    if (a === '*') return 'gubitakStopa';
    if (b === '*') return 'besmislena';
    return 'zamena';
  }

  /* Broj svake vrste kroz 9 zamena jedne baze jednog kodona. */
  function zameneKodona(kodon) {
    var zbir = { tiha: 0, zamena: 0, besmislena: 0, gubitakStopa: 0 }, m, i, v;
    for (m = 0; m < 3; m++) {
      for (i = 0; i < 4; i++) {
        v = vrstaZamene(kodon, m, BAZE.charAt(i));
        if (v !== 'nema') zbir[v]++;
      }
    }
    return zbir;
  }

  /* Isti zbir preko svih 64 kodona. */
  function zbirZamena() {
    var zbir = { tiha: 0, zamena: 0, besmislena: 0, gubitakStopa: 0 }, i, q, k;
    for (i = 0; i < 64; i++) {
      k = BAZE.charAt(i >> 4) + BAZE.charAt((i >> 2) & 3) + BAZE.charAt(i & 3);
      q = zameneKodona(k);
      zbir.tiha += q.tiha;
      zbir.zamena += q.zamena;
      zbir.besmislena += q.besmislena;
      zbir.gubitakStopa += q.gubitakStopa;
    }
    return zbir;
  }

  /* ---- Slika ---- */

  /* Pet grupa boja: stop; D, E; K, R, H; S, T, C, Y, N, Q; ostale. */
  var GRUPE = ['*', 'DE', 'KRH', 'STCYNQ'];
  var BOJA_GRUPE = [BOJE.pepeo, BOJE.more, BOJE.oker, BOJE.mahovina, BOJE.slama];
  var BOJA_BAZE = [BOJE.list, BOJE.more, BOJE.oker, BOJE.rdja];
  function grupa(slovo) { var i = GRUPE.indexOf(slovo); return i < 0 ? 4 : i; }

  /* Polazni niz posle izabrane izmene na celom mestu. */
  function izmeni(niz, mut, poz) {
    if (mut === 'zamena') return zameni(niz, poz, BAZE.charAt((BAZE.indexOf(niz.charAt(poz)) + 1) % 4));
    if (mut === 'umetanjeA') return umetni(niz, poz, 'A');
    if (mut === 'brisanje') return obrisi(niz, poz, 1);
    if (mut === 'umetanjeAAA') return umetni(niz, poz, 'AAA');
    return niz;
  }

  /* Kodoni koje čitanje prolazi: { i: mesto u nizu, k: slovo }; stop je poslednji. */
  function kodoniNiza(niz, okvir) {
    var out = [], i, k;
    for (i = okvir; i + 3 <= niz.length; i += 3) {
      k = aminokiselina(niz.substr(i, 3));
      out.push({ i: i, k: k });
      if (k === '*') break;
    }
    return out;
  }

  /* Polilinija kroz centre polja kodona koje čitanje prolazi. */
  function putanja(d, niz, okvir, x0, y0, w, h, boja, sir) {
    var ks = kodoniNiza(niz, okvir), t = [], i, k, n;
    for (i = 0; i < ks.length; i++) {
      k = ks[i].k;
      if (k === '*') break;
      n = BAZE.indexOf(niz.charAt(ks[i].i)) * 4 + BAZE.indexOf(niz.charAt(ks[i].i + 1));
      t.push(z(x0 + (n + 0.5) * w) + ',' + z(y0 + (BAZE.indexOf(niz.charAt(ks[i].i + 2)) + 0.5) * h));
    }
    if (t.length > 1) d.push('<polyline points="' + t.join(' ') + '" stroke="' + boja + '" stroke-width="' + sir + '" stroke-linejoin="round" stroke-linecap="round"/>');
    else if (t.length === 1) {
      n = t[0].split(',');
      d.push('<circle cx="' + n[0] + '" cy="' + n[1] + '" r="' + z(sir) + '" fill="' + boja + '"/>');
    }
  }

  /* Tabela: 16 stubaca (prva i druga baza) × 4 reda (treća baza). */
  function tabela(okvir, niz2) {
    var d = [], x0 = 20, y0 = 20, w = 34, h = 40, c, r, k, x, y;
    for (c = 0; c < 16; c++) {
      for (r = 0; r < 4; r++) {
        k = KOD.charAt(c * 4 + r);
        d.push('<rect x="' + z(x0 + c * w) + '" y="' + z(y0 + r * h) + '" width="' + z(w) + '" height="' + z(h) + '" fill="' + BOJA_GRUPE[grupa(k)] + '"/>');
      }
    }
    for (c = 0; c < 16; c++) {
      for (r = 0; r < 4; r++) {
        k = KOD.charAt(c * 4 + r);
        x = x0 + c * w;
        y = y0 + r * h;
        if (c < 15 && KOD.charAt((c + 1) * 4 + r) !== k) {
          d.push('<line x1="' + z(x + w) + '" y1="' + z(y) + '" x2="' + z(x + w) + '" y2="' + z(y + h) + '" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
        }
        if (r < 3 && KOD.charAt(c * 4 + r + 1) !== k) {
          d.push('<line x1="' + z(x) + '" y1="' + z(y + h) + '" x2="' + z(x + w) + '" y2="' + z(y + h) + '" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
        }
      }
    }
    putanja(d, NIZ, okvir, x0, y0, w, h, BOJE.mastilo, 4);
    putanja(d, niz2, okvir, x0, y0, w, h, BOJE.rdja, 2);
    return d.join('');
  }

  /* Čitanje: red baza i ispod njega trake trojki po aminokiselini; polazni pa izmenjeni niz. */
  function citanje(okvir, niz2, poz, mut) {
    var d = [], bw = 16, x0 = 20, y = 20, j, ks, q;
    function red(niz, oznaka) {
      var s = [];
      for (j = 0; j < niz.length; j++) {
        s.push('<rect x="' + z(x0 + j * bw + 1) + '" y="' + z(y) + '" width="' + z(bw - 2) + '" height="14" fill="' + BOJA_BAZE[BAZE.indexOf(niz.charAt(j))] + '"/>');
      }
      d.push(s.join(''));
      y += 18;
      ks = kodoniNiza(niz, okvir);
      for (j = 0; j < ks.length; j++) {
        q = ks[j];
        d.push('<rect x="' + z(x0 + q.i * bw + 1) + '" y="' + z(y) + '" width="' + z(3 * bw - 2) + '" height="26" fill="' + BOJA_GRUPE[grupa(q.k)] + '"/>');
      }
      y += 26;
      d.push('<line x1="' + z(x0 + oznaka * bw) + '" y1="' + z(y - 48) + '" x2="' + z(x0 + oznaka * bw) + '" y2="' + z(y + 4) + '" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
      y += 26;
    }
    red(NIZ, poz + 0.5);
    red(niz2, mut === 'umetanjeA' || mut === 'umetanjeAAA' || mut === 'brisanje' ? poz : poz + 0.5);
    return d.join('');
  }

  function nazivIzmene(v) {
    var i, q = meta.parametri[2];
    for (i = 0; i < q.opcije.length; i++) if (q.opcije[i].vrednost === v) return q.opcije[i].naziv;
    return String(v);
  }

  function svg(p) {
    var u = uredi(p), delovi = [], okvir = Math.floor(u.okvir), poz = Math.floor(u.poz);
    var niz2 = izmeni(NIZ, u.mutacija, poz);
    if (u.prikaz === 'citanje') {
      delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 664 152" fill="none" role="img">');
      delovi.push('<title>Čitanje niza u trojkama: gore polazni niz, dole niz posle izmene (' + nazivIzmene(u.mutacija) + ' na mestu ' + poz + '), okvir ' + okvir + '. Ispod svakog reda baza su trake trojki po aminokiselini, a uspravna crta označava mesto izmene.</title>');
      delovi.push(citanje(okvir, niz2, poz, u.mutacija));
    } else {
      delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 584 200" fill="none" role="img">');
      delovi.push('<title>Tabela genetskog koda: 16 stubaca i 4 reda, polja obojena po grupama aminokiselina. Tamna linija prati kodone polaznog niza, crvena kodone niza posle izmene (' + nazivIzmene(u.mutacija) + ' na mestu ' + poz + '), okvir ' + okvir + '.</title>');
      delovi.push(tabela(okvir, niz2));
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Šest očitavanja: kodoni, stopovi, dužina niza pre i posle izmene, početak i kraj niza. */
  function ocitaj(p) {
    var u = uredi(p), okvir = Math.floor(u.okvir), poz = Math.floor(u.poz);
    var niz2 = izmeni(NIZ, u.mutacija, poz), a = prevedi(NIZ, okvir), b = prevedi(niz2, okvir);
    var p1 = a.niz.charAt(0) || 'nema', p2 = b.niz.charAt(0) || 'nema';
    var k1 = a.niz.charAt(a.niz.length - 1) || 'nema', k2 = b.niz.charAt(b.niz.length - 1) || 'nema';
    return [
      { naziv: 'Kodoni', vrednost: '61' },
      { naziv: 'Stop kodoni', vrednost: '3' },
      { naziv: 'Dužina niza pre izmene', vrednost: String(a.niz.length) },
      { naziv: 'Dužina niza posle izmene', vrednost: String(b.niz.length) },
      { naziv: 'Početak niza', vrednost: p1 + ' → ' + p2 },
      { naziv: 'Kraj niza', vrednost: k1 + ' → ' + k2 }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    aminokiselina: aminokiselina, kodoni: kodoni, degeneracija: degeneracija, prevedi: prevedi,
    zameni: zameni, umetni: umetni, obrisi: obrisi, vrstaZamene: vrstaZamene,
    zameneKodona: zameneKodona, zbirZamena: zbirZamena
  };
});
