const { isAuthenticated } = require('../_lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const authorized = isAuthenticated(req);
  const driveOAuth = Boolean(
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  );

  return res.status(200).json({
    available: true,
    serverAuthEnabled: Boolean(process.env.RKIV_PASSWORD),
    authorized,
    providers: authorized ? {
      github: Boolean(process.env.GITHUB_TOKEN || process.env.GITHUB_USERNAME),
      vercel: Boolean(process.env.VERCEL_TOKEN),
      drive: Boolean(process.env.GOOGLE_DRIVE_TOKEN || driveOAuth)
    } : { github: false, vercel: false, drive: false },
    githubUsername: authorized ? (process.env.GITHUB_USERNAME || '') : ''
  });
};
