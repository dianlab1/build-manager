// ============================================================
// STORAGE
// Paints and builds live in IndexedDB, which has far more room
// than localStorage.
// ============================================================

const DB_NAME = "hobby-lair";
const DB_VERSION = 1;
const PAINTS = "paints";
const BUILDS = "builds";

// Where older versions of the app kept the same items
const OLD_KEYS = {
    [PAINTS]: "savedPaints",
    [BUILDS]: "savedBuilds"
};

const MAX_PHOTO_SIZE = 1280;

let databasePromise = null;


function openDatabase() {
    if (!databasePromise) {
        databasePromise = connectDatabase().then(async function (db) {
            await moveOldItems(db);
            return db;
        });

        // Let the next call try again after a failure
        databasePromise.catch(function () {
            databasePromise = null;
        });
    }

    return databasePromise;
}


function connectDatabase() {
    return new Promise(function (resolve, reject) {
        const request = indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = function () {
            request.result.createObjectStore(PAINTS, { keyPath: "id" });
            request.result.createObjectStore(BUILDS, { keyPath: "id" });
        };

        request.onsuccess = function () {
            const db = request.result;

            // Don't block a newer version of the app in another tab
            db.onversionchange = function () {
                db.close();
                databasePromise = null;
            };

            resolve(db);
        };

        request.onerror = function () {
            reject(request.error);
        };
    });
}


// Resolves only once the whole change is safely stored
function writeItems(db, itemsByStore) {
    return new Promise(function (resolve, reject) {
        const transaction = db.transaction([PAINTS, BUILDS], "readwrite");

        transaction.oncomplete = function () {
            resolve();
        };
        transaction.onabort = function () {
            reject(transaction.error);
        };

        Object.keys(itemsByStore).forEach(function (storeName) {
            itemsByStore[storeName].forEach(function (item) {
                transaction.objectStore(storeName).put(item);
            });
        });
    });
}


// Moves items saved by older versions out of localStorage.
// The old copy is removed only after the new one is stored.
async function moveOldItems(db) {
    for (const storeName of [PAINTS, BUILDS]) {
        const oldKey = OLD_KEYS[storeName];
        const oldText = localStorage.getItem(oldKey);

        if (!oldText) {
            continue;
        }

        await writeItems(db, { [storeName]: JSON.parse(oldText) || [] });
        localStorage.removeItem(oldKey);
    }
}


async function getItems(storeName) {
    const db = await openDatabase();

    return new Promise(function (resolve, reject) {
        const request = db.transaction(storeName).objectStore(storeName).getAll();

        request.onsuccess = function () {
            resolve(request.result);
        };
        request.onerror = function () {
            reject(request.error);
        };
    });
}


async function saveItem(storeName, item) {
    await saveItems({ [storeName]: [item] });
}


async function saveItems(itemsByStore) {
    await writeItems(await openDatabase(), itemsByStore);

    // Ask the browser not to clear the inventory when space runs low
    if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function () { });
    }
}


async function deleteItem(storeName, id) {
    const db = await openDatabase();

    return new Promise(function (resolve, reject) {
        const transaction = db.transaction(storeName, "readwrite");

        transaction.oncomplete = function () {
            resolve();
        };
        transaction.onabort = function () {
            reject(transaction.error);
        };

        transaction.objectStore(storeName).delete(id);
    });
}


function saveErrorMessage(error) {
    if (error && error.name === "QuotaExceededError") {
        return "Not saved: this device is out of storage space. Free some space and try again.";
    }

    return "Not saved: something went wrong. Please try again.";
}


// Shrinks a captured camera frame to a size that is sensible to keep
function canvasToPhoto(sourceCanvas) {
    const scale = Math.min(
        1,
        MAX_PHOTO_SIZE / Math.max(sourceCanvas.width, sourceCanvas.height)
    );
    const photo = document.createElement("canvas");

    photo.width = Math.round(sourceCanvas.width * scale);
    photo.height = Math.round(sourceCanvas.height * scale);
    photo.getContext("2d").drawImage(sourceCanvas, 0, 0, photo.width, photo.height);

    return photo.toDataURL("image/jpeg", 0.8);
}
