# ZST — backend Node.js + Express (bez osobnego REST API)

## Uzgodniona architektura

- Jeden proces Node.js + Express obsługuje stronę publiczną, logowanie, panel i formularze.
- Nie ma osobnego REST API, endpointów JSON do odczytu ani żądań `fetch()` do odczytu danych. Express wstrzykuje dane do renderowanych stron HTML, a zapisy edytorów realizuje przez zwykłe formularze `POST`.
- Dane treści są przechowywane we wspólnych plikach JSON w `data/`.
- Zdjęcia i dokumenty są zapisywane jako osobne pliki w `storage/uploads/`, poza katalogiem publicznym. Strona korzysta z kontrolowanej trasy `/media/:filename`.
- Nginx może później działać jako reverse proxy i obsługiwać przyjazne adresy; nie jest wymagany do uruchomienia Expressa.

## Konta administratorów

- Każdy administrator ma osobne konto.
- Na obecnym etapie wszystkie konta mają tę samą rolę `admin` i te same uprawnienia.
- Nie ma publicznej rejestracji. Pierwsze i kolejne konta tworzy się poleceniem CLI.
- Hasła są zapisywane jako hashe bcrypt, nigdy w postaci jawnej.
- Logowanie korzysta z serwerowych sesji w plikach oraz ciasteczka `HttpOnly`, `SameSite=Lax`.
- Operacje zmieniające stan wymagają tokenu CSRF.

## Dziennik audytowy

- Katalog `logs/` zawiera miesięczne pliki `audit-YYYY-MM.jsonl`.
- Aplikacja dopisuje zdarzenia; panel udostępnia wyłącznie widok odczytu `/admin/history`.
- Rejestrowane są m.in. logowania, nieudane logowania, wylogowania, tworzenie kont, zmiany kontaktu, zgłoszenia, zmiany stopki, zapis treści i przesyłanie plików oraz błędy żądań.
- Nie zapisujemy haseł, tokenów sesji ani zawartości poufnych formularzy.
- „Tylko do odczytu” dotyczy interfejsu aplikacji. Osoba z dostępem administracyjnym do systemu operacyjnego nadal może zmieniać pliki, dlatego logi trzeba chronić uprawnieniami systemowymi i kopiami zapasowymi.

## Dane w plikach JSON

Pliki powstają przy pierwszym zapisie danego modułu:

| Moduł | Plik |
|---|---|
| Aktualności | `data/news.json` |
| Kadra | `data/staff.json` |
| Strefa ucznia / samorząd | `data/student-hub.json` |
| Kierunki kształcenia | `data/directions.json` |
| Projekty | `data/projects.json` |
| Partnerzy | `data/partners.json` |
| Dokumenty | `data/documents.json` |
| Biblioteka | `data/library.json` |
| Karuzela strony głównej | `data/homepage.json` |
| Kontakt | `data/contact.json` |
| Zgłoszenia z formularza | `data/contact-submissions.json` |
| Media społecznościowe w stopce | `data/footer.json` |
| Konta administratorów | `data/users.json` |

`server/services/jsonStore.js` odpowiada za odczyt i atomowy zapis plików JSON. Zapisy jednego pliku są kolejkowane w ramach procesu Node.js.

## Obsługiwane edytory — alpha 3

Z magazynu serwerowego korzystają wszystkie główne edytory:

- Kontakt: edycja podstrony i skrzynka zgłoszeń w przełączanych zakładkach.
- Stopka: profile społecznościowe i ikony SVG.
- Aktualności: szkice, publikacja, zdjęcie główne, galeria i załączniki.
- Kadra: profile pracowników i zdjęcia.
- Strefa ucznia: samorząd uczniowski, osoby kontaktowe i pozostałe treści modułu.
- Kierunki kształcenia: opisy, dane rekrutacyjne i zdjęcia.
- Projekty i partnerzy: treść, logotypy, galerie, załączniki i powiązania.
- Dokumenty: pliki i linki zewnętrzne.
- Biblioteka: informacje, godziny otwarcia i zasoby.
- Strona główna: ustawienia i zdjęcia karuzeli.

Zwykły zapis treści nie wysyła żądań `fetch()`: przeglądarka tworzy formularz `POST` do trasy Express, a serwer po walidacji zapisuje dane i przekierowuje z powrotem do edytora. Zdjęcia i dokumenty osadzane są w danych formularza jako Data URL, następnie serwer waliduje typ i sygnaturę pliku oraz zapisuje go w `storage/uploads/` pod losową nazwą UUID. W JSON pozostaje odnośnik `/media/...`.

## Ważne ograniczenia

- W danej chwili zapisy jednego pliku JSON są wykonywane po kolei, ale edycja tego samego modułu przez dwóch administratorów jednocześnie może zakończyć się zasadą „ostatni zapis wygrywa”. Warto unikać równoczesnej edycji tej samej listy.
- Załączniki mają limit 25 MB na plik i 28 MB łącznej zawartości plików w jednym zapisie. Interfejs niektórych modułów ma niższe limity.
- Usuwanie rekordu nie usuwa automatycznie jego plików z `storage/uploads/`. To celowe zabezpieczenie przed usunięciem pliku nadal używanego przez inny rekord; czyszczenie osieroconych plików będzie osobnym zadaniem.
- Dane zapisane wcześniej w `localStorage` i `IndexedDB` poprzedniego prototypu nie są automatycznie kopiowane do serwera. Przed aktualizacją zachowaj starą kopię i wyeksportuj potrzebne lokalne treści lub pliki.
- Automatyczne kopie zapasowe katalogów `data/`, `logs/` i `storage/` nie są jeszcze wdrożone. Przed użyciem produkcyjnym trzeba skonfigurować kopie i przetestować odtwarzanie.

## Uruchomienie lokalne

1. Zainstaluj Node.js 22.11 lub nowszy.
2. W katalogu projektu wykonaj `npm install`.
3. Skopiuj `.env.example` do `.env` i wpisz losowy `SESSION_SECRET` o długości co najmniej 32 znaków.
4. Utwórz pierwsze konto: `npm run admin:create -- admin`.
5. Uruchom kontrolę składni: `npm run check`.
6. Uruchom: `npm start`.
7. Otwórz `http://localhost:3000` albo `http://localhost:3000/admin/login`.

Do testów lokalnych pozostaw `NODE_ENV=development` i `SESSION_COOKIE_SECURE=false`. Przy wdrożeniu HTTPS ustaw `NODE_ENV=production`, `SESSION_COOKIE_SECURE=true` oraz — gdy Express działa za Nginx — `TRUST_PROXY=true`.
