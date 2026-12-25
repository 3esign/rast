/* zajednicko/okvir.js — ZAKLJUČAN zajednički okvir atlasa Rast.
 * RastOkvir.pokreni(model): iz model.meta.parametri pravi kontrole, crta model.svg(p)
 *   u #prikaz, ispisuje model.ocitaj(p) i nudi preuzimanje SVG-a.
 * RastOkvir.atlas(podaci): naslovna strana iz izdanja/spisak.js.
 * Jezik: ako strana učita RAST_T (tekst okvira, _decimala) i RAST_PREVOD (nazivi i obrasci teksta jezgra),
 *   okvir ih koristi; bez njih je sve kao u izvoru (srpski).
 * Bez zavisnosti i bez mreže; radi i kad se strana otvori sa diska. */
(function (koren) {
  'use strict';
  var d = koren.document;
  var T = koren.RAST_T || {}, PV = koren.RAST_PREVOD || null;
  var DEC = typeof T._decimala === 'string' && T._decimala ? T._decimala : ',';
  var BROJ = /\d+(?:[.,]\d+)?/g; /* isti izraz stoji u alat/jezik.mjs */

  function t(k, podr) { return typeof T[k] === 'string' ? T[k] : podr; }
  function iz(grupa, k, podr) { return PV && PV[grupa] && typeof PV[grupa][k] === 'string' ? PV[grupa][k] : podr; }
  /* Tekst iz jezgra: brojevi se izdvoje, obrazac se prevede, brojevi se vrate na svoja mesta sa decimalom jezika. */
  function prevedi(s) {
    if (!PV && DEC === ',') return s;
    var brojevi = [], obrazac = String(s).replace(BROJ, function (b) { brojevi.push(b); return '{' + brojevi.length + '}'; });
    var cilj = PV && PV.tekst && typeof PV.tekst[obrazac] === 'string' ? PV.tekst[obrazac] : obrazac;
    return cilj.replace(/\{(\d+)\}/g, function (sve, i) { var b = brojevi[i - 1]; return b === undefined ? sve : (DEC === ',' ? b : b.replace(',', DEC)); });
  }

  function el(tag, atr, deca) {
    var e = d.createElement(tag), k;
    for (k in (atr || {})) {
      if (k === 'tekst') e.textContent = atr[k];
      else if (atr[k] !== null && atr[k] !== undefined) e.setAttribute(k, atr[k]);
    }
    (deca || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function decimala(korak) {
    var s = String(korak), i = s.indexOf('.');
    return i < 0 ? 0 : s.length - i - 1;
  }
  function broj(v, q) {
    var dec = Math.min(6, decimala(q.korak)), naMrezi = Math.abs(v - Number(Number(v).toFixed(dec))) < 1e-9;
    return Number(v).toFixed(naMrezi ? dec : dec + 2).replace('.', DEC);
  }

  function izAdrese(par) {
    var p = {}, h = koren.location.hash.replace(/^#/, '');
    if (!h) return p;
    h.split('&').forEach(function (deo) {
      var i = deo.indexOf('='), k = decodeURIComponent(deo.slice(0, i)), v = decodeURIComponent(deo.slice(i + 1));
      par.forEach(function (q) {
        if (q.id !== k) return;
        if (q.vrsta === 'broj') { var n = Number(v); if (isFinite(n)) p[k] = Math.min(q.max, Math.max(q.min, n)); }
        else if (q.opcije.some(function (o) { return o.vrednost === v; })) p[k] = v;
      });
    });
    return p;
  }
  function uAdresu(par, p) {
    var delovi = par.filter(function (q) { return p[q.id] !== q.podrazumevano; })
      .map(function (q) { return encodeURIComponent(q.id) + '=' + encodeURIComponent(p[q.id]); });
    try { koren.history.replaceState(null, '', delovi.length ? '#' + delovi.join('&') : koren.location.pathname + koren.location.search); } catch (e) { /* sa diska nije obavezno */ }
  }

  function pokreni(model) {
    var prikaz = d.getElementById('prikaz'), kontrole = d.getElementById('kontrole');
    if (!model || !prikaz || !kontrole) return;
    var par = model.meta.parametri, p = {}, ulazi = {}, zakazano = false, poslednji = '';
    par.forEach(function (q) { p[q.id] = q.podrazumevano; });
    var izHasha = izAdrese(par), k;
    for (k in izHasha) p[k] = izHasha[k];

    var slika = el('div', { 'class': 'slika' });
    var citanja = el('dl', { 'class': 'ocitavanja', 'aria-live': 'polite' });
    prikaz.appendChild(el('figure', { 'class': 'list' }, [slika, citanja]));

    function crtaj() {
      zakazano = false;
      try {
        poslednji = model.svg(p);
        if (PV || DEC !== ',') poslednji = poslednji.replace(/<title>([\s\S]*?)<\/title>/, function (sve, x) { return '<title>' + prevedi(x) + '</title>'; });
        slika.innerHTML = poslednji;
        citanja.textContent = '';
        (typeof model.ocitaj === 'function' ? model.ocitaj(p) : []).forEach(function (o) {
          citanja.appendChild(el('div', null, [el('dt', { tekst: prevedi(o.naziv) }), el('dd', { tekst: prevedi(o.vrednost) })]));
        });
      } catch (e) {
        slika.textContent = t('okvir.greska', 'Model nije mogao da se nacrta: ') + e.message;
      }
      uAdresu(par, p);
    }
    function zakazi() {
      if (zakazano) return;
      zakazano = true;
      (koren.requestAnimationFrame || function (f) { return koren.setTimeout(f, 16); })(crtaj);
    }
    function osvezi() {
      par.forEach(function (q) {
        var u = ulazi[q.id];
        if (q.vrsta === 'broj') { u.klizac.value = p[q.id]; u.ispis.value = broj(p[q.id], q); }
        else u.izbor.value = p[q.id];
      });
    }

    par.forEach(function (q) {
      var id = 'par-' + q.id, red;
      if (q.vrsta === 'broj') {
        var klizac = el('input', { type: 'range', id: id, min: q.min, max: q.max, step: q.korak, value: p[q.id] });
        var ispis = el('output', { 'for': id, tekst: broj(p[q.id], q) });
        klizac.addEventListener('input', function () { p[q.id] = Number(klizac.value); ispis.value = broj(p[q.id], q); zakazi(); });
        ulazi[q.id] = { klizac: klizac, ispis: ispis };
        red = el('div', { 'class': 'kontrola' }, [el('label', { 'for': id, tekst: iz('par', q.id, q.naziv) }), ispis, q.jedinica ? el('span', { 'class': 'jedinica', tekst: iz('jed', q.id, q.jedinica) }) : null, klizac]);
      } else {
        var izbor = el('select', { id: id }, q.opcije.map(function (o) { return el('option', { value: o.vrednost, tekst: PV && PV.opc && PV.opc[q.id] && typeof PV.opc[q.id][o.vrednost] === 'string' ? PV.opc[q.id][o.vrednost] : o.naziv }); }));
        izbor.value = p[q.id];
        izbor.addEventListener('change', function () { p[q.id] = izbor.value; zakazi(); });
        ulazi[q.id] = { izbor: izbor };
        red = el('div', { 'class': 'kontrola izborna' }, [el('label', { 'for': id, tekst: iz('par', q.id, q.naziv) }), izbor]);
      }
      kontrole.appendChild(red);
    });

    var dugmad = el('div', { 'class': 'dugmad' });
    (model.meta.precice || []).forEach(function (pr, i) {
      var b = el('button', { type: 'button', 'class': 'precica', tekst: PV && PV.pre && typeof PV.pre[i] === 'string' ? PV.pre[i] : prevedi(pr.naziv) });
      b.addEventListener('click', function () { for (var kk in pr.vrednosti) p[kk] = pr.vrednosti[kk]; osvezi(); zakazi(); });
      dugmad.appendChild(b);
    });
    var vrati = el('button', { type: 'button', tekst: t('okvir.vrati', 'Vrati početno') });
    vrati.addEventListener('click', function () { par.forEach(function (q) { p[q.id] = q.podrazumevano; }); osvezi(); zakazi(); });
    var preuzmi = el('button', { type: 'button', 'class': 'glavno', tekst: t('okvir.preuzmi', 'Preuzmi SVG') });
    preuzmi.addEventListener('click', function () {
      var blob = new Blob(['<?xml version="1.0" encoding="UTF-8"?>\n' + poslednji], { type: 'image/svg+xml' });
      var a = el('a', { href: URL.createObjectURL(blob), download: 'rast-' + model.meta.slug + '.svg' });
      d.body.appendChild(a); a.click(); a.remove();
      koren.setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
    dugmad.appendChild(vrati);
    dugmad.appendChild(preuzmi);
    kontrole.appendChild(dugmad);
    crtaj();
  }

  function atlas(podaci) {
    var mesto = d.getElementById('atlas');
    if (!mesto || !podaci) return;
    var brojac = d.getElementById('brojac');
    if (brojac) brojac.textContent = podaci.gotova.length + ' od ' + (podaci.gotova.length + podaci.uPripremi.length) + ' izdanja';
    Object.keys(podaci.grane).forEach(function (g) {
      var gotova = podaci.gotova.filter(function (x) { return x.grana === g; });
      var ceka = podaci.uPripremi.filter(function (x) { return x.grana === g; });
      if (!gotova.length && !ceka.length) return;
      var lista = el('ul', { 'class': 'kartice' });
      gotova.forEach(function (x) {
        lista.appendChild(el('li', null, [el('a', { 'class': 'kartica', href: x.putanja }, [
          el('span', { 'class': 'rb', tekst: String(x.rb).padStart(2, '0') }),
          el('strong', { tekst: x.naslov }),
          el('span', { 'class': 'sazetak', tekst: x.sazetak })
        ])]));
      });
      ceka.forEach(function (x) {
        lista.appendChild(el('li', null, [el('span', { 'class': 'kartica ceka' }, [
          el('span', { 'class': 'rb', tekst: x.rb ? String(x.rb).padStart(2, '0') : '··' }),
          el('strong', { tekst: x.naslov }),
          el('span', { 'class': 'sazetak', tekst: 'u pripremi' })
        ])]));
      });
      mesto.appendChild(el('section', { 'class': 'grana' }, [el('h2', { tekst: podaci.grane[g] }), lista]));
    });
  }

  koren.RastOkvir = { pokreni: pokreni, atlas: atlas };
})(window);
