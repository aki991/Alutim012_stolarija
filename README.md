# ALU TIM 012 · Terenski rad

Postojeća React/TypeScript aplikacija je preuređena za brz rad na tabletu. Početna strana i brending su zadržani. Sve glavne rute sada koriste trajni AppShell. Novi glavni tok je **naziv posla → vrsta stolarije → merenje → dodavanje → pregled cene i dva PDF-a**.

## Pokretanje

Potrebni su Node.js 22.12+ i npm; projekat je proveren na Node.js 24.

```powershell
npm install
npm run dev
```

Otvorite **http://127.0.0.1:5187/** ili pokrenite `Pokreni aplikaciju.cmd`. Port 5187 je zaseban od drugog projekta na portu 5173. Vite prikazuje LAN adresu za tablet na istoj mreži.

Produkcioni pregled:

```powershell
npm run build
npm run preview
```

Adresa je **http://127.0.0.1:4187/**. Za postavljanje poslužite `dist/`, sa SPA fallback pravilom na `index.html`.

## Scenario prezentacije

1. Na početnoj kliknite **Novi posao**.
2. Unesite **Petrović** u jedino polje i kliknite **Započni merenje**.
3. Izaberite **Prozor**. Odmah se otvara dvokrilni prozor 1600 × 1400 mm.
4. Unesite širinu i visinu; crtež, kote i cena se menjaju odmah. Brojevi su 24–30 px. `−` i `+` menjaju mere za 10 mm.
5. Velikim dugmadima izaberite jedno, dva ili tri krila i način otvaranja. Dodir na krilo u crtežu omogućava podešavanje samo tog krila; **Sva krila** vraća zajedničko podešavanje.
6. Izaberite ALU/PVC i dodatnu opremu (roletnu, komarnik i klupicu) na glavnom ekranu. Profil, boju, staklo, okov, količinu, radove, napomene i fotografije otvorite kroz **Dodatne opcije**.
7. Kliknite **Dodaj u posao**. Otvara se jednostavna lista elemenata.
8. Izaberite **Dodaj sledeći element**, dodajte drugi prozor i balkonska vrata (početna mera 900 × 2200 mm).
9. Kliknite **Pogledaj cenu**, pa **Ponuda za kupca** i **Specifikacija za kancelariju**.

Telefon, email, adresa, objekat i majstor nisu uslov za početak. Naknadno su dostupni kroz **Podaci o poslu**. Datum se automatski beleži; ako se opciono polje datuma isprazni, zadržava se prethodni datum. Novi poslovi dobijaju ID i ISO vreme kreiranja.

## Ekrani i raspored

- **Izbor vrste:** osam velikih kartica — Prozor, Vrata, Balkonska vrata, Klizni sistem, Fiksni element, Roletna, Komarnik i Ostalo. Ne prolazi se kroz izbor 15 sličnih modela.
- **Merenje na horizontalnom tabletu:** približno 60% prostora za proporcionalan SVG i 40% za osnovne kontrole. Trajni sidebar je u merenju inicijalno skupljen na ikone i može se proširiti.
- **Telefon i uspravni tablet:** crtež je iznad kontrola. Radna površina se skroluje unutar ekrana, dok je veliko dugme za dodavanje ispod nje, bez prekrivanja kontrola. Dostupan je prošireni crtež.
- **Posao:** mala skica, naziv, dimenzije, broj krila, količina i cena. Olovka otvara izmenu; meni sa tri tačke sadrži dupliranje, pomeranje i brisanje.
- **Cena:** čitljiv spisak i izdvojeni zbir sa PDV-om. Popust, ručne cene, paketi i uslovi su u opcionoj sekciji **Korekcija cene i uslovi**.
- **Katalog:** osnovni izbor i pretraživ katalog sa 2.578 konfiguracija prozora i vrata u devet grupa. Iz posla je dostupan preko **Dodaj element → Pretraži sve modele**. Na karticama su skice i početne mere. Pretraga radi i bez srpskih dijakritika. Izbor otvara konfigurator u aktivnom poslu, a bez aktivnog posla traži naziv kupca.

Prozori i vrata imaju opcije **Levo + kip** i **Desno + kip**, kao i obično zaokretanje, samo kip i fiksno polje. U brzom izboru prozora i vrata glavno krilo počinje sa opcijom **Levo + kip**. U katalogu model počinje sa otvaranjem iz izabranog šablona. Menjanje broja i otvaranja krila čuva ukupne mere.

U kataloškim rasporedima mogu se podesiti ukupne mere, visine redova, širine, otvaranje i ispuna pojedinačnih polja. Opcija **Nacrtaj** pokriva dodatne oblike, a opcija **Kombinacija** ima odvojene mere za prozor i balkonska vrata. Vrh isprekidanih linija označava stranu ručke kod bočno otvarajućeg krila, u izabranom pogledu na crtež. Podrazumevan je pogled spolja. Izbor pogleda **Iznutra** okreće crtež u ogledalu: krila, polja, bočna fiksna polja, strana prozora u kombinaciji, glavno krilo i nacrtani oblici zamene levu i desnu stranu. Strana kanapa, trake i motora roletne uvek se navodi gledano iznutra i ne menja se. Ugaoni sistemi imaju razvijeni prikaz sa označenim spojem i dužinama oba kraka u specifikaciji.

