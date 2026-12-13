# News editor — specification draft

Version: v0.21  
Status: static prototype / draft specification

## Purpose

The news editor is a future administrative tool for creating and maintaining public news articles. The current implementation is a browser-only prototype. It does not authenticate users or upload files to a server. Local publication writes article metadata to the shared browser store, so the public homepage and news archive update in the same browser origin.

## Article fields

| Field | Required | Description |
|---|---:|---|
| `title` | Yes | Public article title. |
| `slug` | Generated | URL-friendly identifier derived from the title; uniqueness must be checked by the backend. |
| `category` | Yes | One of `event`, `notice`, `project`, `life`. |
| `coverImage` | No | Metadata/reference for one optional cover image. |
| `imageAlt` | No | Alternative text for the cover image. |
| `featured` | No | Marks one published article for the homepage featured slot. |
| `excerpt` | No | Optional manually written card description. |
| `generatedExcerpt` | Derived | First non-empty content module text, shortened to about 50 characters at a word boundary. |
| `content` | Yes | Ordered array of content modules. Each module has `id`, `heading`, and `body`. |
| `gallery` | No | Ordered array of additional image references. |
| `attachments` | No | Ordered array of downloadable file references. |
| `status` | Yes | Future states: `draft`, `published`, `archived`. |
| `createdAt` | Generated | Timestamp of first draft save. |
| `publishedAt` | Generated | Timestamp assigned by the server at publication. |
| `updatedAt` | Generated | Timestamp of the latest successful save. |

## Content modules

The user can add, remove, and reorder modules. A module contains a short heading and a body. The current prototype supports plain text with paragraphs separated by blank lines. Rich-text editing is intentionally deferred.

Images are not embedded inside content modules. The article supports one cover image, a separate optional photo gallery, and optional downloadable attachments.

## Example record

```json
{
  "id": "news-2026-example",
  "title": "Example article title",
  "slug": "example-article-title",
  "category": "event",
  "coverImage": null,
  "excerpt": null,
  "generatedExcerpt": "Example opening text shortened...",
  "content": [
    {
      "id": "block-001",
      "heading": "Section heading",
      "body": "First paragraph.\n\nSecond paragraph."
    }
  ],
  "gallery": [],
  "attachments": [],
  "status": "draft",
  "createdAt": null,
  "publishedAt": null,
  "updatedAt": null
}
```


## Article management list and editing (v0.21)

The editor page starts with a management list that is rendered from the shared `ZSTNewsStore` (`zst.news.v1`). It includes all saved drafts and published records. The list supports title/excerpt/category search and status filtering. Each row exposes an Edit action; published, non-featured records can also be marked as the homepage featured article, and records can be deleted after confirmation.

Selecting Edit loads the chosen record into the same article form. The editor retains the record's `id`, `createdAt`, original `publishedAt`, current cover image reference, gallery metadata, and attachment metadata unless the administrator explicitly replaces or clears them. Saving an edited published article updates the existing record and does not create a duplicate. The original publication timestamp is retained, while `updatedAt` changes. Saving an edited draft keeps it as a draft. Publishing a draft sets `publishedAt` for the first time.

The editor indicates its current mode visually across all form sections: green is used for creating a new record and yellow for editing an existing one. The same shared `admin-panel--mode-add` and `admin-panel--mode-edit` classes are used by staff, directions, projects/partners, documents, and news editors.

## Prototype file limitation

The current editor can preserve existing gallery and attachment metadata while editing a record, but v0.20 did not persist the binary files for those collections. The editor therefore shows saved file names/metadata as references; those original binary files cannot be previewed or downloaded from the local prototype after a page reload. Cover images are stored separately as optimized local data URLs. Durable gallery/attachment upload and serving are reserved for the Node.js backend.

## File handling — future backend

- Store uploaded binary files outside the public HTML source and expose only approved files through controlled static paths or download routes.
- Store file metadata/reference in the article JSON, not base64 data.
- Generate server-side unique filenames; do not trust the original filename as a storage path.
- Validate file type, extension, size, and upload permissions on the server.
- Keep the original display filename as metadata for users.
- Consider image processing (dimensions, compression, thumbnails) before public display.
- Ensure article edits do not delete files that are still referenced by another record.

## Timestamp behavior

- `createdAt` is set once when a draft is first saved.
- `updatedAt` changes on every successful save.
- `publishedAt` is set by the server when the article is first published. Editing an already published article should not silently reset the original publication date; a separate update date can be shown if required.
- Browser clocks are not authoritative. The production backend should generate timestamps.

## Homepage integration (v0.20)

- The homepage displays one featured published article and up to two newest distinct articles.
- An article marked `featured` is excluded from the two-item latest list, preventing duplication.
- If no article is explicitly featured, the newest published article is used as the featured fallback.
- The news editor exposes a `featured` checkbox. Publishing a different featured article clears that flag from other records.
- The public archive and homepage read the same `zst.news.v1` store.

## Prototype limitations

- Draft text and article metadata are kept in browser `localStorage` on the current device/browser and origin only.
- The optional cover image is compressed to WebP and persisted locally as a data URL in the prototype store.
- Gallery and attachment file binaries are currently only available to the editor preview in the current page session; they are not yet fully persisted and rendered by the public article view.
- Local publication does not send anything to a server and is not visible to other users or devices.
- Authentication, authorization, server validation, durable file storage, and shared persistence will be implemented in the later Node.js phase.
