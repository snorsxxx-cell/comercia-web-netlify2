import { json, error, methodNotAllowed } from './_lib/http.mjs';
import { requireUser } from './_lib/auth.mjs';

export default async (request) => {
  if (request.method !== 'GET') return methodNotAllowed();
  const user = await requireUser(request);
  if (!user) return error('Acceso no autorizado.', 401);

  return json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      serial: user.serial,
      createdAt: user.createdAt
    }
  });
};

export const config = {
  path: '/api/auth/me'
};
