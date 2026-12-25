/* Rast · 12 · Šare na školjkama: zapis rasta u vremenu.
 * Čiste funkcije: bez mreže, sata, slučaja i DOM-a. Ugovor: petlja/nalozi/12-sare-na-skoljkama.md */
(function (koren, fabrika) {
  if (typeof module === 'object' && module.exports) module.exports = fabrika();
  else koren.RastModel = fabrika();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Jedine dozvoljene boje (STIL.md). */
  var BOJE = { mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d', more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec' };

  /* Nivoi zapisa, od papira do mastila. */
  var NIVOI = [BOJE.papir, BOJE.slama, BOJE.mahovina, BOJE.list, BOJE.mastilo];

  var meta = {
    slug: 'sare-na-skoljkama',
    naslov: 'Šare na školjkama: zapis rasta u vremenu',
    parametri: [
      { id: 'Dh', naziv: 'Difuzija inhibitora Dh', vrsta: 'broj', min: 0.5, max: 8, korak: 0.5, podrazumevano: 4 },
      { id: 'sezona', naziv: 'Sezona', vrsta: 'broj', min: 0, max: 0.9, korak: 0.1, podrazumevano: 0.6 },
      { id: 'period', naziv: 'Period sezone', vrsta: 'broj', min: 50, max: 400, korak: 10, podrazumevano: 150 },
      { id: 'velicina', naziv: 'Veličina prstena m', vrsta: 'broj', min: 32, max: 96, korak: 8, podrazumevano: 64 },
      { id: 'redova', naziv: 'Redova', vrsta: 'broj', min: 40, max: 120, korak: 10, podrazumevano: 100 },
      { id: 'prikaz', naziv: 'Prikaz', vrsta: 'izbor', podrazumevano: 'zapis', opcije: [{ vrednost: 'zapis', naziv: 'Zapis rasta' }, { vrednost: 'kriva', naziv: 'Kriva rasta' }] }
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

  /* Broj za tekst: decimalni zarez. */
  function t(v, d) { return v.toFixed(d).replace('.', ','); }

  /* Fiksni parametri modela; korak vremena je ograničen difuzijom inhibitora. */
  function fiksno(u) {
    return { mua: 0.2, muh: 0.3, sigma: 0.01, Da: 0.1, Dh: u.Dh, dx: 1, dt: Math.min(0.1, 0.4 / u.Dh) };
  }

  /* ---- Funkcije modela (ugovor) ---- */

  /* Ravnoteža: a* = (muh + sigma)/mua, h* = a*^2/muh. */
  function ravnoteza(p) {
    p = p || {};
    var a = (p.muh + p.sigma) / p.mua;
    return { a: a, h: a * a / p.muh };
  }

  /* Izvodi reakcija u ravnoteži: [[fa, fh], [ga, gh]]. */
  function jakobijan(p) {
    p = p || {};
    var r = ravnoteza(p), a = r.a, h = r.h;
    return [[2 * a / h - p.mua, -(a * a) / (h * h)], [2 * a, -p.muh]];
  }

  /* Najveći realni deo sopstvene vrednosti matrice J - q^2 * diag(Da, Dh). */
  function rast(q, p) {
    p = p || {};
    var J = jakobijan(p), q2 = q * q;
    var m11 = J[0][0] - q2 * p.Da, m12 = J[0][1], m21 = J[1][0], m22 = J[1][1] - q2 * p.Dh;
    var tr = m11 + m22, det = m11 * m22 - m12 * m21, d = tr * tr / 4 - det;
    return d >= 0 ? tr / 2 + Math.sqrt(d) : tr / 2;
  }

  /* Jedan Ojlerov korak na prstenu od m ćelija; ulazni nizovi ostaju netaknuti. */
  function korak(a, h, p) {
    p = p || {};
    var m = (typeof p.m === 'number' && isFinite(p.m) && p.m >= 1) ? Math.floor(p.m) : a.length;
    if (m > a.length) m = a.length;
    var dx2 = p.dx * p.dx, mua = p.mua, muh = p.muh, sigma = p.sigma, Da = p.Da, Dh = p.Dh, dt = p.dt;
    var na = new Array(m), nh = new Array(m), i, l, r, a2;
    for (i = 0; i < m; i++) {
      l = (i + m - 1) % m;
      r = (i + 1) % m;
      a2 = a[i] * a[i];
      na[i] = a[i] + dt * (a2 / h[i] - mua * a[i] + sigma + Da * (a[l] + a[r] - 2 * a[i]) / dx2);
      nh[i] = h[i] + dt * (a2 - muh * h[i] + Dh * (h[l] + h[r] - 2 * h[i]) / dx2);
    }
    return { a: na, h: nh };
  }

  /* Zapis rasta: red r je stanje posle r * svakih koraka; red 0 je početak. */
  function zapis(p) {
    p = p || {};
    var m = Math.floor(p.m), koraka = Math.floor(p.koraka), svakih = Math.floor(p.svakih);
    var A = [], H = [], a = [], h = [], i, s, st, par, os = ravnoteza(p), a0 = p.a0, h0 = p.h0;
    for (i = 0; i < m; i++) {
      a.push(typeof a0 === 'number' ? a0 : (a0 && typeof a0[i] === 'number' ? a0[i] : os.a));
      h.push(typeof h0 === 'number' ? h0 : (h0 && typeof h0[i] === 'number' ? h0[i] : os.h));
    }
    A.push(a.slice());
    H.push(h.slice());
    for (s = 0; s < koraka; s++) {
      par = {
        mua: p.mua * (1 + p.sezona * Math.sin(2 * Math.PI * s * p.dt / p.period)),
        muh: p.muh, sigma: p.sigma, Da: p.Da, Dh: p.Dh, m: m, dx: p.dx, dt: p.dt
      };
      st = korak(a, h, par);
      a = st.a;
      h = st.h;
      if ((s + 1) % svakih === 0) {
        A.push(a.slice());
        H.push(h.slice());
      }
    }
    return { a: A, h: H };
  }

  /* ---- Slika ---- */

  /* Određen broj između 0 i 1 za ćeliju i (bez slučaja). */
  function hes(i, so) {
    var x = Math.sin(i * 12.9898 + so * 78.233) * 43758.5453;
    return x - Math.floor(x);
  }

  /* Početak: ravnoteža sa poremećajem aktivatora od 2 %. */
  function pocetak(m, os) {
    var a = [], h = [], i;
    for (i = 0; i < m; i++) {
      a.push(os.a * (1 + 0.02 * (2 * hes(i, 1) - 1)));
      h.push(os.h);
    }
    return { a: a, h: h };
  }

  /* Nivo boje za vrednost v unutar skale do vrh. */
  function nivo(v, vrh) {
    if (!(v > 0)) return 0;
    var k = Math.floor(5 * v / vrh);
    return k > 4 ? 4 : k;
  }

  function zapisSlika(u, delovi) {
    var par = fiksno(u), m = Math.floor(u.velicina), os = ravnoteza(par), poc = pocetak(m, os);
    var zap = zapis({
      mua: par.mua, muh: par.muh, sigma: par.sigma, sezona: u.sezona, period: u.period,
      Da: par.Da, Dh: par.Dh, m: m, dx: par.dx, dt: par.dt,
      koraka: Math.floor(u.redova) * 50, svakih: 50, a0: poc.a, h0: poc.h
    });
    var A = zap.a, br = A.length, r, i, j, k, v, najvece = 0, vrh, sir, vis, x0, y0, w, kk;
    for (r = 0; r < br; r++) {
      for (i = 0; i < m; i++) {
        v = A[r][i];
        if (isFinite(v) && v > najvece) najvece = v;
      }
    }
    vrh = Math.max(2 * os.a, najvece);
    sir = 560 / m;
    vis = 560 / br;
    delovi.push('<title>Zapis rasta na prstenu od ' + m + ' ćelija, ' + br + ' redova, Dh = ' + t(u.Dh, 1) + ', sezona ' + t(u.sezona, 1) + ', period ' + t(u.period, 0) + '</title>');
    delovi.push('<rect x="20" y="20" width="560" height="560" fill="' + BOJE.papir + '"/>');
    for (k = 0; k < NIVOI.length; k++) {
      for (r = 0; r < br; r++) {
        i = 0;
        while (i < m) {
          kk = nivo(A[r][i], vrh);
          j = i + 1;
          while (j < m && nivo(A[r][j], vrh) === kk) j++;
          if (kk === k) {
            x0 = 20 + i * sir;
            y0 = 20 + r * vis;
            w = (j - i) * sir;
            delovi.push('<rect x="' + z(x0) + '" y="' + z(y0) + '" width="' + z(w) + '" height="' + z(vis + 0.4) + '" fill="' + NIVOI[k] + '"/>');
          }
          i = j;
        }
      }
    }
    delovi.push('<rect x="20" y="20" width="560" height="560" stroke="' + BOJE.mastilo + '" stroke-width="1.5"/>');
  }

  function krivaSlika(u, delovi) {
    var par = fiksno(u), n = 240, i, q, v, tacke = [], naj = -Infinity, qnaj = 0, vmin = 0, vmax = 0;
    for (i = 0; i <= n; i++) {
      q = 3 * i / n;
      v = rast(q, par);
      if (!isFinite(v)) v = 0;
      tacke.push([q, v]);
      if (v > naj) { naj = v; qnaj = q; }
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
    }
    var raspon = (vmax - vmin) || 1, dno = vmin - 0.14 * raspon, vrh = vmax + 0.14 * raspon;
    var X0 = 40, X1 = 560, Y0 = 40, Y1 = 560, cq, tq, tek, runs = [], iz, j, s;
    function x(qq) { return X0 + (X1 - X0) * qq / 3; }
    function y(vv) { return Y1 - (Y1 - Y0) * (vv - dno) / (vrh - dno); }
    tek = { iznad: null, t: [] };
    for (i = 0; i < tacke.length; i++) {
      q = tacke[i][0];
      v = tacke[i][1];
      iz = v > 0;
      if (tek.iznad === null) { tek.iznad = iz; tek.t.push([x(q), y(v)]); continue; }
      if (iz === tek.iznad) { tek.t.push([x(q), y(v)]); continue; }
      tq = tacke[i - 1][1];
      cq = tacke[i - 1][0] + (q - tacke[i - 1][0]) * tq / (tq - v);
      tek.t.push([x(cq), y(0)]);
      runs.push(tek);
      tek = { iznad: iz, t: [[x(cq), y(0)], [x(q), y(v)]] };
    }
    if (tek.t.length > 1) runs.push(tek);
    delovi.push('<title>Kriva rasta rast(q) za Dh = ' + t(u.Dh, 1) + ': najveći rast ' + t(naj, 4) + ' pri q = ' + t(qnaj, 2) + '</title>');
    delovi.push('<rect x="40" y="40" width="520" height="520" stroke="' + BOJE.pepeo + '" stroke-width="1"/>');
    delovi.push('<line x1="40" y1="' + z(y(0)) + '" x2="560" y2="' + z(y(0)) + '" stroke="' + BOJE.pepeo + '" stroke-width="1"/>');
    for (i = 0; i < runs.length; i++) {
      s = [];
      for (j = 0; j < runs[i].t.length; j++) s.push(z(runs[i].t[j][0]) + ',' + z(runs[i].t[j][1]));
      delovi.push('<polyline points="' + s.join(' ') + '" stroke="' + (runs[i].iznad ? BOJE.mastilo : BOJE.pepeo) + '" stroke-width="' + (runs[i].iznad ? '4' : '2') + '"/>');
    }
    delovi.push('<line x1="' + z(x(qnaj)) + '" y1="' + z(y(0)) + '" x2="' + z(x(qnaj)) + '" y2="' + z(y(naj)) + '" stroke="' + BOJE.rdja + '" stroke-width="1.5"/>');
    delovi.push('<circle cx="' + z(x(qnaj)) + '" cy="' + z(y(naj)) + '" r="7" fill="' + BOJE.rdja + '" stroke="' + BOJE.papir + '" stroke-width="2"/>');
  }

  /* Slika: zapis rasta (red je rub u jednom trenutku, vreme teče nadole) ili kriva rasta. */
  function svg(p) {
    var u = uredi(p), delovi = [];
    delovi.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" fill="none" role="img">');
    if (u.prikaz === 'kriva') krivaSlika(u, delovi);
    else zapisSlika(u, delovi);
    delovi.push('</svg>');
    return delovi.join('');
  }

  /* Najveći rast na 0 ≤ q ≤ 3 i talasni broj u kome se javlja. */
  function vrhRasta(par) {
    var n = 600, i, q, v, naj = -Infinity, qnaj = 0;
    for (i = 0; i <= n; i++) {
      q = 3 * i / n;
      v = rast(q, par);
      if (v > naj) { naj = v; qnaj = q; }
    }
    return { q: qnaj, v: naj };
  }

  /* Do šest brojeva ispod slike; oba polja su tekst, decimalni zarez. */
  function ocitaj(p) {
    var u = uredi(p), par = fiksno(u), os = ravnoteza(par), vr = vrhRasta(par);
    var tjuring = rast(0, par) < 0 && vr.v > 0;
    return [
      { naziv: 'Ravnoteža a*', vrednost: t(os.a, 3) },
      { naziv: 'Ravnoteža h*', vrednost: t(os.h, 3) },
      { naziv: 'Tjuringova nestabilnost', vrednost: tjuring ? 'da' : 'ne' },
      { naziv: 'Najveći rast pri q', vrednost: t(vr.q, 3) },
      { naziv: 'Talasna dužina 2π/q', vrednost: vr.q > 1e-6 ? t(2 * Math.PI / vr.q, 2) : '—' },
      { naziv: 'Najveći rast', vrednost: t(vr.v, 4) }
    ];
  }

  return {
    meta: meta, svg: svg, ocitaj: ocitaj,
    ravnoteza: ravnoteza, jakobijan: jakobijan, rast: rast, korak: korak, zapis: zapis
  };
});
