import { randomUUID } from 'node:crypto';
import { readJson, updateJson, writeJson } from './jsonStore.js';

const DEFAULT_CONTACT_DETAILS = Object.freeze({
  schoolName: 'Zespół Szkół Technicznych Tarnowo Podgórne',
  address: 'ul. Nowa 60, 62-080 Tarnowo Podgórne',
  management: [
    { name: 'Agata Herda', role: 'Dyrektor', email: 'dyrektor@zst-tp.pl' },
    { name: 'Marcin Kępara', role: 'Wicedyrektor', email: 'wicedyrektor@zsttp.nazwa.pl', needsVerification: true },
    { name: 'Katarzyna Witaszek', role: 'Wicedyrektor', email: 'wicedyrektor@zst-tp.pl' }
  ],
  practicalTrainingManager: {
    name: 'Barbara Szymczak',
    role: 'Kierownik szkolenia praktycznego',
    email: ''
  },
  offices: [
    {
      title: 'Sekretariat szkoły',
      employee: 'Joanna Wojtyńska',
      role: 'Referent',
      hours: '7:00–15:00',
      email: 'sekretariat@zst-tp.pl',
      phone: '+48 517 182 685'
    },
    {
      title: 'Sekretariat uczniowski',
      employee: 'Agnieszka Pachucka',
      role: 'Samodzielny referent',
      hours: '7:00–15:00',
      email: 'sekretariat@zst-tp.pl',
      phone: '+48 504 189 571'
    }
  ],
  privacyPolicyUrl: 'https://zst-tp.pl/polityka-prywatnosci/',
  informationClauseUrl: 'https://zst-tp.pl/klauzula-informacyjna/'
});

const DEFAULT_SUBMISSIONS = Object.freeze([]);

function cleanText(value, maxLength, fieldName) {
  const text = String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (text.length > maxLength) throw new TypeError(`Pole „${fieldName}” jest zbyt długie.`);
  return text;
}

function normalizeEmail(value, fieldName) {
  const email = cleanText(value, 180, fieldName);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new TypeError(`Pole „${fieldName}” zawiera niepoprawny adres e-mail.`);
  }
  return email;
}

function normalizeHttpUrl(value, fieldName) {
  const input = cleanText(value, 500, fieldName);
  if (!input) return '';
  let parsed;
  try {
    parsed = new URL(input);
  } catch {
    throw new TypeError(`Pole „${fieldName}” musi zawierać poprawny adres URL.`);
  }
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw new TypeError(`Pole „${fieldName}” może prowadzić wyłącznie do adresu HTTP lub HTTPS.`);
  }
  return parsed.href;
}

function normalizeContactDetails(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new TypeError('Nieprawidłowe dane strony Kontakt.');
  }

  const managementInput = Array.isArray(input.management) ? input.management : [];
  const officesInput = Array.isArray(input.offices) ? input.offices : [];
  if (managementInput.length > 30 || officesInput.length > 30) {
    throw new TypeError('Można dodać maksymalnie 30 osób dyrekcji i 30 punktów kontaktu.');
  }

  const practical = input.practicalTrainingManager && typeof input.practicalTrainingManager === 'object'
    ? input.practicalTrainingManager
    : {};

  const normalized = {
    schoolName: cleanText(input.schoolName, 180, 'Nazwa szkoły'),
    address: cleanText(input.address, 220, 'Adres szkoły'),
    privacyPolicyUrl: normalizeHttpUrl(input.privacyPolicyUrl, 'Polityka prywatności'),
    informationClauseUrl: normalizeHttpUrl(input.informationClauseUrl, 'Klauzula informacyjna'),
    management: managementInput.map((person, index) => ({
      name: cleanText(person?.name, 140, `Dyrekcja ${index + 1} — imię i nazwisko`),
      role: cleanText(person?.role, 140, `Dyrekcja ${index + 1} — stanowisko`),
      email: normalizeEmail(person?.email, `Dyrekcja ${index + 1} — e-mail`),
      needsVerification: Boolean(person?.needsVerification)
    })).filter((person) => person.name || person.role || person.email),
    practicalTrainingManager: {
      name: cleanText(practical.name, 140, 'Kierownik szkolenia praktycznego — imię i nazwisko'),
      role: cleanText(practical.role, 140, 'Kierownik szkolenia praktycznego — stanowisko'),
      email: normalizeEmail(practical.email, 'Kierownik szkolenia praktycznego — e-mail')
    },
    offices: officesInput.map((office, index) => ({
      title: cleanText(office?.title, 140, `Sekretariat ${index + 1} — nazwa`),
      employee: cleanText(office?.employee, 140, `Sekretariat ${index + 1} — osoba`),
      role: cleanText(office?.role, 140, `Sekretariat ${index + 1} — stanowisko`),
      hours: cleanText(office?.hours, 100, `Sekretariat ${index + 1} — godziny`),
      email: normalizeEmail(office?.email, `Sekretariat ${index + 1} — e-mail`),
      phone: cleanText(office?.phone, 60, `Sekretariat ${index + 1} — telefon`)
    })).filter((office) => Object.values(office).some(Boolean))
  };

  if (!normalized.schoolName || !normalized.address) {
    throw new TypeError('Nazwa szkoły i adres są wymagane.');
  }
  return normalized;
}

