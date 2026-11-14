const STORAGE_KEY = "accessible-qdas.v1";
const codeColors = ["#9b3b20", "#3158a5", "#24734c", "#8b4b91", "#966200", "#167486"];

const documents = [
  {
    id: "interview-maya",
    title: "Interview with Maya",
    collection: "Interviews",
    folder: "Transcripts",
    collections: ["Interviews", "Access and inclusion"],
    description: "Participant interview · 12 October · Sample transcript",
    paragraphs: [
      "Interviewer: Could you tell me about a time you felt especially welcome in a new place?",
      "Maya: The first week at the community garden, someone showed me where the tools were and remembered my name the next time I came. It was a small thing, but I stopped feeling like a visitor.",
      "Interviewer: What made it easier to keep coming back?",
      "Maya: Knowing there would be someone to work alongside. We shared tips while we planted, and I began to feel responsible for my little corner of the garden.",
      "Interviewer: Did anything make participation more difficult?",
      "Maya: The meeting notes were only posted as a photo of a whiteboard. I couldn't read them on my phone, so I had to ask a friend what I had missed."
    ]
  },
  {
    id: "field-notes",
    title: "Community garden notes",
    collection: "Field notes",
    folder: "Observations",
    collections: ["Fieldwork", "Access and inclusion"],
    description: "Observation notes · 14 October · Sample fieldwork",
    paragraphs: [
      "Several volunteers arrive before the scheduled start time. Returning members greet one another by name and begin setting out tools.",
      "A new volunteer pauses at the entrance and looks around. Another participant invites them to join the watering group and explains the shared task.",
      "The group checks a handwritten planting plan together. One volunteer reads the list aloud while another updates the board.",
      "At the end of the session, participants agree on a next meeting time. Two people exchange contact details so they can share the accessible digital notes."
    ]
  }
];

const initialCodes = [
  { id: "welcome", name: "Feeling welcomed" },
  { id: "peer-support", name: "Peer support" },
  { id: "access-barrier", name: "Access barriers" }
];

const elements = {
  documentCount: document.querySelector("#document-count"),
  collectionList: document.querySelector("#collection-list"),
  documentSearch: document.querySelector("#document-search"),
  readingHeading: document.querySelector("#reading-heading"),
  collectionLabel: document.querySelector("#collection-label"),
  documentDescription: document.querySelector("#document-description"),
  readingArea: document.querySelector("#reading-area"),
  codeCount: document.querySelector("#code-count"),
  codeSelect: document.querySelector("#code-select"),
  codeList: document.querySelector("#code-list"),
  excerptList: document.querySelector("#excerpt-list"),
  excerptCount: document.querySelector("#excerpt-count"),
  statusMessage: document.querySelector("#status-message"),
  readingPosition: document.querySelector("#reading-position"),
  codingForm: document.querySelector("#coding-form"),
  commentInput: document.querySelector("#comment-input"),
  newCodeForm: document.querySelector("#new-code-form"),
  newCodeName: document.querySelector("#new-code-name"),
  contrastToggle: document.querySelector("#contrast-toggle")
};

function createInitialState() {
  return {
    selectedDocumentId: documents[0].id,
    codes: initialCodes.map((code, index) => ({ ...code, color: codeColors[index % codeColors.length] })),
    annotations: [],
    fontSize: 1.125,
    highContrast: false,
    readingPositions: {}
  };
}

function loadState() {
  try {
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (!savedState) return createInitialState();
    const parsedState = JSON.parse(savedState);
    if (!Array.isArray(parsedState.codes) || !Array.isArray(parsedState.annotations)) {
      throw new Error("Saved project data has an unexpected format.");
    }
    return {
      ...createInitialState(),
      ...parsedState,
      codes: parsedState.codes
        .filter((code) => typeof code.id === "string" && typeof code.name === "string")
        .map((code, index) => ({
          ...code,
          color: /^#[\da-f]{6}$/i.test(code.color || "")
            ? code.color
            : codeColors[index % codeColors.length]
        })),
      annotations: parsedState.annotations.filter((item) =>
        typeof item.id === "string" &&
        typeof item.documentId === "string" &&
        typeof item.paragraphIndex === "number" &&
        typeof item.text === "string" &&
        typeof item.codeId === "string"
      ),
      readingPositions: parsedState.readingPositions || {}
    };
  } catch (error) {
    setStatus(`Saved project data could not be loaded: ${error.message} Starting a fresh sample project.`);
    return createInitialState();
  }
}

