(() => {
  const DATABASE_NAME = "accessible-qdas";
  const DATABASE_VERSION = 1;
  const PROJECT_ID = "default";
  const STORE_NAMES = ["projects", "documents", "codes", "annotations"];

  function openDatabase() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("This browser does not support IndexedDB project storage."));
        return;
      }

      const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.addEventListener("upgradeneeded", () => {
        const database = request.result;
        for (const storeName of STORE_NAMES) {
          if (!database.objectStoreNames.contains(storeName)) {
            database.createObjectStore(storeName, { keyPath: "id" });
          }
        }
      });
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error || new Error("Could not open project storage.")), { once: true });
      request.addEventListener("blocked", () => reject(new Error("Project storage is blocked by another open app window.")), { once: true });
    });
  }

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.addEventListener("success", () => resolve(request.result), { once: true });
      request.addEventListener("error", () => reject(request.error || new Error("Could not read project storage.")), { once: true });
    });
  }

  async function load(defaultState) {
    const database = await openDatabase();
    try {
      const transaction = database.transaction(STORE_NAMES, "readonly");
      const projectRequest = transaction.objectStore("projects").get(PROJECT_ID);
      const documentsRequest = transaction.objectStore("documents").getAll();
      const codesRequest = transaction.objectStore("codes").getAll();
      const annotationsRequest = transaction.objectStore("annotations").getAll();
      const [project, documents, codes, annotations] = await Promise.all([
        requestResult(projectRequest),
        requestResult(documentsRequest),
        requestResult(codesRequest),
        requestResult(annotationsRequest)
      ]);

      if (project) {
        return {
          ...defaultState,
          ...project.settings,
          version: 4,
          documents: documents.length ? documents : defaultState.documents,
          codes: codes.length ? codes : defaultState.codes,
          annotations
        };
      }

      const legacyValue = localStorage.getItem("accessible-qdas.v1");
      if (!legacyValue) return defaultState;
      const legacy = JSON.parse(legacyValue);
      const migrated = {
        ...defaultState,
        ...legacy,
        // Keep the old version, so the app still converts old reading positions.
        version: legacy.version || 1,
        documents: defaultState.documents,
        codes: Array.isArray(legacy.codes) ? legacy.codes : defaultState.codes,
        annotations: Array.isArray(legacy.annotations) ? legacy.annotations : [],
        openDocumentIds: [legacy.selectedDocumentId || defaultState.selectedDocumentId]
      };
      await save(migrated);
      localStorage.removeItem("accessible-qdas.v1");
      return migrated;
    } finally {
      database.close();
    }
  }

  async function save(state) {
    const database = await openDatabase();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE_NAMES, "readwrite");
        const project = {
          id: PROJECT_ID,
          settings: {
            version: 4,
            selectedDocumentId: state.selectedDocumentId,
            documentOrder: state.documentOrder,
            openDocumentIds: state.openDocumentIds,
            readingMode: state.readingMode,
            activeMode: state.activeMode,
            analysisMethod: state.analysisMethod,
            analysisQuery: state.analysisQuery,
            fontSize: state.fontSize,
            highContrast: state.highContrast,
            readingPositions: state.readingPositions
          }
        };
        const stores = Object.fromEntries(
          STORE_NAMES.map((storeName) => [storeName, transaction.objectStore(storeName)])
        );
        try {
          for (const storeName of STORE_NAMES) stores[storeName].clear();
          stores.projects.put(project);
          for (const item of state.documents) stores.documents.put(item);
          for (const item of state.codes) stores.codes.put(item);
          for (const item of state.annotations) stores.annotations.put(item);
        } catch (error) {
          // Without this, the clears above would be kept and the project lost.
          transaction.abort();
          reject(error);
          return;
        }
        transaction.addEventListener("complete", resolve, { once: true });
        transaction.addEventListener("abort", () => reject(transaction.error || new Error("Could not save project data.")), { once: true });
        transaction.addEventListener("error", () => reject(transaction.error || new Error("Could not save project data.")), { once: true });
      });
    } finally {
      database.close();
    }
  }

  // Each save replaces the whole project, so only one window may save it.
  // Resolves to true when this window has the project to itself.
  function claimProject() {
    if (!navigator.locks) return Promise.resolve(true);
    return new Promise((resolve, reject) => {
      navigator.locks.request("accessible-qdas-project", { ifAvailable: true }, (lock) => {
        resolve(Boolean(lock));
        // Held until this window closes.
        return lock ? new Promise(() => {}) : undefined;
      }).catch(reject);
    });
  }

  window.QDASStorage = { load, save, claimProject };
})();
