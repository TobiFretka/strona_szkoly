# Edytor nagłówka strony głównej — specyfikacja 1.1

## Zakres
- Lista 1–10 zdjęć do karuzeli hero.
- Dodawanie wielu zdjęć, wymiana, usuwanie i zmiana kolejności.
- Edycja tekstu alternatywnego każdego slajdu.
- Czas wyświetlania zdjęcia: 2–30 sekund.
- Czas animacji przejścia: 0,25–4 sekundy.
- Przywrócenie domyślnego zestawu zdjęć.

## Przechowywanie
- Ustawienia i kolejność: `localStorage`, klucz `zst.homepage.v1`.
- Wgrywane grafiki: `IndexedDB`, baza `zst-site-media-v1`, magazyn `images`.
- Zdjęcia wejściowe są optymalizowane do WebP, maksymalnie 1600 × 1200 px.

## Ograniczenia
Prototyp działa tylko w tym samym originie i profilu przeglądarki. Do wdrożenia produkcyjnego należy przenieść ustawienia i pliki do API oraz dodać walidację po stronie serwera.
