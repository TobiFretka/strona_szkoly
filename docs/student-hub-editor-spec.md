# Student hub editor — prototype specification

## Public page

- Route: `dla-ucznia.html`.
- The student council is displayed as a responsive card grid using the same `.staff-card` component and visual rules as the staff directory.
- Each council card contains a photo or neutral placeholder, first and last name, position, description, and a review/demo label where appropriate.
- The school year is displayed above the cards.
- The page also contains shortcuts to the central document library, student support, career guidance and bus route links.

## Council data model

Each `council[]` record contains:

- `id` — stable record identifier.
- `position` — council role, e.g. chairperson, deputy, treasurer, secretary or supervisor.
- `firstName`, `lastName` — member's name.
- `description` — short public profile description.
- `photo` — local placeholder path or an optimized image data URL in the prototype.
- `photoName` — original file name for the editor preview.
- `isDemo`, `status` — marks placeholder/demo data and records awaiting confirmation.
- `createdAt`, `updatedAt` — prototype timestamps.

The initial dataset contains role placeholders only. It does not invent student names. Names and photographs must be supplied and approved by the school before public launch. Since council members may be minors, do not add real student names, photos or other identifiable details without explicit school approval and the required permissions.

## Admin editor

- Route: `admin/student-content-editor.html`.
- The council editor provides a searchable record list and a reusable card form.
- Supports adding, editing, removing, searching, selecting a photo, previewing the photo and removing the selected photo.
- Includes a confirmation checkbox. Only entries marked as approved receive the `verified` status and lose the public “Dane do uzupełnienia” badge.
- Image uploads are resized to a maximum of 720×900 and encoded as WebP when supported before local prototype storage.
- The editor stages changes in memory until the main "Zapisz zmiany" action saves the whole student hub store.
- The form visually distinguishes add mode (green) and edit mode (yellow), matching other site admin editors.
- Support staff and career guidance fields remain in the same editor.
- Prototype persistence uses `localStorage`; no authentication or server-side permissions yet.

## Migration

The data store migrates the former `council[].name` value into `firstName` and `lastName`. The old placeholder text `Do uzupełnienia` is not treated as an actual name. Missing photos and descriptions receive neutral placeholders.

## Storage

- Browser storage key: `zst.student-hub.v1`.
- Store API: `window.ZSTStudentHubStore`.
- Public cards re-render after `zst:student-hub-updated` or a matching `storage` event.

## Other student hub content

- Support staff records keep their role, name, location and description fields.
- Career guidance keeps a separate editable description.
- Shortcuts to plans, textbooks, practice and exam documents point to the central document library rather than duplicating files.

## Sources to verify before launch

- Current student council composition, roles and school year.
- Permission and approval to publish student names and photographs.
- Current psychologist/pedagogue information and room numbers.
- Current career guidance contact and material.
- Bus routes, operator links and current timetables.


## Formularze w wersji v0.25

- Formularz samorządu używa dużego pola wyboru zdjęcia opartego na wspólnym komponencie `.admin-upload`. Widoczny panel „Wybierz zdjęcie” aktywuje ukrytą, dostępną klawiaturą kontrolkę `input[type=file]`.
- Po wybraniu pliku edytor pokazuje nazwę fotografii oraz podgląd zoptymalizowanego obrazu. Podczas edycji informuje, że dotychczasowe zdjęcie zostanie zachowane, jeżeli nie wskaże się nowego.
- Pola tekstowe w edytorze strefy ucznia mają większą wysokość, padding i rozmiar tekstu. Pola wielowierszowe mają zwiększoną minimalną wysokość, aby wygodniej wpisywać opisy.
- Rekordy osób wspierających są prezentowane w dwóch kolumnach na szerokim ekranie i w układzie pionowym na telefonie; przycisk usuwania jest oddzielony od pól danych.
