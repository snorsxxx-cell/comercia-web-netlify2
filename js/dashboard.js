const token = localStorage.getItem('comercia_token');
if (!token) {
  window.location.href = 'index.html';
}

const summary = document.getElementById('accountSummary');
const backupList = document.getElementById('backupList');
const backupForm = document.getElementById('backupForm');
const dashboardStatus = document.getElementById('dashboardStatus');
const logoutBtn = document.getElementById('logoutBtn');

const setStatus = (message, isError = false) => {
  dashboardStatus.textContent = message;
  dashboardStatus.className = `auth-status active ${isError ? 'error' : 'success'}`;
};

const authFetch = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`
    }
  });

  if (response.status === 401) {
    localStorage.removeItem('comercia_token');
    window.location.href = 'index.html';
    return null;
  }

  return response;
};

const renderSummary = (user) => {
  summary.innerHTML = `
    <div class="meta-row"><span>Correo</span><strong>${user.email}</strong></div>
    <div class="meta-row"><span>Usuario</span><strong>${user.username}</strong></div>
    <div class="meta-row"><span>Serial</span><strong>${user.serial}</strong></div>
    <div class="meta-row"><span>Cuenta creada</span><strong>${new Date(user.createdAt).toLocaleString('es-MX')}</strong></div>
  `;
};

const renderBackups = (items) => {
  if (!items.length) {
    backupList.innerHTML = '<div class="meta-row"><strong>Aún no hay respaldos subidos.</strong><span>Cuando subas un archivo, aparecerá aquí.</span></div>';
    return;
  }

  backupList.innerHTML = items.map((item) => `
    <div class="file-item">
      <div>
        <strong>${item.originalName}</strong>
        <small>${(item.fileSize / 1024 / 1024).toFixed(2)} MB · ${new Date(item.createdAt).toLocaleString('es-MX')}</small>
      </div>
      <button class="btn btn-secondary backup-download-btn" type="button" data-backup-id="${item.id}" data-backup-name="${item.originalName}">Descargar</button>
    </div>
  `).join('');
};

const downloadBackup = async (backupId, backupName) => {
  const response = await authFetch(`/api/backups/${backupId}/download`);
  if (!response) return;
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    setStatus(data?.message || 'No se pudo descargar el respaldo.', true);
    return;
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupName || 'respaldo.db';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

backupList?.addEventListener('click', (event) => {
  const button = event.target.closest('.backup-download-btn');
  if (!button) return;
  downloadBackup(button.dataset.backupId, button.dataset.backupName);
});

const loadDashboard = async () => {
  const meResponse = await authFetch('/api/auth/me');
  if (!meResponse) return;
  const meData = await meResponse.json();
  renderSummary(meData.user);

  const backupsResponse = await authFetch('/api/backups');
  if (!backupsResponse) return;
  const backupsData = await backupsResponse.json();
  renderBackups(backupsData.items || []);
};

backupForm?.addEventListener('submit', async (event) => {
  event.preventDefault();
  const fileInput = document.getElementById('backupFile');
  const file = fileInput?.files?.[0];
  if (!file) {
    setStatus('Selecciona un archivo antes de subirlo.', true);
    return;
  }

  const formData = new FormData();
  formData.append('backup', file);

  const response = await authFetch('/api/backups/upload', {
    method: 'POST',
    body: formData
  });

  if (!response) return;
  const data = await response.json();
  if (!response.ok) {
    setStatus(data.message || 'No se pudo subir el respaldo.', true);
    return;
  }

  backupForm.reset();
  setStatus('Respaldo subido correctamente.');
  loadDashboard();
});

logoutBtn?.addEventListener('click', () => {
  localStorage.removeItem('comercia_token');
  window.location.href = 'index.html';
});

loadDashboard();
