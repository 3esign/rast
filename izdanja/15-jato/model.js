/* Rast · 15 · Jato: red bez vođe.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/15-jato.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Parametri iz naloga: n, r, ws, wa, wc, koraka, seme i prikaz. */
  var meta = {
    slug: 'jato',
    naslov: 'Jato: red bez vođe',
    parametri: [
      { id: 'n', naziv: 'Broj jedinki n', vrsta: 'broj', min: 10, max: 150, korak: 10, podrazumevano: 60 },
      { id: 'r', naziv: 'Domet viđenja r', vrsta: 'broj', min: 1, max: 10, korak: 0.5, podrazumevano: 4 },
      { id: 'ws', naziv: 'Razdvajanje ws', vrsta: 'broj', min: 0, max: 4, korak: 0.1, podrazumevano: 1.5 },
      { id: 'wa', naziv: 'Poravnanje wa', vrsta: 'broj', min: 0, max: 2, korak: 0.1, podrazumevano: 1 },
      { id: 'wc', naziv: 'Okupljanje wc', vrsta: 'broj', min: 0, max: 1.5, korak: 0.1, podrazumevano: 0.2 },
      { id: 'koraka', naziv: 'Broj koraka', vrsta: 'broj', min: 100, max: 800, korak: 50, podrazumevano: 400 },
      { id: 'seme', naziv: 'Seme', vrsta: 'broj', min: 1, max: 9999, korak: 1, podrazumevano: 7 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'jato', opcije: [{ vrednost: 'jato', naziv: 'Jato' }, { vrednost: 'poredak', naziv: 'Poredak kroz vreme' }] }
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

  /* Broj sa decimalnim zarezom, za tekst. */
  function zarez(v, mesta) { return v.toFixed(mesta).replace('.', ','); }

  /* Jedini izvor slučaja u modelu. */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var x = Math.imul(a ^ a >>> 15, 1 | a);
      x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
      return ((x ^ x >>> 14) >>> 0) / 4294967296;
    };
  }

  /* n tela u kvadratu [0, L)², svako brzine v0 u slučajnom smeru. */
  function pocetak(q) {
    var n = q.n, L = q.L, v0 = q.v0;
    var rnd = mulberry32(q.seme);
    var tela = [], i, x, y, ugao;
    for (i = 0; i < n; i++) {
      x = L * rnd();
      y = L * rnd();
      ugao = 2 * Math.PI * rnd();
      tela.push({ x: x, y: y, vx: v0 * Math.cos(ugao), vy: v0 * Math.sin(ugao) });
    }
    return tela;
  }

  /* Zbir (p_i − p_j)/d² po susedima bližim od rs; d = 0 se preskače. */
  function razdvajanje(i, tela, q) {
    var sqrt = Math.sqrt;
    var rs = q.rs, t = tela[i], sx = 0, sy = 0, j, o, dx, dy, d, d2;
    for (j = 0; j < tela.length; j++) {
      if (j === i) continue;
      o = tela[j];
      dx = t.x - o.x; dy = t.y - o.y;
      d2 = dx * dx + dy * dy;
      d = sqrt(d2);
      if (d > 0 && d < rs) { sx += dx / d2; sy += dy / d2; }
    }
    return { x: sx, y: sy };
  }

  /* Srednja brzina suseda (d < r) minus v_i; bez suseda (0, 0). */
  function poravnanje(i, tela, q) {
    var sqrt = Math.sqrt;
    var r = q.r, t = tela[i], sx = 0, sy = 0, k = 0, j, o, dx, dy;
    for (j = 0; j < tela.length; j++) {
      if (j === i) continue;
      o = tela[j];
      dx = t.x - o.x; dy = t.y - o.y;
      if (sqrt(dx * dx + dy * dy) < r) { sx += o.vx; sy += o.vy; k++; }
    }
    if (k === 0) return { x: 0, y: 0 };
    return { x: sx / k - t.vx, y: sy / k - t.vy };
  }

  /* Srednji položaj suseda (d < r) minus p_i; bez suseda (0, 0). */
  function okupljanje(i, tela, q) {
    var sqrt = Math.sqrt;
    var r = q.r, t = tela[i], sx = 0, sy = 0, k = 0, j, o, dx, dy;
    for (j = 0; j < tela.length; j++) {
      if (j === i) continue;
      o = tela[j];
      dx = t.x - o.x; dy = t.y - o.y;
      if (sqrt(dx * dx + dy * dy) < r) { sx += o.x; sy += o.y; k++; }
    }
    if (k === 0) return { x: 0, y: 0 };
    return { x: sx / k - t.x, y: sy / k - t.y };
  }

  /* Sva tela istovremeno iz starog stanja; ulaz se ne menja. */
  function korak(tela, q) {
    var sqrt = Math.sqrt;
    var n = tela.length, r = q.r, rs = q.rs, ws = q.ws, wa = q.wa, wc = q.wc, vmax = q.vmax, dt = q.dt;
    var X = new Float64Array(n), Y = new Float64Array(n), VX = new Float64Array(n), VY = new Float64Array(n);
    var nova = [], i, j, t, o, dx, dy, d, d2, k, sx, sy, pvx, pvy, px, py, ax, ay, vx, vy, m;
    for (i = 0; i < n; i++) {
      t = tela[i];
      X[i] = t.x; Y[i] = t.y; VX[i] = t.vx; VY[i] = t.vy;
    }
    for (i = 0; i < n; i++) {
      t = tela[i];
      sx = 0; sy = 0; pvx = 0; pvy = 0; px = 0; py = 0; k = 0;
      for (j = 0; j < n; j++) {
        if (j === i) continue;
        dx = t.x - X[j]; dy = t.y - Y[j];
        d2 = dx * dx + dy * dy;
        d = sqrt(d2);
        if (d > 0 && d < rs) { sx += dx / d2; sy += dy / d2; }
        if (d < r) { pvx += VX[j]; pvy += VY[j]; px += X[j]; py += Y[j]; k++; }
      }
      ax = ws * sx; ay = ws * sy;
      if (k > 0) {
        ax += wa * (pvx / k - t.vx); ay += wa * (pvy / k - t.vy);
        ax += wc * (px / k - t.x); ay += wc * (py / k - t.y);
      }
      vx = t.vx + dt * ax; vy = t.vy + dt * ay;
      m = sqrt(vx * vx + vy * vy);
      if (m > vmax) { vx = vx * vmax / m; vy = vy * vmax / m; }
      nova.push({ x: t.x + dt * vx, y: t.y + dt * vy, vx: vx, vy: vy });
    }
    return nova;
  }

  /* koraka poziva korak; za 0 kopija ulaza. */
  function simuliraj(tela, q, koraka) {
    var t = tela.map(function (o) { return { x: o.x, y: o.y, vx: o.vx, vy: o.vy }; }), k;
    for (k = 0; k < koraka; k++) t = korak(t, q);
    return t;
  }

  /* |Σv| / Σ|v|; 0 kad je Σ|v| = 0. */
  function poredak(tela) {
    var sqrt = Math.sqrt;
    var sx = 0, sy = 0, s = 0, i, t;
    for (i = 0; i < tela.length; i++) {
      t = tela[i];
      sx += t.vx; sy += t.vy;
      s += sqrt(t.vx * t.vx + t.vy * t.vy);
    }
    return s > 0 ? sqrt(sx * sx + sy * sy) / s : 0;
  }

  /* Fiksni deo uslova (nalog): L = 2,5·√n, v0 = 1, rs = 1, vmax = 1,5, dt = 0,1. */
  function uslovi(u) {
    return {
      n: u.n, L: 2.5 * Math.sqrt(u.n), v0: 1, rs: 1, vmax: 1.5, dt: 0.1,
      r: u.r, ws: u.ws, wa: u.wa, wc: u.wc, seme: u.seme
    };
  }

  /* Jedan prolaz kroz ceo tok: početak, koraka koraka, trag poslednjih 25 stanja,
     poredak posle svakog koraka, srednja brzina na kraju. */
  function izracunaj(u) {
    var sqrt = Math.sqrt;
    var q = uslovi(u), TRAG = 25;
    var t = pocetak(q), ist = [t], red = [], k, i, o, pv, km, brzina, n;
    var p0 = poredak(t);
    km = p0;
    for (k = 0; k < u.koraka; k++) {
      t = korak(t, q);
      ist.push(t);
      if (ist.length > TRAG) ist.shift();
      pv = poredak(t);
      red.push(pv);
      if (pv > km) km = pv;
    }
    brzina = 0;
    n = t.length;
    for (i = 0; i < n; i++) {
      o = t[i];
      brzina += sqrt(o.vx * o.vx + o.vy * o.vy);
    }
    return {
      q: q, ist: ist, red: red, n: n, p0: p0, pKraj: red.length ? red[red.length - 1] : p0,
      pMax: km, brzina: n ? brzina / n : 0
    };
  }

  /* Zajednički opis uslova za <title>. */
  function opis(u, s) {
    return 'n = ' + u.n + ', r = ' + zarez(u.r, 1) + ', ws = ' + zarez(u.ws, 1) + ', wa = ' + zarez(u.wa, 1) +
      ', wc = ' + zarez(u.wc, 1) + ', koraka = ' + u.koraka + ', seme = ' + u.seme;
  }

  /* Jato: trougao po jedinki okrenut ka brzini, sivi trag poslednjih 25 stanja, crveno težište. */
  function slikaJato(u, s) {
    var delovi = [], W = 400, M = 18, S = W - 2 * M;
    var ist = s.ist, posl = ist[ist.length - 1], n = posl.length;
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    var i, j, o, x, y, raspon, k, cx, cy, tacke, m, c, sn, duz, polu, tx, ty, lx, ly, dx, dy, gx, gy;
    for (i = 0; i < ist.length; i++) {
      for (j = 0; j < n; j++) {
        o = ist[i][j];
        x = isFinite(o.x) ? o.x : 0; y = isFinite(o.y) ? o.y : 0;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    raspon = Math.max(maxX - minX, maxY - minY);
    if (!(raspon > 0) || !isFinite(raspon)) raspon = 1;
    k = S / raspon;
    cx = (minX + maxX) / 2; cy = (minY + maxY) / 2;

    delovi.push('<g stroke="' + BOJE.pepeo + '" stroke-width="1" stroke-linejoin="round">');
    for (j = 0; j < n; j++) {
      tacke = [];
      for (i = 0; i < ist.length; i++) {
        o = ist[i][j];
        tacke.push(z(W / 2 + ((isFinite(o.x) ? o.x : 0) - cx) * k) + ',' + z(W / 2 - ((isFinite(o.y) ? o.y : 0) - cy) * k));
      }
      delovi.push('<polyline points="' + tacke.join(' ') + '"/>');
    }
    delovi.push('</g>');

    duz = 6.5 / k; polu = 2.6 / k;
    gx = 0; gy = 0;
    delovi.push('<g fill="' + BOJE.list + '" stroke="' + BOJE.list + '" stroke-width="0.6" stroke-linejoin="round">');
    for (j = 0; j < n; j++) {
      o = posl[j];
      x = isFinite(o.x) ? o.x : 0; y = isFinite(o.y) ? o.y : 0;
      gx += x; gy += y;
      m = Math.sqrt(o.vx * o.vx + o.vy * o.vy);
      c = m > 0 ? o.vx / m : 1; sn = m > 0 ? o.vy / m : 0;
      tx = x + duz * c; ty = y + duz * sn;
      lx = x - 0.62 * duz * c; ly = y - 0.62 * duz * sn;
      dx = -polu * sn; dy = polu * c;
      tacke = [
        z(W / 2 + (tx - cx) * k) + ',' + z(W / 2 - (ty - cy) * k),
        z(W / 2 + (lx + dx - cx) * k) + ',' + z(W / 2 - (ly + dy - cy) * k),
        z(W / 2 + (lx - dx - cx) * k) + ',' + z(W / 2 - (ly - dy - cy) * k)
      ];
      delovi.push('<polygon points="' + tacke.join(' ') + '"/>');
    }
    delovi.push('</g>');

    if (n > 0) { gx /= n; gy /= n; }
    delovi.push('<circle cx="' + z(W / 2 + (gx - cx) * k) + '" cy="' + z(W / 2 - (gy - cy) * k) + '" r="3.6" fill="' + BOJE.rdja + '"/>');
    return delovi.join('');
  }

  /* Poredak kroz vreme: linija posle svakog koraka, tanka linija 1, tačka na kraju. */
  function slikaPoredak(u, s) {
    var delovi = [], W = 400, H = 260, ML = 14, MR = 14, MT = 16, MB = 16;
    var red = s.red, n = red.length, sx = W - ML - MR, sy = H - MT - MB;
    var tacke = [], i, v, x = ML, y = MT + sy;
    for (i = 0; i < n; i++) {
      v = red[i];
      if (!(v >= 0)) v = 0;
      if (v > 1) v = 1;
      x = ML + sx * (i + 1) / n;
      y = MT + sy * (1 - v);
      tacke.push(z(x) + ',' + z(y));
    }
    delovi.push('<line x1="' + z(ML) + '" y1="' + z(MT) + '" x2="' + z(W - MR) + '" y2="' + z(MT) + '" stroke="' + BOJE.pepeo + '" stroke-width="0.8"/>');
    delovi.push('<polyline points="' + tacke.join(' ') + '" stroke="' + BOJE.list + '" stroke-width="1.6" stroke-linejoin="round"/>');
    delovi.push('<circle cx="' + z(x) + '" cy="' + z(y) + '" r="3.6" fill="' + BOJE.rdja + '"/>');
    return delovi.join('');
  }

  /* Crtež. Koren i <title> ostaju ovakvi; y u slici ide nadole, pa matematičko y obrni (−y). */
  function svg(p) {
    var u = uredi(p), s = izracunaj(u), delovi = [], por = u.prikaz === 'poredak';
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 ' + (por ? '260' : '400') + '" fill="none" role="img">');
    delovi.push('<title>' + (por ? 'Poredak kroz vreme, ' : 'Jato posle simulacije, ') + opis(u, s) +
      '; poredak na kraju ' + zarez(s.pKraj, 3) + '</title>');
    delovi.push(por ? slikaPoredak(u, s) : slikaJato(u, s));
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), s = izracunaj(u);
    return [
      { naziv: 'Poredak na početku', vrednost: zarez(s.p0, 3) },
      { naziv: 'Poredak na kraju', vrednost: zarez(s.pKraj, 3) },
      { naziv: 'Najveći poredak', vrednost: zarez(s.pMax, 3) },
      { naziv: 'Srednja brzina na kraju', vrednost: zarez(s.brzina, 3) },
      { naziv: 'Broj jedinki', vrednost: String(s.n) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    pocetak: pocetak, razdvajanje: razdvajanje, poravnanje: poravnanje, okupljanje: okupljanje,
    korak: korak, simuliraj: simuliraj, poredak: poredak
  };
});
