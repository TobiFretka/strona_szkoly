# Kontakt i skrzynka zgłoszeń — v1.3

## Publiczna strona

`public/contact.html` zawiera wyłącznie dane kontaktowe szkoły i formularz kontaktowy. Nie dodano mapy, dodatkowych kafelków, kanałów społecznościowych ani sekcji promocyjnych.

### Dane kontaktowe

- Szkoła: Zespół Szkół Technicznych Tarnowo Podgórne.
- Adres: ul. Nowa 60, 62-080 Tarnowo Podgórne.
- Dyrektor: Agata Herda — `dyrektor@zst-tp.pl`.
- Wicedyrektor: Marcin Kępara — `wicedyrektor@zsttp.nazwa.pl` (adres przepisany z obecnej strony szkoły; wymaga potwierdzenia).
- Wicedyrektor: Katarzyna Witaszek — `wicedyrektor@zst-tp.pl`.
- Kierownik szkolenia praktycznego: Barbara Szymczak — nazwisko i stanowisko zgodnie z informacją przekazaną przez właściciela projektu; brak zweryfikowanego adresu bezpośredniego, dlatego nie przypisano e-maila.
- Sekretariat szkoły: Joanna Wojtyńska, godziny 7:00–15:00, `sekretariat@zst-tp.pl`, +48 517 182 685.
- Sekretariat uczniowski: Agnieszka Pachucka, godziny 7:00–15:00, `sekretariat@zst-tp.pl`, +48 504 189 571.

### Rozbieżność do potwierdzenia

Obecna publiczna strona `https://zst-tp.pl/kontakt/` w dniu przeglądu wymienia Wiolettę Górską jako kierownika szkolenia praktycznego i podaje `kierownik@zst-tp.pl`. W prototypie użyto jednak Barbary Szymczak zgodnie z korektą właściciela projektu; adresu `kierownik@zst-tp.pl` nie przypisano do Barbary. Przed publikacją należy potwierdzić nazwisko i aktualny kontakt z sekretariatem szkoły.

## Formularz

- Imię — opcjonalne.
- E-mail — opcjonalny; jeżeli podany, przeglądarka waliduje format adresu.
- Tytuł — wymagany.
- Wiadomość — wymagana.
- Potwierdzenie zapoznania się z polityką prywatności i klauzulą informacyjną — wymagane.
- Odnośniki do polityki i klauzuli prowadzą do aktualnych stron szkoły.

Treść checkboxa jest roboczo odtworzona z obecnego formularza. Przed wdrożeniem produkcyjnym szkoła powinna zweryfikować brzmienie zgody, klauzuli, podstawę prawną i okres przechowywania. Ten prototyp nie stanowi oceny zgodności prawnej.

## Skrzynka panelu

`public/admin/contact-inbox.html` ma dwa oddzielone obszary: edycję danych publicznej podstrony Kontakt oraz skrzynkę wiadomości wysłanych z formularza. Karty nawigacyjne prowadzą bezpośrednio do wybranej sekcji. Dostępne statusy:

- `new` — nowa;
- `read` — przeczytana;
- `archived` — zarchiwizowana.

Możliwe działania: otwarcie szczegółów, oznaczenie jako przeczytanej/nowej, archiwizacja/przywrócenie, usunięcie oraz otwarcie `mailto:` dla podanego adresu nadawcy.

## Przechowywanie prototypowe

- Klucz localStorage: `zst.contact.submissions.v1`.
- Formularz i skrzynka współdzielą dane w tym samym profilu przeglądarki i pod tym samym originem.
- Wiadomości nie są wysyłane do szkoły ani na serwer. Po odświeżeniu pozostają w pamięci tej przeglądarki.
- Główny panel pokazuje liczbę nowych wiadomości.

## Do wykonania w backendzie

- API do przyjmowania zgłoszeń.
- Serwerowa walidacja i ograniczanie prób/spamu.
- Uwierzytelnianie i autoryzacja skrzynki.
- Powiadomienia dla uprawnionych osób.
- Polityka retencji i usuwania danych.
- Zatwierdzenie treści informacyjnych i prawnych przez szkołę.