Katalog sadrži terenske šablone i varijante rasporeda izvedene iz proizvođačkih tipologija. Svaku konkretnu meru, profil, okov i izvodljivost potvrđuje kancelarija. Elipsasti obris je na skici aproksimiran kružnim lukovima. Kataloške kartice prikazuju okvirnu cenu za početne mere, a konfigurator je ažurira pri izmeni.

### Tehnički izvori za katalog

- Otvaranje krila, obrtna i pivot vrata, fasadna izbačajna polja i posebna namena vrata. [Jansen](https://www.jansen.com/en/building-systems-profile-systems-steel/topics/design/opening-variants.html), [Schüco AWS 114](https://www.schueco.com/en-sg/architects/products/facades/insert-element/aws-114), [Schüco FireStop](https://www.schueco.com/de-en/architects/products/doors/aluminium/firestop-ads-90-fr30), [Breezway](https://www.breezway.com/downloads/australia/0456p_BREEZWAY_louvre_windows_Apr25.pdf), [Simpson Door](https://www.simpsondoor.com/door-series/dutch/Default.aspx)
- Paralelno, otklopno, podizno i odmično klizanje, zidni džepovi, uglovi i vertikalna giljotina. [Roto](https://ftt.roto-frank.com/int-en/products/products-for-windows/sliding-systems/), [ALUMIL S700](https://www.alumil.com/georgia/en/aluminium-systems/all-architectural-aluminium-systems/lift-slide-insulated-system-supreme-s700), [Vitrocsa](https://vitrocsa.com/systems/guillotine/), [Andersen](https://www.prod.xmc.andersenwindows.com/for-professionals/architect/architectural-tools)
- Sklopivi sistemi i rasporedi slaganja krila. [Loewen](https://technical.loewen.com/bifold-doors/), [ALUMIL M19800](https://www.alumil.com/egypt/aluminium-systems/all-architectural-aluminium-systems/smartia-m19800-insulated-folding-doors), [IDSystems / SUNFLEX](https://idsystems.co.uk/downloads/)
- Nepravilni oblici, lučna nadsvetla i krovni prozori. [Pella](https://www.pella.com/ideas/windows/custom/special-shape/), [VEKA](https://www.veka.in/specialities/arched/), [VELUX](https://afd-marketing.velux.com/-/media/marketing/uk/architects%20sheets/v22%20architects%20sheets/velux%20ggl-gpl%20conservation%20roof%285%29.pdf)
- Automatska i garažna vrata. [dormakaba](https://www.dormakaba.com/us-en/offering/products/entrance-systems), [Hörmann](https://www.hormann.co.uk/home-owners-and-renovators/garage-doors/)

## Čuvanje i migracija

Za prijavu zaposlenih, zajedničke poslove, dodelu merenja i obaveštenja pogledajte [uključivanje zajedničkog rada](supabase/TEAM_WORKSPACE.md).

- Postojeći ključ **`alu-tim-teren-v1`** je zadržan. Nema resetovanja ili zamene postojećih poslova demo podacima pri redovnom učitavanju.
- Migracija dodaje podrazumevani profil kada ga stara pozicija nema (`PVC 70 mm` ili `ALU termo profil`). ID-jevi, mere, količine, ručne cene, paketi, popusti, radovi i fotografije ostaju sačuvani.
- Novo vreme kreiranja se beleži tačno. Za stare poslove koji ga ranije nisu imali koristi se postojeće vreme izmene, ili datum posla kao rezervna vrednost.
- **Lokalni poslovi** se upisuju u `localStorage` pri svakoj potvrđenoj izmeni. Izmene podešavanja upisuju se posle 350 ms ili pri napuštanju stranice. Aplikacija prikazuje grešku ako upis ne uspe.
- **Nacrti elemenata** u režimu **Radi bez interneta** čuvaju se u `localStorage`. Ostali nacrti se čuvaju u `sessionStorage`. **Sačuvaj izmene** i **Dodaj u posao** upisuju element u posao i uklanjaju nacrt.
- JSON rezervna kopija iz Podešavanja sadrži poslove, fotografije, korpu i podešavanja. Nepotvrđeni nacrti čuvaju se odvojeno. Uvoz proverava podatke, traži potvrdu zamene i prijavljuje uspeh nakon upisa cele kopije.
- Ako je lokalni zapis oštećen, aplikacija učitava ispravne poslove. Pre sledećeg uspešnog upisa original se čuva u skladištu pregledača pod ključem `alu-tim-teren-v1:recovery:<broj>`, radi oporavka.
- Skladišta su odvojena po browseru, adresi i portu. `127.0.0.1`, `localhost`, LAN IP i produkcioni port nemaju iste podatke.

Fotografije: do četiri po elementu, JPG/PNG/WebP do 10 MB pre optimizacije. Slike se smanjuju na najviše 1000 px, JPEG kvalitet 0,65 i ograničenje približno 475 KB posle optimizacije. Ako kvota nije dovoljna, izvezite kopiju i uklonite veće slike.

## Automatski obračun

Početne stope su demonstracione i izražene u EUR. Menjaju se u **Podešavanja → Cenovnik**.

Cena po komadu sabira profil po površini elementa, staklo, panel i lamele po pripadajućoj površini, prečke po metru, okov po pokretnom krilu, dodatne mehanizme po sistemu i odabrane radove. Montaža i demontaža koriste obim elementa. Količina množi jediničnu cenu. Zbir posla uključuje transport, popuste, uvećanja i PDV prema podešavanjima. Proizvođačke kalkulacije razlikuju se po dobavljaču, profilu, okovu i obradi. [ALUMIL](https://www.alumil.com/india/support/services-tools/alumilcal/benefits), [Orgadata](https://help.orgadata.com/Download/Datenbankentwicklung%20-%20EN%20-%20Infoblatt.pdf)

Za nacrtani polukrug širine 1.000 mm i visine 500 mm površina konture je približno 0,393 m², dužina luka 1,571 m, a ukupan obim 2,571 m. Aplikacija koristi punu preciznost crteža. Savijanje se računa po metru luka, a obrada nestandardne ispune po komadu. Površina je terenska mera i koristi se bez odbitaka za proizvodni kroj. [Aliplast](https://www.aliplastpoland.com/about-us/tech-and-technologies/profiles-bending)

- **Standard:** faktor profila 1; **Optimal:** 1,12; **Premium:** 1,28. Odabrano staklo i okov ostaju prema elementu.
- Cenovnik ima stope za PVC 70, 76 i 82 mm, ALU termo i hladni profil, kao i procentualnu doplatu za boju profila. Za ostale profile koristi se osnovna stopa materijala.
- Ručna cena menja jedinični iznos cele pozicije, sa njenim dodacima i radovima. Prazno polje vraća automatski obračun; nula je dozvoljena. Ručna cena ostaje ista pri promeni paketa.
- Popust važi za elemente, transport i zajedničke radove pre poreza.
- PDV: neto cene dodaju porez; bruto cene izdvajaju već uključeni porez; režim bez PDV-a ne dodaje porez. Nema dvostrukog obračuna.
- Promena cenovnika i dalje ažurira postojeće okvirne obračune; nema zaključanih istorijskih verzija cena.
- Roletnu/komarnik nemojte istovremeno dodavati kao samostalni element i dodatak istoj poziciji ako želite samo jedan obračun.

## Dokumenti i deljenje

Oba postojeća generatora koriste jsPDF i lokalne Arial fontove sa srpskim slovima. Tehničke ilustracije koriste isti SVG kao aplikacija.

- **Ponuda za kupca:** kupac, elementi, dimenzije, količine, karakteristike i profil, jedinične/ukupne cene, PDV i uslovi. Ne sadrži interne nabavne cene ili marže.
- **Specifikacija za kancelariju:** svi podaci o poslu i pozicijama, širine i otvaranja krila, profili, staklo, okovi, radovi, napomene, fotografije i detaljan okvirni obračun.

Dva glavna dugmeta direktno preuzimaju odgovarajuće dokumente. **Podeli** koristi podržano sistemsko deljenje fajlova, uz preuzimanje kao rezervu. Otkazivanje nije označeno kao slanje. Email dugme priprema poruku; PDF se dodaje ručno.

Posle testova primeri su u `output/pdf/AT-2026-012-ponuda.pdf` i `output/pdf/AT-2026-012-specifikacija.pdf`.

## Offline

Na ekranu za prijavu ili pri pokretanju aplikacije bez veze izaberite **Radi bez interneta**. Novi posao počinje sa statusom **Merenje** i čuva se na uređaju. Kada se vratite u aplikaciju uz internet, sačuvana sesija otvara **Poslove**. Ako sesije nema ili se ne može obnoviti, otvara se prijava.

Posle prijave, u **Poslovima** su vidljiva i neposlata merenja sa uređaja, označena sa **Na telefonu**. Dugme **Dodaj u bazu** prenosi mere i fotografije u tim sa statusom **Poslati ponudu**. Lokalna kopija ostaje na uređaju i nudi dugme **Otvori u timu**.

Posle prvog uspešnog otvaranja produkcione verzije service worker kešira aplikaciju, fontove, slike i PDF module. Provereno je ponovno otvaranje i PDF izvoz bez interneta. Za Android tablet preko LAN adrese potrebna je HTTPS verzija za service worker i Web Share; na localhost/127.0.0.1 radi i HTTP. Razvojni Vite server nema offline keš.

## Provere

```powershell
npm test
npm run test:e2e
```

E2E skripta pravi produkcionu verziju i koristi instalirani Microsoft Edge. Sama pokreće potrebne servere ako već ne rade. Izveštaj: `playwright-report/index.html`. Snimci svih radnih ekrana na 1366×900, 1024×768, 768×1024 i 390×844 su u `test-results/field-*.png`; odabrani konačni snimci su u `output/design/`.

Testovi pokrivaju jedno obavezno polje, osam izbora, više elemenata, mere/SVG, broj i otvaranje krila, dodatke i profile, nacrte, ponovnu izmenu, fotografije, nedozvoljene mere, stari format podataka, kopije, PDV i popuste, oba dokumenta, orijentacije ekrana i offline izvoz.

## Organizacija koda

- `src/models.ts`, `src/catalog.ts`, `src/field-types.ts` — sačuvani modeli, sporedni katalog i osam brzih izbora.
- `src/store.ts` povezuje stanje ekrana sa lokalnim i timskim podacima. `src/services/local-workspace.ts` upravlja lokalnim upisom, a `src/services/storage.ts` čita rezervne kopije i starije zapise.
- `src/pages-editor.tsx` — izbor tipa, centralno merenje i lista elemenata posla.
- `src/pages-quote.tsx` — pregled cene, opcione korekcije i dokumenti.
- `src/components/NewJobDialog.tsx`, `FieldHeader.tsx`, `ElementGlyph.tsx`, `PositionOptions.tsx` — delovi novog toka.
- `src/components/Drawing.tsx` — proporcionalni SVG bez dekorativnih profila i kvaka.
- `src/services/calculation.ts` — zadržan kalkulacioni servis.
- `src/services/documents.tsx` — oba PDF dokumenta.
- `src/field.css` — tablet i mobilni radni ekrani, bez promene početne kompozicije.

Backend je potreban za korisnike i stvarne uloge, centralni verifikovani cenovnik, sinhronizaciju između uređaja, serverske fotografije i kopije, istorijske ponude i potvrđeno slanje priloga. Ništa od toga nije simulirano kao izvršeno.

## Trajna navigacija i ostali moduli

- `src/components/AppShell.tsx` objedinjuje bočnu i donju navigaciju; `src/navigation.ts` pamti otvoreni posao, poslednju radnu putanju i izbor širine sidebara u `sessionStorage` ključu `alu-navigation-v1`.
- Na telefonu je donja traka **Početna / Poslovi / Katalog / Više**, sa safe-area prostorom. Više otvara Ponude, Cenovnik i Podešavanja. Dostupna je i dok je otvoren dijalog dodatnih opcija. Ostaje dostupna i u proširenom 2D prikazu; crtež zauzima prostor iznad nje.
- Na tabletu i desktopu sidebar ostaje prisutan u poslu, katalogu, konfiguratoru, pregledu cene i svim podešavanjima. Dugme iznad stavki menja proširen i kompaktan prikaz. Na radnim ekranima početno je kompaktan radi većeg crteža.
- Izvan posla, traka **Nastavi merenje** vraća na zapamćeni ekran. Kada postoji nacrt, prikazuje se i **Pregled posla**. Prelazak na drugu stranicu sinhrono čuva dimenzije i konfiguraciju nacrta; dovršena obrada fotografije se takođe upisuje u nacrt. Time se ne dodaje završena pozicija.
- Sadržaj, radni footer i globalna navigacija imaju odvojene zone. Safe-area i visina mobilne navigacije ulaze u račun dostupne visine; dugmad za dodavanje i dokumente ostaju iznad donje trake.
- Svi poslovi i Ponude koriste kompaktne horizontalne kartice: naziv, broj pozicija/elemenata, status, postojeći okvirni iznos, datum i mala skica. Pretraga i statusni filteri su sačuvani. Dupliranje i potvrđeno brisanje su u meniju sa tri tačke.

Podešavanja su hub sa pet podstranica:

| Celina | Ruta | Sadržaj |
| --- | --- | --- |
| Profili i materijali | `/podesavanja/profili` | Podrazumevani materijal, profil, boja, staklo i okov za nove elemente |
| Cenovnik | `/cenovnik` ili `/podesavanja/cenovnik` | Svi prethodni parametri, grupisani na profile, staklo, okove, dodatke i usluge |
| PDV i obračun | `/podesavanja/pdv` | Postojeći način unosa cena i stopa PDV-a |
| Dokumenti | `/podesavanja/dokumenti` | Važenje, isporuka i plaćanje za nove poslove |
| Podaci i rezervne kopije | `/podesavanja/podaci` | Majstor, izvoz i uvoz sa upozorenjem pre zamene |

Nove opcije `settings.elementDefaults` i `settings.documentDefaults` su opcione i proveravaju se pri uvozu. Nisu potrebne u starim kopijama. Njihova izmena ne prepisuje stare poslove, postojeće pozicije ili uslove ranijih ponuda. `calculation.ts` i PDF servis su zadržani.

Preuređeni moduli su u `src/pages-lists.tsx` i `src/pages-settings.tsx`, zaglavlje u `src/components/ModuleHeader.tsx`, a zajednički raspored u `src/shell.css`. Playwright scenariji u `tests/navigation.spec.ts` pokrivaju duboku navigaciju i nacrte, izbor kataloga sa i bez otvorenog posla, cene/podešavanja, fullscreen, sidebar i širine 390, 768, 1024 i 1280 px. Njihovi snimci su `test-results/navigation-*.png`.

## Pojednostavljene mobilne opcije

`src/refinements.css` uređuje panel Dodatne opcije i meni Više kao mobilne panele koji se otvaraju odozdo. Naziv i količina su u istom redu; Bela, Antracit i Orah su dugmad. Ranije sačuvana druga boja ostaje dostupan izbor. Profil, staklo i okov ostaju obična polja. Dodatna oprema je dostupna direktno na glavnom ekranu, ispod materijala; podešavanja roletne prikazuju se kada je uključena. Montaža, Napomena i Fotografije otvaraju se po potrebi, a Raspored krila čuva pristup pojedinačnim širinama. Gotovo i zatvaranje panela čuvaju postojeći način rada sa nacrtom. Na tabletu i desktopu panel je centriran, a bočna navigacija ostaje dostupna.

Gornji hamburger je uklonjen. Osnovni crtež ima reset i proširenje; kontrole uvećanja su u proširenom prikazu. Obračun, skladištenje i PDF servis nisu menjani.

## Nacrtaj po meri

Nova opcija **Nacrtaj** dostupna je u katalogu i izboru novog elementa. Modul je deo postojećeg posla, sa istim lokalnim skladištem, dupliranjem i brisanjem. Geometrija se čuva u opcionom `Position.customGeometry` modelu, verzija 1; stare pozicije i kopije ostaju kompatibilne.

- Linija: povući od početka do kraja. Sledeći potez nastavlja poslednji čvor; bliski krajevi se spajaju. Stvarne koordinate zadržavaju preciznost; sve prikazane mere i polja za dimenzije koriste cele milimetre bez decimalnih i hiljadarskih separatora.
- Luk: povući između krajeva, pa dodirnuti ili povući treću, kontrolnu tačku. Žuti čvor uređuje zakrivljenost. Centar, radijus i dužina se računaju analitički.
- Izaberi / Pomeri: dodir linije otvara meru; čvor ili izabrana stranica mogu da se povuku. Pri izmeni dužine bira se fiksni kraj, a drugi kraj i vezani segmenti se ažuriraju. Nevalidna promena se odbija uz poruku.
- Početni oblici: trougao, trapez, polukružni prozor, krug i petougao. Širina i visina se primenjuju na izabrani početni oblik; za krug se koristi prečnik, a pravi polukružni vrh ima R = širina / 2. Posle slobodne izmene oblik prelazi u slobodnu konturu.
- Završi oblik spaja poslednji i prvi čvor, uz proveru samopresecanja, preklapanja i validnosti lukova. Otvoren ili nevalidan oblik ne može da se doda u posao.
- Dodaj prečku povezuje dve tačke na konturi ili postojećim prečkama. Podržane su prave unutrašnje prečke. Ako izmena konture odvoji prečku, promena se odbija; prečku prvo ukloniti.
- Undo / Redo pokrivaju izmene; zoom, pan i dva prsta menjaju samo pogled. Na telefonu postoji poseban fullscreen režim. U običnom režimu ostaje globalna navigacija.
- Fiksno zastakljenje je jedina podržana izvedba nepravilnog elementa u ovom modulu. Prečke su terenska skica, bez pretpostavke o proizvodnom rešenju ili standardnom okovu.

Nepravilni elementi dobijaju okvirnu cenu čim je zatvorena kontura ispravna. Cena se menja pri promeni oblika, ispune, prečki i otvaranja. Ručna cena važi po komadu, a prazno polje vraća automatski iznos. Kancelarijska specifikacija sadrži geometriju, otvaranja i stavke obračuna.

Izvori: `src/custom/geometry.ts`, `CustomDrawing.tsx`, `CustomEditor.tsx`, `custom.css`. Testovi: `src/custom/geometry.test.ts` i `tests/custom.spec.ts`. Uzorci dokumenata: `output/pdf/custom-ponuda.pdf` i `output/pdf/custom-specifikacija.pdf`.

### Dorada alata i zaključavanje mera

Svih osam osnovnih alata prikazano je u dva reda, bez horizontalnog skrolovanja. Oznaka dimenzije i linija otvaraju isti editor; ukupna širina i visina su u posebnoj info zoni ispod platna. Oznake izbegavaju jedna drugu i dodirne čvorove, uz tanke pomoćne linije kada je potrebno.

U editoru mere dugme Zaključaj meru čuva tačnu dužinu, a za luk i radijus. Zaključane linije imaju katanac i plavu isprekidanu oznaku. Izmena susednih stranica i čvorova rešava povezane dužine uz izabrani fiksni kraj; kada ograničenja ne mogu da se ispune, izmena se odbija bez promene nacrta. Lock stanje se čuva uz geometriju i učestvuje u Undo/Redo. Zaključanu liniju treba otključati pre direktne izmene ili brisanja; promena početnog oblika traži otključavanje. Obriši sve namerno započinje novu konturu.

Žuta kontrola je u sredini luka. Pomeranjem ka tetivi ili od nje menja zakrivljenost, uz živi prikaz radijusa. Tangencijalno klizanje duž postojećeg luka ne pomera kontrolu. Kada je luk zaključan, kontrola je skrivena.

## Instalacija kao PWA

Aplikacija koristi React/Vite i `vite-plugin-pwa`. `public/manifest.json` je povezan u HTML zaglavlju: naziv ALU TIM 012, `id`, početna putanja i scope `/`, standalone režim, boje i PNG ikone sa logotipom firme u veličinama 192×192 i 512×512. Zasebna maskable ikona ima neprovidnu pozadinu i logo u bezbednoj zoni. Apple ikona 180×180 koristi isti logo.

Za kompletnu proveru instalacije i offline rada:

1. Pokrenuti `npm install`, `npm run build -- --mode test`, zatim `npm run preview` za lokalnu proveru rada bez naloga.
2. U običnom Chrome prozoru otvoriti `http://localhost:4187/` ili `http://127.0.0.1:4187/`, sačekati učitavanje i izabrati instalaciju aplikacije.
3. Za telefon ili javni server koristiti HTTPS. Obična HTTP adresa računara u lokalnoj mreži nije bezbedan origin za Service Worker. Incognito režim ne podržava instalaciju aplikacije.
4. Server mora da posluži aplikaciju iz korena domena, sa SPA fallback-om na `index.html` za rute `/posao/...`. Manifest, ikone, `sw.js` i `workbox-*.js` moraju biti javno dostupni. Za `sw.js` i HTML preporučeno je `Cache-Control: no-cache`; za hashirane `assets/` datoteke može dugotrajni immutable cache.

Produkcioni build generiše `dist/sw.js` i Workbox runtime. Precache uključuje aplikaciju, PDF module, fontove, ikone i manifest. Otvaranje stranice prvo traži aktuelni HTML od servera, a bez veze koristi sačuvanu kopiju. Kada je nova verzija spremna u otvorenom tabu, dugme **Ažuriraj** aktivira je i osvežava taj tab. Registracija i provera ažuriranja su u `src/offline.ts`. Vite razvojni server ne kešira razvojne module. Za testiranje rada bez interneta koristiti produkcioni preview.

`tests/pwa.spec.ts` proverava manifest, dimenzije ikona, offline ponovno otvaranje i PDF, kao i Chrome-ovu proveru instalabilnosti u odvojenom običnom profilu.

### Namena i ram nepravilnog elementa

Nacrtana kontura označava spoljašnju ivicu rama. U konfiguraciji je izbor Prozor / Vrata / Drugi element i širina rama 20–150 mm. Ram se prikazuje ka unutrašnjosti konture, prati prave stranice i kružne lukove i koristi izabranu boju. U alatu **Označi otvaranje** može se izabrati i zaokretno-otklopni okov po polju. Proizvodnu izvodljivost potvrđuje kancelarija. [Roto NX](https://ftt.roto-frank.com/int-en/products/details/roto-nx/)

Namena (`customKind`) i širina rama (`customFrameMm`) su opcioni podaci pozicije, uključeni u čuvanje, ponovno uređivanje, kopiranje i PDF specifikaciju. Stari nacrti bez ovih polja prikazuju se kao prozor sa ramom 70 mm.

Logo bez kružnog okvira je `public/assets/brand-emblem-no-ring.png`, izdvojen built-in imagegen alatom iz izvornog znaka. Prompt: ukloniti zlatni kružni prsten, disk i tamnu pozadinu; sačuvati crveni znak vrata/prozora i natpise ALU & PVC PROFILI / ALU TIM 012 na transparentnoj pozadini.

Ispuna nepravilnog elementa može biti staklo ili puni panel (`customInfill`), uz isti spoljašnji ram i mere. Vrata podrazumevano biraju puni panel, a namena i ispuna ostaju posebno podesivi.

U editoru prave linije su Poravnaj vodoravno / Poravnaj uspravno. Izabrani fiksni kraj i stvarna dužina ostaju sačuvani, a oba kraja dobijaju potpuno istu Y odnosno X koordinatu. Povezane zaključane mere se rešavaju uz nepomične krajeve poravnate linije; ako to nije moguće ili bi se kontura presekla, izmena se odbija. Undo/Redo i čuvanje nacrta rade kao za ostale geometrijske izmene.

Prethodni obrađeni kružni logo je `public/assets/brand-round-transparent.png`. Obrađen je ugrađenim imagegen alatom prema promptu: ukloniti samo spoljnu belu pozadinu, sačuvati ceo kružni amblem, boje, bele detalje i natpise; izlaz PNG sa alpha transparentnošću.

Aktuelni logo je `public/assets/logo.png`, prekopiran bez izmene iz korisnikovog fajla `Ograde/src/assets/logo.png`. Koristi se u bočnoj navigaciji i mobilnom zaglavlju.

## Supabase konfiguracija

Instaliran je `@supabase/supabase-js`. Fajl `.env.local` u korenu projekta već sadrži adresu projekta. Dopuniti drugi red javnim anon ključem (ili publishable ključem):

```dotenv
VITE_SUPABASE_URL=https://guqxveicqhmhasgdlxpw.supabase.co
VITE_SUPABASE_ANON_KEY=
```

Posle izmene ponovo pokrenuti razvojni server (`npm run dev`). `.env.local` je ignorisan u Gitu; `.env.example` je šablon za druge računare. Ne unositi ključ u izvorni kod.

Na Vercelu otvoriti projekat → Settings → Environment Variables i dodati obe promenljive pod identičnim imenima, sa odgovarajućim vrednostima. Izabrati Production i, ako se koriste, Preview/Development okruženja. Zatim pokrenuti novi deployment (Redeploy), jer Vite ugrađuje ove vrednosti pri build-u. Lokalni `.env.local` se ne šalje na Vercel preko Gita. [Vercel uputstvo](https://vercel.com/docs/environment-variables/managing-environment-variables).

`VITE_` promenljive dostupne su u browseru: koristiti isključivo javni anon/publishable ključ, nikada `service_role` ili secret ključ. Pristup tabelama se uređuje Supabase RLS pravilima i autentifikacijom. [Supabase API ključevi](https://supabase.com/docs/guides/getting-started/api-keys).

Zajednički klijent je u `src/services/supabase.ts`:

```ts
import { getSupabase, isSupabaseConfigured } from './services/supabase';

// U budućem servisu za podatke, tek kada je konfiguracija uneta:
if (isSupabaseConfigured) {
  const supabase = getSupabase();
  // Upite dodati prema stvarnoj šemi tabela i RLS pravilima.
}
```

Klijent se kreira tek pri pozivu `getSupabase()`. Bez ključa postojeća aplikacija nastavlja lokalni rad; eksplicitni poziv klijenta daje jasnu poruku o nedostajućoj konfiguraciji. Ova priprema ne kreira tabele, prijavu niti automatsku sinhronizaciju: poslovi, podešavanja i fotografije i dalje se čuvaju lokalno kao ranije. Za povezivanje čitanja i upisa potrebni su šema tabela i pravila pristupa.


## Brzi status, kupac i korekcija cene

Status se menja istom komponentom `JobStatus` uz naziv kupca na poslu, u listi poslova i u obrascu kupca. Brzi izbori su U izradi, Ponuda, Prihvaćeno, Odbijeno i Završeno. Stari status Čeka proveru ostaje čitljiv i sačuvan u postojećim poslovima i kopijama. Status na poslu i listi odmah se čuva lokalno; obrazac kupca primenjuje promene dugmetom Sačuvaj podatke. Promene cena i preuzimanje/slanje PDF-a ne menjaju status. Odbijeni i završeni poslovi ostaju u listi i kopijama, ali nisu među aktivnim poslovima na početnoj.

Obrazac kupca ima naziv, telefon, email i adresu; samo naziv je obavezan. Pozovi i Pošalji email koriste unete kontakt podatke. Datum merenja (uključujući prazan datum), majstor i tip objekta su u zatvorenoj sekciji Dodatni podaci; napomene su odvojene.

Na poslu su stalno dostupni Dodaj element, Korekcija cene i veliko dugme Pogledaj cenu i podeli dokument. Oba preuzimanja PDF-a i deljenje nalaze se na sledećem ekranu Cena i ponuda. `/posao/:id/korekcija` je ekran za ručne jedinične cene, popust i uvećanje. Ukupna cena i Sačuvaj cenu ostaju u donjoj traci. Izmene na ovom ekranu primenjuju se tek čuvanjem; pregled i PDF koriste poslednje sačuvane cene. Napredne opcije čuvaju pakete, transport, dodatne radove, detaljan obračun, PDV i uslove ponude.

Nova polja su opciona: `discountMode` i `surchargeMode` (percent/amount), `surcharge`, `manualTotal`, `vat` i `vatMode`. Stari popust i dalje je procenat; stari poslovi bez novih polja zadržavaju isti obračun. Popust se primenjuje na elemente + radove + transport, ograničen tim zbirom. Uvećanje ide na zbir posle popusta, zatim se primenjuje postojeći poreski režim. Ručna ukupna cena je konačan iznos za plaćanje: popust i uvećanje se tada ne primenjuju, a PDV se izdvaja iz tog iznosa (ili je nula u režimu bez PDV-a). Isključivanje ručnog režima vraća sačuvane korekcije. Poreske izmene na korekciji važe samo za taj posao; demonstracioni cenovnik nije izmenjen.

Provere: `src/services/corrections.test.ts` i `tests/workflow.spec.ts`, uključujući čuvanje, stari format kopije, statuse, kupca, pojedinačne cene, oba tipa korekcija, poreske režime, PDF i širine 320/390/620/768/1024/1440 px. Screenshotovi su u `output/design/workflow`, a primeri PDF-a u `output/pdf/workflow-*.pdf`.


## Pogon i kutija roletne

U podešavanjima roletne biraju se **Materijal kutije: PVC / ALU** i **Pogon roletne: Bez motora (kanap) / Sa motorom**. Za kanap se bira leva ili desna strana, gledano iznutra. Za motor se bira sa daljinskim ili bez daljinskog upravljača. Isključivanje motora uklanja prethodni izbor daljinskog. Promena tipa roletne zadržava izabranu opremu, a prilagođava tip, položaj i mere kutije kao ranije.

Polja se čuvaju u `shutterConfig` uz postojeći element, rade za samostalne roletne, dodatke prozorima, kombinacije i nacrtane elemente, i prikazuju se u ponudi i kancelarijskoj specifikaciji. Ranije sačuvane roletne ostaju čitljive; neuneseni podaci prikazuju se kao **Nije navedeno**. Za ova polja nije potrebna nova migracija baze. Ove opcije ne uvode dodatne tarifne stavke u obračun.


Rok završetka unosi se u statusu **Ponuda**. Bez izabranog važećeg datuma nije moguće promeniti taj status. Za završetak merenja i prenos lokalnog posla u tim rok nije potreban. Pri ažuriranju baze primenite `supabase/migrations/202611250002_offer_deadline.sql` posle migracije evidencije posla.


Kod roletne se bira **Vodilica sa dodatkom** ili **Ravna vodilica**. Umesto opšteg izbora Poluobla nude se **Poluobla rondo** i **Poluobla eko**. Ranije sačuvana Poluobla ostaje čitljiva bez pretpostavljanja varijante. Vodilica i oblik ulaze u PDF. Samostalna roletna u ponudi i specifikaciji prikazuje svoje podatke, bez stakla, prozorskog okova i profila prozora. Nova verzija arhive dokumenata omogućava generisanje ispravljenog PDF-a i za postojeći posao.


## Prikaz cena majstorima i pogon trakom

Šef u **Podešavanja → Prikaži cene majstorima** određuje da li se cene prikazuju majstorima u timu. Podešavanje se čuva u zajedničkoj bazi i ne menja šefov lični prikaz cena. Ako šef isključi cene, majstor ih ne može uključiti svojim podešavanjem; skrivaju se cene, cenovnik i arhivirani dokumenti sa cenama. Otvoren pregled dokumenta sa cenama se zatvara kada se podešavanje osveži. Pravo izmene cena ostaje kod šefa.

Za ovo podešavanje primenite `supabase/migrations/202611250003_worker_price_visibility.sql`. Postojeći prikaz majstorima je početno dozvoljen. Izmena je dostupna samo šefu i koristi proveru verzije, kao zajednički cenovnik.

Kod roletne bez motora pogon može biti **kanap** ili **traka**, sa levom ili desnom stranom gledano iznutra. Pogon sa motorom i izbor daljinskog ostaju dostupni. Traka se čuva uz roletnu, zadržava pri promeni tipa i prikazuje u dokumentima. Ranije roletne bez motora ostaju sa kanapom.


## Okapnica i mere dodataka

U Dodatnoj opremi su Roletna, Komarnik, Klupica i Okapnica. Uključivanje komarnika otvara širinu i visinu: automatski se koristi širina elementa − 50 mm i visina rama − 10 mm. Automatske mere prate promenu elementa; svaka ručno uneta mera ostaje fiksna dok se ne izabere **Vrati automatske mere**. Klupica i okapnica imaju zasebnu dužinu, početno jednaku širini elementa, i opcionu dubinu. Izbori i mere se čuvaju uz poziciju i ulaze u ponudu i specifikaciju.

Obračun komarnika koristi njegovu površinu, a klupice i okapnice njihovu dužinu. Komarnik ima tip **Rolo**, **Plise**, **Fiksni** ili **Američki**; postojeći komarnici bez tipa su rolo. Rolo koristi stopu **Komarnik rolo** (ranije **Komarnik**), plise počinje sa 30 €/m², fiksni sa 17,5 €/m², a američki nema početnu cenu i prikazuje cenu po upitu dok se stopa ne unese. Rolo, plise i fiksni komarnik i roletna obračunavaju se najmanje kao 1 m² po komadu; američki po stvarnoj kvadraturi. Šef unosi **Okapnica (€/m)** u Cenovniku; bez unete stope ili ručne cene pozicija prikazuje **Cena okapnice po upitu**. Nova proizvoljna cena se ne podrazumeva. Dubina se evidentira za izradu. Za ove podatke dodataka nije potrebna migracija baze.


## Pretraga cenovnika i više statusa

Cenovnik ima polje **Pretraži cenovnik**. Pretraga obuhvata nazive stavki, grupe, tipove roletni i serije Porta Royal, bez razlike između velikih i malih slova i dijakritike. Izmena jedne pronađene cene ne uklanja ostale cene; šef i dalje potvrđuje ceo nacrt cenovnika. Dodata je posebna stavka **Motor za komarnik (€/kom.)**. Bira se kroz Motor za komarnik kod uključenog dodatka ili samostalnog komarnika. Cena se dodaje jednom po komadu; prazna stopa ostaje po upitu.

Kod motorne roletne bira se **Strana motora: Leva / Desna**, gledano iznutra. Izbor se čuva i ulazi u dokumente, nezavisno od prethodne strane kanapa ili trake.

Na stranici Poslovi dugmad statusa dozvoljavaju više izbora. **U izradi + Ponuda** prikazuje poslove u bilo kom od ta dva statusa. Ponovni klik uklanja pojedinačni status, a **Svi** poništava izbor. Više `status` parametara u adresi čuva izbor pri osvežavanju; raniji link sa jednim statusom ostaje podržan.
