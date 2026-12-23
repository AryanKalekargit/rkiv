const { requireAuth } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!requireAuth(req, res)) return;

  const repo = String(req.query?.repo || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]+\/[a-z0-9_.-]+$/.test(repo)) {
    return res.status(400).json({ error: 'Valid owner/repo parameter required.' });
  }

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'rkiv-discovery-proxy'
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

  try {
    const [cRes, rRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${repo}/commits?per_page=8`, { headers }),
      fetch(`https://api.github.com/repos/${repo}/releases?per_page=5`, { headers })
    ]);
    if (!cRes.ok) {
      return res.status(cRes.status).json({ error: `GitHub history API returned ${cRes.status}` });
    }
    const commits = await cRes.json();
    const releases = rRes.ok ? await rRes.json() : [];

    const relItems = (Array.isArray(releases) ? releases : []).map(rel => ({
      kind: 'Release',
      title: String(rel.name || rel.tag_name || 'Release'),
      date: String(rel.published_at || rel.created_at || ''),
      sha: String(rel.tag_name || ''),
      author: String(rel.author?.login || ''),
      url: String(rel.html_url || '')
    }));

    const comItems = (Array.isArray(commits) ? commits : []).map(c => ({
      kind: 'Commit',
      title: String(c.commit?.message || 'Commit').split('\n')[0].slice(0, 120),
      date: String(c.commit?.author?.date || ''),
      sha: String(c.sha || '').slice(0, 7),
      author: String(c.commit?.author?.name || c.author?.login || ''),
      url: String(c.html_url || '')
    }));

    const items = [...relItems, ...comItems]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 12);

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'GitHub history proxy failure' });
  }
};
