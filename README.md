# Accessible QDAS

Accessible QDAS is a screen-reader-friendly prototype for reading and coding qualitative research. It includes sample documents, local project storage, multiple open documents, text-file import, Zotero citation import, a codebook, and project-wide analysis. [PRODUCT_BRIEF.md](PRODUCT_BRIEF.md) is the in-repository product outline and roadmap, including current limitations and decisions still needing research.

## Run the prototype

No build step or package installation is required. From the repository directory, start a local web server:

```sh
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a browser. The prototype stores project data in that browser's IndexedDB database on that device. Existing prototype data in `localStorage` is migrated the first time the database is opened.

## Use it

1. Switch between **Files** and **Collections**, or use **Import text** for `.txt`, `.md`, and `.csv` files. Search filters the project list and document text.
2. Press **F** to focus project search. Use Up/Down to navigate results; press Enter to focus a result and Enter again to open it. Open documents appear as tabs and keep separate reading positions.
3. **Continuous text** is the default reading mode. Use arrow keys to move its read-only text caret and Shift+Arrow to select. **Paragraphs** is an optional view with separately focusable paragraphs; selections can span multiple paragraphs in either view.
4. With text selected, type a code's first letter; type more letters to narrow matches or repeat the initial to cycle through matching codes. Press Enter to apply the suggested code or Escape to cancel. You can also choose a code in the menu and activate **Code selected text**; optionally add a comment.
5. Add codes with **Add a code**; use **Edit** beside a code to rename it or add a note, and use its color swatch to customize its highlight. Choose a code to filter excerpts. **Go to passage** opens its source; **Remove** removes that coded excerpt.
6. **Analysis** offers code frequency/coverage, code-by-document counts, and overlapping coded passages across the project. These descriptive views are not statistical tests.
7. **Zotero** imports or refreshes citation metadata for a user or group library. Enter its numeric library ID and an API key. The key is used for the request only and is not saved. This does not download attachment files or send changes back to Zotero.
8. Use **A−**, **A+**, and **High contrast** to adjust reading presentation. Reading position and project changes are saved automatically.

Number keys **0, 1, 2, 4–9** navigate to the toolbar, reader, project analysis, file list, collections, central view, code panel, excerpts, and status bar. Press a number twice to move to the end of that area. Press **0** twice to reach the end of the toolbar. Open **Keyboard help** for shortcuts. Number shortcuts are disabled in text-entry controls; the read-only document field still accepts code-letter shortcuts when text is selected.

Controls have visible focus, semantic labels, and live status announcements. Each document's caret position is saved when you move through the text. Use **Skip to reading area** to bypass the project panel.

## Scope and limitations

This is a browser prototype, not yet a Tauri desktop application; IndexedDB is the current local database, and a SQLite/Rust desktop backend is future work. Data does not sync between devices or browsers and is not backed up automatically. Text import does not OCR PDFs or images. Zotero support is a manual, one-way citation-metadata import/refresh; attachments, full-text synchronization, and outgoing Zotero changes are not implemented. Audio/video, collaboration, undo/redo, AI analysis, and multiple projects are future work. See [PRODUCT_BRIEF.md](PRODUCT_BRIEF.md) for scope, assumptions, and product decisions to research.
