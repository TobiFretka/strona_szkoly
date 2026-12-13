# Staff cards — prototype specification

## Purpose

One reusable record and one editor manage three groups on the public `o-szkole.html` page:

- `management` — Dyrekcja (with a required `managementRole` value: `director` or `deputyDirector`)
- `teachers` — Grono pedagogiczne
- `trainingManager` — Kierownik szkolenia praktycznego

Changing a record's category moves its card to the corresponding public section after saving.

## Card content

A public staff card contains:

1. Portrait or a neutral local placeholder image.
2. First name and last name.
3. Description.
4. For management cards, a distinct role label: Dyrektor or Wicedyrektor.
5. A small demo/partial-information label while the page is still a prototype.

The category is represented by the heading of the public section, so it is not repeated as a separate role field on every card.

## Prototype data model

```json
{
  "id": "staff-unique-id",
  "firstName": "First name",
  "lastName": "Last name",
  "category": "management",
  "managementRole": "director",
  "description": "Short staff description.",
  "photo": "/assets/images/staff/photo.webp",
  "photoName": "photo.webp",
  "isDemo": false,
  "isPartial": false,
  "createdAt": "2026-12-12T10:00:00.000Z",
  "updatedAt": "2026-12-12T10:00:00.000Z"
}
```

`photo` can be a local path or a compressed `data:image/webp;base64,...` value in the local prototype. The final backend should store uploaded images as separate files and only keep their relative path or media identifier in the record.

## Prototype storage

- Storage key: `zst.staff.v1`.
- Storage location: browser `localStorage`.
- The public page and admin editor must be opened from the same origin (for example, both under `http://localhost:8000`).
- Initial sample records are seeded on the first read.
- Changes in one browser tab can be reflected in another tab through the browser `storage` event.
- This is not a production persistence mechanism and should be replaced by authenticated server-side storage in the Node.js version.

## Editor behaviour

- Add a new card.
- Edit the first name, last name, category, management role (when category is `management`), description, and optional photo.
- Show a live character counter for the description.
- Show a success toast after create, update, and delete operations.
- Switch the form heading icon between plus (create) and pencil (edit).
- Change the category to move the public card to a different section.
- Remove a selected photo and use the category placeholder instead.
- Delete a record after browser confirmation.
- Search and filter records in the admin list.
- Images are resized to fit within 720 × 900 pixels and encoded as WebP where supported to reduce browser storage use.
- The default portrait illustrations intentionally have no decorative halo/circle behind the head.
- At mobile widths, profile cards reserve more vertical space for the portrait image.

## Stable integration points

### Public page

- `#staff-search`
- `#staff-management-list`
- `#staff-teachers-list`
- `#staff-training-manager-list`
- `data-component="staff-list"`
- `data-source="staff"`
- `data-staff-card`
- `data-staff-id`
- `data-staff-category`

### Admin page

- `#staff-record-list`
- `#staff-editor-form`
- `#staff-first-name`
- `#staff-last-name`
- `#staff-category`
- `#staff-description`
- `#staff-photo-input`
- `#staff-editor-status`

## Production considerations for the future

- Never expose the account store or private data through the public static directory.
- Require authenticated admin permissions for all create, update and delete operations.
- Validate text fields and category values on the server.
- Validate image MIME type and file size on the server; do not rely on browser validation alone.
- Generate safe stored filenames rather than trusting uploaded filenames.
- Use separate image files instead of storing base64 data in JSON records.
- Escape or sanitize any rich text if formatting is introduced later. The current staff description is plain text.
- Keep an audit trail or at least `createdAt` and `updatedAt` timestamps when the server implementation is designed.
