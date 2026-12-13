/* Shared IndexedDB image storage for the static ZST prototype. */
(function initializeSiteMediaStore(window) {
  'use strict';

  const DATABASE_NAME = 'zst-site-media-v1';
  const DATABASE_VERSION = 1;
  const IMAGES_STORE = 'images';
  let databasePromise = null;

  function openDatabase() {
    if (!window.indexedDB) return Promise.reject(new Error('Ta przeglądarka nie obsługuje IndexedDB.'));
    if (databasePromise) return databasePromise;

    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(IMAGES_STORE)) {
          database.createObjectStore(IMAGES_STORE, { keyPath: 'id' });
        }
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Nie udało się otworzyć magazynu zdjęć.'));
      request.onblocked = () => reject(new Error('Magazyn zdjęć jest zablokowany przez inną kartę przeglądarki.'));
    });
    return databasePromise;
  }

  async function saveImage(id, blob, name = 'image.webp') {
    if (!id || !(blob instanceof Blob)) throw new TypeError('Nieprawidłowy identyfikator lub plik obrazu.');
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(IMAGES_STORE, 'readwrite');
      transaction.objectStore(IMAGES_STORE).put({ id, blob, name, type: blob.type || 'image/webp', size: blob.size });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Nie udało się zapisać obrazu.'));
      transaction.onabort = () => reject(transaction.error || new Error('Zapis obrazu został przerwany.'));
    });
  }

  async function getImage(id) {
    if (!id) return null;
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction(IMAGES_STORE, 'readonly').objectStore(IMAGES_STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Nie udało się odczytać obrazu.'));
    });
  }

  async function getObjectURL(id) {
    const record = await getImage(id);
    return record?.blob ? URL.createObjectURL(record.blob) : '';
  }

  async function deleteImage(id) {
    if (!id || !window.indexedDB) return;
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(IMAGES_STORE, 'readwrite');
      transaction.objectStore(IMAGES_STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Nie udało się usunąć obrazu.'));
    });
  }

  window.ZSTSiteMedia = Object.freeze({ saveImage, getImage, getObjectURL, deleteImage });
})(window);
