# Aktualności — publikowanie i strona główna

## Wspólny magazyn

- Plik: `public/js/news-data.js`
- Klucz prototypowy: `zst.news.v1`
- Dostęp: `window.ZSTNewsStore`
- Status publiczny: `published` (oraz istniejące rekordy demonstracyjne)

## Strona główna

- `#home-featured-news` — jedna wyróżniona karta.
- `#home-latest-news` — maksymalnie dwie najnowsze karty inne niż wyróżniona.
- Gdy żaden wpis nie ma flagi `featured`, najnowszy opublikowany wpis jest używany jako wyróżniony domyślnie.
- Rekord wyróżniony jest wykluczany z listy najnowszych, aby nie pojawił się dwa razy.
- Wpisy sortowane są malejąco według `publishedAt`.

## Edytor aktualności

- Checkbox `#news-featured-toggle` ustawia `featured`.
- Ustawienie jednego artykułu jako wyróżnionego usuwa tę flagę z pozostałych rekordów.
- Publikacja z prototypu zapisuje rekord w `localStorage` i wysyła zdarzenie `zst:news-updated`.
- `public/news.html` i strona główna odczytują ten sam magazyn.
- Prawdziwy upload, autoryzacja, walidacja i zapis na serwerze będą częścią backendu Node.js.

## Punkty integracji

- `#home-featured-news`
- `#home-latest-news`
- `#news-featured-container`
- `#news-list`
- `#news-editor-form`
- `#news-featured-toggle`
