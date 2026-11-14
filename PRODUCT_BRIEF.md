# Accessible QDAS: Product Brief

## Vision

Accessible QDAS is cross-platform qualitative data analysis software designed to make research reading and analysis—including coding interview data—work for blind and partially sighted people. It should be completely screen-reader-friendly and visually customizable for a wide range of vision levels. These accessibility features should also support people with cognitive and physical disabilities, including people using remote hardware.

The software should grow into a capable analysis tool, with collaboration and project sharing as future goals. Accessibility, keyboard operation, clear icons, and user control are core requirements, not add-ons.

## Product principles

- Make every workflow operable by keyboard and compatible with screen readers.
- Make the interface visually customizable, including themes, contrast, zoom, and reading text.
- Support efficient reading and analysis with clear focus, reading position, and feedback.
- Keep windows and panels resizable; support multiple projects and documents.
- Build for cross-platform downloadable desktop use. A browser version may be possible, but is not the primary product goal.
- Preserve a path to collaboration, sharing, and powerful analysis as the product grows.

## Main window

### Top toolbar

Provide common project actions, including save, new, and import; buttons for frequently forgotten keyboard shortcuts, such as creating a code; view controls; zoom and font-size controls; and other relevant actions. The toolbar may change based on the current context.

### Left project panel

Provide two ways to browse project material:

- **Files:** each file appears in one place and can be organized into nested folders.
- **Collections:** a file may belong to multiple collections and nested subcollections.

Folders and collection layers can be expanded or collapsed. A search field sits at the top. Pressing **F** focuses it; arrow keys navigate results and Enter opens a selected document or section. Left and Right expand and collapse tree layers.

Provide keyboard shortcuts for switching between Files and Collections, creating folders or collections, importing and exporting, viewing file information, and renaming files.

Imported documents without text should be OCRed. Imported content should be made accessible, including headings. When a table of contents is detected, expose document sections in the tree so a user can jump directly to a section. Document editing should allow correction of OCR errors and headings.

Support Zotero library import or project attachment to a Zotero library, with optional synchronization of articles, tags, and related information.

Audio and video files should also be importable; their reading and coding interface can differ from text while preserving the same core analysis workflow.

### Middle reading and coding panel

This is the primary reading and analysis workspace. In its continuous-text view, navigation should behave like a read-only text field: use normal caret movement by character, word, and visual line, with Shift+Arrow selection and screen-reader text navigation. Also offer an optional paragraph-by-paragraph view for people who prefer separately focusable passages. Both views share reading position and coding. Support navigation by sentence and section as well. Continuous reading can be started and paused with Space, with the current word or sentence highlighted to show reading position.

Use ordinary keyboard selection commands (for example Shift+Arrow) to select a passage. Apply a code to selected text, and optionally attach a comment or other annotations. Text can also be copied.

Code assignment should be fast from the keyboard:

- Codes can be assigned shortcut letters.
- A new code defaults to its first letter when available.
- With text selected, typing a code letter suggests that code. Repeating the letter cycles through codes with that initial; typing more letters narrows the match.
- Enter applies the suggested code; Escape cancels.
- Provide a shortcut to search and choose from all codes.

Codes and comments can have user-assigned colors. Coded passages may be lightly colored, while retaining a non-color indication for accessibility. Provide shortcuts to navigate among codes and jump to their passages.

Include document search. Remember each document's codes and reading position when switching documents. Support multiple open documents from the same project with easy switching between them in any view.

Provide a distinct but consistent interface for audio and video coding, with future consideration for linking transcript passages to audio or video positions.

### Right code organization panel

In reading and coding mode, show codes relevant to the open article and the excerpts assigned to each code. Provide code search and controls to rename codes, edit colors, add code notes, group codes, and arrange them hierarchically. Allow users to review excerpts, combine codes, and move passages between codes.

Provide a comments mode. Search should apply to the currently focused content or view.

In analysis mode, allow review of coded excerpts across multiple articles to support broader comparison and synthesis.

### Bottom status bar

Show the current document title, quick access to its notes, the current reading position, and other useful status information.

## Navigation and accessibility

Keyboard navigation should be available throughout the application. Number keys are primary window-navigation controls when focus is not in a text field:

- **0:** focus the start of the toolbar; pressing it twice moves to the toolbar's end.
- **1:** reading view.
- **2:** analysis view.
- **3:** reserved for a future window or mode.
- **4–8:** focus the relevant view or window for the active mode (for example, **6** is the central document in reading mode).
- **9:** bottom toolbar/status bar.

Pressing a window's number again moves the screen-reader cursor or focus to the end of that window. Each view also has its own shortcuts. Provide a learning mode and a complete, discoverable shortcut list.

Offer clear focus and screen-reader announcements. Visual presentation should be adaptable for different vision needs. Settings should include themes and contrast, reading and voice preferences, and shortcut customization. Consider configurable audio cues for codes and windows. Touch gestures for tablets may be added later.

## Modes and settings

### Reading and coding mode

The default mode for reading source material, navigating passages, assigning codes, and adding comments.

### Analysis mode

An analysis-focused mode that may change the center panel, surrounding panels, and toolbar. It should make it efficient to review all codes and their source passages across articles. Additional analysis tools, potentially including AI-assisted tools, need further product discovery.

### Settings

Provide settings for keyboard shortcuts, Zotero integration, AI integration, themes and contrast, and reading and voice preferences. Determine whether spoken reading uses the screen-reader voice or a separate configurable voice.

## Projects and future capabilities

- Multiple projects in multiple windows.
- Multiple open articles from the same project with easy switching across views.
- Collaboration and sharing, potentially including cloud synchronization or a self-hosted server.
- OCR and accessible document import, Zotero synchronization, and audio/video analysis.
- AI-assisted analysis, after analysis workflows and user controls are defined.
- Undo and redo.
- Touch and tablet gestures.
- Integration with tools for accessible chart and graph reading.

## Technical direction

The suggested desktop stack is Tauri, with a JavaScript/HTML/CSS front end and Rust back end. SQLite is a likely choice for project and code storage; JSON may be used for simpler data. The application should be cross-platform and downloadable. A browser-hosted prototype is acceptable during early development.

## First prototype scope

Start with an accessible reader-and-coding workflow: sample documents, keyboard-friendly document navigation, text coding and comments, code and excerpt organization, saved reading position, visible focus, screen-reader labels and announcements, and adjustable reading text and contrast. Defer OCR/import, Zotero, media, collaboration, and AI analysis until the core workflow is established.
