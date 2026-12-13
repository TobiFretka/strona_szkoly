# ZST — witryna + serwer Node.js (2.0 alpha 4)

Projekt strony Zespołu Szkół Technicznych w Tarnowie Podgórnym. Pakiet łączy frontend prototypu 1.3 z serwerem Node.js + Express i wspólnym zapisem treści w plikach JSON.

## Architektura

- Jeden proces Node.js + Express obsługuje stronę publiczną, logowanie, panel administracyjny i formularze.
- Nie ma osobnego REST API, odczytów danych przez `fetch()` ani MySQL. Express wstrzykuje dane zapisane w JSON do renderowanych stron HTML, a edytory zapisują je zwykłymi formularzami `POST`.
- Dane strony są przechowywane we wspólnych plikach w `data/`.
- Zdjęcia i dokumenty są przechowywane w `storage/uploads/`, poza katalogiem publicznym. Strona korzysta z kontrolowanej trasy `/media/:filename`.
- Nginx jest opcjonalny. Może później działać jako reverse proxy i obsługiwać przyjazne adresy URL.
- Każdy administrator ma osobne konto. Na tym etapie wszyscy mają takie same uprawnienia.
- Dziennik audytowy jest dopisywany przez serwer i dostępny w panelu wyłącznie do odczytu.

## Co obejmuje alpha 3

Wszystkie główne edytory korzystają już ze wspólnego zapisu serwerowego:

| Panel / moduł | Zapis na serwerze |
|---|---|
| Aktualności | szkice, publikacje, okładki, galerie i załączniki |
| Kadra | profile i zdjęcia |
| Strefa ucznia | samorząd, osoby kontaktowe i pozostałe treści modułu |
| Kierunki kształcenia | opisy, dane rekrutacyjne i zdjęcia |
| Projekty i partnerzy | opisy, logotypy, galerie, materiały i powiązania |
| Dokumenty | metadane, pliki i linki zewnętrzne |
| Biblioteka | informacje, godziny i zasoby |
| Strona główna | ustawienia karuzeli i zdjęcia slajdów |
| Kontakt i zgłoszenia | przełączane zakładki, dane kontaktowe i skrzynka wiadomości |
| Stopka | profile społecznościowe z ikonami SVG |

Dane publicznych podstron są pobierane z tego samego magazynu, z którego korzystają panele. Zmiana zapisana przez jednego administratora jest więc widoczna dla pozostałych po odświeżeniu strony.

## Konta i bezpieczeństwo

- Administratorzy mają indywidualne loginy; nie ma publicznej rejestracji.
- Hasła są hashowane przez `bcryptjs` i nie są zapisywane w postaci jawnej.
- Sesje są przechowywane na serwerze w plikach; ciasteczko sesyjne ma flagi `HttpOnly` i `SameSite=Lax`.
- Operacje zmieniające dane wymagają tokenu CSRF.
- Logowanie jest ograniczone limitem prób.
- Formularz kontaktowy ma limit wysyłania i pole-pułapkę dla prostych botów.
- Pliki są sprawdzane po deklarowanym typie i sygnaturze zawartości. Nazwy plików na serwerze są generowane losowo.
- Dziennika audytowego nie można edytować ani usuwać z poziomu panelu. Osoby z dostępem do systemu operacyjnego nadal mogą modyfikować pliki, dlatego katalog `logs/` wymaga ochrony uprawnieniami systemowymi i kopii zapasowych.

## Dane i pliki

Pliki JSON są tworzone przy pierwszym zapisie danego modułu:

| Moduł | Plik |
|---|---|
| Aktualności | `data/news.json` |
| Kadra | `data/staff.json` |
| Strefa ucznia | `data/student-hub.json` |
| Kierunki | `data/directions.json` |
| Projekty | `data/projects.json` |
| Partnerzy | `data/partners.json` |
| Dokumenty | `data/documents.json` |
| Biblioteka | `data/library.json` |
| Karuzela strony głównej | `data/homepage.json` |
| Kontakt | `data/contact.json` |
| Zgłoszenia z formularza | `data/contact-submissions.json` |
| Media społecznościowe | `data/footer.json` |
| Konta administratorów | `data/users.json` |

Zdjęcia i dokumenty są przechowywane w `storage/uploads/`. Sesje znajdują się w `storage/sessions/`, a katalog `storage/backups/` jest zarezerwowany na przyszły mechanizm kopii zapasowych.

Dzienniki audytowe mają miesięczny format JSONL w `logs/audit-YYYY-MM.jsonl`.

## Wymagania

- Node.js 22.11 lub nowszy.
- npm.

## Pierwsze uruchomienie — Windows PowerShell

W katalogu projektu wykonaj:

```powershell
npm install
Copy-Item .env.example .env
```

Jeżeli `.env` już istnieje, **nie kopiuj go ponownie**. Otwórz `.env` i ustaw `SESSION_SECRET` na losowy ciąg o długości co najmniej 32 znaków. Możesz go wygenerować poleceniem:

