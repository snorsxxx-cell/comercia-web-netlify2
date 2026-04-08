import { getStore } from '@netlify/blobs';

export const stores = {
  app: () => getStore('comercia-app'),
  backups: () => getStore('comercia-backups')
};

export const normalizeEmail = (value = '') => String(value).trim().toLowerCase();
export const normalizeUsername = (value = '') => String(value).trim().toLowerCase();
export const normalizeSerial = (value = '') => String(value).trim().toUpperCase();

export const userKey = (userId) => `users/${userId}`;
export const emailIndexKey = (email) => `indexes/email/${normalizeEmail(email)}`;
export const usernameIndexKey = (username) => `indexes/username/${normalizeUsername(username)}`;
export const serialIndexKey = (serial) => `indexes/serial/${normalizeSerial(serial)}`;
export const serialKey = (serial) => `serials/${normalizeSerial(serial)}`;
export const backupMetaKey = (userId, backupId) => `backup-meta/${userId}/${backupId}`;
export const backupFileKey = (userId, backupId, filename) => `backup-files/${userId}/${backupId}/${filename}`;

export async function syncSerialsFromEnv() {
  const raw = process.env.SERIALS_JSON;
  if (!raw) return;

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return;
  }

  if (!Array.isArray(parsed)) return;
  const appStore = stores.app();

  await Promise.all(parsed.map(async (serialValue) => {
    const serial = normalizeSerial(serialValue);
    if (!serial) return;
    await appStore.setJSON(serialKey(serial), {
      serial,
      isUsed: false,
      usedByUserId: null,
      createdAt: new Date().toISOString()
    }, { onlyIfNew: true });
  }));
}
