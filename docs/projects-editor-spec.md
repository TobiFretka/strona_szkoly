# Projekty i partnerzy — specyfikacja prototypu v0.17

## Zakres

Sekcja publiczna prezentuje trzy typy treści, które otrzymują odmienne układy, ale korzystają ze wspólnego systemu komponentów:

- `school` — projekty szkolne: zwarty wykaz inicjatyw, powiązane dokumenty, cele i rezultaty;
- `student` — projekty uczniowskie: portfolio inicjatyw, zespół/organizator, okres, działania, zasięg i osiągnięcia;
- `erasmus` — Erasmus+ i mobilności: miejsce, okres, program, grupy zawodowe, chronologiczny dziennik relacji, galeria, pliki i informacja o finansowaniu.

Starsza wartość kategorii `eu` jest automatycznie normalizowana do `erasmus` podczas odczytu danych.

## Rekord projektu

```json
{
  "id": "project-unique-id",
  "slug": "project-url-slug",
  "title": "Project title",
  "category": "erasmus",
  "status": "review",
  "summary": "Short card description",
  "description": "Project introduction and overview",
  "coverImage": null,
  "gallery": [],
  "attachments": [],
  "schoolDetails": {
    "fundingName": "",
    "fundingText": "",
    "goals": "",
    "results": "",
    "materialGroups": []
  },
  "studentDetails": {
    "period": "",
    "team": "",
    "achievement": "",
    "impact": "",
    "activities": []
  },
  "erasmusDetails": {
    "country": "",
    "location": "",
    "period": "",
    "programme": "",
    "fundingText": "",
    "vocationalGroups": [],
    "materialsToTransfer": [],
    "journal": []
  },
  "partnerIds": [],
  "externalLink": "",
  "sourceUrl": "",
  "sourceNote": "Internal editorial note",
  "isDemo": false,
  "createdAt": "ISO-8601 timestamp",
  "updatedAt": "ISO-8601 timestamp"
}
```

### Statusy

- `planned` — planowany;
- `active` — w trakcie;
- `completed` — zakończony;
- `review` — status do potwierdzenia.

### Galeria i załączniki

`gallery` contains records with `id`, `src`, `fileName` and optional `alt` / `caption`.

`attachments` contains records with `id`, `title`, `fileName`, `type`, `size`, and a local prototype `dataUrl` or approved `url`.

`erasmusDetails.journal` is an array of records with `id`, `title`, optional ISO date (`YYYY-MM-DD`) and `body`.

`materialsToTransfer` is a list of labels identified on the old website. It is an editorial note, not a clickable download and not proof that the file has already been copied. Real files must be attached separately.

## Public layout and integration points

### `projects.html`

- `#project-search` — global project search;
- `#school-project-list` — school-project list / documentation index;
- `#student-project-grid` — student-project portfolio cards;
- `#erasmus-project-list` — mobility cards;
- `#projects-partner-track` — partner strip.

### `project-detail.html`

One detail template chooses category-specific sections using `category`:

- `#project-detail-erasmus-intro` — destination, location, programme and period;
- `#project-detail-special` — school objectives/results/material groups, student project facts/activities, or Erasmus vocational groups/materials to transfer;
- `#project-detail-timeline-list` — Erasmus journal;
- `#project-detail-gallery-list` — project gallery;
- `#project-detail-attachments-list` — actual attached files;
- `#project-detail-funding` — official funding wording and a placeholder for marks until supplied from source materials.

### `admin/project-editor.html`

One editor handles all project categories and partners. Category-specific fieldsets use `data-project-category-fields="school|student|erasmus"` and are toggled by `#project-category`.

Important fields and roots:

- `#project-editor-form` — project form;
- `#project-category` — project type;
- `#project-school-fields` — school-specific data;
- `#project-student-fields` — student-specific data;
- `#project-erasmus-fields` — mobility data;
- `#project-journal-list` — repeatable Erasmus journal entries;
- `#project-gallery-input` / `#project-gallery-preview` — multiple project photos;
- `#project-attachments-input` / `#project-attachments-preview` — downloadable materials;
- `#project-partner-options` — partner relation checkboxes.

## Seed data and source accuracy

The initial records use information visible on the previous school website:

- The school-project register includes project titles and document groups from the former “Projekty w naszej szkole” page.
- The student-project portfolio includes “Sport – Mały nawyk, wielkie możliwości” and “Wielka moc nawyków”. Personal details of a student are omitted from this prototype; the school should confirm any names and permissions before publication.
- The mobility records include “Hiszpania 2024” and “Grecja 2026”. Greece's journal headings and descriptions are based on the old page, including the 25 June 2026 “Dzień Grecki” entry and the published FERS / European Social Fund Plus funding wording.
- No official logos, funding marks, unprovided photographs, missing documents, or project details have been invented. Missing media and documents remain empty or are labelled for transfer / verification.
- The 26-company partner inventory remains in `review` status. This is not a confirmation of current cooperation.

Source pages used during this inventory:

- https://zst-tp.pl/projekty-w-naszej-szkole/
- https://zst-tp.pl/projekty-uczniowskie-w-naszej-szkole/
- https://zst-tp.pl/hiszpania-2024/
- https://zst-tp.pl/grecja-2026/

## Prototype storage limits

- Projects: `localStorage` key `zst.projects.v1`.
- Partners: `localStorage` key `zst.partners.v1`.
- Uploaded raster cover/gallery images are resized and stored as WebP data URLs.
- Prototype attachment files are stored as data URLs, with a 2 MB per-file and 4 MB combined limit for the attachment group. Browser storage may still reach its quota.
- This is not a server-side file store. A future Node.js layer should write files into a controlled uploads directory and store relative file paths and metadata in JSON or a database.
