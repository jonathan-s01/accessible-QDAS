# Accessible QDAS: Product brief and roadmap

## Vision

Accessible QDAS is cross-platform qualitative data analysis software for accessible research reading and analysis, including coding interview data. It is designed first for blind and partially sighted researchers and should also support a wide range of visual, cognitive, and physical access needs, including keyboard, switch, and remote-hardware users.

The long-term goal is capable qualitative analysis software with collaboration and project sharing. Accessibility, keyboard operation, clear language and icons, user control, and dependable data storage are core product requirements—not add-ons.

## Product principles

- Every core workflow must be operable by keyboard and understandable with screen readers.
- Visual presentation must be adaptable: text size, contrast, themes, focus, and reading presentation.
- Keep reading position, selection, and analysis context clear when people move between documents and views.
- Support overlapping codes, comments, multiple open documents, and analysis across a project.
- Keep data portable and locally controllable. Cloud services and AI must be optional and explicit.
- Keep windows and panels resizable and support multiple projects in multiple windows as the desktop app grows.
- Build toward a downloadable cross-platform desktop app. A browser prototype is an early development surface, not the product's final form.

## Product scope and implementation status

This section describes the current prototype, not a promise that deferred integrations already work.

| Area | Available in the prototype | Remaining work |
| --- | --- | --- |
| Project storage | Versioned IndexedDB database with separate project settings, documents, codes, and coded excerpts; migrates the former browser `localStorage` project on first open. | Multiple named projects, export/restore, SQLite/Tauri backend, schema migration tooling, backups, and storage quota handling. |
| Documents | Sample documents, multiple open-document tabs, saved reading position, and import of plain-text, Markdown, and CSV files. | PDF/DOCX import, OCR, document editing, heading/section detection, nested folders, media, and linked transcript time ranges. |
| Zotero | User-initiated, one-way import/refresh of citation metadata and tags from a user or group library. The API key is used for the request and is not saved. | Attachment/full-text download, reliable incremental sync, conflict rules, outgoing edits, OAuth, and broader Zotero workflows. |
| Reading and coding | Continuous-text and paragraph views, cross-paragraph selection, code assignment, comments, color, code notes, keyboard shortcuts, and saved position. | Speech playback and word/sentence highlighting, sentence/section navigation, undo/redo, editing OCR text, shortcut customization, and richer annotation types. |
| Analysis | Project-wide code frequency/coverage, code-by-document matrix, overlapping-code review, and search. | Method discovery, qualitative comparison/memos, matrix queries, exports/reports, visualizations, and optional AI with explicit privacy controls. |
| Accessibility | Semantic controls, visible focus, live status, keyboard navigation, high contrast, adjustable reading size, and documented shortcuts. | Systematic assistive-technology testing, configurable themes and voices, audio cues, learning mode, touch support, and accessibility audits on every platform. |
| Collaboration | No collaboration service is connected. | Shared projects, permissions, concurrent edits, conflict resolution, and cloud or self-hosted synchronization. |

## Main workspace

### Top toolbar

The toolbar provides mode switching, text import, Zotero import, keyboard help, reading-text size, and contrast. The product should grow to include save, new project, export, undo/redo, new code, view controls, zoom, and context-sensitive actions. Commonly forgotten keyboard actions should also have visible controls.

### Left project panel: files and collections

Files should appear once in a nested folder hierarchy. Collections may include the same document multiple times and should support nested subcollections. Layers expand and collapse; the panel has searchable files and keyboard navigation. **F** focuses project search; arrow keys move through results; Enter opens a result; Left/Right collapse or expand a group.

Planned project-panel actions include switching Files/Collections, adding or renaming folders and collections, importing/exporting, file information, and renaming documents. Imported content should expose detected headings and table-of-contents sections for direct navigation. OCR should run only when needed and provide a way to correct recognition errors.

Text import currently supports `.txt`, `.md`, and `.csv`. Zotero import creates citation/abstract reading records and maps tags to collections; it does not fetch attached PDFs or perform OCR. Audio and video import and transcript-linked playback are future work.

### Middle panel: reading and coding

Reading & coding mode is the default. Continuous text behaves like a read-only text field with ordinary caret movement and Shift+Arrow selection. Paragraphs mode presents separately focusable passages. Both modes share reading position and coded text; selections may span paragraph boundaries.

Selected text can receive one or more codes and an optional comment. Codes have editable names, colors, and notes. Typing a code-name prefix suggests a code; repeated initials cycle matches; Enter applies and Escape cancels. A code's first letter is the default shortcut convention. Document search and “Go to passage” navigate to source text.

Multiple documents can be open as tabs. Reading position is stored per document. Importing user-selected text files creates local project documents.

Planned reader capabilities include character/word/line/sentence/section navigation, Space to start/pause spoken reading with current-word or sentence highlighting, copy, additional annotations, media playback, transcript-to-media links, and document correction/editing.

### Right panel: code organization

The codebook supports code search, color editing, notes, rename, excerpt counts, filtering, and navigation to or removal of excerpts. Coded passages are marked by both color and text decoration. Comments may also need user-assigned colors. Codes should eventually support groups and hierarchies, merge/split operations, moving excerpts between codes, and a comments-focused view. In reading mode, excerpts are relevant to the open article; project analysis reviews excerpts across documents.

