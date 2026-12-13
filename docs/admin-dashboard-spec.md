# Główny panel administracyjny — specyfikacja prototypu

## Adres

`/admin/` lub `/admin/index.html`.

## Dostępne moduły

- Aktualności: `news-editor.html`
- Pracownicy: `staff-editor.html`
- Projekty i partnerzy: `project-editor.html`
- Kierunki kształcenia: `directions-editor.html`
- Dokumenty: `documents-editor.html`

## Moduły planowane

- Kontakt i zgłoszenia
- Ustawienia witryny

Kafelki tych modułów są nieaktywne i służą wyłącznie jako informacja o planowanym zakresie.

## Podsumowanie danych

Panel odczytuje demonstracyjne liczby rekordów z magazynów pracowników, kierunków, projektów i partnerów oraz opublikowanych aktualności i biblioteki dokumentów. Liczniki dotyczą danych zapisanych w przeglądarce, a nie serwera.

## Nawigacja

Logo ZST w nagłówkach edytorów prowadzi do publicznej strony. Odnośnik „Panel główny” prowadzi do `/admin/`. Dane pozostają w `localStorage` i IndexedDB; prototyp nie implementuje logowania ani kontroli uprawnień.

## Wspólny styl ikon

Kontenery ikon panelowych są definiowane centralnie w `public/css/admin.css`. Stany dodawania i edycji zachowują identyczny kolor oraz tło. Przyciski ikon mają wspólny rozmiar i zachowanie. Warianty ostrzegawcze pozostają zarezerwowane dla działań destrukcyjnych, takich jak usuwanie.


## Kontakt i zgłoszenia — v0.26

- Skrzynka wiadomości dostępna pod `public/admin/contact-inbox.html`.
- Główny dashboard pokazuje liczbę nowych wiadomości i zawiera skrót do skrzynki.
- Wiadomości zapisują się w demonstracyjnym `localStorage` (`zst.contact.submissions.v1`); nie są przekazywane na serwer.
