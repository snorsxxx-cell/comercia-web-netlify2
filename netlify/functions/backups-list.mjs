import { json, error, methodNotAllowed } from './_lib/http.mjs';
import { requireUser } from './_lib/auth.mjs';
import { stores } from './_lib/storage.mjs';

export default async (request) => {
  if (request.method !== 'GET') return methodNotAllowed();
  const user = await requireUser(request);
  if (!user) return error('Acceso no autorizado.', 401);

  const appStore = stores.app();
  const { blobs } = await appStore.list({ prefix: `backup-meta/${user.id}/` });
  const items = await Promise.all(blobs.map((blob) => appStore.get(blob.key, { type: 'json', consistency: 'strong' })));
  items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return json({
    items: items.map((item) => ({
      id: item.id,
      originalName: item.originalName,
      fileName: item.fileName,
      fileSize: item.fileSize,
      createdAt: item.createdAt
    }))
  });
};

export const config = {
  path: '/api/backups'
};
