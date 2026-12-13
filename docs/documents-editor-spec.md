# Biblioteka dokumentów — specyfikacja prototypu

## Widoki

- Publiczna biblioteka: `public/documents.html`
- Edytor: `public/admin/documents-editor.html`
- Wspólny magazyn: `public/js/documents-data.js`
- Publiczny renderer: `public/js/documents.js`
- Logika edytora: `public/js/admin-documents-editor.js`

## Model źródła dokumentu

Każdy rekord ma dokładnie jedno źródło:

- `sourceType: "file"` — plik przesłany z komputera. Metadane trafiają do `localStorage`, a blob do IndexedDB.
- `sourceType: "link"` — zewnętrzny adres `http://` albo `https://` zapisany w `externalUrl`.

Nie wolno ustawić jednocześnie pliku i URL w tym samym rekordzie. Przy przełączeniu rekordu z lokalnego pliku na link poprzedni plik jest usuwany z prototypowej bazy IndexedDB.

## Kategorie

`school`, `students`, `organization`, `practice`, `exams`, `other`.

## Punkty integracji

- `#document-editor-form` — formularz dodawania i edycji.
- `#document-source-type` — wybór `file` lub `link`.
- `#document-file` — wejście pliku.
- `#document-url` — pole zewnętrznego URL.
- `#document-list` — publiczny katalog.
- `#document-category-filters` — publiczne filtry.
- `#document-record-list` — katalog administracyjny.

## Limity i walidacja prototypu

- Maksymalny rozmiar pojedynczego pliku: 25 MB.
- URL musi mieć protokół `http:` lub `https:`.
- Publiczne linki otwierają nową kartę z `rel="noopener noreferrer"`.
- Pliki pobierane są z IndexedDB poprzez tymczasowe adresy Blob URL.

## Informacja zwrotna w edytorze

Po poprawnym dodaniu lub edycji dokumentu formularz pokazuje komunikat sukcesu. Komunikat nie jest kasowany przez reset pól formularza. Zmiana widoczności i usuwanie również wyświetlają status operacji.

## Ograniczenia i przyszły backend

- Metadane są dostępne tylko w tej przeglądarce i w tym samym originie (`localStorage`), a zawartość przesłanych plików jest przechowywana w IndexedDB tego originu.
- Prototyp nie ma logowania, uprawnień ani serwerowego uploadu.
- W wersji Node.js serwer musi walidować rozszerzenie, MIME, wielkość, uprawnienia, losową nazwę pliku i miejsce zapisu. Nie należy przechowywać dowolnych uploadów bezpośrednio w publicznym katalogu.
