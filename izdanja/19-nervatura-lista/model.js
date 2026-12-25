/* Rast · 19 · Nervatura lista: žile koje traže hormon.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/19-nervatura-lista.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Fiksno: poluose lista, korak rasta i koren žila. */
  var POLUA = 1, POLUB = 1.5, KORAK = 0.06;

  var meta = {
    slug: 'nervatura-lista',
    naslov: 'Nervatura lista: žile koje traže hormon',
    parametri: [
      { id: 'n', naziv: 'Broj izvora', vrsta: 'broj', min: 50, max: 500, korak: 50, podrazumevano: 250 },
      { id: 'dk', naziv: 'Prsten nestanka izvora', vrsta: 'broj', min: 0.08, max: 0.3, korak: 0.02, podrazumevano: 0.14 },
      { id: 'koraka', naziv: 'Najviše koraka rasta', vrsta: 'broj', min: 10, max: 300, korak: 10, podrazumevano: 300 },
      { id: 'seme', naziv: 'Seme slučaja', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 7 },
      { id: 'nervatura', naziv: 'Nervatura', vrsta: 'izbor', podrazumevano: 'zatvorena', opcije: [{ vrednost: 'otvorena', naziv: 'Otvorena' }, { vrednost: 'zatvorena', naziv: 'Zatvorena' }] }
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

  /* ---- Funkcije modela iz ugovora (ne ograničavaju parametre). ---- */

  /* Jedini generator slučaja u modelu. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }

  /* n izvora ravnomerno po površini elipse. */
  function izvori(q) {
    var n = q.n, a = q.a, b = q.b, rnd = mulberry32(q.seme), out = [], i, r, g;
    var sqrt = Math.sqrt, cos = Math.cos, sin = Math.sin, krug = 2 * Math.PI;
    for (i = 0; i < n; i++) {
      r = sqrt(rnd());
      g = krug * rnd();
      out.push({ x: a * r * cos(g), y: b * r * sin(g) });
    }
    return out;
  }

  /* Indeks čvora najbližeg tački q; pri jednakosti manji indeks. */
  function najblizi(q, cvorovi) {
    var n = cvorovi.length, naj = -1, nd = Infinity, i, dx, dy, d;
    for (i = 0; i < n; i++) {
      dx = q.x - cvorovi[i].x; dy = q.y - cvorovi[i].y;
      d = dx * dx + dy * dy;
      if (d < nd) { nd = d; naj = i; }
    }
    return naj;
  }

  /* Zajednički posao: u ds upiše kvadrate rastojanja do s, u out stavi A(s)
     (relativni susedi kad je zatvorena, inače samo najbliži čvor), vrati najmanji kvadrat. */
  function privuci(s, cvorovi, zatvorena, ds, out) {
    var n = cvorovi.length, i, j, dx, dy, d, di, min = Infinity, naj = -1, ok;
    out.length = 0;
    for (i = 0; i < n; i++) {
      dx = s.x - cvorovi[i].x; dy = s.y - cvorovi[i].y;
      d = dx * dx + dy * dy;
      ds[i] = d;
      if (d < min) { min = d; naj = i; }
    }
    if (!zatvorena) { if (naj >= 0) out.push(naj); return min; }
    for (i = 0; i < n; i++) {
      di = ds[i]; ok = true;
      for (j = 0; j < n; j++) {
        if (!(ds[j] < di)) continue;            /* j isključuje i samo ako je sam bliži izvoru (sebe ne) */
        dx = cvorovi[i].x - cvorovi[j].x; dy = cvorovi[i].y - cvorovi[j].y;
        if (dx * dx + dy * dy < di) { ok = false; break; }
      }
      if (ok) out.push(i);
    }
    return min;
  }

  /* Relativni susedi izvora s: čvor i ostaje ako ga nijedan drugi čvor j ne isključuje
     (max(|s−vⱼ|², |vᵢ−vⱼ|²) < |s−vᵢ|²). */
  function susedi(s, cvorovi) {
    var out = [];
    privuci(s, cvorovi, true, new Float64Array(cvorovi.length), out);
    return out;
  }

  /* Početno stanje: samo koren, bez petlji, i kopije izvora udaljenih od korena ne manje od dk. */
  function pocetak(izvori, koren, dk) {
    var zivi = [], i, dx, dy, granica = dk * dk;
    for (i = 0; i < izvori.length; i++) {
      dx = izvori[i].x - koren.x; dy = izvori[i].y - koren.y;
      if (dx * dx + dy * dy >= granica) zivi.push({ x: izvori[i].x, y: izvori[i].y });
    }
    return { cvorovi: [{ x: koren.x, y: koren.y, roditelj: -1 }], izvori: zivi, petlje: [] };
  }

  /* Jedan korak rasta: pridruživanje, rast, ubijanje, petlje. Ulaz se ne menja. */
  function korak(stanje, q) {
    var D = q.D, dk = q.dk, zatvorena = q.zatvorena === true;
    var stari = stanje.cvorovi, izv = stanje.izvori, n = stari.length, m = izv.length;
    var sqrt = Math.sqrt, i, j, k, v, s, dx, dy, len, zx, zy, nx, ny, ok, lista, a, par, kljuc;
    var ds = new Float64Array(n), A = [], minovi = new Float64Array(m), priv = [], novi = [], preostali = [], ubijeni = [];
    var zauzeto = 0.25 * D * D, dk2 = dk * dk;

    /* 1. Pridruživanje: A(s) za svaki živi izvor, i obrnuta lista izvora po čvoru. */
    for (i = 0; i < m; i++) {
      a = [];
      minovi[i] = privuci(izv[i], stari, zatvorena, ds, a);
      A.push(a);
      for (k = 0; k < a.length; k++) {
        v = a[k];
        lista = priv[v];
        if (lista) lista.push(i); else priv[v] = [i];
      }
    }

    /* 2. Rast: svi čvorovi iz starog stanja, redom po indeksu. */
    for (v = 0; v < n; v++) {
      lista = priv[v];
      if (!lista) continue;
      zx = 0; zy = 0;
      for (k = 0; k < lista.length; k++) {
        s = izv[lista[k]];
        dx = s.x - stari[v].x; dy = s.y - stari[v].y;
        len = sqrt(dx * dx + dy * dy);
        if (len === 0) continue;
        zx += dx / len; zy += dy / len;
      }
      len = sqrt(zx * zx + zy * zy);
      if (len < 0.2) continue;
      nx = stari[v].x + D * zx / len; ny = stari[v].y + D * zy / len;
      ok = true;
      for (j = 0; j < n; j++) {
        dx = nx - stari[j].x; dy = ny - stari[j].y;
        if (dx * dx + dy * dy < zauzeto) { ok = false; break; }
      }
      if (ok) novi.push({ x: nx, y: ny, roditelj: v });
    }

    /* 3. Ubijanje: izvor nestaje kad mu je bilo koji čvor (stari ili novi) bliži od dk. */
    for (i = 0; i < m; i++) {
      s = izv[i];
      ok = minovi[i] < dk2;
      if (!ok) {
        for (k = 0; k < novi.length; k++) {
          dx = s.x - novi[k].x; dy = s.y - novi[k].y;
          if (dx * dx + dy * dy < dk2) { ok = true; break; }
        }
      }
      if (ok) ubijeni.push(i); else preostali.push({ x: s.x, y: s.y });
    }

    /* 4. Petlje: ubijen izvor sa bar dva suseda spaja nove čvorove svoje dece. */
    var petlje = [], vidjeni = new Set();
    for (i = 0; i < stanje.petlje.length; i++) {
      par = stanje.petlje[i];
      petlje.push([par[0], par[1]]);
      vidjeni.add(par[0] * 4194304 + par[1]);
    }
    if (zatvorena) {
      for (i = 0; i < ubijeni.length; i++) {
        a = A[ubijeni[i]];
        if (a.length < 2) continue;
        var prvi = -1;
        for (k = 0; k < novi.length; k++) {
          if (a.indexOf(novi[k].roditelj) < 0) continue;
          if (prvi < 0) { prvi = n + k; continue; }
          kljuc = prvi * 4194304 + (n + k);
          if (vidjeni.has(kljuc)) continue;
          vidjeni.add(kljuc);
          petlje.push([prvi, n + k]);
        }
      }
    }

    var cvorovi = [];
    for (j = 0; j < n; j++) cvorovi.push({ x: stari[j].x, y: stari[j].y, roditelj: stari[j].roditelj });
    for (k = 0; k < novi.length; k++) cvorovi.push(novi[k]);
    return { cvorovi: cvorovi, izvori: preostali, petlje: petlje };
  }

  /* Rast do kraja: dok ima živih izvora, koraka < maxKoraka i korak dodaje čvor. */
  function raste(izvori, koren, q) {
    var st = pocetak(izvori, koren, q.dk), koraka = 0, novo;
    while (st.izvori.length > 0 && koraka < q.maxKoraka) {
      novo = korak(st, q);
      if (novo.cvorovi.length === st.cvorovi.length) break;
      st = novo;
      koraka++;
    }
    return { cvorovi: st.cvorovi, izvori: st.izvori, petlje: st.petlje, koraka: koraka };
  }

  /* Broj čvorova u podstablu svakog čvora (računajući i njega). */
  function protok(cvorovi) {
    var n = cvorovi.length, p = new Array(n), i, r;
    for (i = 0; i < n; i++) p[i] = 1;
    for (i = n - 1; i > 0; i--) {
      r = cvorovi[i].roditelj;
      if (r >= 0 && r < n) p[r] += p[i];
    }
    return p;
  }

  /* Zbir dužina grana stabla i ivica petlji. */
  function duzina(stanje) {
    var c = stanje.cvorovi, p = stanje.petlje || [], s = 0, i, r, dx, dy, sqrt = Math.sqrt;
    for (i = 0; i < c.length; i++) {
      r = c[i].roditelj;
      if (r >= 0 && r < c.length) {
        dx = c[i].x - c[r].x; dy = c[i].y - c[r].y;
        s += sqrt(dx * dx + dy * dy);
      }
    }
    for (i = 0; i < p.length; i++) {
      dx = c[p[i][0]].x - c[p[i][1]].x; dy = c[p[i][0]].y - c[p[i][1]].y;
      s += sqrt(dx * dx + dy * dy);
    }
    return s;
  }

  /* ---- Slika i očitavanje ---- */

  function X(x) { return 345 + 300 * x; }
  function Y(y) { return (1.65 - y) * 300; }

  /* Mreža za zadate (već sređene) parametre. */
  function izracunaj(u) {
    var koren = { x: 0, y: -POLUB };
    var iz = izvori({ n: u.n, a: POLUA, b: POLUB, seme: u.seme });
    return raste(iz, koren, { D: KORAK, dk: u.dk, zatvorena: u.nervatura === 'zatvorena', maxKoraka: u.koraka });
  }

  function opis(u, st) {
    return 'Nervatura lista (' + u.nervatura + '): ' + u.n + ' izvora, prsten nestanka ' + u.dk +
      ', najviše ' + u.koraka + ' koraka, seme ' + u.seme + '; ' + st.cvorovi.length + ' čvorova, ' +
      st.petlje.length + ' petlji, ' + st.izvori.length + ' neostvarenih izvora';
  }

  function svg(p) {
    var u = uredi(p), delovi = [], st = izracunaj(u), c = st.cvorovi, n = c.length, prot = protok(c), i, g, t, r, sir;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 690 1050" fill="none" role="img">');
    delovi.push('<title>' + opis(u, st) + '</title>');

    /* list: elipsa od 72 temena */
    t = [];
    for (i = 0; i < 72; i++) {
      g = 2 * Math.PI * i / 72;
      t.push(z(X(POLUA * Math.cos(g))) + ',' + z(Y(POLUB * Math.sin(g))));
    }
    delovi.push('<polygon points="' + t.join(' ') + '" fill="' + BOJE.mahovina + '" fill-opacity="0.35" stroke="' + BOJE.list + '" stroke-width="3"/>');

    /* preostali izvori */
    for (i = 0; i < st.izvori.length; i++) {
      delovi.push('<circle cx="' + z(X(st.izvori[i].x)) + '" cy="' + z(Y(st.izvori[i].y)) + '" r="3" fill="' + BOJE.oker + '"/>');
    }

    /* žile: od poslednjeg čvora ka prvom, pa debele u korenu idu na kraj */
    for (i = n - 1; i >= 1; i--) {
      r = c[i].roditelj;
      sir = 1.6 + 8 * Math.sqrt(prot[i] / n);
      delovi.push('<line x1="' + z(X(c[r].x)) + '" y1="' + z(Y(c[r].y)) + '" x2="' + z(X(c[i].x)) + '" y2="' + z(Y(c[i].y)) +
        '" stroke="' + BOJE.mastilo + '" stroke-linecap="round" stroke-width="' + z(sir) + '"/>');
    }

    /* ivice petlji */
    for (i = 0; i < st.petlje.length; i++) {
      delovi.push('<line x1="' + z(X(c[st.petlje[i][0]].x)) + '" y1="' + z(Y(c[st.petlje[i][0]].y)) +
        '" x2="' + z(X(c[st.petlje[i][1]].x)) + '" y2="' + z(Y(c[st.petlje[i][1]].y)) +
        '" stroke="' + BOJE.rdja + '" stroke-width="3"/>');
    }

    /* peteljka */
    delovi.push('<line x1="' + z(X(0)) + '" y1="' + z(Y(-POLUB)) + '" x2="' + z(X(0)) + '" y2="' + z(Y(-POLUB - 0.3)) +
      '" stroke="' + BOJE.mastilo + '" stroke-width="9.6"/>');

    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), st = izracunaj(u), prot = protok(st.cvorovi), vrhova = 0, i;
    for (i = 0; i < prot.length; i++) if (prot[i] === 1) vrhova++;
    return [
      { naziv: 'Čvorova žila', vrednost: String(st.cvorovi.length) },
      { naziv: 'Dužina žila', vrednost: duzina(st).toFixed(2).replace('.', ',') },
      { naziv: 'Petlji', vrednost: String(st.petlje.length) },
      { naziv: 'Vrhova', vrednost: String(vrhova) },
      { naziv: 'Neostvarenih izvora', vrednost: String(st.izvori.length) },
      { naziv: 'Koraka rasta', vrednost: String(st.koraka) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    izvori: izvori, najblizi: najblizi, susedi: susedi, pocetak: pocetak,
    korak: korak, raste: raste, protok: protok, duzina: duzina
  };
});