let state = loadState();
let activeCodeFilter = null;
let lastSelection = null;
let projectView = "files";
let codeSuggestionId = null;
let codePrefix = "";
let lastCodeKeyTime = 0;
let lastNavigationKey = "";
let lastNavigationTime = 0;

const isTextEntry = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

function visibleDocuments() {
  const query = elements.documentSearch.value.trim().toLocaleLowerCase();
  return documents.filter((item) =>
    `${item.title} ${item.collection} ${item.folder} ${item.collections.join(" ")} ${item.description}`
      .toLocaleLowerCase().includes(query)
  );
}

function setStatus(message) {
  elements.statusMessage.textContent = message;
}

function saveState(message = "Changes saved in this browser.") {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    if (message) setStatus(message);
  } catch (error) {
    setStatus(`Could not save your project in this browser: ${error.message}`);
  }
}

function currentDocument() {
  return documents.find((item) => item.id === state.selectedDocumentId) || documents[0];
}

function codeById(codeId) {
  return state.codes.find((code) => code.id === codeId);
}

function annotationsForParagraph(documentId, paragraphIndex) {
  return state.annotations.filter((item) =>
    item.documentId === documentId && item.paragraphIndex === paragraphIndex
  );
}

function renderDocumentList() {
  const filteredDocuments = visibleDocuments();
  elements.documentCount.textContent = String(filteredDocuments.length);
  elements.collectionList.replaceChildren();

  if (filteredDocuments.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No matching files.";
    elements.collectionList.append(empty);
    return;
  }

  const groupedDocuments = new Map();
  for (const item of filteredDocuments) {
    const groups = projectView === "files" ? [item.folder] : item.collections;
    for (const group of groups) {
      const groupDocuments = groupedDocuments.get(group) || [];
      groupDocuments.push(item);
      groupedDocuments.set(group, groupDocuments);
    }
  }
  const heading = document.querySelector("#project-view-heading");
  heading.textContent = projectView === "files" ? "Files" : "Collections";

  for (const [groupName, groupDocuments] of groupedDocuments) {
    const details = document.createElement("details");
    details.open = true;
    const summary = document.createElement("summary");
    summary.textContent = groupName;
    const list = document.createElement("ul");
    list.className = "document-list";
    list.setAttribute("aria-label", `${groupName} documents`);

    for (const item of groupDocuments) {
      const listItem = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = item.title;
      if (item.id === state.selectedDocumentId) button.setAttribute("aria-current", "page");
      button.addEventListener("click", () => selectDocument(item.id));
      listItem.append(button);
      list.append(listItem);
    }

    details.append(summary, list);
    elements.collectionList.append(details);
  }
}

function renderCodedParagraph(paragraph, annotations) {
  const validAnnotations = annotations
    .filter((item) => item.start >= 0 && item.end <= paragraph.length && item.end > item.start)
    .sort((a, b) => a.start - b.start);
  if (validAnnotations.length === 0) return document.createTextNode(paragraph);

  const boundaries = new Set([0, paragraph.length]);
  for (const annotation of validAnnotations) {
    boundaries.add(annotation.start);
    boundaries.add(annotation.end);
  }
  const points = [...boundaries].sort((a, b) => a - b);
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const text = paragraph.slice(start, end);
    const activeAnnotations = validAnnotations.filter((item) => item.start < end && item.end > start);
    if (activeAnnotations.length === 0) {
      fragment.append(document.createTextNode(text));
      continue;
    }

    const mark = document.createElement("mark");
    const names = activeAnnotations.map((item) => codeById(item.codeId)?.name).filter(Boolean);
    mark.textContent = text;
    mark.title = `Coded as ${names.join(", ")}`;
    mark.dataset.annotationIds = activeAnnotations.map((item) => item.id).join(" ");
    const annotationColor = codeById(activeAnnotations[0].codeId)?.color;
    if (annotationColor) mark.style.setProperty("--annotation-color", annotationColor);
    fragment.append(mark);
  }
  return fragment;
}

