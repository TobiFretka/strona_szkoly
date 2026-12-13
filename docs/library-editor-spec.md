# Library page and editor — prototype specification

## Public page

- Route: `biblioteka.html`.
- Separate, concise page; no news stream.
- Shows introduction, opening hours, location/contact, librarian information and curated resources.
- Central documents remain in `documents.html`; the library page links to the central catalogue rather than duplicating files.

## Data store

- Browser storage key: `zst.library-info.v1`.
- Store API: `window.ZSTLibraryStore`.
- Fields: `intro`, `location`, `librarianName`, `librarianRole`, `librarianNote`, `contact`, `openingHours[]`, `resources[]`.
- Librarian name and role are copied from the old public page and marked for re-verification.
- Hours and exact location remain `Do uzupełnienia`; do not infer them.
- Existing resource links are temporary links to the old site. Verify current content and migrate the relevant resources locally before launch.

## Admin editor

- Route: `admin/library-editor.html`.
- Supports edits to overview information, opening hours and a list of external resources.
- Resource URLs must use HTTP or HTTPS. Invalid or unsafe schemes are not rendered as clickable links on the public page.
- Prototype persistence uses `localStorage`; no authentication or server-side permissions yet.
- The public page refreshes when the store is changed in another tab of the same origin.

## Future backend considerations

- Replace local storage methods with Node.js API methods without changing the public view model.
- Consider storing resource metadata separately from actual files; actual documents should use the central document library.
- Add roles/permissions and audit logging before production editing is enabled.


## Zapis zmian — od v0.27

Edytor biblioteki używa jednego wspólnego paska akcji na końcu strony. Przycisk „Zapisz wszystkie zmiany” zapisuje razem informacje biblioteki, godziny otwarcia i listę zasobów. Dodawanie lub usuwanie zasobu aktualizuje bieżący stan formularza, ale nie zapisuje go od razu; użytkownik zatwierdza wszystkie zmiany jednym przyciskiem. Przed zapisem walidowane są tytuły i adresy URL zasobów (wyłącznie HTTP/HTTPS). „Przywróć dane początkowe” przywraca i zapisuje demonstracyjny zestaw danych po potwierdzeniu.
