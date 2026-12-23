const { requireAuth } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!requireAuth(req, res)) return;

  const token = process.env.GITHUB_TOKEN || '';
  const username = String(req.query?.username || process.env.GITHUB_USERNAME || '').trim();
  const skipForks = req.query?.skipForks !== '0';

  if (!token && !username) {
    return res.status(400).json({ error: 'Set GITHUB_TOKEN or GITHUB_USERNAME in Vercel environment variables.' });
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'rkiv-discovery-proxy'
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = token && !req.query?.username
    ? 'https://api.github.com/user/repos?per_page=50&sort=updated'
    : `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=50&sort=updated`;

  try {
    const ghRes = await fetch(url, { headers });
    if (!ghRes.ok) {
      return res.status(ghRes.status).json({ error: `GitHub API returned ${ghRes.status}` });
    }
    const repos = await ghRes.json();
    if (!Array.isArray(repos)) return res.status(502).json({ error: 'Unexpected GitHub response' });

    const items = [];
    for (const r of repos) {
      if (skipForks && r.fork) continue;
      let languages = r.language ? [r.language] : [];
      let readme = '';
      if (items.length < 20) {
        try {
          const lr = await fetch(r.languages_url, { headers });
          if (lr.ok) {
            const ld = await lr.json();
            const keys = Object.keys(ld);
            if (keys.length) languages = keys.slice(0, 8);
          }
        } catch {}
        try {
          const rr = await fetch(`https://api.github.com/repos/${r.full_name}/readme`, {
            headers: { ...headers, Accept: 'application/vnd.github.raw+json' }
          });
          if (rr.ok) readme = (await rr.text()).slice(0, 2500);
        } catch {}
      }
      const entry = {
        provider: 'github',
        externalId: String(r.id),
        name: r.name,
        repoKey: r.full_name,
        repository: r.html_url,
        sourceUrl: r.html_url,
        url: r.homepage || '',
        linkLabel: r.homepage ? 'Live site' : '',
        description: r.description || '',
        languages,
        topics: Array.isArray(r.topics) ? r.topics : [],
        statusLabel: r.archived ? 'Archived' : (r.private ? 'Private repo' : 'Public repo'),
        createdAt: r.created_at || '',
        updatedAt: r.updated_at || ''
      };
      if (readme) entry.readme = readme;
      items.push(entry);
    }

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'GitHub proxy failure' });
  }
};