function renderReadingArea() {
  const item = currentDocument();
  const savedPosition = state.readingPositions[item.id] ?? 0;
  elements.readingHeading.textContent = item.title;
  elements.collectionLabel.textContent = item.collection.toLocaleUpperCase();
  elements.documentDescription.textContent = item.description;
  elements.readingArea.replaceChildren();

  item.paragraphs.forEach((text, index) => {
    const paragraph = document.createElement("p");
    paragraph.tabIndex = 0;
    paragraph.dataset.paragraphIndex = String(index);
    paragraph.setAttribute("aria-current", index === savedPosition ? "location" : "false");
    paragraph.append(renderCodedParagraph(text, annotationsForParagraph(item.id, index)));
    paragraph.addEventListener("focus", () => setReadingPosition(index, false));
    paragraph.addEventListener("click", () => setReadingPosition(index, false));
    elements.readingArea.append(paragraph);
  });

  renderDocumentSearchResults();
  updateReadingPositionText();
}

function renderDocumentSearchResults() {
  const query = document.querySelector("#document-text-search").value.trim().toLocaleLowerCase();
  const resultList = document.querySelector("#document-search-results");
  resultList.replaceChildren();
  if (!query) return;

  const matches = currentDocument().paragraphs
    .map((text, index) => ({ text, index }))
    .filter((paragraph) => paragraph.text.toLocaleLowerCase().includes(query));
  if (matches.length === 0) {
    const empty = document.createElement("p");
    empty.className = "subtle-copy";
    empty.textContent = "No matching passages in this document.";
    resultList.append(empty);
    return;
  }

  for (const match of matches) {
    const button = document.createElement("button");
    button.type = "button";
    const excerpt = match.text.length > 150 ? `${match.text.slice(0, 147)}…` : match.text;
    button.textContent = `Paragraph ${match.index + 1}: ${excerpt}`;
    button.addEventListener("click", () => setReadingPosition(match.index, true));
    resultList.append(button);
  }
}

function renderCodebook() {
  elements.codeCount.textContent = String(state.codes.length);
  elements.codeList.replaceChildren();
  elements.codeSelect.replaceChildren();
  const codeQuery = document.querySelector("#code-search").value.trim().toLocaleLowerCase();

  const allOption = document.createElement("option");
  allOption.value = "";
  allOption.textContent = state.codes.length ? "Choose a code…" : "Add a code first";
  allOption.disabled = true;
  allOption.selected = true;
  elements.codeSelect.append(allOption);

  state.codes.forEach((code) => {
    const option = document.createElement("option");
    option.value = code.id;
    option.textContent = code.name;
    elements.codeSelect.append(option);
  });

  state.codes.filter((code) => code.name.toLocaleLowerCase().includes(codeQuery)).forEach((code, index) => {
    const count = state.annotations.filter((item) => item.codeId === code.id).length;
    const row = document.createElement("div");
    row.className = "code-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-entry";
    button.setAttribute("aria-pressed", activeCodeFilter === code.id ? "true" : "false");
    button.setAttribute("aria-label", `${code.name}, ${count} ${count === 1 ? "excerpt" : "excerpts"}`);
    const swatch = document.createElement("span");
    swatch.className = "code-swatch";
    const color = code.color || codeColors[index % codeColors.length];
    swatch.style.backgroundColor = color;
    swatch.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    name.className = "code-name";
    name.textContent = code.name;
    const total = document.createElement("span");
    total.className = "code-total";
    total.textContent = String(count);
    button.append(swatch, name, total);
    button.addEventListener("click", () => {
      activeCodeFilter = activeCodeFilter === code.id ? null : code.id;
      renderCodebook();
    });
    const colorLabel = document.createElement("label");
    colorLabel.className = "code-color-label";
    colorLabel.textContent = `Color for ${code.name}`;
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = color;
    colorInput.setAttribute("aria-label", `Color for ${code.name}`);
    colorInput.addEventListener("change", () => {
      code.color = colorInput.value;
      swatch.style.backgroundColor = code.color;
      saveState(`Updated the color for ${code.name}.`);
      renderReadingArea();
    });
    colorLabel.append(colorInput);
    row.append(button, colorLabel);
    elements.codeList.append(row);
  });

  if (elements.codeList.children.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No matching codes.";
    elements.codeList.append(empty);
  }

  renderExcerpts();
}

