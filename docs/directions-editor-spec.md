# Kierunki kształcenia — specyfikacja prototypu

## Widoki

- `public/kierunki.html` — publiczny katalog kierunków na jednej stronie.
- `public/admin/directions-editor.html` — demonstracyjny panel dodawania, edycji i ukrywania kierunków.
- `public/js/directions-data.js` — wspólny magazyn demonstracyjnych rekordów.
- `public/js/directions.js` — wyszukiwanie, filtrowanie i renderowanie publicznego katalogu.
- `public/js/admin-directions-editor.js` — logika formularza administratora.
- `public/css/directions.css` — style publicznego katalogu i kart.
- `public/css/directions-admin.css` — style edytora.

## Poziomy szkoły

- `technikum` — Technikum.
- `vocational` — Branżowa Szkoła I stopnia.

Wszystkie rekordy startowe są oznaczone statusem `review`. Nazwy przeniesione ze wstępnej inwentaryzacji nie są zatwierdzoną ofertą rekrutacyjną. Opisy, kwalifikacje, obszary nauki i ścieżki zawodowe pozostają puste do czasu potwierdzenia ich przez szkołę.

## Model danych

```json
{
  "id": "direction-001",
  "slug": "technik-informatyk",
  "name": "Nazwa kierunku",
  "level": "technikum",
  "code": "IT",
  "summary": "",
  "description": "",
  "qualifications": [],
  "learningAreas": [],
  "careerPaths": [],
  "verificationStatus": "review",
  "visible": true,
  "createdAt": "ISO-8601 timestamp",
  "updatedAt": "ISO-8601 timestamp"
}
```

## Status weryfikacji

- `review` — wpis wymaga sprawdzenia; na stronie publicznej otrzymuje etykietę „Do potwierdzenia”.
- `verified` — informacje zostały sprawdzone i mogą otrzymać etykietę „Potwierdzony”.

`visible` kontroluje, czy rekord ma być wyświetlany publicznie. Ukrycie nie usuwa danych z katalogu administracyjnego.

## Funkcje publiczne

- Wyszukiwanie po nazwie i szczegółach.
- Filtry: wszystkie, Technikum, Branżowa Szkoła I stopnia.
- Rozwijanie szczegółów pojedynczej karty bez przechodzenia do osobnej podstrony.
- Ukrywanie pustej sekcji poziomu szkoły po zastosowaniu filtrów.

## Funkcje edytora

- Dodawanie, edycja i usuwanie rekordów.
- Zmiana poziomu szkoły.
- Edycja skrótu widocznego na karcie.
- Edycja krótkiego i pełnego opisu.
- Listy kwalifikacji, obszarów nauki i ścieżek zawodowych (jeden wpis w wierszu).
- Zmiana statusu weryfikacji.
- Ukrywanie i ponowne publikowanie wpisu bez usuwania go.
- Wyszukiwanie oraz filtrowanie listy administracyjnej.

## Punkty integracji

- `#direction-search` — wyszukiwarka publiczna.
- `#direction-filter-buttons` — filtry poziomu.
- `#direction-results-status` — licznik wyników.
- `#directions-technikum-list` — lista kierunków technikum.
- `#directions-vocational-list` — lista szkoły branżowej.
- `#direction-empty-state` — pusty stan wyników.
- `#direction-editor-form` — formularz administracyjny.
- `#direction-record-list` — katalog wpisów w edytorze.

Powtarzalne karty korzystają z `data-direction-item`, `data-direction-id` i `data-level`. Nie otrzymują powtarzanych identyfikatorów HTML.

## Przechowywanie prototypowe

Klucz `zst.directions.v1` w `localStorage`. Publiczna strona i panel współdzielą dane w obrębie tego samego originu. Docelowo lokalny magazyn zastąpi API Node.js. Projekt nie implementuje jeszcze autoryzacji ani serwerowego zapisu.


## Próg punktowy z poprzedniej rekrutacji (v0.19)

Każdy rekord kierunku może opcjonalnie zawierać:

- `recruitmentPoints` — minimalną liczbę punktów ostatniej przyjętej osoby w danym naborze (`number` lub `null`).
- `recruitmentYear` — rok szkolny, którego dotyczy próg, np. `2025/2026` (`string`).

Oba pola są opcjonalne. Jeżeli administrator wpisze liczbę punktów, pole roku rekrutacji staje się wymagane. Publiczna karta pokazuje próg, gdy podano zarówno liczbę punktów, jak i rok. Przy statusie `review` wartość jest widoczna, ale oznaczona jako „do weryfikacji”; przy statusie `verified` otrzymuje etykietę „Próg z poprzedniej rekrutacji”. Puste pola nie generują przykładowych ani domyślnych wartości. Starsze rekordy są automatycznie uzupełniane wartościami `null` i pustym tekstem podczas odczytu magazynu.

Próg należy rozumieć jako historyczną informację o wyniku ostatniej przyjętej osoby w określonym naborze, a nie gwarancję przyjęcia w kolejnych latach. Przy publikacji danych należy podać konkretny rok rekrutacji i zweryfikować wartość z dokumentacją szkoły.
