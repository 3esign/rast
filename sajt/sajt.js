/* Rast · site layer: languages, path bar, living scenes, rooms and cards. No network, no libraries. */
(function () {
  'use strict';

  var T = window.RAST_T || {};
  function t(k) { return T[k] || k; }

  var KOREN = document.documentElement.getAttribute('data-koren') || '';
  var STRANA = document.documentElement.getAttribute('data-strana') || '';

  var podaci = window.RAST_IZDANJA;
  var gotova = ((podaci && podaci.gotova) || []).slice().sort(function (a, b) { return a.rb - b.rb; });

  var brojIzdanja = document.querySelector('[data-broj-izdanja]');
  if (brojIzdanja && podaci) brojIzdanja.textContent = String(gotova.length);

  var poznati = {};
  gotova.forEach(function (iz) {
    String(iz.putanja).split('/').forEach(function (deo) {
      if (deo && deo !== 'izdanja' && deo !== 'index.html') poznati[deo] = true;
    });
  });

  function el(ime, osobine, tekst) {
    var c = document.createElement(ime);
    for (var k in osobine) {
      if (Object.prototype.hasOwnProperty.call(osobine, k)) c.setAttribute(k, osobine[k]);
    }
    if (tekst != null) c.textContent = tekst;
    return c;
  }

  function dveCifre(n) { return (n < 10 ? '0' : '') + n; }

  function folder(putanja) {
    var delovi = String(putanja).split('/');
    for (var i = 0; i < delovi.length; i++) if (poznati[delovi[i]]) return delovi[i];
    return '';
  }

  /* An issue not yet translated (sr: true in this language's list) opens on the Serbian page, from the site root. */
  function adresa(iz, odJezika) { return (iz.sr ? KOREN : odJezika) + iz.putanja; }
  function imeIzvora() {
    var s = window.RAST_JEZICI || [];
    for (var i = 0; i < s.length; i++) if (s[i].kod === 'sr') return s[i];
    return { kod: 'sr', lang: 'sr-Latn', ime: 'sr' };
  }

  function uKontroli(cvor) {
    if (!cvor || cvor.nodeType !== 1) return false;
    return !!(cvor.closest('input, select, textarea, button') || cvor.isContentEditable);
  }

  /* ---------- languages ---------- */

  function jezici() {
    var spisak = window.RAST_JEZICI;
    if (!spisak || spisak.length < 2 || !document.body) return;
    var sadasnji = document.documentElement.lang;
    var nav = el('nav', { id: 'jezici', 'aria-label': t('jezici.aria') });
    var ovaj = null;
    var ovoIzdanje = folder(STRANA);
    spisak.forEach(function (j) {
      if (ovoIzdanje && j.nema && j.nema.indexOf(ovoIzdanje) >= 0) {
        nav.appendChild(el('span', { 'data-jezik-nema': j.kod, lang: j.lang, 'aria-disabled': 'true' }, j.ime));
        return;
      }
      var a = el('a', {
        'data-jezik': j.kod,
        hreflang: j.lang,
        href: KOREN + (j.kod === 'sr' ? '' : j.kod + '/') + STRANA
      }, j.ime);
      if (j.lang === sadasnji) { a.setAttribute('aria-current', 'true'); ovaj = j; }
      nav.appendChild(a);
    });
    if (ovaj && ovaj.masinski) nav.appendChild(el('span', { 'data-masinski': '' }, t('jezici.masinski')));
    document.body.appendChild(nav);
  }

  /* ---------- issue pages: path bar and arrows ---------- */

  function strelice(prethodno, sledece) {
    window.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var levo = e.key === 'ArrowLeft' || e.key === 'Left' || e.keyCode === 37;
      var desno = e.key === 'ArrowRight' || e.key === 'Right' || e.keyCode === 39;
      var odrediste = levo ? prethodno : desno ? sledece : null;
      if (!odrediste) return;
      if (uKontroli(e.target) || uKontroli(document.activeElement)) return;
      e.preventDefault();
      window.location.assign(adresa(odrediste, '../../'));
    }, true);
  }

  function trakaPuta() {
    var glavni = document.querySelector('main.izdanje');
    if (!glavni || !glavni.parentNode) return;
    var ovde = folder(window.location.pathname);
    var i = -1;
    for (var k = 0; k < gotova.length; k++) {
      if (folder(gotova[k].putanja) === ovde) i = k;
    }
    if (i < 0) return;

    var svoje = gotova[i];
    var prethodno = i > 0 ? gotova[i - 1] : null;
    var sledece = i < gotova.length - 1 ? gotova[i + 1] : null;
    var nav = el('nav', { id: 'put', 'aria-label': t('put.aria') });

    if (prethodno) {
      nav.appendChild(el('a', {
        rel: 'prev', href: adresa(prethodno, '../../'), title: prethodno.naslov,
        'aria-label': t('put.prethodno.izdanje') + ': ' + prethodno.naslov
      }, t('put.prethodno')));
    }
    nav.appendChild(el('span', { 'data-mesto': '' }, dveCifre(svoje.rb) + ' / ' + dveCifre(gotova.length)));
    nav.appendChild(el('a', { 'data-atlas': '', href: '../../index.html#grana-' + svoje.grana }, t('put.atlas')));
    if (sledece) {
      nav.appendChild(el('a', {
        rel: 'next', href: adresa(sledece, '../../'), title: sledece.naslov,
        'aria-label': t('put.sledece.izdanje') + ': ' + sledece.naslov
      }, t('put.sledece')));
    }

    glavni.parentNode.insertBefore(nav, glavni);
    strelice(prethodno, sledece);
  }

  jezici();
  trakaPuta();

  /* ---------- living scenes ---------- */

  var BOJE = {
    mastilo: '#1d2a24', list: '#2f6b4f', mahovina: '#6f9a6a', oker: '#b8862f', rdja: '#a4472d',
    more: '#2c5f7c', slama: '#d9c58a', pepeo: '#8a938c', papir: '#f6f3ec',
    rgb: {
      mastilo: [29, 42, 36], list: [47, 107, 79], mahovina: [111, 154, 106], oker: [184, 134, 47],
      rdja: [164, 71, 45], more: [44, 95, 124], slama: [217, 197, 138], pepeo: [138, 147, 140],
      papir: [246, 243, 236]
    }
  };

  var MIR = 6000;                               /* ms without a touch before the runner moves on its own */
  var upitPokreta = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var smanjeno = !!(upitPokreta && upitPokreta.matches);

  function sada() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  /* Cores all write into the same window.RastModel, so they load strictly one at a time. */
  var redJezgara = [];
  var jezgroRadi = false;

  function ucitajSkriptu(putanja, gotovo) {
    var s = document.createElement('script');
    s.src = putanja;
    s.onload = function () { if (s.parentNode) s.parentNode.removeChild(s); gotovo(true); };
    s.onerror = function () { if (s.parentNode) s.parentNode.removeChild(s); gotovo(false); };
    (document.head || document.documentElement).appendChild(s);
  }

  function sledeceJezgro() {
    if (jezgroRadi) return;
    var posao = redJezgara.shift();
    if (!posao) return;
    jezgroRadi = true;
    ucitajSkriptu(KOREN + 'izdanja/' + posao.izdanje + '/model.js', function (ok) {
      var m = ok ? window.RastModel : null;   /* take it at once: the next core overwrites it */
      jezgroRadi = false;
      try { posao.gotovo(m && typeof m === 'object' ? m : null); }
      finally { sledeceJezgro(); }
    });
  }

  function uzmiJezgro(izdanje, gotovo) {
    redJezgara.push({ izdanje: izdanje, gotovo: gotovo });
    sledeceJezgro();
  }

  var scene = [];
  var nosi = null;   /* the entrance scene lends its scene, core and stillness to the buttons */
  var posmatracEkran = null;
  var posmatracBlizu = null;

  function sakrij(platno) {
    platno.setAttribute('data-radi', '0');
    platno.hidden = true;
    platno.style.display = 'none';
    var soba = platno.closest ? platno.closest('.soba') : null;
    if (soba) soba.classList.add('bez-slike');
  }

  function pokreniScenu(platno) {
    var ime = platno.getAttribute('data-scena');
    var unos = (window.RAST_SCENE || {})[ime];
    if (!unos || !unos.izdanje || !platno.getContext) { sakrij(platno); return; }

    var S = null, M = null, stanje = null, ctx = platno.getContext('2d');
    var w = 1, h = 1, spremna = false, mrtva = false, naEkranu = false, radi = false, petljaAktivna = false;
    var vidljiva = !document.hidden, zadnjeDira = -1e12, t0 = sada();
    var klizac = platno.closest('#zivi') ? document.getElementById('zivi-klizac') : null;
    var drzi = false;                          /* a carried shape holds still until the visitor touches */
    if (klizac) nosi = { scena: function () { return S; }, jezgro: function () { return M; }, drzi: function (v) { drzi = !!v; } };

    function osvezi() {
      var treba = spremna && !mrtva && naEkranu && vidljiva && !smanjeno;
      if (treba !== radi) { radi = treba; platno.setAttribute('data-radi', radi ? '1' : '0'); }
      if (radi) kreni();
    }

    function greska() {
      mrtva = true; radi = false;
      sakrij(platno);
    }

    function velicina() {
      var r = platno.getBoundingClientRect();
      var d = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(1, Math.round(r.width));
      h = Math.max(1, Math.round(r.height));
      var pw = Math.round(w * d), ph = Math.round(h * d);
      if (platno.width !== pw || platno.height !== ph) { platno.width = pw; platno.height = ph; }
      ctx.setTransform(d, 0, 0, d, 0, 0);
    }

    function crtaj() {
      velicina();
      S.crtaj(ctx, stanje, w, h, BOJE);
    }

    function diraj(x, y, vrsta) {
      zadnjeDira = sada();
      drzi = false;
      stanje = S.dodir(M, stanje, x, y, vrsta);
      if (smanjeno) {
        for (var i = 0; i < 4; i++) stanje = S.korak(M, stanje);
        crtaj();
      }
    }

    function petlja() {
      petljaAktivna = false;
      if (mrtva || !radi) return;
      try {
        var t = sada();
        if (!drzi && t - zadnjeDira > MIR) {
          var s = (t - t0) / 1000;
          stanje = S.dodir(M, stanje, 0.5 + 0.3 * Math.sin(s * 0.21), 0.5 + 0.16 * Math.sin(s * 0.13 + 1), 'pomeraj');
        }
        stanje = S.korak(M, stanje);
        S.crtaj(ctx, stanje, w, h, BOJE);
      } catch (greskaScene) { greska(); return; }
      kreni();
    }

    function kreni() {
      if (petljaAktivna || mrtva || !radi || !window.requestAnimationFrame) return;
      petljaAktivna = true;
      window.requestAnimationFrame(petlja);
    }

    function premeri() {
      if (!spremna || mrtva) return;
      try { crtaj(); } catch (greskaScene) { greska(); }
    }

    function pokretPromenjen() { osvezi(); }

    function izPokazivaca(e) {
      if (!spremna || mrtva) return;
      /* A press on a control belongs to the control: the scene keeps its hands off. Movement always passes through. */
      if (e.type === 'pointerdown' && e.target && e.target.closest && e.target.closest('a, button, input, label')) return;
      var r = platno.getBoundingClientRect();
      if (!r.width || !r.height) return;
      var x = e.clientX - r.left, y = e.clientY - r.top;
      try {
        if (e.type === 'pointerdown') diraj(x / w, y / h, 'pritisak');
        else diraj(x / w, y / h, 'pomeraj');
      } catch (greskaScene) { greska(); }
    }

    function izKlizaca() {
      if (!spremna || mrtva || !klizac) return;
      var vrednost = parseFloat(klizac.value);
      if (isNaN(vrednost)) return;
      try { diraj(vrednost, 0.5, 'pomeraj'); } catch (greskaScene) { greska(); }
    }

    function pocni() {
      try {
        stanje = S.pocetak(M, 7);
        var unet = klizac ? oblikIzAdrese() : null;
        if (unet != null) { klizac.value = unet.toFixed(3); drzi = true; }
        if (drzi) stanje = S.dodir(M, stanje, nosiVrednost(), 0.5, 'pomeraj');
        if (smanjeno) { for (var i = 0; i < 240; i++) stanje = S.korak(M, stanje); }
        crtaj();
      } catch (greskaScene) { greska(); return; }
      spremna = true;
      osvezi();
    }

    /* The listeners sit on the canvas parent (section#zivi at the entrance, the room section elsewhere), so a pointer
     * passing over the text panel still reaches the scene; coordinates stay relative to the canvas itself. */
    var roditelj = platno.parentNode || platno;
    roditelj.addEventListener('pointermove', izPokazivaca);
    roditelj.addEventListener('pointerdown', izPokazivaca);
    if (klizac) {
      klizac.addEventListener('input', izKlizaca);
      klizac.addEventListener('change', izKlizaca);
    }
    window.addEventListener('resize', premeri);

    var zapis = {
      ekran: function (v) { naEkranu = !!v; osvezi(); },
      vidljivost: function (v) { vidljiva = !!v; osvezi(); },
      premeri: premeri,
      pokretPromenjen: pokretPromenjen
    };
    scene.push(zapis);
    if (posmatracEkran) { platno.zapisScene = zapis; posmatracEkran.observe(platno); }
    else zapis.ekran(true);

    /* The scene script is fetched only when the canvas comes near the screen; its core follows through the queue. */
    ucitajSkriptu(KOREN + 'sajt/scene/' + ime + '.js', function (ok) {
      S = ok && window.RastScene ? window.RastScene[ime] : null;
      if (!S || typeof S.pocetak !== 'function' || typeof S.korak !== 'function' ||
          typeof S.crtaj !== 'function' || typeof S.dodir !== 'function') { sakrij(platno); return; }
      uzmiJezgro(unos.izdanje, function (model) {
        if (!model) { sakrij(platno); return; }
        M = model;
        pocni();
      });
    });
  }

  if ('IntersectionObserver' in window) {
    posmatracEkran = new IntersectionObserver(function (unosi) {
      for (var i = 0; i < unosi.length; i++) {
        var z = unosi[i].target.zapisScene;
        if (z) z.ekran(unosi[i].isIntersecting);
      }
    });
    posmatracBlizu = new IntersectionObserver(function (unosi) {
      for (var i = 0; i < unosi.length; i++) {
        if (!unosi[i].isIntersecting) continue;
        posmatracBlizu.unobserve(unosi[i].target);
        pokreniScenu(unosi[i].target);
      }
    }, { rootMargin: '200px 0px' });
  }

  function nacrtajPlatna() {
    var platna = document.querySelectorAll('canvas[data-scena]');
    var spisak = window.RAST_SCENE || {};
    for (var i = 0; i < platna.length; i++) {
      var unos = spisak[platna[i].getAttribute('data-scena')];
      platna[i].setAttribute('data-radi', '0');
      if (!unos || !unos.izdanje) { sakrij(platna[i]); continue; }
      if (posmatracBlizu) posmatracBlizu.observe(platna[i]);
      else pokreniScenu(platna[i]);
    }
  }

  document.addEventListener('visibilitychange', function () {
    scene.forEach(function (z) { z.vidljivost(!document.hidden); });
  });

  if (upitPokreta) {
    var promenaPokreta = function (e) {
      smanjeno = !!e.matches;
      scene.forEach(function (z) { z.pokretPromenjen(); });
    };
    if (upitPokreta.addEventListener) upitPokreta.addEventListener('change', promenaPokreta);
    else if (upitPokreta.addListener) upitPokreta.addListener(promenaPokreta);
  }

  nacrtajPlatna();
  /* @deo-b */

  /* ---------- carrying one's own shape: link and poster ---------- */

  function nosiVrednost() {
    var k = document.getElementById ? document.getElementById('zivi-klizac') : null;
    var v = k ? parseFloat(k.value) : NaN;
    if (!isFinite(v)) return 0.5;
    return Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
  }

  function nosiLink() {
    return window.location.origin + window.location.pathname + '?oblik=' + nosiVrednost().toFixed(3);
  }

  function oblikIzAdrese() {
    var m = /[?&]oblik=([^&#]*)/.exec(window.location.search || '');
    var v = m ? parseFloat(m[1]) : NaN;
    if (!isFinite(v)) return null;
    return Math.round(Math.min(1, Math.max(0, v)) * 1000) / 1000;
  }

  function nosiTekst(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function nosiBroj(x) { return String(Math.round(x * 100) / 100); }

  function nosiPoster() {
    var S = nosi ? nosi.scena() : null, M = nosi ? nosi.jezgro() : null;
    if (!S || !M || typeof S.pocetak !== 'function' || typeof S.korak !== 'function' ||
        typeof S.dodir !== 'function' || typeof M.tacke !== 'function') return '';
    var s = S.dodir(M, S.pocetak(M, 7), nosiVrednost(), 0.5, 'pomeraj');
    for (var i = 0; i < 2000; i++) {
      var pre = s.n;
      s = S.korak(M, s);
      if (!(s.n > pre)) break;
    }
    var T = s.j || [], n = T.length;
    var k = 470 / (Math.sqrt(Math.max(n, 12)) + 1), zrno = Math.max(1.2, k * 0.42);
    var h1 = document.getElementById ? document.getElementById('ulaz-naslov') : null;
    var naslov = (h1 && h1.textContent) || document.title || t('ulaz.naslov');
    var delovi = [
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1300">',
      '<rect width="1000" height="1300" fill="' + BOJE.papir + '"/>'
    ];
    for (i = 0; i < n; i++) {
      var q = T[i], mlad = n - i <= 21;
      var r = zrno * (0.55 + 0.45 * Math.sqrt((i + 1) / n));
      delovi.push('<circle cx="' + nosiBroj(500 + q.x * k) + '" cy="' + nosiBroj(560 - q.y * k) + '" r="' + nosiBroj(r) +
        '" fill="' + (mlad ? BOJE.oker : BOJE.list) + '"' +
        (mlad ? '' : ' fill-opacity="' + nosiBroj(0.55 + 0.45 * i / n) + '"') + '/>');
    }
    delovi.push('<text x="500" y="1170" text-anchor="middle" font-family="Georgia, serif" font-size="44" fill="' + BOJE.mastilo + '">' + nosiTekst(naslov) + '</text>');
    delovi.push('<text x="500" y="1230" text-anchor="middle" font-family="Georgia, serif" font-size="26" fill="' + BOJE.more + '">' + nosiTekst(nosiLink()) + '</text>');
    delovi.push('</svg>');
    return delovi.join('');
  }

  function nosiDugmad() {
    var klizac = document.getElementById ? document.getElementById('zivi-klizac') : null;
    if (!klizac) return;                      /* only the entrance carries a shape */
    var dugme = document.getElementById('nosi-link');
    var veza = document.getElementById('nosi-poster');
    var javlja = document.getElementById('nosi-javlja');
    window.RastNosi = { vrednost: nosiVrednost, link: nosiLink, poster: nosiPoster };

    if (dugme) dugme.addEventListener('click', function () {
      var l = nosiLink();
      if (nosi) nosi.drzi(true);
      try { window.history.replaceState(null, '', l); } catch (greskaAdrese) { /* the address bar stays as it was */ }
      var tabla = window.navigator && window.navigator.clipboard;
      if (tabla && tabla.writeText) {
        try { tabla.writeText(l).catch(function () {}); } catch (greskaKopije) { /* the address bar carries it */ }
      }
      if (javlja) javlja.textContent = t('ulaz.link-gotovo');
    });

    if (veza) veza.addEventListener('click', function () {
      var svg = nosiPoster();
      if (svg) veza.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  nosiDugmad();

  /* ---------- rooms and cards ---------- */

  function podrazumevani(model) {
    var p = {};
    var q = (model.meta && model.meta.parametri) || [];
    for (var i = 0; i < q.length; i++) p[q[i].id] = q[i].podrazumevano;
    return p;
  }

  function nacrtajSlikicu(posao) {
    uzmiJezgro(posao.folder, function (model) {
      if (!model || typeof model.svg !== 'function') return;
      try { posao.cvor.innerHTML = model.svg(podrazumevani(model)); }
      catch (greskaSlike) { /* the card stays without a thumbnail */ }
    });
  }

  function kartica(iz) {
    var ime = folder(iz.putanja);
    var a = el('a', { 'class': 'kartica', 'data-izdanje': ime, href: adresa(iz, '') });
    var slikica = el('span', { 'class': 'slikica', 'aria-hidden': 'true' });
    a.appendChild(slikica);
    a.appendChild(el('span', { 'class': 'rb' }, dveCifre(iz.rb)));
    var izv = iz.sr ? imeIzvora() : null;
    if (izv) { a.setAttribute('hreflang', izv.lang); a.setAttribute('data-izvorni', izv.kod); }
    a.appendChild(el('strong', izv ? { lang: izv.lang } : {}, iz.naslov));
    a.appendChild(el('span', izv ? { 'class': 'sazetak', lang: izv.lang } : { 'class': 'sazetak' }, iz.sazetak));
    if (izv) a.appendChild(el('span', { 'class': 'izvorni-jezik', lang: izv.lang }, izv.ime));
    slikica.posao = { folder: ime, cvor: slikica };
    return a;
  }

  /* Thumbnails share the one-at-a-time core queue and are drawn only when the card comes near the screen. */
  var posmatracKartica = ('IntersectionObserver' in window) ? new IntersectionObserver(function (unosi) {
    for (var i = 0; i < unosi.length; i++) {
      if (!unosi[i].isIntersecting) continue;
      posmatracKartica.unobserve(unosi[i].target);
      nacrtajSlikicu(unosi[i].target.posao);
    }
  }, { rootMargin: '100px 0px' }) : null;

  function dodajKartice() {
    var poGrani = {};
    gotova.forEach(function (iz) { (poGrani[iz.grana] = poGrani[iz.grana] || []).push(iz); });
    var odeljci = document.querySelectorAll('section[id^="grana-"]');
    for (var i = 0; i < odeljci.length; i++) {
      var kljuc = odeljci[i].id.slice(6);
      var mesto = odeljci[i].querySelector('[data-kartice]') || odeljci[i];
      (poGrani[kljuc] || []).forEach(function (iz) {
        var a = kartica(iz);
        mesto.appendChild(a);
        var slikica = a.firstChild;
        if (posmatracKartica) posmatracKartica.observe(slikica);
        else nacrtajSlikicu(slikica.posao);
      });
    }
  }

  dodajKartice();
  /* @deo-c */
})();
