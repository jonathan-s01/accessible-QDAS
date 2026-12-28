const codeColors = ["#9b3b20", "#3158a5", "#24734c", "#8b4b91", "#966200", "#167486"];

const sampleDocuments = [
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
let documents = sampleDocuments;

const initialCodes = [
  { id: "welcome", name: "Feeling welcomed", note: "" },
  { id: "peer-support", name: "Peer support", note: "" },
  { id: "access-barrier", name: "Access barriers", note: "" }
];

const elements = {
  documentCount: document.querySelector("#document-count"),
  collectionList: document.querySelector("#collection-list"),
  documentSearch: document.querySelector("#document-search"),
  readingHeading: document.querySelector("#reading-heading"),
  collectionLabel: document.querySelector("#collection-label"),
  documentDescription: document.querySelector("#document-description"),
  readingArea: document.querySelector("#reading-area"),
  readingHighlight: document.querySelector("#reading-highlight"),
  readingControl: document.querySelector(".reading-control"),
  paragraphReadingArea: document.querySelector("#paragraph-reading-area"),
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
    version: 4,
    documents: sampleDocuments.map((item) => ({ ...item, paragraphs: [...item.paragraphs] })),
    selectedDocumentId: sampleDocuments[0].id,
    documentOrder: sampleDocuments.map((item) => item.id),
    openDocumentIds: [sampleDocuments[0].id],
    readingMode: "continuous",
    activeMode: "reading",
    analysisMethod: "code-frequency",
    analysisQuery: "",
    codes: initialCodes.map((code, index) => ({ ...code, color: codeColors[index % codeColors.length] })),
    annotations: [],
    fontSize: 1.125,
    highContrast: false,
    readingPositions: {}
  };
}

let state = createInitialState();
let activeCodeFilter = null;
let lastSelection = null;
let projectView = "files";
let codeSuggestionId = null;
let codePrefix = "";
let lastCodeKeyTime = 0;
let lastNavigationKey = "";
let lastNavigationTime = 0;
let editingCodeId = null;
let storageAvailable = false;
let saveTimeout = null;
let pendingSaveMessage = "";
let saveQueue = Promise.resolve();

const isTextEntry = (target) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches("input, textarea, select"));

function visibleDocuments() {
  const query = elements.documentSearch.value.trim().toLocaleLowerCase();
  return documents.filter((item) =>
    `${item.title} ${item.collection} ${item.folder} ${item.collections.join(" ")} ${item.description} ${item.paragraphs.join(" ")}`
      .toLocaleLowerCase().includes(query)
  );
}

function setStatus(message) {
  elements.statusMessage.textContent = message;
}

function saveState(message = "Changes saved in this browser.") {
  if (message) setStatus(storageAvailable ? `${message} Saving locally…` : `${message} Not saved.`);
  if (!storageAvailable) return;
  // A quiet save, such as a caret move, must not drop the message of one still waiting.
  if (message) pendingSaveMessage = message;
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(saveNow, 200);
}

function saveNow() {
  clearTimeout(saveTimeout);
  saveTimeout = null;
  const message = pendingSaveMessage;
  pendingSaveMessage = "";
  const snapshot = { ...state, version: 4, documents };
  saveQueue = saveQueue
    .then(() => window.QDASStorage.save(snapshot))
    .then(() => {
      if (message) setStatus(`${message} Saved on this device.`);
    })
    .catch((error) => {
      setStatus(`Could not save project data: ${error.message} Saving will be tried again at your next change.`);
    });
}

// Save a change made just before the window is closed or hidden.
function flushPendingSave() {
  if (saveTimeout !== null) saveNow();
}
window.addEventListener("pagehide", flushPendingSave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") flushPendingSave();
});

async function initializeProject() {
  try {
    const restored = await window.QDASStorage.load(createInitialState());
    const defaults = createInitialState();
    documents = Array.isArray(restored.documents)
      ? restored.documents.filter((item) =>
        item && typeof item.id === "string" &&
        typeof item.title === "string" &&
        Array.isArray(item.paragraphs) &&
        item.paragraphs.every((paragraph) => typeof paragraph === "string")
      )
      : defaults.documents;
    if (documents.length === 0) documents = defaults.documents;
    const documentIds = new Set(documents.map((item) => item.id));
    const documentOrder = Array.isArray(restored.documentOrder)
      ? [...new Set(restored.documentOrder.filter((id) => documentIds.has(id)))]
      : [];
    for (const item of defaults.documents) {
      if (documentIds.has(item.id) && !documentOrder.includes(item.id)) documentOrder.push(item.id);
    }
    for (const item of documents) {
      if (!documentOrder.includes(item.id)) documentOrder.push(item.id);
    }
    const orderIndex = new Map(documentOrder.map((id, index) => [id, index]));
    documents.sort((first, second) => orderIndex.get(first.id) - orderIndex.get(second.id));
    state = {
      ...defaults,
      ...restored,
      version: 4,
      documents,
      documentOrder,
      readingMode: restored.readingMode === "paragraphs" ? "paragraphs" : "continuous",
      activeMode: restored.activeMode === "analysis" ? "analysis" : "reading",
      analysisMethod: ["code-frequency", "document-matrix", "code-overlap"].includes(restored.analysisMethod)
        ? restored.analysisMethod
        : "code-frequency",
      analysisQuery: typeof restored.analysisQuery === "string" ? restored.analysisQuery : "",
      codes: (Array.isArray(restored.codes) ? restored.codes : defaults.codes)
        .filter((code) => typeof code.id === "string" && typeof code.name === "string")
        .map((code, index) => ({
          ...code,
          note: typeof code.note === "string" ? code.note : "",
          color: /^#[\da-f]{6}$/i.test(code.color || "")
            ? code.color
            : codeColors[index % codeColors.length]
        })),
      annotations: (Array.isArray(restored.annotations) ? restored.annotations : []).filter((item) =>
        typeof item.id === "string" &&
        typeof item.documentId === "string" &&
        typeof item.paragraphIndex === "number" &&
        typeof item.text === "string" &&
        typeof item.codeId === "string"
      ),
      readingPositions: restored.readingPositions && typeof restored.readingPositions === "object"
        ? restored.readingPositions
        : {}
    };
    if ((restored.version || 1) < 2) {
      for (const item of documents) {
        const paragraphIndex = state.readingPositions[item.id];
        if (typeof paragraphIndex === "number") state.readingPositions[item.id] = paragraphStart(item, paragraphIndex);
      }
      state.annotations = state.annotations.map((annotation) => {
        const item = documents.find((doc) => doc.id === annotation.documentId);
        if (!item || typeof annotation.globalStart === "number") return annotation;
        const start = paragraphStart(item, annotation.paragraphIndex) + annotation.start;
        return { ...annotation, globalStart: start, globalEnd: start + (annotation.end - annotation.start) };
      });
    }
    if (!documentIds.has(state.selectedDocumentId)) state.selectedDocumentId = documents[0].id;
    state.openDocumentIds = Array.isArray(restored.openDocumentIds)
      ? [...new Set(restored.openDocumentIds.filter((id) => documentIds.has(id)))]
      : [state.selectedDocumentId];
    if (!state.openDocumentIds.includes(state.selectedDocumentId)) {
      state.openDocumentIds.push(state.selectedDocumentId);
    }
    state.documents = documents;
    if (!(await window.QDASStorage.claimProject())) {
      renderAll();
      setStatus("This project is already open in another window, so changes made here will not be saved. Close the other window, then reload this page.");
      return;
    }
    await window.QDASStorage.save(state);
    storageAvailable = true;
    renderAll();
    setStatus("Project opened from on-device database.");
  } catch (error) {
    storageAvailable = false;
    renderAll();
    setStatus(`Project database could not be opened: ${error.message} The sample project is available temporarily; changes will not persist.`);
  }
}

