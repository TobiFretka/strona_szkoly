/* Shared document library. Metadata uses localStorage; uploaded files use IndexedDB. */
(function initializeDocumentStore(window) {
  'use strict';

  const STORAGE_KEY = 'zst.documents.v1';
  const DATABASE_NAME = 'zst-document-files-v1';
  const DATABASE_VERSION = 1;
  const FILES_STORE = 'files';
  const CATEGORIES = Object.freeze({
    school: 'Dokumenty szkoły',
    students: 'Uczniowie',
    organization: 'Organizacja',
    practice: 'Praktyczna nauka zawodu',
    exams: 'Egzaminy',
    other: 'Pozostałe'
  });

  const DEFAULT_DOCUMENTS = [
    { id: 'demo-document-school', title: 'Przykładowy dokument szkoły', description: 'Demonstracyjna pozycja — właściwy dokument i jego aktualność zostaną potwierdzone.', category: 'school', sourceType: 'placeholder', isDemo: true, visible: true, createdAt: '2026-12-01T10:00:00.000Z' },
    { id: 'demo-document-students', title: 'Przykładowy materiał dla ucznia', description: 'Miejsce na podręczniki, materiały i pliki udostępniane uczniom.', category: 'students', sourceType: 'placeholder', isDemo: true, visible: true, createdAt: '2026-12-02T10:00:00.000Z' },
    { id: 'demo-document-organization', title: 'Przykładowy dokument organizacyjny', description: 'Demonstracyjna pozycja dla terminarzy, harmonogramów i informacji organizacyjnych.', category: 'organization', sourceType: 'placeholder', isDemo: true, visible: true, createdAt: '2026-12-03T10:00:00.000Z' },
    { id: 'demo-document-practice', title: 'Przykładowy dokument praktyk', description: 'Miejsce na formularze, harmonogramy i materiały związane z praktyczną nauką zawodu.', category: 'practice', sourceType: 'placeholder', isDemo: true, visible: true, createdAt: '2026-12-04T10:00:00.000Z' }
  ];

  let databasePromise = null;
  const clone = (value) => JSON.parse(JSON.stringify(value));

  const MIME_BY_EXTENSION = Object.freeze({
    pdf: 'application/pdf', doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ppt: 'application/vnd.ms-powerpoint',
    pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    odt: 'application/vnd.oasis.opendocument.text', ods: 'application/vnd.oasis.opendocument.spreadsheet',
    zip: 'application/zip', rar: 'application/vnd.rar', txt: 'text/plain', csv: 'text/csv', rtf: 'application/rtf',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif', svg: 'image/svg+xml'
  });

  function getSafeFileMime(file) {
    const extension = String(file?.name || '').split('.').pop().toLowerCase();
    const browserMime = String(file?.type || '').toLowerCase();
    return browserMime && browserMime !== 'application/octet-stream'
      ? browserMime
      : (MIME_BY_EXTENSION[extension] || '');
  }

  async function fileToDataUrl(file) {
    const mime = getSafeFileMime(file);
    if (!mime) throw new Error('Typ pliku nie jest obsługiwany. Wybierz PDF, dokument Office, ZIP, RAR, TXT, CSV lub RTF.');
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Nie udało się odczytać wybranego pliku.'));
      reader.readAsDataURL(file);
    });
    return dataUrl.replace(/^data:[^;,]+/i, `data:${mime}`);
  }


  function readAll() {
    if (window.ZSTServerBridge?.enabled) {
      const serverRecords = window.ZSTServerBridge.read('documents', clone(DEFAULT_DOCUMENTS));
      return Array.isArray(serverRecords) ? serverRecords.filter((record) => record && typeof record === 'object' && typeof record.id === 'string') : clone(DEFAULT_DOCUMENTS);
    }
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === null) {
        const initial = clone(DEFAULT_DOCUMENTS);
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(stored);
      if (!Array.isArray(parsed)) throw new TypeError('Document storage must contain an array.');
      return parsed.filter((record) => record && typeof record === 'object' && typeof record.id === 'string');
    } catch (error) {
      console.warn('Document records could not be read from local storage.', error);
      return clone(DEFAULT_DOCUMENTS);
    }
  }

  function saveAll(records) {
    if (!Array.isArray(records)) throw new TypeError('Document records must be an array.');
    if (window.ZSTServerBridge?.enabled) return window.ZSTServerBridge.save('documents', records);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new CustomEvent('zst:documents-updated'));
  }

  function openDatabase() {
    if (!window.indexedDB) return Promise.reject(new Error('Ta przeglądarka nie obsługuje IndexedDB.'));
    if (databasePromise) return databasePromise;
    databasePromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains(FILES_STORE)) database.createObjectStore(FILES_STORE, { keyPath: 'id' });
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Nie udało się otworzyć lokalnego magazynu plików.'));
      request.onblocked = () => reject(new Error('Magazyn plików jest zablokowany przez inną kartę przeglądarki.'));
    });
    return databasePromise;
  }

  async function saveFile(id, file) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILES_STORE, 'readwrite');
      transaction.objectStore(FILES_STORE).put({ id, blob: file, name: file.name, type: file.type || 'application/octet-stream', size: file.size });
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Nie udało się zapisać pliku.'));
      transaction.onabort = () => reject(transaction.error || new Error('Zapis pliku został przerwany.'));
    });
  }

  async function getFile(id) {
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const request = database.transaction(FILES_STORE, 'readonly').objectStore(FILES_STORE).get(id);
      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error || new Error('Nie udało się odczytać pliku.'));
    });
  }

  async function deleteFile(id) {
    if (!id || !window.indexedDB) return;
    const database = await openDatabase();
    return new Promise((resolve, reject) => {
      const transaction = database.transaction(FILES_STORE, 'readwrite');
      transaction.objectStore(FILES_STORE).delete(id);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error || new Error('Nie udało się usunąć pliku.'));
    });
  }

  async function saveDocument(record, file = null) {
    if (!record || typeof record !== 'object' || !record.id || !record.title || !record.category) {
      throw new TypeError('Dokument musi mieć identyfikator, tytuł i kategorię.');
    }
    const records = readAll();
    const existing = records.find((item) => item.id === record.id);
    const next = { ...record, updatedAt: new Date().toISOString(), isDemo: false };

    if (window.ZSTServerBridge?.enabled) {
      if (next.sourceType === 'file') {
        if (file) {
          next.fileDataUrl = await fileToDataUrl(file);
          next.fileId = next.id;
          next.fileName = file.name;
          next.fileType = getSafeFileMime(file);
          next.fileSize = file.size;
          next.fileUrl = '';
        } else if (existing?.fileId && existing?.fileUrl) {
          next.fileId = existing.fileId;
          next.fileName = existing.fileName;
          next.fileType = existing.fileType;
          next.fileSize = existing.fileSize;
          next.fileUrl = existing.fileUrl;
        } else {
          throw new Error('Wybierz plik do zapisania.');
        }
        next.externalUrl = '';
      } else if (next.sourceType === 'link') {
        if (!/^https?:\/\//i.test(String(next.externalUrl || ''))) throw new Error('Podaj poprawny adres zaczynający się od http:// lub https://.');
        next.fileId = '';
        next.fileName = '';
        next.fileType = '';
        next.fileSize = null;
        next.fileUrl = '';
        next.fileDataUrl = '';
      } else {
        throw new Error('Wybierz źródło dokumentu: plik albo link.');
      }
      const index = records.findIndex((item) => item.id === next.id);
      if (index >= 0) records[index] = next;
      else records.unshift(next);
      saveAll(records);
      return next;
    }

    if (next.sourceType === 'file') {
      if (file) {
        await saveFile(next.id, file);
        next.fileId = next.id;
        next.fileName = file.name;
        next.fileType = file.type || 'application/octet-stream';
        next.fileSize = file.size;
      } else if (existing?.fileId) {
        next.fileId = existing.fileId;
        next.fileName = existing.fileName;
        next.fileType = existing.fileType;
        next.fileSize = existing.fileSize;
      } else {
        throw new Error('Wybierz plik do zapisania.');
      }
      next.externalUrl = '';
    } else if (next.sourceType === 'link') {
      if (!/^https?:\/\//i.test(String(next.externalUrl || ''))) throw new Error('Podaj poprawny adres zaczynający się od http:// lub https://.');
      if (existing?.fileId) await deleteFile(existing.fileId);
      next.fileId = '';
      next.fileName = '';
      next.fileType = '';
      next.fileSize = null;
    } else {
      throw new Error('Wybierz źródło dokumentu: plik albo link.');
    }

    const index = records.findIndex((item) => item.id === next.id);
    if (index >= 0) records[index] = next;
    else records.unshift(next);
    saveAll(records);
    return next;
  }

  async function removeDocument(id) {
    const records = readAll();
    const existing = records.find((item) => item.id === id);
    if (!existing) return;
    if (window.ZSTServerBridge?.enabled) {
      saveAll(records.filter((item) => item.id !== id));
      return;
    }
    if (existing.fileId) await deleteFile(existing.fileId);
    saveAll(records.filter((item) => item.id !== id));
  }

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') return `document-${window.crypto.randomUUID()}`;
    return `document-${Date.now()}-${Math.random().toString(16).slice(2, 9)}`;
  }

  window.ZSTDocumentStore = Object.freeze({
    storageKey: STORAGE_KEY,
    databaseName: DATABASE_NAME,
    categories: CATEGORIES,
    defaults: clone(DEFAULT_DOCUMENTS),
    readAll,
    saveAll,
    saveDocument,
    getFile,
    removeDocument,
    createId
  });
})(window);
