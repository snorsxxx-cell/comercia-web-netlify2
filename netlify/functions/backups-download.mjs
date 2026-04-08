import { error, methodNotAllowed } from './_lib/http.mjs';
import { requireUser } from './_lib/auth.mjs';
import { stores, backupMetaKey } from './_lib/storage.mjs';

export default async (request, context) => {
  if (request.method !== 'GET') return methodNotAllowed();
  const user = await requireUser(request);
  if (!user) return error('Acceso no autorizado.', 401);

  const backupId = context.params?.id;
  if (!backupId) return error('Archivo no encontrado.', 404);

  const meta = await stores.app().get(backupMetaKey(user.id, backupId), { type: 'json', consistency: 'strong' });
  if (!meta?.fileKey) return error('Archivo no encontrado.', 404);

  const blob = await stores.backups().get(meta.fileKey, { type: 'blob', consistency: 'strong' });
  if (!blob) return error('El archivo ya no existe en el servidor.', 404);

  return new Response(blob.stream(), {
    status: 200,
    headers: {
      'Content-Type': meta.contentType || 'application/octet-stream',
      'Content-Length': String(meta.fileSize || blob.size || 0),
      'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(meta.originalName || 'respaldo.db')}`,
      'Cache-Control': 'no-store'
    }
  });
};

export const config = {
  path: '/api/backups/:id/download'
};
