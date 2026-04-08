import crypto from 'node:crypto';
import { json, error, methodNotAllowed } from './_lib/http.mjs';
import { requireUser } from './_lib/auth.mjs';
import { stores, backupFileKey, backupMetaKey } from './_lib/storage.mjs';

const allowedExtensions = ['.db', '.sqlite', '.sqlite3', '.bak'];
const maxBytes = 50 * 1024 * 1024;

const getExtension = (filename = '') => {
  const lower = String(filename).toLowerCase();
  const index = lower.lastIndexOf('.');
  return index >= 0 ? lower.slice(index) : '';
};

export default async (request) => {
  if (request.method !== 'POST') return methodNotAllowed();
  const user = await requireUser(request);
  if (!user) return error('Acceso no autorizado.', 401);

  const form = await request.formData().catch(() => null);
  if (!form) return error('Solicitud inválida.', 400);
  const file = form.get('backup');
  if (!(file instanceof File)) return error('Selecciona un archivo válido.', 400);

  const extension = getExtension(file.name);
  if (!allowedExtensions.includes(extension)) {
    return error('Solo se permiten archivos .db, .sqlite, .sqlite3 o .bak', 400);
  }
  if (file.size > maxBytes) {
    return error('El archivo excede el límite de 50 MB.', 400);
  }

  const backupId = crypto.randomUUID();
  const fileKey = backupFileKey(user.id, backupId, file.name);
  const createdAt = new Date().toISOString();

  await stores.backups().set(fileKey, file, {
    metadata: {
      userId: user.id,
      backupId,
      originalName: file.name,
      createdAt,
      fileSize: file.size,
      contentType: file.type || 'application/octet-stream'
    }
  });

  await stores.app().setJSON(backupMetaKey(user.id, backupId), {
    id: backupId,
    userId: user.id,
    originalName: file.name,
    fileName: file.name,
    fileKey,
    fileSize: file.size,
    contentType: file.type || 'application/octet-stream',
    createdAt
  });

  return json({ message: 'Respaldo subido correctamente.' });
};

export const config = {
  path: '/api/backups/upload'
};
