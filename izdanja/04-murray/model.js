/* Rast · 04 · Marijev zakon: kako se grana krvni sud.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/04-murray.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  var meta = {
    slug: 'murray',
    naslov: 'Marijev zakon: kako se grana krvni sud',
    parametri: [
      { id: 'odnos', naziv: 'Odnos tanje i deblje grane (r₂/r₁)', vrsta: 'broj', min: 0.05, max: 1, korak: 0.01, podrazumevano: 0.7 },
      { id: 'dubina', naziv: 'Dubina grananja', vrsta: 'broj', min: 1, max: 9, korak: 1, podrazumevano: 6 },
      { id: 'duzina', naziv: 'Dužina odsečka po poluprečniku', vrsta: 'broj', min: 2, max: 12, korak: 0.5, podrazumevano: 6 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'stablo', opcije: [{ vrednost: 'stablo', naziv: 'Celo stablo' }, { vrednost: 'grananje', naziv: 'Jedno grananje uvećano' }] }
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

  /* Broj na dve decimale sa decimalnim zarezom, za očitavanje. */
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2).replace('.', ','); }

  /* Debljina poteza 2·r na četiri decimale: i tanke grane ostaju srazmerne. */
  function w(v) { return String(Math.round(v * 10000) / 10000); }

  function acos(c) { return Math.acos(c < -1 ? -1 : c > 1 ? 1 : c); }
  function stepen(rad) { return rad * 180 / Math.PI; }

  /* Poluprečnici dveju grana: r1 je deblja, r2 = odnos·r1, a iz zakona r0³ = r1³ + r2³ sledi r1. */
  function potomci(r0, odnos) {
    var r1 = r0 / Math.cbrt(1 + odnos * odnos * odnos);
    return { r1: r1, r2: odnos * r1 };
  }

  /* Uglovi skretanja grana od pravca roditelja, u stepenima. */
  function uglovi(r0, r1, r2) {
    var a = r0 * r0, b = r1 * r1, c = r2 * r2;
    var c1 = (a * a + b * b - c * c) / (2 * a * b);
    var c2 = (a * a + c * c - b * b) / (2 * a * c);
    return { t1: stepen(acos(c1)), t2: stepen(acos(c2)) };
  }

  /* Stablo odsečaka. Koren (nivo 0) iz (0, 0) pravo nagore; dužina odsečka je duzina·r.
     U svakom čvoru deblja grana skreće za t1 na jednu stranu, tanja za t2 na drugu, a strana
     deblje grane se menja naizmenično po nivou. Redosled je po nivoima: deca odsečka i su 2i+1 i 2i+2. */
  function stablo(o) {
    var r0 = o.r0, odnos = o.odnos, duzina = o.duzina === undefined ? 6 : o.duzina;
    var dubina = Math.max(0, Math.floor(o.dubina));
    var d = potomci(r0, odnos), g = uglovi(r0, d.r1, d.r2);
    var t1 = g.t1 * Math.PI / 180, t2 = g.t2 * Math.PI / 180;
    var odseci = [{ x1: 0, y1: 0, x2: 0, y2: duzina * r0, r: r0, nivo: 0 }];
    var nivo = [{ x: 0, y: duzina * r0, a: 0, nivo: 0, r: r0 }];
    var i, j, k, c, s, q, strana, a, r, L, x2, y2;
    for (i = 0; i < dubina; i++) {
      s = [];
      for (k = 0; k < nivo.length; k++) {
        c = nivo[k];
        q = potomci(c.r, odnos);
        strana = c.nivo % 2 === 0 ? 1 : -1;
        for (j = 0; j < 2; j++) {
          r = j === 0 ? q.r1 : q.r2;
          a = c.a + (j === 0 ? strana * t1 : -strana * t2);
          L = duzina * r;
          x2 = c.x + L * Math.sin(a);
          y2 = c.y + L * Math.cos(a);
          s.push({ x: x2, y: y2, a: a, nivo: c.nivo + 1, r: r });
          odseci.push({ x1: c.x, y1: c.y, x2: x2, y2: y2, r: r, nivo: c.nivo + 1 });
        }
      }
      nivo = s;
    }
    return odseci;
  }

  /* Okvir slike iz odsečaka i njihovih debljina, sa marginom; y u slici ide nadole. */
  function okvir(seg) {
    var o = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }, i, s, r, x1, y1, x2, y2, sir, vis, m;
    for (i = 0; i < seg.length; i++) {
      s = seg[i];
      r = Math.round(s.r * 10000) / 10000;
      x1 = Math.round(s.x1 * 100) / 100; y1 = Math.round(s.y1 * 100) / 100;
      x2 = Math.round(s.x2 * 100) / 100; y2 = Math.round(s.y2 * 100) / 100;
      if (x1 - r < o.x0) o.x0 = x1 - r;
      if (x2 - r < o.x0) o.x0 = x2 - r;
      if (x1 + r > o.x1) o.x1 = x1 + r;
      if (x2 + r > o.x1) o.x1 = x2 + r;
      if (y1 - r < o.y0) o.y0 = y1 - r;
      if (y2 - r < o.y0) o.y0 = y2 - r;
      if (y1 + r > o.y1) o.y1 = y1 + r;
      if (y2 + r > o.y1) o.y2 = y2 + r;
    }
    sir = o.x1 - o.x0;
    vis = o.y1 - o.y0;
    m = 0.04 * Math.max(sir, vis);
    return {
      x0: o.x0, x1: o.x1, y0: o.y0, y1: o.y1, sir: sir, vis: vis, m: m,
      tekst: z(o.x0 - m) + ' ' + z(-o.y1 - m) + ' ' + z(sir + 2 * m) + ' ' + z(vis + 2 * m)
    };
  }

  /* Jedan odsečak kao linija debljine 2·r. */
  function linija(s, dodatak) {
    return '<line x1="' + z(s.x1) + '" y1="' + z(-s.y1) + '" x2="' + z(s.x2) + '" y2="' + z(-s.y2) + '"' + (dodatak || '') + ' stroke-width="' + w(2 * s.r) + '"/>';
  }

  /* Celo stablo: odsečci u grupama po nivou; tamnom bojom putanja najdebljih grana. */
  function slikaStabla(u) {
    var seg = stablo({ r0: 1, odnos: u.odnos, dubina: u.dubina, duzina: u.duzina });
    var ok = okvir(seg), delovi = [], n = seg.length, pocetak = 0, kraj = 1, k = 0, i;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + ok.tekst + '" fill="none" role="img">');
    delovi.push('<title>Stablo krvnih sudova po Marijevom zakonu: odnos ' + f2(u.odnos) + ', dubina ' + Math.floor(u.dubina) + ', dužina ' + f2(u.duzina) + '</title>');
    while (pocetak < n) {
      delovi.push('<g stroke="' + BOJE.rdja + '" stroke-linecap="round">');
      for (i = pocetak; i < kraj && i < n; i++) {
        if (i === k) {
          delovi.push(linija(seg[i], ' stroke="' + BOJE.mastilo + '"'));
          k = 2 * k + 1;
        } else {
          delovi.push(linija(seg[i]));
        }
      }
      delovi.push('</g>');
      pocetak = kraj;
      kraj = 2 * kraj + 1;
    }
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Jedno grananje uvećano: roditelj i dve grane, isprekidano produžetak pravca roditelja i lukovi uglova. */
  function slikaGrananja(u) {
    var seg = stablo({ r0: 1, odnos: u.odnos, dubina: 1, duzina: u.duzina });
    var ok = okvir(seg), delovi = [], i, k, g, t1, t2, R, tacke, a, znak, vrh;
    g = uglovi(1, seg[1].r, seg[2].r);
    t1 = g.t1 * Math.PI / 180;
    t2 = g.t2 * Math.PI / 180;
    R = 0.35 * seg[0].y2;
    vrh = ok.y1;
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + ok.tekst + '" fill="none" role="img">');
    delovi.push('<title>Jedno grananje: deblja grana skreće ' + f2(g.t1) + '°, tanja ' + f2(g.t2) + '°; odnos ' + f2(u.odnos) + ', dužina ' + f2(u.duzina) + '</title>');
    delovi.push('<g stroke="' + BOJE.rdja + '" stroke-linecap="round">');
    for (i = 0; i < 3; i++) delovi.push(linija(seg[i]));
    delovi.push('</g>');
    delovi.push('<g stroke="' + BOJE.mastilo + '" stroke-width="' + w(ok.m / 3) + '" stroke-linecap="round" stroke-linejoin="round">');
    delovi.push('<polyline points="0,' + z(-seg[0].y2) + ' 0,' + z(-vrh) + '" stroke-dasharray="' + w(ok.m) + ' ' + w(ok.m * 0.8) + '"/>');
    for (i = 0; i < 2; i++) {
      znak = i === 0 ? 1 : -1;
      tacke = [];
      for (k = 0; k <= 16; k++) {
        a = (i === 0 ? t1 : t2) * k / 16;
        tacke.push(z(znak * R * Math.sin(a)) + ',' + z(-(seg[0].y2 + R * Math.cos(a))));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '"/>');
    }
    delovi.push('</g>');
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Slika: celo stablo ili jedno grananje uvećano. */
  function svg(p) {
    var u = uredi(p);
    return u.prikaz === 'grananje' ? slikaGrananja(u) : slikaStabla(u);
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), d = potomci(1, u.odnos), g = uglovi(1, d.r1, d.r2);
    return [
      { naziv: 'r₁/r₀', vrednost: f2(d.r1) },
      { naziv: 'r₂/r₀', vrednost: f2(d.r2) },
      { naziv: 'Ugao θ₁ (°)', vrednost: f2(g.t1) },
      { naziv: 'Ugao θ₂ (°)', vrednost: f2(g.t2) },
      { naziv: 'Zbir uglova θ₁ + θ₂ (°)', vrednost: f2(g.t1 + g.t2) }
    ];
  }

  return { meta: meta, svg: svg, ocitaj: ocitaj, potomci: potomci, uglovi: uglovi, stablo: stablo };
});