function renderExcerpts() {
  elements.excerptList.replaceChildren();
  const matchingAnnotations = state.annotations.filter((item) =>
    !activeCodeFilter || item.codeId === activeCodeFilter
  );
  const selectedCode = codeById(activeCodeFilter);
  elements.excerptCount.textContent = selectedCode ? selectedCode.name : "All codes";

  if (matchingAnnotations.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = activeCodeFilter
      ? "No excerpts use this code yet. Select text and apply the code to add one."
      : "Coded passages and their comments will appear here.";
    elements.excerptList.append(empty);
    return;
  }

  matchingAnnotations.forEach((annotation) => {
    const source = documents.find((item) => item.id === annotation.documentId);
    const code = codeById(annotation.codeId);
    if (!source || !code) return;
    const card = document.createElement("article");
    card.className = "excerpt-card";
    const quote = document.createElement("blockquote");
    quote.textContent = `“${annotation.text}”`;
    const meta = document.createElement("p");
    meta.className = "excerpt-meta";
    meta.textContent = `${code.name} · ${source.title}`;
    const actions = document.createElement("div");
    actions.className = "excerpt-actions";
    const jump = document.createElement("button");
    jump.type = "button";
    jump.textContent = "Go to passage";
    jump.addEventListener("click", () => {
      if (state.selectedDocumentId !== annotation.documentId) {
        state.selectedDocumentId = annotation.documentId;
        lastSelection = null;
        renderAll();
      }
      setReadingPosition(annotation.paragraphIndex, true);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove excerpt coded ${code.name}: ${annotation.text}`);
    remove.addEventListener("click", () => {
      state.annotations = state.annotations.filter((item) => item.id !== annotation.id);
      saveState("Coded excerpt removed.");
      renderAll();
    });
    actions.append(jump, remove);
    card.append(quote, meta);

    if (annotation.comment) {
      const comment = document.createElement("p");
      comment.className = "excerpt-comment";
      comment.textContent = `Comment: ${annotation.comment}`;
      card.append(comment);
    }
    card.append(actions);
    elements.excerptList.append(card);
  });
}

function updateReadingPositionText() {
  const item = currentDocument();
  const position = (state.readingPositions[item.id] ?? 0) + 1;
  elements.readingPosition.textContent = `Paragraph ${position} of ${item.paragraphs.length}`;
  document.querySelectorAll(".reading-navigation button").forEach((button) => {
    button.disabled = button.id === "previous-paragraph" ? position <= 1 : position >= item.paragraphs.length;
  });
}

function setReadingPosition(index, focus) {
  const item = currentDocument();
  const clampedIndex = Math.max(0, Math.min(index, item.paragraphs.length - 1));
  state.readingPositions[item.id] = clampedIndex;
  elements.readingArea.querySelectorAll("p").forEach((paragraph, paragraphIndex) => {
    paragraph.setAttribute("aria-current", paragraphIndex === clampedIndex ? "location" : "false");
  });
  updateReadingPositionText();
  saveState(focus ? "Reading position saved." : "");
  if (focus) {
    const paragraph = elements.readingArea.querySelector(`[data-paragraph-index="${clampedIndex}"]`);
    paragraph?.focus();
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    paragraph?.scrollIntoView({ block: "center", behavior });
  }
}

function getNavigationTargets(key) {
  const targetMap = {
    "0": ".toolbar button",
    "1": "#reading-area > p",
    "2": "#code-list button, #new-code-name",
    "4": "#collection-list .document-list button",
    "5": "#collection-list > details > summary, #collection-list .document-list button",
    "6": "#reading-area > p",
    "7": "#code-list button, #new-code-name",
    "8": "#excerpt-list button",
    "9": "footer.statusbar p"
  };
  return [...document.querySelectorAll(targetMap[key] || "")].filter((element) => !element.disabled);
}

function focusNavigationTarget(key, moveToEnd = false) {
  if (key === "4" && projectView !== "files") {
    projectView = "files";
    document.querySelector("#files-view-button").setAttribute("aria-pressed", "true");
    document.querySelector("#collections-view-button").setAttribute("aria-pressed", "false");
    renderDocumentList();
  }
  if (key === "5" && projectView !== "collections") {
    projectView = "collections";
    renderDocumentList();
    document.querySelector("#files-view-button").setAttribute("aria-pressed", "false");
    document.querySelector("#collections-view-button").setAttribute("aria-pressed", "true");
  }
  if (key === "0") {
    const toolbarButtons = [...document.querySelectorAll(".toolbar button")];
    toolbarButtons[moveToEnd ? toolbarButtons.length - 1 : 0]?.focus();
    return;
  }
  const targets = getNavigationTargets(key);
  if (key === "1" || key === "6") {
    const index = state.readingPositions[currentDocument().id] ?? 0;
    const readingParagraphs = getNavigationTargets(key);
    (moveToEnd ? readingParagraphs.at(-1) : readingParagraphs[index])?.focus();
    return;
  }
  (moveToEnd ? targets.at(-1) : targets[0])?.focus();
}

function handleCodeShortcut(event) {
  if (!lastSelection || !/^[a-z]$/i.test(event.key)) return false;
  event.preventDefault();
  const letter = event.key.toLocaleLowerCase();
  const now = Date.now();
  if (now - lastCodeKeyTime > 1200) {
    codePrefix = "";
    codeSuggestionId = null;
  }
  lastCodeKeyTime = now;
  const repeatedInitial = codePrefix.length === 1 && codePrefix === letter;
  const nextPrefix = repeatedInitial ? letter : `${codePrefix}${letter}`;
  let matches = state.codes.filter((code) => code.name.toLocaleLowerCase().startsWith(nextPrefix));
  if (matches.length === 0 && !repeatedInitial) {
    codePrefix = letter;
    matches = state.codes.filter((code) => code.name.toLocaleLowerCase().startsWith(letter));
  } else {
    codePrefix = nextPrefix;
  }
  if (matches.length === 0) {
    setStatus(`No code starts with “${codePrefix}”. Type another letter to search.`);
    codeSuggestionId = null;
    return true;
  }

  const currentIndex = matches.findIndex((code) => code.id === codeSuggestionId);
  const suggestion = matches[repeatedInitial ? (currentIndex + 1) % matches.length : 0];
  codeSuggestionId = suggestion.id;
  elements.codeSelect.value = suggestion.id;
  setStatus(`Suggested code: ${suggestion.name}. Press Enter to apply or Escape to cancel.`);
  return true;
}

function selectDocument(documentId) {
  state.selectedDocumentId = documentId;
  lastSelection = null;
  codeSuggestionId = null;
  codePrefix = "";
  document.querySelector("#document-text-search").value = "";
  saveState(`Opened ${currentDocument().title}.`);
  renderAll();
}

function addAnnotation(selection, codeId) {
  const code = codeById(codeId);
  if (!code) {
    setStatus("Choose a code before applying it.");
    return false;
  }
  state.annotations.push({
    id: globalThis.crypto?.randomUUID?.() || `excerpt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    ...selection,
    codeId,
    comment: elements.commentInput.value.trim()
  });
  elements.commentInput.value = "";
  saveState(`Coded “${selection.text}” as ${code.name}.`);
  renderAll();
  return true;
}

function renderAll() {
  renderDocumentList();
  renderReadingArea();
  renderCodebook();
  document.documentElement.style.setProperty("--reading-size", `${state.fontSize}rem`);
  document.body.classList.toggle("high-contrast", state.highContrast);
  elements.contrastToggle.setAttribute("aria-pressed", String(state.highContrast));
}

function captureSelection() {
  const selection = document.getSelection();
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
  const range = selection.getRangeAt(0);
  const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE
  ? range.startContainer
  : range.startContainer.parentElement;
  const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE
  ? range.endContainer
  : range.endContainer.parentElement;
  const startParagraph = startElement?.closest("#reading-area p");
  const endParagraph = endElement?.closest("#reading-area p");
  if (!startParagraph || startParagraph !== endParagraph) {
    lastSelection = null;
    setStatus("Select text within a single paragraph to code it.");
    return;
  }

  const offsetRange = document.createRange();
  offsetRange.selectNodeContents(startParagraph);
  offsetRange.setEnd(range.startContainer, range.startOffset);
  const start = offsetRange.toString().length;
  const text = selection.toString();
  const selectedText = text.trim();
  if (!selectedText) return;
  const leadingSpaceCount = text.length - text.trimStart().length;
  lastSelection = {
    documentId: currentDocument().id,
    paragraphIndex: Number(startParagraph.dataset.paragraphIndex),
    start: start + leadingSpaceCount,
    end: start + leadingSpaceCount + selectedText.length,
    text: selectedText
  };
  setStatus(`Selected text: ${selectedText}`);
}

elements.documentSearch.addEventListener("input", renderDocumentList);
elements.documentSearch.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    elements.documentSearch.value = "";
    renderDocumentList();
  } else if (event.key === "ArrowDown" && visibleDocuments().length > 0) {
    event.preventDefault();
    document.querySelector("#collection-list .document-list button")?.focus();
  } else if (event.key === "Enter") {
    const firstResult = document.querySelector("#collection-list .document-list button");
    if (firstResult) {
      event.preventDefault();
      firstResult.focus();
    }
  }
});