```powershell
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(48).toString('hex'))"
```

Wklej wynik jako wartość `SESSION_SECRET`.

Utwórz pierwsze konto administratora:

```powershell
npm run admin:create -- admin
```

Hasło będzie wpisywane bez wyświetlania znaków w terminalu i musi mieć co najmniej 12 znaków. Kolejne konta twórz osobno, np.:

```powershell
npm run admin:create -- imie.nazwisko
```

Sprawdź składnię JavaScript i uruchom serwer:

```powershell
npm run check
npm start
```

Adresy lokalne:

- strona: `http://localhost:3000`
- logowanie: `http://localhost:3000/admin/login`
- historia działań: `http://localhost:3000/admin/history` (po zalogowaniu)
- kontrola serwera: `http://localhost:3000/healthz`

## Aktualizacja z alpha 2 do alpha 3

1. Zatrzymaj serwer (`Ctrl+C`).
2. Zrób kopię `.env`, `data/`, `logs/` i `storage/`.
3. Rozpakuj alpha 3 do tymczasowego katalogu.
4. Skopiuj pliki projektu z rozpakowanej paczki do katalogu obecnego projektu i zezwól na zastąpienie kodu.
5. **Nie usuwaj ani nie zastępuj** swojego `.env`, `data/`, `logs/` i `storage/`. Dzięki temu zachowasz dotychczasowe konta, kontakty, zgłoszenia, stopkę, sesje i dzienniki.
6. W katalogu projektu wykonaj `npm install`, następnie `npm run check`.
7. Uruchom serwer przez `npm start`.

Nie uruchamiaj ponownie `npm run admin:create`, jeśli konto administratora już istnieje.

### Ważne: dane z poprzednich edytorów

W alpha 2 część edytorów zapisywała treści lokalnie w `localStorage` i `IndexedDB` konkretnej przeglądarki. Alpha 3 korzysta z plików JSON na serwerze. Te stare dane **nie są automatycznie importowane**. Przed przejściem na alpha 3 wyeksportuj lub skopiuj potrzebne treści i pliki z poprzedniego panelu. Jeżeli w alpha 2 nie wprowadzałeś jeszcze własnych treści, możesz korzystać z danych początkowych dostarczonych przez projekt.

## Ważne ograniczenia obecnej wersji

- Kontrola `npm run check` sprawdza składnię JavaScript; nie zastępuje testu uruchomieniowego całej aplikacji.
- Równoczesna edycja tego samego modułu przez dwóch administratorów może zakończyć się zasadą „ostatni zapis wygrywa”. Warto nie edytować tej samej listy w tym samym czasie.
- Pliki mają limit 25 MB na jeden plik i 28 MB łącznej zawartości plików w jednym zapisie. Niektóre formularze w interfejsie mogą mieć niższe limity.
- Usunięcie rekordu nie usuwa automatycznie jego plików z `storage/uploads/`; sprzątanie osieroconych plików będzie osobnym zadaniem.
- Automatyczne kopie zapasowe `data/`, `logs/` i `storage/` nie są jeszcze wdrożone. Przed wdrożeniem produkcyjnym skonfiguruj kopie zapasowe i przetestuj odtwarzanie.
- Pełną kontrolę wizualną i test działania na prawdziwej przeglądarce należy wykonać na komputerze, na którym uruchomisz serwer.

## Uruchomienie na Linuxie

```bash
npm install
cp .env.example .env
nano .env
node --input-type=module -e "import { randomBytes } from 'node:crypto'; console.log(randomBytes(48).toString('hex'))"
npm run admin:create -- admin
npm run check
npm start
```

## Ustawienia za Nginx i HTTPS

Po skonfigurowaniu HTTPS i reverse proxy ustaw w `.env`:

```env
NODE_ENV=production
SESSION_COOKIE_SECURE=true
TRUST_PROXY=true
```

`TRUST_PROXY=true` ustaw tylko wtedy, gdy aplikacja działa za zaufanym reverse proxy, np. Nginx. Nie wystawiaj panelu administracyjnego publicznie przed skonfigurowaniem HTTPS.

## Struktura backendu

```text
server/
├── app.js
├── config.js
├── middleware/
│   └── security.js
├── routes/
│   └── adminRoutes.js
├── scripts/
│   ├── check-syntax.js
│   └── create-admin.js
└── services/
    ├── auditService.js
    ├── contactService.js
    ├── contentService.js
    ├── footerService.js
    ├── jsonStore.js
    └── userService.js

data/                  # wspólne treści i konta w JSON
logs/                  # miesięczne dzienniki audytowe JSONL
storage/
├── sessions/          # sesje administratorów
├── uploads/           # zdjęcia i dokumenty
└── backups/           # miejsce na kopie zapasowe
public/                # frontend i panele administracyjne
```

Szczegóły decyzji i mapowanie modułów znajdują się w `docs/node-backend-handoff.md`, a lista zmian w `docs/V2.0-alpha3-release-notes.md`.
