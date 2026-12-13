# Kontakt i stopka — integracja serwerowa

## Zasada działania

Express renderuje HTML stron z aktualnymi danymi z plików JSON. Przeglądarka nie pobiera tych danych przez osobne API. Edycja i działania skrzynki używają zwykłych formularzy POST z tokenem CSRF.

## Pliki danych

- `data/contact.json` — dane szkoły, dyrekcja, kierownik szkolenia praktycznego, sekretariaty oraz odnośniki do dokumentów.
- `data/contact-submissions.json` — tablica wiadomości.
- `data/footer.json` — lista profili społecznościowych i informacja o ich widoczności.

## Trasy formularzy

- `POST /contact/submit` — publiczne zgłoszenie; limit 6 prób na 15 minut.
- `POST /admin/contact/settings` — zapis danych kontaktowych.
- `POST /admin/contact/submission/status` — zmiana statusu wiadomości.
- `POST /admin/contact/submission/delete` — usunięcie wiadomości.
- `POST /admin/footer` — zapis profili w stopce.

Są to zwykłe trasy formularzy serwera, nie osobny interfejs REST API. Odczyt danych odbywa się podczas renderowania stron.

## Logowanie zdarzeń

- `contact.submission_received` — nowe zgłoszenie (log zawiera tylko metadane, bez treści i adresu e-mail).
- `contact.settings_updated` — zapis danych kontaktowych (lista zmienionych pól).
- `contact.submission_status_changed` — zmiana statusu.
- `contact.submission_deleted` — usunięcie wiadomości.
- `footer.social_links_updated` — zapis ustawień mediów społecznościowych.

Dziennik jest dopisywany przez serwer i nie ma w panelu mechanizmu edycji ani usuwania wpisów.

## Media społecznościowe

Dozwolone platformy: Facebook, Instagram, TikTok, YouTube, LinkedIn oraz X. W stopce wyświetlane są wyłącznie rekordy z `enabled: true` i poprawnym adresem HTTP(S).
