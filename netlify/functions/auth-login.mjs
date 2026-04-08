import { json, error, methodNotAllowed } from './_lib/http.mjs';
import { createToken, verifyPassword } from './_lib/auth.mjs';
import { stores, normalizeEmail, normalizeUsername, emailIndexKey, usernameIndexKey, userKey } from './_lib/storage.mjs';

export default async (request) => {
  if (request.method !== 'POST') return methodNotAllowed();
  const body = await request.json().catch(() => null);
  if (!body) return error('Solicitud inválida.', 400);

  const identifierRaw = String(body.identifier || '').trim();
  const password = String(body.password || '');
  if (!identifierRaw || !password) return error('Captura tu usuario/correo y contraseña.', 400);

  const byEmail = identifierRaw.includes('@');
  const indexKey = byEmail ? emailIndexKey(normalizeEmail(identifierRaw)) : usernameIndexKey(normalizeUsername(identifierRaw));
  const appStore = stores.app();
  const indexRow = await appStore.get(indexKey, { type: 'json', consistency: 'strong' });
  if (!indexRow?.userId) return error('Usuario o contraseña incorrectos.', 401);

  const user = await appStore.get(userKey(indexRow.userId), { type: 'json', consistency: 'strong' });
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return error('Usuario o contraseña incorrectos.', 401);
  }

  return json({
    token: createToken(user),
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      serial: user.serial
    }
  });
};

export const config = {
  path: '/api/auth/login'
};
