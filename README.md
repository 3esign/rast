# Rast · atlas živih oblika

Rast je atlas od 23 izdanja. Svako izdanje je jedan matematički model biološkog oblika ili rasta: slika koju pomeraš, objašnjenje odakle model potiče, šta je na njemu provereno i gde mu je granica. Modeli su hipoteze, ne organizmi.

*Rast is an atlas of 23 mathematical models of biological form and growth. Each edition has an image you can move, the sources of the model, the claims a machine check verifies, and the limits of the model. Models are hypotheses, not organisms. Live: <https://3esign.github.io/rast/> (Serbian); machine translations: [English](https://3esign.github.io/rast/en/), [Deutsch](https://3esign.github.io/rast/de/), [Français](https://3esign.github.io/rast/fr/), [Español](https://3esign.github.io/rast/es/), [Русский](https://3esign.github.io/rast/ru/).*

## Kako se otvara

Bez instalacije i bez mreže.

- **Sa diska:** otvori `index.html` u pregledaču. Sve putanje su relativne, pa atlas radi iz foldera u kome se nalazi.
- **Preko GitHub Pages:** <https://3esign.github.io/rast/>. Isti fajlovi, ista slika.

Za tastaturu: na ulazu strelice pomeraju klizač kada je u fokusu, a na stranama izdanja strelice levo i desno vode na prethodno i sledeće izdanje.

## Šta je u folderima

| Putanja | Sadržaj |
|---|---|
| `index.html` | ulazna strana: živa scena preko celog ekrana, šest soba, 23 kartice |
| `nastanak.html` | strana „Kako je nastalo“ |
| `t.js` | rečnik tekstova (`RAST_T`): sav vidljiv tekst sajta, ključevi `data-t` |
| `sajt/sajt.css` | izgled ulaza, soba, trake puta i izbora jezika |
| `sajt/sajt.js` | ponašanje: žive scene, klizač, kartice, traka puta, izbor jezika, tastatura |
| `sajt/scene/` | žive scene (`<ime>.js`) i njihov spisak (`spisak.js`) |
| `jezici.js` | spisak jezika (`RAST_JEZICI`) |
| `izdanja/<broj>-<ime>/` | jedno izdanje: `index.html` (tekst) i `model.js` (jezgro modela) |
| `izdanja/spisak.js` | spisak izdanja i grana, iz koga se prave kartice i traka puta |
| `zajednicko/` | zajednički izgled (`stil.css`) i okvir izdanja (`okvir.js`) |
| `.nojekyll` | oznaka da se sajt objavljuje bez obrade |

## Izdanja po granama

**Biljke**

1. Filotaksija: glavica suncokreta
2. L-sistemi: biljka kao prepisivanje
19. Nervatura lista: žile koje traže hormon
20. Krošnja kolonizacijom prostora: grane koje traže mesto

**Šare**

7. Tjuringove šare: reakcija i difuzija
11. Grej–Skotov model: pege koje se dele
12. Šare na školjkama: zapis rasta u vremenu

**Oblici**

4. Marijev zakon: kako se grana krvni sud
8. Spirala školjke: rast bez promene oblika
13. Voronojeve ćelije: prostor podeljen po blizini
14. Saće: najkraći zid za istu površinu
21. Preobražaji oblika: kad se krivi mreža, krivi se i oblik

**Rast i populacije**

3. Lovac i plen: jednačine Lotke i Volterre
5. Logistički rast: populacija pred granicom
6. Epidemija: model SIR Kermaka i Makendrika
22. Veličina tela i metabolizam: potrošnja raste sporije od mase

**Kolektivi**

15. Jato: red bez vođe
16. Rast ograničen difuzijom: grane iz slučaja
23. Mreža sluzave plesni: cevi debljaju gde teče više

**Kod života**

9. Hardi–Vajnbergova ravnoteža: geni koji se ne gube
10. Genetski drift: slučaj u maloj populaciji
17. Genetski kod: tri slova za jednu aminokiselinu
18. Poravnanje nizova: koliko su dva zapisa slična

## Izvori i provera

Svaka tvrdnja na stranama izdanja vezana je za izvor ili za mašinsku proveru. Ispod objašnjenja svakog izdanja stoje tri odeljka:

- **Izvori:** radovi na koje se model poziva, sa DOI vezom.
- **Šta je provereno:** tvrdnje koje računar proverava nad jezgrom modela pri svakoj izmeni atlasa.
- **Granice modela:** šta model ne objašnjava i gde se razilazi sa podacima.

Jezgro modela (`model.js`) ne koristi mrežu, sat ni slučajne brojeve: ista vrednost parametara uvek daje istu sliku.

## Jezici

Izvor je srpski. Engleski (`en/`), nemački (`de/`), francuski (`fr/`), španski (`es/`) i ruski (`ru/`) su mašinski prevodi: sloj sajta, naslovi i sažeci izdanja pročitani su prema izvoru, a tekst strana izdanja nije pregledao čovek, i to piše na svakoj strani prevoda. Greške u prevodu prijavi kao issue.

## Kako je nastalo

Atlas je sagradila petlja AI modela: izdanje 01 je uzorak, ostala 22 izdanja, ljusku sajta i žive scene pisao je MiniMax-M4 prema unapred napisanom nalogu i mašinskoj proveri koju model ne može da menja. Više na strani `nastanak.html`.

## Licenca

- Kod (`*.js`, `*.css`, `*.html` kao program): MIT, vidi `LICENSE`.
- Tekstovi i slike atlasa: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), uz navođenje „Rast · atlas živih oblika“.
- Radovi u odeljcima „Izvori“ pripadaju svojim autorima; ovde su samo navedeni.
