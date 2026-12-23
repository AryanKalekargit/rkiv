const { requireAuth } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!requireAuth(req, res)) return;

  const token = process.env.VERCEL_TOKEN || '';
  if (!token) {
    return res.status(400).json({ error: 'Set VERCEL_TOKEN in Vercel environment variables.' });
  }

  const teamId = String(req.query?.teamId || process.env.VERCEL_TEAM_ID || '').trim();
  const qs = new URLSearchParams({ limit: '50' });
  if (teamId) qs.set('teamId', teamId);

  try {
    const vRes = await fetch(`https://api.vercel.com/v9/projects?${qs.toString()}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!vRes.ok) {
      return res.status(vRes.status).json({ error: `Vercel API returned ${vRes.status}` });
    }
    const data = await vRes.json();
    const list = Array.isArray(data.projects) ? data.projects : [];

    const items = list.map(p => {
      const alias = p.targets?.production?.alias?.[0] || p.latestDeployments?.[0]?.url || '';
      const liveUrl = alias ? (alias.startsWith('http') ? alias : `https://${alias}`) : '';
      const linkObj = p.link || {};
      const repoKey = (linkObj.org && linkObj.repo) ? `${linkObj.org}/${linkObj.repo}` : '';
      const repoUrl = linkObj.type === 'github' && repoKey ? `https://github.com/${repoKey}` : '';
      return {
        provider: 'vercel',
        externalId: String(p.id),
        name: p.name,
        repoKey,
        repository: repoUrl,
        url: liveUrl,
        sourceUrl: 'https://vercel.com/dashboard',
        linkLabel: 'Live deployment',
        frameworks: p.framework ? [p.framework] : [],
        statusLabel: p.latestDeployments?.[0]?.readyState || 'Connected',
        createdAt: p.createdAt ? new Date(p.createdAt).toISOString() : '',
        updatedAt: p.updatedAt ? new Date(p.updatedAt).toISOString() : ''
      };
    });

    return res.status(200).json({ items });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Vercel proxy failure' });
  }
};
