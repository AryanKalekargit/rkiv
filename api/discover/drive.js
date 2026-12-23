const { requireAuth } = require('../_lib/auth');

async function resolveDriveToken() {
  if (process.env.GOOGLE_DRIVE_TOKEN) return process.env.GOOGLE_DRIVE_TOKEN;
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) return '';

  const body = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    refresh_token: GOOGLE_REFRESH_TOKEN,
    grant_type: 'refresh_token'
  });
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString()
  });
  if (!res.ok) throw Error(`Google OAuth token refresh failed (${res.status})`);
  const data = await res.json();
  return data.access_token || '';
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!requireAuth(req, res)) return;

  try {
    const token = await resolveDriveToken();
    if (!token) {
      return res.status(400).json({ error: 'Configure GOOGLE_DRIVE_TOKEN or Google OAuth refresh env vars in Vercel.' });
    }

    const folderId = String(req.query?.folderId || process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim();
    const qParts = ['trashed = false'];
    if (folderId) {
      const safeFolder = folderId.replace(/[^a-zA-Z0-9_-]/g, '');
      qParts.push(`'${safeFolder}' in parents`);
    } else {
      qParts.push("mimeType = 'application/vnd.google-apps.folder'");
    }

    const qs = new URLSearchParams({
      q: qParts.join(' and '),
      pageSize: '50',
      fields: 'files(id,name,description,mimeType,webViewLink,createdTime,modifiedTime)'
    });

    const dRes = await fetch(`https://www.googleapis.com/drive/v3/files?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!dRes.ok) {
      return res.status(dRes.status).json({ error: `Google Drive API returned ${dRes.status}` });
    }
    const data = await dRes.json();
    const files = Array.isArray(data.files) ? data.files : [];

    const items = files.map(f => ({
      provider: 'drive',
      externalId: String(f.id),
      name: f.name,
      description: f.description || '',
      type: f.mimeType === 'application/vnd.google-apps.folder' ? 'Project folder' : 'Documentation',
      url: f.webViewLink || '',
      sourceUrl: f.webViewLink || '',
      linkLabel: 'Drive item',
      createdAt: f.createdTime || '',
      updatedAt: f.modifiedTime || ''
    }));

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Drive proxy failure' });
  }
};