elements.collectionList.addEventListener("keydown", (event) => {
  if (event.target instanceof HTMLElement && event.target.matches("summary")) {
    const group = event.target.parentElement;
    if (event.key === "ArrowRight" && group instanceof HTMLDetailsElement && !group.open) {
      group.open = true;
      event.preventDefault();
      return;
    }
    if (event.key === "ArrowLeft" && group instanceof HTMLDetailsElement && group.open) {
      group.open = false;
      event.preventDefault();
      return;
    }
  }
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  const results = [...elements.collectionList.querySelectorAll(".document-list button")];
  const index = results.indexOf(document.activeElement);
  const nextIndex = event.key === "ArrowDown"
    ? Math.min(results.length - 1, index + 1)
    : Math.max(0, index - 1);
  if (index >= 0 && results[nextIndex]) {
    event.preventDefault();
    results[nextIndex].focus();
  }
});

document.querySelector("#document-text-search").addEventListener("input", renderDocumentSearchResults);
document.querySelector("#document-text-search").addEventListener("keydown", (event) => {
  const results = [...document.querySelectorAll("#document-search-results button")];
  if (event.key === "ArrowDown" && results.length) {
    event.preventDefault();
    results[0].focus();
  } else if (event.key === "Enter" && results.length) {
    event.preventDefault();
    results[0].focus();
  }
});
document.querySelector("#document-search-results").addEventListener("keydown", (event) => {
  if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
  const results = [...document.querySelectorAll("#document-search-results button")];
  const index = results.indexOf(document.activeElement);
  const nextIndex = event.key === "ArrowDown"
    ? Math.min(results.length - 1, index + 1)
    : Math.max(0, index - 1);
  if (index >= 0 && results[nextIndex]) {
    event.preventDefault();
    results[nextIndex].focus();
  }
});