export async function readContactDetails() {
  const saved = await readJson('contact', null);
  if (saved === null) return structuredClone(DEFAULT_CONTACT_DETAILS);
  return normalizeContactDetails({ ...DEFAULT_CONTACT_DETAILS, ...saved });
}

export async function saveContactDetails(input) {
  const normalized = normalizeContactDetails(input);
  await writeJson('contact', normalized);
  return normalized;
}

export async function readContactSubmissions() {
  const records = await readJson('contact-submissions', DEFAULT_SUBMISSIONS);
  if (!Array.isArray(records)) throw new Error('Plik contact-submissions.json musi zawierać tablicę.');
  return records
    .filter((record) => record && typeof record.id === 'string')
    .sort((left, right) => String(right.createdAt).localeCompare(String(left.createdAt)));
}

export async function createContactSubmission(input) {
  const name = cleanText(input.name, 100, 'Imię i nazwisko');
  const email = normalizeEmail(input.email, 'E-mail');
  const subject = cleanText(input.subject, 160, 'Temat');
  const message = cleanText(input.message, 5000, 'Wiadomość');
  const consentAccepted = input.consent === 'on' || input.consent === true || input.consentAccepted === true;

  if (!subject || !message) throw new TypeError('Uzupełnij temat i treść wiadomości.');
  if (!consentAccepted) throw new TypeError('Zaznacz wymagane potwierdzenie dotyczące przetwarzania danych.');

  const record = {
    id: `contact-${randomUUID()}`,
    name,
    email,
    subject,
    message,
    consentAccepted: true,
    consentAcceptedAt: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    status: 'new'
  };

  await updateJson('contact-submissions', (records) => {
    const current = Array.isArray(records) ? records : [];
    if (current.length >= 10000) throw new Error('Skrzynka osiągnęła limit zapisanych wiadomości.');
    return [record, ...current];
  }, []);
  return record;
}

export async function updateContactSubmissionStatus(id, status) {
  if (!['new', 'read', 'archived'].includes(status)) {
    throw new TypeError('Nieprawidłowy status wiadomości.');
  }
  let previousStatus = null;
  let found = false;
  await updateJson('contact-submissions', (records) => {
    const current = Array.isArray(records) ? records : [];
    return current.map((record) => {
      if (record.id !== id) return record;
      found = true;
      previousStatus = record.status;
      return { ...record, status, updatedAt: new Date().toISOString() };
    });
  }, []);
  return found ? { found: true, previousStatus, status } : { found: false };
}

export async function deleteContactSubmission(id) {
  let found = false;
  await updateJson('contact-submissions', (records) => {
    const current = Array.isArray(records) ? records : [];
    const next = current.filter((record) => {
      if (record.id !== id) return true;
      found = true;
      return false;
    });
    return next;
  }, []);
  return found;
}
