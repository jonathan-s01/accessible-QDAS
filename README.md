# Accessible QDAS

Accessible QDAS is a screen-reader-friendly prototype for reading and coding qualitative research. It includes sample interview and field-note documents, a project file and collections browser with search, a codebook, coded excerpts with optional comments, and saved reading position. See [PRODUCT_BRIEF.md](PRODUCT_BRIEF.md) for the full product concept and longer-term requirements.

## Run the prototype

No build step or package installation is required. From the repository directory, start a local web server:

```sh
python3 -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in a browser. A local server lets the browser consistently retain project data in `localStorage`; data is stored in that browser on that device.

## Use it

1. Switch between **Files** (each document listed once under its folder) and **Collections** (documents can appear in more than one group). Search filters both views.
2. Press **F** to focus project search. Use Up/Down to navigate results; press Enter to focus a result and Enter again to open it. Left and Right expand and collapse groups.
3. **Continuous text** is the default reading mode. The read-only text field behaves like a normal text area: it cannot be edited; use arrow keys to move its caret, including Up/Down by visual line, and hold Shift with the arrows to select. **Paragraphs** is an optional view with separately focusable paragraphs.
4. With text selected, type a code's first letter; type more letters to narrow matches or repeat the initial to cycle through matching codes. Press Enter to apply the suggested code or Escape to cancel. You can also choose a code in the menu and activate **Code selected text**; optionally add a comment.
5. Add codes with **Add a code**; use the color swatch beside each code to customize its highlight. Choose a code to filter excerpts. **Go to passage** opens its source and returns to the paragraph; **Remove** removes that coded excerpt.
6. Use **A−**, **A+**, and **High contrast** to adjust the reading view. Reading position and changes are saved automatically.

Number keys **0, 1, 2, 4–9** navigate to the toolbar, reader, analysis/code panel, file list, collections, excerpts, and status bar. Press a number twice to move to the end of that area. Press **0** twice to reach the end of the toolbar. Open **Keyboard help** for the in-app shortcut list. Number shortcuts are disabled in text-entry controls; the read-only document field still accepts code-letter shortcuts when text is selected.

Controls have visible focus, semantic labels, and live status announcements. Each document's caret position is saved when you move through the text. Use **Skip to reading area** to bypass the project panel.

## Scope and limitations

This is a focused browser prototype, not yet a Tauri desktop application. It has no Rust backend or SQLite database; saved data uses browser `localStorage` and does not sync between devices or browsers. The included documents are starter examples. Import/export, OCR, document editing, Zotero, audio/video, collaboration, undo/redo, and AI analysis are future work.