document.querySelector("#files-view-button").addEventListener("click", () => {
  projectView = "files";
  document.querySelector("#files-view-button").setAttribute("aria-pressed", "true");
  document.querySelector("#collections-view-button").setAttribute("aria-pressed", "false");
  renderDocumentList();
});
document.querySelector("#collections-view-button").addEventListener("click", () => {
  projectView = "collections";
  document.querySelector("#files-view-button").setAttribute("aria-pressed", "false");
  document.querySelector("#collections-view-button").setAttribute("aria-pressed", "true");
  renderDocumentList();
});

document.addEventListener("selectionchange", captureSelection);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && codeSuggestionId) {
    codeSuggestionId = null;
    codePrefix = "";
    lastSelection = null;
    document.getSelection()?.removeAllRanges();
    setStatus("Code assignment canceled.");
    event.preventDefault();
    return;
  }
  if (event.key === "Enter" && codeSuggestionId && lastSelection && !isTextEntry(event.target)) {
    const selection = lastSelection;
    const codeId = codeSuggestionId;
    codeSuggestionId = null;
    codePrefix = "";
    if (addAnnotation(selection, codeId)) lastSelection = null;
    event.preventDefault();
    return;
  }
  if (isTextEntry(event.target) || shortcutsDialog.open) return;
  if (event.target instanceof HTMLElement && event.target.matches("#reading-area > p") &&
      ["ArrowUp", "ArrowDown"].includes(event.key)) {
    const position = state.readingPositions[currentDocument().id] ?? 0;
    setReadingPosition(position + (event.key === "ArrowDown" ? 1 : -1), true);
    event.preventDefault();
    return;
  }
  if (handleCodeShortcut(event)) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key.toLocaleLowerCase() === "f") {
    event.preventDefault();
    elements.documentSearch.focus();
    return;
  }
  if (!["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"].includes(event.key)) return;
  if (event.key === "3") {
    setStatus("Shortcut 3 is reserved for a future view.");
    event.preventDefault();
    return;
  }
  const now = Date.now();
  const twice = lastNavigationKey === event.key && now - lastNavigationTime < 650;
  lastNavigationKey = event.key;
  lastNavigationTime = now;
  focusNavigationTarget(event.key, twice);
  event.preventDefault();
});