### Bottom status bar

Show the current document, reading position, and useful feedback such as saved state and errors. The longer-term design includes quick access to document notes and other document context.

## Analysis mode

Analysis mode is project-wide and does not change the underlying coded data. The prototype offers:

1. **Code frequency and coverage:** count coded excerpts and distinct documents represented by each code.
2. **Code-by-document matrix:** count excerpts for each code in each document.
3. **Overlapping coded passages:** find different codes whose text ranges overlap within a document.

These are descriptive review tools, not statistical inference or claims about a theme's importance. Researchers need deeper discovery before selecting additional qualitative methods. Candidate directions include cross-case comparison, memoing, matrix queries, temporal or media-linked review, and report/export formats. AI-assisted analysis is not enabled; any future AI must be optional, explain its sources, protect participant data, and leave decisions with the researcher.

## Navigation and accessibility

Number keys navigate when focus is not in a text-entry control. Repeating a window key moves toward the end of that view:

- **0:** start/end of the toolbar.
- **1:** reading and coding.
- **2:** project analysis.
- **3:** reserved.
- **4:** Files.
- **5:** Collections.
- **6:** central reader or analysis results.
- **7:** code organization.
- **8:** coded excerpts.
- **9:** status bar.

Views should provide visible focus, concise screen-reader announcements, keyboard access to all actions, and a discoverable shortcut list/learning mode. Settings should eventually cover shortcut customization, themes/contrast, reading and voice preferences, Zotero and optional AI controls, and audio cues. Zoom controls are also planned. It remains an open product decision whether spoken reading uses the system screen-reader voice or a separately configurable voice. Touch/tablet gestures and accessible chart/graph integrations are later possibilities.

## Data, storage, and integration direction

The browser prototype uses IndexedDB on the current device. It stores project settings, document records, code records, and annotation records in separate object stores and migrates older `localStorage` project data on first open. It is a single local project and is not a backup or synchronization service. User-supplied Zotero API keys are transient form data and are never included in the project database.

The target desktop direction remains Tauri with a JavaScript/HTML/CSS front end and Rust back end. SQLite is the likely desktop project database; the IndexedDB model is a prototype persistence layer, not a commitment to use IndexedDB in the desktop app. A future SQLite schema should include:

- `projects` and `documents` (content/source metadata, folder placement, and media metadata);
- `folders`, `collections`, and join records linking documents to collections;
- `sections` for detected document structure;
- `codes` and parent/child code relationships;
- `annotations` with document ranges or media time ranges, code links, and comments;
- per-document `reading_positions` and project preferences;
- Zotero library/item identifiers and sync metadata, without storing API secrets.

The current Zotero connector manually imports/refreshes metadata from the Zotero Web API for a user or group library. It is one-way: project changes are not pushed to Zotero, attachments are not downloaded, and full text is not assumed to be available. The access key is held only in the form for the active request. Incremental synchronization and conflict behavior must be designed before making “sync” automatic or bidirectional.

## Projects and future capabilities

- Multiple projects open in multiple application windows.
- Full document import, OCR, accessible headings/sections, correction, and export.
- Zotero metadata and attachment workflows with explicit synchronization controls.
- Audio/video coding with transcript and time-range links.
- Undo/redo, richer annotation, notes, code hierarchies, merging, and moving coded passages.
- Collaboration/sharing via a user-chosen hosted or self-hosted model.
- Optional AI analysis after workflows, consent, privacy, and review controls are defined.
- Touch/tablet support and accessible chart/graph reading integrations.
- Cross-platform downloadable Tauri application and accessibility testing on supported screen readers.

## Decisions for product discovery

- Should spoken reading use the screen reader's voice or a separate configurable voice?
- What should Zotero synchronization cover: metadata only, attachment files, tags/collections, or outgoing project edits? How should conflicts be resolved?
- Which qualitative analysis workflows are essential beyond excerpt counts, code/document matrices, and code overlap?
- Should collaboration use a hosted service, self-hosted server, or both, and what are the project permission/offline requirements?
- Which document formats and OCR languages must be supported first?
- What participant-data privacy, retention, and consent rules should govern future AI integrations?
- Which accessibility preferences, audio cues, and tablet gestures should be configurable?

## Current implementation assumptions to review

- The web prototype uses IndexedDB for durable local storage; the desktop direction remains SQLite behind a Tauri/Rust boundary.
- Zotero import is a manual, one-way metadata refresh; the API key is never persisted. Full text and attachments remain separate imports.
- Citation metadata, tags, and abstracts can be shown as imported reading records, but are not treated as article full text.
- Analysis counts describe this dataset and are not inferential statistics. Code overlap means character ranges overlap in the same document.
- Multiple tabs are open-document navigation within one project, not multiple projects or application windows.
- Local browser storage is device/browser-specific and is not a substitute for backup, collaboration, or sync.

## First prototype goal

Establish an accessible reading-and-coding workflow with sample and imported text documents, keyboard-friendly navigation, multiple open documents, codes/comments/excerpts, saved positions, durable local project storage, basic project-wide analysis, clear focus and announcements, and adjustable reading text/contrast. Treat OCR, full Zotero attachments, media, collaboration, AI, and the final desktop/SQLite backend as staged work—not simulated features.