function currentDocument() {
  return documents.find((item) => item.id === state.selectedDocumentId) || documents[0];
}

function documentText(item = currentDocument()) {
  return item.paragraphs.join("\n\n");
}

function paragraphStart(item, paragraphIndex) {
  return item.paragraphs.slice(0, Math.max(0, paragraphIndex)).reduce((total, text) => total + text.length + 2, 0);
}

function paragraphAtOffset(item, offset) {
  let start = 0;
  for (let index = 0; index < item.paragraphs.length; index += 1) {
    const end = start + item.paragraphs[index].length;
    if (offset <= end || index === item.paragraphs.length - 1) return { index, start, end };
    start = end + 2;
  }
  return { index: 0, start: 0, end: item.paragraphs[0].length };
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

function renderDocumentTabs() {
  const tabs = document.querySelector("#document-tabs");
  tabs.replaceChildren();
  for (const documentId of state.openDocumentIds) {
    const item = documents.find((candidate) => candidate.id === documentId);
    if (!item) continue;
    const tab = document.createElement("div");
    tab.className = "document-tab";
    const select = document.createElement("button");
    select.type = "button";
    select.className = "document-tab-select";
    select.textContent = item.title;
    select.title = item.title;
    select.setAttribute("aria-current", String(item.id === state.selectedDocumentId));
    select.addEventListener("click", () => selectDocument(item.id));
    const close = document.createElement("button");
    close.type = "button";
    close.className = "document-tab-close";
    close.textContent = "Close";
    close.setAttribute("aria-label", `Close ${item.title}`);
    close.disabled = state.openDocumentIds.length < 2;
    close.addEventListener("click", () => closeDocumentTab(item.id));
    tab.append(select, close);
    tabs.append(tab);
  }
}

function closeDocumentTab(documentId) {
  if (state.openDocumentIds.length < 2) return;
  const closedIndex = state.openDocumentIds.indexOf(documentId);
  state.openDocumentIds = state.openDocumentIds.filter((id) => id !== documentId);
  if (state.selectedDocumentId === documentId) {
    state.selectedDocumentId = state.openDocumentIds[Math.min(closedIndex, state.openDocumentIds.length - 1)];
    lastSelection = null;
  }
  renderAll();
  saveState(`Closed ${documents.find((item) => item.id === documentId)?.title || "document"}.`);
  const activeTab = [...document.querySelectorAll(".document-tab-select")]
    .find((button) => button.getAttribute("aria-current") === "true");
  activeTab?.focus();
}

function renderCodedText(text, annotations) {
  const validAnnotations = annotations
    .map((item) => ({
      ...item,
      start: item.globalStart ?? (paragraphStart(currentDocument(), item.paragraphIndex) + item.start),
      end: item.globalEnd ?? (paragraphStart(currentDocument(), item.paragraphIndex) + item.end)
    }))
    .filter((item) => item.start >= 0 && item.end <= text.length && item.end > item.start)
    .sort((a, b) => a.start - b.start);
  const boundaries = new Set([0, text.length]);
  for (const annotation of validAnnotations) {
    boundaries.add(annotation.start);
    boundaries.add(annotation.end);
  }
  const points = [...boundaries].sort((a, b) => a - b);
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const segmentText = text.slice(start, end);
    const activeAnnotations = validAnnotations.filter((item) => item.start < end && item.end > start);
    if (activeAnnotations.length === 0) {
      fragment.append(document.createTextNode(segmentText));
      continue;
    }

    const mark = document.createElement("mark");
    const names = activeAnnotations.map((item) => codeById(item.codeId)?.name).filter(Boolean);
    mark.textContent = segmentText;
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
  const text = documentText(item);
  const savedPosition = Math.min(state.readingPositions[item.id] ?? 0, text.length);
  elements.readingHeading.textContent = item.title;
  elements.collectionLabel.textContent = item.collection.toLocaleUpperCase();
  elements.documentDescription.textContent = item.description;
  const annotations = state.annotations.filter((annotation) => annotation.documentId === item.id);
  const continuous = state.readingMode === "continuous";
  elements.readingArea.hidden = !continuous;
  elements.readingHighlight.hidden = !continuous;
  elements.readingControl.hidden = !continuous;
  elements.paragraphReadingArea.hidden = continuous;
  document.querySelector("#continuous-mode-button").setAttribute("aria-pressed", String(continuous));
  document.querySelector("#paragraph-mode-button").setAttribute("aria-pressed", String(!continuous));

  if (continuous) {
    elements.readingArea.value = text;
    elements.readingArea.setSelectionRange(savedPosition, savedPosition);
    elements.readingHighlight.replaceChildren(renderCodedText(text, annotations));
    syncReadingOverlay();
  } else {
    elements.paragraphReadingArea.replaceChildren();
    item.paragraphs.forEach((paragraphText, index) => {
      const paragraph = document.createElement("p");
      const start = paragraphStart(item, index);
      paragraph.tabIndex = 0;
      paragraph.dataset.paragraphIndex = String(index);
      paragraph.setAttribute("aria-current", paragraphAtOffset(item, savedPosition).index === index ? "location" : "false");
      const localAnnotations = annotations.map((annotation) => {
        const globalStart = annotation.globalStart ?? (paragraphStart(item, annotation.paragraphIndex) + annotation.start);
        const globalEnd = annotation.globalEnd ?? (paragraphStart(item, annotation.paragraphIndex) + annotation.end);
        return {
          ...annotation,
          globalStart: Math.max(0, globalStart - start),
          globalEnd: Math.min(paragraphText.length, globalEnd - start)
        };
      }).filter((annotation) => annotation.globalEnd > annotation.globalStart);
      paragraph.append(renderCodedText(paragraphText, localAnnotations));
      paragraph.addEventListener("focus", () => setReadingPosition(start, false));
      paragraph.addEventListener("click", () => setReadingPosition(start, false));
      elements.paragraphReadingArea.append(paragraph);
    });
  }
  renderDocumentSearchResults();
  updateReadingPositionText();
}

function renderDocumentSearchResults() {
  const query = document.querySelector("#document-text-search").value.trim().toLocaleLowerCase();
  const resultList = document.querySelector("#document-search-results");
  resultList.replaceChildren();
  if (!query) return;

  const matches = currentDocument().paragraphs
    .map((text, index) => ({ text, index, start: paragraphStart(currentDocument(), index) }))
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
    button.addEventListener("click", () => {
      setReadingPosition(match.start + match.text.toLocaleLowerCase().indexOf(query), true, query.length);
    });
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
    const count = state.annotations.filter((item) =>
      item.codeId === code.id &&
      (state.activeMode === "analysis" || item.documentId === currentDocument().id)
    ).length;
    const row = document.createElement("div");
    row.className = "code-row";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "code-entry";
    button.dataset.codeId = code.id;
    button.setAttribute("aria-pressed", activeCodeFilter === code.id ? "true" : "false");
    const noteDescription = code.note ? `, note: ${code.note}` : "";
    button.setAttribute("aria-label", `${code.name}, ${count} ${count === 1 ? "excerpt" : "excerpts"}${noteDescription}`);
    const swatch = document.createElement("span");
    swatch.className = "code-swatch";
    const color = code.color || codeColors[index % codeColors.length];
    swatch.style.backgroundColor = color;
    swatch.setAttribute("aria-hidden", "true");
    const details = document.createElement("span");
    details.className = "code-details";
    const name = document.createElement("span");
    name.className = "code-name";
    name.textContent = code.name;
    details.append(name);
    if (code.note) {
      const note = document.createElement("span");
      note.className = "code-note";
      note.textContent = code.note;
      details.append(note);
    }
    const total = document.createElement("span");
    total.className = "code-total";
    total.textContent = String(count);
    button.append(swatch, details, total);
    button.addEventListener("click", () => {
      activeCodeFilter = activeCodeFilter === code.id ? null : code.id;
      renderCodebook();
      // The list was rebuilt, so put focus back on the same code.
      [...elements.codeList.querySelectorAll(".code-entry")]
        .find((entry) => entry.dataset.codeId === code.id)
        ?.focus();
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
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "edit-code-button";
    edit.dataset.codeId = code.id;
    edit.textContent = "Edit";
    edit.setAttribute("aria-label", `Edit ${code.name}`);
    edit.addEventListener("click", () => openCodeEditor(code));
    row.append(button, colorLabel, edit);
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
    (!activeCodeFilter || item.codeId === activeCodeFilter) &&
    (state.activeMode === "analysis" || item.documentId === currentDocument().id)
  );
  const selectedCode = codeById(activeCodeFilter);
  elements.excerptCount.textContent = selectedCode
    ? selectedCode.name
    : state.activeMode === "analysis"
      ? "All documents"
      : currentDocument().title;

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
      state.selectedDocumentId = annotation.documentId;
      state.openDocumentIds = [...new Set([...state.openDocumentIds, annotation.documentId])];
      state.activeMode = "reading";
      lastSelection = null;
      renderAll();
      setReadingPosition(annotation.globalStart ?? (paragraphStart(source, annotation.paragraphIndex) + annotation.start), true);
    });
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", `Remove excerpt coded ${code.name}: ${annotation.text}`);
    remove.className = "remove-excerpt-button";
    remove.addEventListener("click", () => {
      const position = [...elements.excerptList.querySelectorAll(".remove-excerpt-button")].indexOf(remove);
      state.annotations = state.annotations.filter((item) => item.id !== annotation.id);
      saveState("Coded excerpt removed.");
      renderAll();
      // Move to the next excerpt, or to the code list when none are left.
      const remaining = [...elements.excerptList.querySelectorAll(".remove-excerpt-button")];
      (remaining[Math.min(position, remaining.length - 1)] || elements.codeList.querySelector("button"))?.focus();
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

function renderAnalysis() {
  const methodSelect = document.querySelector("#analysis-method");
  const search = document.querySelector("#analysis-search");
  const results = document.querySelector("#analysis-results");
  const query = state.analysisQuery.trim().toLocaleLowerCase();
  methodSelect.value = state.analysisMethod;
  search.value = state.analysisQuery;
  results.replaceChildren();

  const allRows = state.annotations.map((annotation) => ({
    annotation,
    source: documents.find((item) => item.id === annotation.documentId),
    code: codeById(annotation.codeId)
  })).filter((row) => row.source && row.code);
  const rows = allRows.filter(({ annotation, source, code }) =>
    !query || `${source.title} ${code.name} ${code.note} ${annotation.text} ${annotation.comment || ""}`
      .toLocaleLowerCase().includes(query)
  );
  const sourceDocuments = [...new Set(rows.map(({ source }) => source.id))]
    .map((id) => documents.find((item) => item.id === id));
  document.querySelector("#analysis-summary").textContent =
    `${rows.length} coded ${rows.length === 1 ? "excerpt" : "excerpts"} across ${sourceDocuments.length} ${sourceDocuments.length === 1 ? "document" : "documents"}.`;

  const table = document.createElement("table");
  table.className = "analysis-table";
  const caption = document.createElement("caption");
  const header = document.createElement("thead");
  const body = document.createElement("tbody");
  const headerRow = document.createElement("tr");
  const addHeader = (text) => {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = text;
    headerRow.append(cell);
  };
  const addCell = (row, text, isRowHeader = false) => {
    const cell = document.createElement(isRowHeader ? "th" : "td");
    if (isRowHeader) cell.scope = "row";
    cell.textContent = String(text);
    row.append(cell);
  };

  if (state.analysisMethod === "document-matrix") {
    caption.textContent = "Number of coded excerpts for each code in each document";
    const codes = [...new Map(rows.map(({ code }) => [code.id, code])).values()];
    addHeader("Code");
    for (const source of sourceDocuments) addHeader(source.title);
    header.append(headerRow);
    for (const code of codes) {
      const row = document.createElement("tr");
      addCell(row, code.name, true);
      for (const source of sourceDocuments) {
        addCell(row, rows.filter((entry) =>
          entry.code.id === code.id && entry.source.id === source.id
        ).length);
      }
      body.append(row);
    }
  } else if (state.analysisMethod === "code-overlap") {
    caption.textContent = "Pairs of different codes assigned to overlapping text ranges in the same document";
    const pairs = new Map();
    for (let firstIndex = 0; firstIndex < rows.length; firstIndex += 1) {
      const first = rows[firstIndex];
      const firstStart = first.annotation.globalStart ?? (
        paragraphStart(first.source, first.annotation.paragraphIndex) + first.annotation.start
      );
      const firstEnd = first.annotation.globalEnd ?? firstStart + first.annotation.text.length;
      for (let secondIndex = firstIndex + 1; secondIndex < rows.length; secondIndex += 1) {
        const second = rows[secondIndex];
        if (first.source.id !== second.source.id || first.code.id === second.code.id) continue;
        const secondStart = second.annotation.globalStart ?? (
          paragraphStart(second.source, second.annotation.paragraphIndex) + second.annotation.start
        );
        const secondEnd = second.annotation.globalEnd ?? secondStart + second.annotation.text.length;
        if (firstStart >= secondEnd || secondStart >= firstEnd) continue;
        const [left, right] = [first.code, second.code].sort((a, b) => a.name.localeCompare(b.name));
        const key = `${left.id}:${right.id}`;
        const pair = pairs.get(key) || { left, right, count: 0, documents: new Set() };
        pair.count += 1;
        pair.documents.add(first.source.title);
        pairs.set(key, pair);
      }
    }
    addHeader("Code pair");
    addHeader("Overlapping passages");
    addHeader("Documents");
    header.append(headerRow);
    for (const pair of [...pairs.values()].sort((a, b) => b.count - a.count)) {
      const row = document.createElement("tr");
      addCell(row, `${pair.left.name} + ${pair.right.name}`, true);
      addCell(row, pair.count);
      addCell(row, [...pair.documents].join(", "));
      body.append(row);
    }
  } else {
    caption.textContent = "Coded excerpt counts and document coverage";
    const codes = [...new Map(rows.map(({ code }) => [code.id, code])).values()];
    addHeader("Code");
    addHeader("Coded excerpts");
    addHeader("Documents represented");
    header.append(headerRow);
    for (const code of codes) {
      const codeRows = rows.filter((entry) => entry.code.id === code.id);
      const row = document.createElement("tr");
      addCell(row, code.name, true);
      addCell(row, codeRows.length);
      addCell(row, new Set(codeRows.map((entry) => entry.source.id)).size);
      body.append(row);
    }
  }

  table.append(caption, header, body);
  if (body.children.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = state.analysisMethod === "code-overlap"
      ? "No overlapping code pairs found. Different codes must cover some of the same text in a document."
      : "No coded excerpts match this analysis yet.";
    results.append(empty);
  } else {
    results.append(table);
  }
}

function updateReadingPositionText() {
  const item = currentDocument();
  const position = state.readingMode === "continuous"
    ? elements.readingArea.selectionStart
    : state.readingPositions[item.id] ?? 0;
  const location = paragraphAtOffset(item, position);
  elements.readingPosition.textContent =
    `Paragraph ${location.index + 1} of ${item.paragraphs.length} · Character ${position + 1} of ${documentText(item).length}`;
}

function setReadingPosition(index, focus, selectionLength = 0) {
  const item = currentDocument();
  const clampedIndex = Math.max(0, Math.min(index, documentText(item).length));
  state.readingPositions[item.id] = clampedIndex;
  if (state.readingMode === "paragraphs") {
    const activeParagraph = paragraphAtOffset(item, clampedIndex).index;
    elements.paragraphReadingArea.querySelectorAll("p").forEach((paragraph, paragraphIndex) => {
      paragraph.setAttribute("aria-current", paragraphIndex === activeParagraph ? "location" : "false");
    });
  }
  if (focus) {
    if (state.readingMode === "continuous") {
      elements.readingArea.focus();
      elements.readingArea.setSelectionRange(clampedIndex, Math.min(clampedIndex + selectionLength, documentText(item).length));
    } else {
      const paragraph = elements.paragraphReadingArea.querySelector(
        `[data-paragraph-index="${paragraphAtOffset(item, clampedIndex).index}"]`
      );
      paragraph?.focus();
    }
    setStatus("Reading position restored.");
  }
  updateReadingPositionText();
  saveState("");
}

function getNavigationTargets(key) {
  const targetMap = {
    "0": ".toolbar button",
    "1": "#reading-area, #paragraph-reading-area > p",
    "2": "#analysis-method, #analysis-search, #analysis-results",
    "4": "#collection-list .document-list button",
    "5": "#collection-list > details > summary, #collection-list .document-list button",
    "6": "#reading-area, #paragraph-reading-area > p",
    "7": "#code-list button, #new-code-name",
    "8": "#excerpt-list button",
    "9": "footer.statusbar p"
  };
  return [...document.querySelectorAll(targetMap[key] || "")].filter((element) => !element.disabled);
}

function focusNavigationTarget(key, moveToEnd = false) {
  let modeChanged = false;
  if (key === "1" && state.activeMode !== "reading") {
    state.activeMode = "reading";
    modeChanged = true;
  }
  if (key === "2" && state.activeMode !== "analysis") {
    state.activeMode = "analysis";
    modeChanged = true;
  }
  if (modeChanged) {
    lastSelection = null;
    renderAll();
    saveState("");
  }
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
  if (key === "2") {
    (moveToEnd ? document.querySelector("#analysis-results") : document.querySelector("#analysis-method"))?.focus();
    return;
  }
  if ((key === "1" || key === "6") && state.activeMode === "reading") {
    const text = documentText();
    const position = moveToEnd ? text.length : (state.readingPositions[currentDocument().id] ?? 0);
    if (state.readingMode === "continuous") {
      elements.readingArea.focus();
      elements.readingArea.setSelectionRange(position, position);
    } else {
      const paragraph = elements.paragraphReadingArea.querySelector(
        `[data-paragraph-index="${paragraphAtOffset(currentDocument(), position).index}"]`
      );
      (moveToEnd ? elements.paragraphReadingArea.lastElementChild : paragraph)?.focus();
    }
    updateReadingPositionText();
    return;
  }
  if (key === "6" && state.activeMode === "analysis") {
    document.querySelector("#analysis-results")?.focus();
    return;
  }
  const targets = getNavigationTargets(key);
  (moveToEnd ? targets.at(-1) : targets[0])?.focus();
}

function handleCodeShortcut(event) {
  if (!lastSelection || !/^[a-z]$/i.test(event.key)) return false;
  // Leave Copy, Select All and screen reader commands alone.
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  if (isTextEntry(event.target) && event.target !== elements.readingArea) return false;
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
  if (!documents.some((item) => item.id === documentId)) return;
  state.selectedDocumentId = documentId;
  state.openDocumentIds = [...new Set([...state.openDocumentIds, documentId])];
  lastSelection = null;
  codeSuggestionId = null;
  codePrefix = "";
  document.querySelector("#document-text-search").value = "";
  saveState(`Opened ${currentDocument().title}.`);
  renderAll();
  if (state.readingMode === "continuous") {
    elements.readingArea.focus();
  } else {
    elements.paragraphReadingArea.querySelector(
      `[data-paragraph-index="${paragraphAtOffset(currentDocument(), state.readingPositions[documentId] ?? 0).index}"]`
    )?.focus();
  }
}

function addAnnotation(selection, codeId) {
  const code = codeById(codeId);
  if (!code) {
    setStatus("Choose a code before applying it.");
    return false;
  }
  const document = currentDocument();
  const location = paragraphAtOffset(document, selection.globalStart);
  state.annotations.push({
    id: globalThis.crypto?.randomUUID?.() || `excerpt-${Date.now()}-${Math.random().toString(16).slice(2)}`,
    ...selection,
    paragraphIndex: location.index,
    start: selection.globalStart - location.start,
    end: Math.min(selection.globalEnd, location.end) - location.start,
    codeId,
    comment: elements.commentInput.value.trim()
  });
  state.readingPositions[document.id] = selection.globalEnd;
  elements.commentInput.value = "";
  saveState(`Coded “${selection.text}” as ${code.name}.`);
  renderAll();
  if (state.readingMode === "continuous") {
    elements.readingArea.focus();
    elements.readingArea.setSelectionRange(selection.globalEnd, selection.globalEnd);
  } else {
    elements.paragraphReadingArea.querySelector(
      `[data-paragraph-index="${location.index}"]`
    )?.focus();
  }
  updateReadingPositionText();
  return true;
}

function newId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`}`;
}

async function importTextFiles(fileList) {
  const imported = [];
  for (const file of fileList) {
    const rawText = await file.text();
    const paragraphs = rawText
      .replace(/\r\n?/g, "\n")
      .split(/\n\s*\n/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
    if (paragraphs.length === 0) continue;
    const title = file.name.replace(/\.[^.]+$/, "") || file.name;
    const item = {
      id: newId("document"),
      title,
      folder: "Imported text",
      collection: "Imported",
      collections: ["Imported"],
      description: `Imported text file · ${file.name}`,
      paragraphs,
      sourceFileName: file.name
    };
    documents.push(item);
    state.documentOrder.push(item.id);
    imported.push(item);
  }
  if (imported.length === 0) {
    setStatus("No readable text was found in the selected files.");
    return;
  }
  state.openDocumentIds = [...new Set([...state.openDocumentIds, ...imported.map((item) => item.id)])];
  state.selectedDocumentId = imported[imported.length - 1].id;
  state.documents = documents;
  lastSelection = null;
  renderAll();
  saveState(`Imported ${imported.length} ${imported.length === 1 ? "text document" : "text documents"}.`);
  if (state.readingMode === "continuous") elements.readingArea.focus();
  else elements.paragraphReadingArea.querySelector("p")?.focus();
}

function zoteroDocument(item, libraryType, libraryId) {
  const data = item.data || item;
  const title = data.title?.trim();
  if (!title || ["attachment", "note", "annotation"].includes(data.itemType)) return null;
  const authors = (data.creators || [])
    .filter((creator) => ["author", "editor", "contributor"].includes(creator.creatorType))
    .map((creator) => [creator.firstName, creator.lastName].filter(Boolean).join(" "))
    .filter(Boolean);
  const metadata = [
    authors.length ? `Authors: ${authors.join("; ")}` : "",
    data.publicationTitle || data.university || data.institution || "",
    data.date || "",
    data.DOI ? `DOI: ${data.DOI}` : "",
    data.url || ""
  ].filter(Boolean);
  const tags = (data.tags || []).map((tag) => typeof tag === "string" ? tag : tag.tag).filter(Boolean);
  return {
    id: `zotero-${libraryType}-${libraryId}-${data.key || item.key}`,
    zoteroItemKey: data.key || item.key,
    zoteroLibraryType: libraryType,
    zoteroLibraryId: libraryId,
    zoteroModified: data.dateModified || "",
    title,
    folder: "Zotero library",
    collection: "Zotero library",
    collections: [...new Set(["Zotero", ...tags])],
    description: metadata.join(" · ") || "Imported Zotero citation",
    paragraphs: [
      title,
      ...metadata,
      data.abstractNote?.trim() || "Citation imported from Zotero. No abstract is available in this record; attach or import accessible full text to code its contents."
    ]
  };
}

async function syncZoteroLibrary(libraryType, libraryId, apiKey) {
  const items = [];
  let start = 0;
  let total = Number.POSITIVE_INFINITY;
  while (start < total) {
    const url = new URL(`https://api.zotero.org/${libraryType}/${libraryId}/items`);
    url.searchParams.set("format", "json");
    url.searchParams.set("include", "data");
    url.searchParams.set("limit", "100");
    url.searchParams.set("start", String(start));
    const response = await fetch(url, {
      headers: { "Zotero-API-Key": apiKey, "Zotero-API-Version": "3" }
    });
    if (!response.ok) {
      throw new Error(`Zotero returned ${response.status} ${response.statusText}. Check the library ID, API key permissions, and network connection.`);
    }
    const page = await response.json();
    if (!Array.isArray(page)) throw new Error("Zotero returned an unexpected item list.");
    items.push(...page);
    const reportedTotal = Number(response.headers.get("Total-Results"));
    total = Number.isFinite(reportedTotal)
      ? reportedTotal
      : start + page.length + (page.length === 100 ? 1 : 0);
    if (page.length === 0) break;
    start += page.length;
  }

  const refreshedIds = new Set();
  let added = 0;
  let refreshed = 0;
  for (const rawItem of items) {
    const importedItem = zoteroDocument(rawItem, libraryType, libraryId);
    if (!importedItem) continue;
    const existing = documents.find((item) => item.id === importedItem.id);
    if (existing) {
      existing.title = importedItem.title;
      existing.description = importedItem.description;
      existing.collections = importedItem.collections;
      existing.zoteroModified = importedItem.zoteroModified;
      if (!state.annotations.some((annotation) => annotation.documentId === existing.id)) {
        existing.paragraphs = importedItem.paragraphs;
      }
      refreshed += 1;
    } else {
      documents.push(importedItem);
      state.documentOrder.push(importedItem.id);
      added += 1;
    }
    refreshedIds.add(importedItem.id);
  }
  if (refreshedIds.size) {
    const firstNewItem = documents.find((item) => refreshedIds.has(item.id));
    if (firstNewItem && !state.openDocumentIds.includes(firstNewItem.id)) {
      state.openDocumentIds.push(firstNewItem.id);
    }
  }
  state.documents = documents;
  renderAll();
  saveState(`Zotero import complete: ${added} new citations and ${refreshed} refreshed.`);
  return { added, refreshed };
}

function renderAll() {
  renderDocumentList();
  renderDocumentTabs();
  renderReadingArea();
  renderCodebook();
  renderAnalysis();
  document.documentElement.style.setProperty("--reading-size", `${state.fontSize}rem`);
  document.body.classList.toggle("high-contrast", state.highContrast);
  elements.contrastToggle.setAttribute("aria-pressed", String(state.highContrast));
  document.querySelector("#reader-view").hidden = state.activeMode !== "reading";
  document.querySelector("#analysis-view").hidden = state.activeMode !== "analysis";
  document.querySelector("#reading-mode-button").setAttribute("aria-pressed", String(state.activeMode === "reading"));
  document.querySelector("#analysis-mode-button").setAttribute("aria-pressed", String(state.activeMode === "analysis"));
}

function setActiveMode(mode, focus = true) {
  if (!["reading", "analysis"].includes(mode)) return;
  state.activeMode = mode;
  lastSelection = null;
  codeSuggestionId = null;
  codePrefix = "";
  renderAll();
  saveState(mode === "analysis" ? "Project analysis opened." : "Reading and coding view opened.");
  if (focus) {
    const target = mode === "analysis"
      ? document.querySelector("#analysis-heading")
      : state.readingMode === "continuous"
        ? elements.readingArea
        : elements.paragraphReadingArea.querySelector("p");
    target?.focus();
  }
}

function openCodeEditor(code) {
  editingCodeId = code.id;
  document.querySelector("#edit-code-name").value = code.name;
  document.querySelector("#edit-code-note").value = code.note || "";
  document.querySelector("#edit-code-dialog").showModal();
  document.querySelector("#edit-code-name").focus();
}

function captureSelection() {
  const item = currentDocument();
  let start;
  let end;
  let text;

  if (state.readingMode === "continuous" && document.activeElement === elements.readingArea) {
    start = elements.readingArea.selectionStart;
    end = elements.readingArea.selectionEnd;
    text = elements.readingArea.value.slice(start, end);
  } else if (state.readingMode === "paragraphs") {
    const selection = document.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      lastSelection = null;
      codeSuggestionId = null;
      codePrefix = "";
      return;
    }
    const range = selection.getRangeAt(0);
    const startElement = range.startContainer.nodeType === Node.ELEMENT_NODE
      ? range.startContainer
      : range.startContainer.parentElement;
    const endElement = range.endContainer.nodeType === Node.ELEMENT_NODE
      ? range.endContainer
      : range.endContainer.parentElement;
    const startParagraph = startElement?.closest("#paragraph-reading-area p");
    const endParagraph = endElement?.closest("#paragraph-reading-area p");
    if (!startParagraph || !endParagraph) {
      lastSelection = null;
      codeSuggestionId = null;
      codePrefix = "";
      setStatus("Select text within the document to code it.");
      return;
    }
    const startOffsetRange = document.createRange();
    startOffsetRange.selectNodeContents(startParagraph);
    startOffsetRange.setEnd(range.startContainer, range.startOffset);
    const endOffsetRange = document.createRange();
    endOffsetRange.selectNodeContents(endParagraph);
    endOffsetRange.setEnd(range.endContainer, range.endOffset);
    start = paragraphStart(item, Number(startParagraph.dataset.paragraphIndex)) +
      startOffsetRange.toString().length;
    end = paragraphStart(item, Number(endParagraph.dataset.paragraphIndex)) +
      endOffsetRange.toString().length;
    text = documentText(item).slice(start, end);
  } else {
    return;
  }

  if (start === end || !text) {
    lastSelection = null;
    codeSuggestionId = null;
    codePrefix = "";
    return;
  }
  const sameSelection = lastSelection?.documentId === item.id &&
    lastSelection.globalStart === start &&
    lastSelection.globalEnd === end &&
    lastSelection.text === text;
  lastSelection = {
    documentId: item.id,
    globalStart: start,
    globalEnd: end,
    text
  };
  if (!sameSelection) {
    codeSuggestionId = null;
    codePrefix = "";
    setStatus(`Selected text: ${text}. Type a code letter, then press Enter to apply.`);
  }
}

function syncReadingOverlay() {
  elements.readingHighlight.style.width = `${elements.readingArea.clientWidth}px`;
  elements.readingHighlight.style.height = `${elements.readingArea.clientHeight}px`;
}

function saveCaretPosition() {
  const item = currentDocument();
  const position = elements.readingArea.selectionStart;
  state.readingPositions[item.id] = position;
  updateReadingPositionText();
  saveState("");
}

elements.readingArea.addEventListener("select", captureSelection);
elements.readingArea.addEventListener("keyup", () => {
  saveCaretPosition();
  captureSelection();
});
elements.readingArea.addEventListener("mouseup", () => {
  saveCaretPosition();
  captureSelection();
});
elements.readingArea.addEventListener("click", saveCaretPosition);
elements.readingArea.addEventListener("scroll", () => {
  elements.readingHighlight.scrollTop = elements.readingArea.scrollTop;
  elements.readingHighlight.scrollLeft = elements.readingArea.scrollLeft;
});
new ResizeObserver(syncReadingOverlay).observe(elements.readingArea);

document.querySelector("#continuous-mode-button").addEventListener("click", () => {
  if (state.readingMode === "continuous") return;
  const activeParagraph = document.activeElement?.closest?.("#paragraph-reading-area > p");
  if (activeParagraph) {
    state.readingPositions[currentDocument().id] = paragraphStart(
      currentDocument(),
      Number(activeParagraph.dataset.paragraphIndex)
    );
  }
  state.readingMode = "continuous";
  saveState("Continuous text mode enabled.");
  renderReadingArea();
  elements.readingArea.focus();
  const position = state.readingPositions[currentDocument().id] ?? 0;
  elements.readingArea.setSelectionRange(position, position);
});
document.querySelector("#paragraph-mode-button").addEventListener("click", () => {
  if (state.readingMode === "paragraphs") return;
  if (document.activeElement === elements.readingArea) {
    state.readingPositions[currentDocument().id] = elements.readingArea.selectionStart;
  }
  state.readingMode = "paragraphs";
  saveState("Paragraph mode enabled.");
  renderReadingArea();
  elements.paragraphReadingArea.querySelector(
    `[data-paragraph-index="${paragraphAtOffset(currentDocument(), state.readingPositions[currentDocument().id] ?? 0).index}"]`
  )?.focus();
});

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

document.querySelector("#reading-mode-button").addEventListener("click", () => setActiveMode("reading"));
document.querySelector("#analysis-mode-button").addEventListener("click", () => setActiveMode("analysis"));
document.querySelector("#analysis-method").addEventListener("change", (event) => {
  state.analysisMethod = event.currentTarget.value;
  renderAnalysis();
  saveState("");
});
document.querySelector("#analysis-search").addEventListener("input", (event) => {
  state.analysisQuery = event.currentTarget.value;
  renderAnalysis();
  saveState("");
});
document.querySelector("#import-text-button").addEventListener("click", () => {
  document.querySelector("#text-file-input").click();
});
document.querySelector("#text-file-input").addEventListener("change", async (event) => {
  // currentTarget is null after an await, so keep the input.
  const input = event.currentTarget;
  try {
    await importTextFiles([...input.files]);
  } catch (error) {
    setStatus(`Could not import the selected text files: ${error.message}`);
  } finally {
    input.value = "";
  }
});

const zoteroDialog = document.querySelector("#zotero-dialog");
const zoteroKeyInput = document.querySelector("#zotero-api-key");
const zoteroSubmit = document.querySelector("#zotero-import-submit");
document.querySelector("#zotero-button").addEventListener("click", () => {
  document.querySelector("#zotero-status").textContent = "";
  zoteroDialog.showModal();
  document.querySelector("#zotero-library-id").focus();
});
document.querySelector("#close-zotero").addEventListener("click", () => {
  zoteroKeyInput.value = "";
  zoteroDialog.close();
});
zoteroDialog.addEventListener("close", () => {
  zoteroKeyInput.value = "";
});
document.querySelector("#zotero-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const libraryType = document.querySelector("#zotero-library-type").value;
  const libraryId = document.querySelector("#zotero-library-id").value.trim();
  const apiKey = zoteroKeyInput.value.trim();
  const status = document.querySelector("#zotero-status");
  if (!/^\d+$/.test(libraryId) || !apiKey) {
    status.textContent = "Enter a numeric library ID and an API key.";
    return;
  }
  zoteroSubmit.disabled = true;
  status.textContent = "Connecting to Zotero and reading citation records…";
  try {
    const result = await syncZoteroLibrary(libraryType, libraryId, apiKey);
    status.textContent = `Import complete: ${result.added} new citations and ${result.refreshed} existing citations refreshed.`;
    zoteroKeyInput.value = "";
  } catch (error) {
    status.textContent = `Zotero import failed: ${error.message}`;
  } finally {
    zoteroSubmit.disabled = false;
    zoteroKeyInput.value = "";
  }
});

document.addEventListener("selectionchange", () => {
  if (state.readingMode === "paragraphs" && elements.paragraphReadingArea.contains(document.activeElement)) {
    captureSelection();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && codeSuggestionId) {
    codeSuggestionId = null;
    codePrefix = "";
    setStatus("Code assignment canceled. The selected text is unchanged.");
    event.preventDefault();
    return;
  }
  const readingFieldFocused = event.target === elements.readingArea ||
    (event.target instanceof HTMLElement && event.target.matches("#paragraph-reading-area > p"));
  if (event.key === "Enter" && codeSuggestionId && lastSelection && (readingFieldFocused || !isTextEntry(event.target))) {
    const selection = lastSelection;
    const codeId = codeSuggestionId;
    codeSuggestionId = null;
    codePrefix = "";
    if (addAnnotation(selection, codeId)) lastSelection = null;
    event.preventDefault();
    return;
  }
  if (shortcutsDialog.open) return;
  if (state.readingMode === "paragraphs" &&
      event.target instanceof HTMLElement &&
      event.target.matches("#paragraph-reading-area > p") &&
      ["ArrowUp", "ArrowDown"].includes(event.key)) {
    const position = paragraphAtOffset(currentDocument(), state.readingPositions[currentDocument().id] ?? 0).index;
    const nextPosition = Math.max(0, Math.min(currentDocument().paragraphs.length - 1, position + (event.key === "ArrowDown" ? 1 : -1)));
    setReadingPosition(paragraphStart(currentDocument(), nextPosition), true);
    event.preventDefault();
    return;
  }
  if (state.readingMode === "paragraphs" &&
      event.target instanceof HTMLElement &&
      event.target.matches("#paragraph-reading-area > p") &&
      event.key === "Enter" &&
      !codeSuggestionId) {
    const index = Number(event.target.dataset.paragraphIndex);
    setReadingPosition(paragraphStart(currentDocument(), index), false);
    return;
  }
  if (handleCodeShortcut(event)) return;
  if (isTextEntry(event.target)) return;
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
    setStatus("Select text in the document before applying a code.");
    return;
  }
  const selection = lastSelection;
  if (addAnnotation(selection, elements.codeSelect.value)) {
    lastSelection = null;
    codeSuggestionId = null;
    codePrefix = "";
  }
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
  state.codes.push({
    id: newId("code"),
    name,
    note: "",
    color: codeColors[state.codes.length % codeColors.length]
  });
  elements.newCodeName.value = "";
  saveState(`Added code ${name}.`);
  renderAll();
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
const editCodeDialog = document.querySelector("#edit-code-dialog");
const editCodeName = document.querySelector("#edit-code-name");
const editCodeNote = document.querySelector("#edit-code-note");
document.querySelector("#cancel-code-edit").addEventListener("click", () => editCodeDialog.close());
document.querySelector("#edit-code-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const code = codeById(editingCodeId);
  const name = editCodeName.value.trim();
  if (!code || !name) {
    setStatus("Enter a name for the code.");
    editCodeName.focus();
    return;
  }
  if (state.codes.some((item) =>
    item.id !== code.id && item.name.toLocaleLowerCase() === name.toLocaleLowerCase()
  )) {
    setStatus(`A code named “${name}” already exists.`);
    editCodeName.focus();
    return;
  }
  code.name = name;
  code.note = editCodeNote.value.trim();
  saveState(`Updated code ${name}.`);
  editCodeDialog.close();
  editingCodeId = null;
  renderAll();
  [...elements.codeList.querySelectorAll(".edit-code-button")]
    .find((button) => button.dataset.codeId === code.id)
    ?.focus();
});

initializeProject();
