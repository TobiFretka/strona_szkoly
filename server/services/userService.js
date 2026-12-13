import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { readJson, updateJson } from './jsonStore.js';

const USERS_FILE = 'users';
const BCRYPT_COST = 12;

function normalizeUsername(username) {
  return String(username ?? '').trim().toLowerCase();
}

export async function findUserByUsername(username) {
  const normalized = normalizeUsername(username);
  const users = await readJson(USERS_FILE, []);
  if (!Array.isArray(users)) throw new Error('Plik users.json ma nieprawidłową strukturę.');

  return users.find((user) => user.username === normalized && user.active === true) ?? null;
}

export async function createAdminUser(username, password) {
  const normalized = normalizeUsername(username);

  if (!/^[a-z0-9._-]{3,32}$/.test(normalized)) {
    throw new Error('Login musi mieć 3–32 znaki: litery a-z, cyfry, kropka, myślnik lub podkreślenie.');
  }
  if (typeof password !== 'string' || password.length < 12) {
    throw new Error('Hasło musi mieć co najmniej 12 znaków.');
  }
  if (bcrypt.truncates(password)) {
    throw new Error('Hasło jest zbyt długie w kodowaniu UTF-8. Limit bcrypt to 72 bajty.');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const createdAt = new Date().toISOString();
  const newUser = {
    id: randomUUID(),
    username: normalized,
    passwordHash,
    role: 'admin',
    active: true,
    createdAt,
    updatedAt: createdAt
  };

  await updateJson(USERS_FILE, (users) => {
    if (!Array.isArray(users)) throw new Error('Plik users.json ma nieprawidłową strukturę.');
    if (users.some((user) => user.username === normalized)) {
      throw new Error(`Konto „${normalized}” już istnieje.`);
    }
    return [...users, newUser];
  }, []);

  return { id: newUser.id, username: newUser.username, role: newUser.role };
}

export async function verifyPassword(user, password) {
  if (!user || typeof password !== 'string') return false;
  return bcrypt.compare(password, user.passwordHash);
}