elements.codingForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!lastSelection || lastSelection.documentId !== currentDocument().id) {
    setStatus("Select text in one paragraph before applying a code.");
    return;
  }
  const selection = lastSelection;
  if (addAnnotation(selection, elements.codeSelect.value)) {
    lastSelection = null;
    codeSuggestionId = null;
    codePrefix = "";
  }
});

document.querySelector("#code-paragraph").addEventListener("click", () => {
  const paragraphIndex = state.readingPositions[currentDocument().id] ?? 0;
  const text = currentDocument().paragraphs[paragraphIndex];
  addAnnotation({
    documentId: currentDocument().id,
    paragraphIndex,
    start: 0,
    end: text.length,
    text
  }, elements.codeSelect.value);
});

elements.newCodeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = elements.newCodeName.value.trim();
  if (!name) {
    setStatus("Enter a name for the new code.");
    return;
  }
  if (state.codes.some((code) => code.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    setStatus(`A code named “${name}” already exists.`);
    return;
  }
  state.codes.push({ id: `code-${Date.now()}`, name });
  elements.newCodeName.value = "";
  saveState(`Added code ${name}.`);
  renderAll();
});

document.querySelector("#previous-paragraph").addEventListener("click", () => {
  setReadingPosition((state.readingPositions[currentDocument().id] ?? 0) - 1, true);
});
document.querySelector("#next-paragraph").addEventListener("click", () => {
  setReadingPosition((state.readingPositions[currentDocument().id] ?? 0) + 1, true);
});

document.querySelector("#decrease-text").addEventListener("click", () => {
  state.fontSize = Math.max(0.9, Math.round((state.fontSize - 0.1) * 100) / 100);
  renderAll();
  saveState(`Reading text size set to ${Math.round(state.fontSize * 16)} pixels.`);
});
document.querySelector("#increase-text").addEventListener("click", () => {
  state.fontSize = Math.min(1.8, Math.round((state.fontSize + 0.1) * 100) / 100);
  renderAll();
  saveState(`Reading text size set to ${Math.round(state.fontSize * 16)} pixels.`);
});
elements.contrastToggle.addEventListener("click", () => {
  state.highContrast = !state.highContrast;
  renderAll();
  saveState(state.highContrast ? "High contrast enabled." : "High contrast disabled.");
});

const shortcutsDialog = document.querySelector("#shortcuts-dialog");
document.querySelector("#shortcuts-button").addEventListener("click", () => shortcutsDialog.showModal());
document.querySelector("#close-shortcuts").addEventListener("click", () => shortcutsDialog.close());
document.querySelector("#code-search").addEventListener("input", renderCodebook);

renderAll();
