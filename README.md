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
3. Focus a paragraph to set the reading position, or select text within one paragraph using the browser's selection commands. **Code current paragraph** is an alternative when you do not want to make a text selection.
4. Choose a code and optionally add a comment, then activate **Code current paragraph** or **Code selected text**. To code selected text by keyboard, type the first letter of a code; type more letters to narrow matches or repeat the initial to cycle. Press Enter to apply the suggestion or Escape to cancel.
5. Add codes with **Add a code**; use the color swatch beside each code to customize its highlight. Choose a code to filter excerpts. **Go to passage** opens its source and returns to the paragraph; **Remove** removes that coded excerpt.
6. Use **A−**, **A+**, and **High contrast** to adjust the reading view. Reading position and changes are saved automatically.

Number keys **0, 1, 2, 4–9** navigate to the toolbar, reader, analysis/code panel, file list, collections, excerpts, and status bar. Press a number twice to move to the end of that area. Press **0** twice to reach the end of the toolbar. Open **Keyboard help** for the in-app shortcut list. Number shortcuts are disabled in text-entry controls.

Controls have visible focus, semantic labels, and live status announcements. Paragraphs can receive keyboard focus; **Previous** and **Next** move through the document. Use **Skip to reading area** to bypass the project panel.

## Scope and limitations

This is a focused browser prototype, not yet a Tauri desktop application. It has no Rust backend or SQLite database; saved data uses browser `localStorage` and does not sync between devices or browsers. The included documents are starter examples. Import/export, OCR, document editing, Zotero, audio/video, collaboration, undo/redo, and AI analysis are future work.
