
const DB_NAME = "PillenDB";
const DB_VERSION = 3;

const STORE_NAME = "medications";
const SETTINGS_STORE = "settings";
const PZN_STORE = "pznCache";

let dbPromise;

function openDB() {
  if (dbPromise) {
    return dbPromise;
  }

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = event.target.result;

      // Medikamenten-Store
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {
          keyPath: "id",
        });
      }

      // Einstellungen-Store
      if (!db.objectStoreNames.contains(SETTINGS_STORE)) {
        db.createObjectStore(SETTINGS_STORE, {
          keyPath: "id",
        });
      }

      // PZN-Cache
      if (!db.objectStoreNames.contains(PZN_STORE)) {
        db.createObjectStore(PZN_STORE, {
          keyPath: "pzn",
        });
      }
    };

    request.onsuccess = () => resolve(request.result);

    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

// --------------------------------------------------
// Medikamente
// --------------------------------------------------

export async function deleteMedication(id) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).delete(id);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

export async function getMedications() {
  try {
    const db = await openDB();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readonly");
      const request = transaction.objectStore(STORE_NAME).getAll();

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } catch (error) {
    console.error("Fehler in getMedications():", error);
    alert(`Fehler in getMedications(): ${error.message}`);
    throw error;
  }
}

export async function saveMedication(medication) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, "readwrite");

    transaction.objectStore(STORE_NAME).put(medication);

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

// --------------------------------------------------
// Bestelldaten
// --------------------------------------------------

export async function getOrderData() {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(SETTINGS_STORE, "readonly");

    const request = transaction.objectStore(SETTINGS_STORE).get("orderData");

    request.onsuccess = () => {
      resolve(request.result || {});
    };

    request.onerror = () => reject(request.error);
  });
}

export async function saveOrderData(data) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(SETTINGS_STORE, "readwrite");

    transaction.objectStore(SETTINGS_STORE).put({
      id: "orderData",
      ...data,
    });

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}

// --------------------------------------------------
// PZN-Cache
// --------------------------------------------------

export async function getPznCache(pzn) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PZN_STORE, "readonly");

    const request = transaction
      .objectStore(PZN_STORE)
      .get(String(pzn));

    request.onsuccess = () => {
      resolve(request.result || null);
    };

    request.onerror = () => reject(request.error);
  });
}

export async function savePznCache(pzn, name) {
  const db = await openDB();

  return new Promise((resolve, reject) => {
    const transaction = db.transaction(PZN_STORE, "readwrite");

    transaction.objectStore(PZN_STORE).put({
      pzn: String(pzn),
      name: name,
      cachedAt: new Date().toISOString(),
    });

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
