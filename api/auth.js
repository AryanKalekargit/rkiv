const {
  TTL_SECONDS,
  safeEqual,
  makeCookieToken,
  isAuthenticated,
  setSessionCookie,
  readJsonBody
} = require('./_lib/auth');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const expected = process.env.RKIV_PASSWORD || '';

  if (req.method === 'GET') {
    return res.status(200).json({
      available: true,
      serverAuthEnabled: Boolean(expected),
      authenticated: isAuthenticated(req)
    });
  }

  if (req.method === 'POST') {
    if (!expected) {
      return res.status(503).json({ error: 'RKIV_PASSWORD is not configured on the server.' });
    }
    const body = await readJsonBody(req);
    if (!safeEqual(body?.password || '', expected)) {
      return res.status(401).json({ error: 'Incorrect password.' });
    }
    setSessionCookie(req, res, makeCookieToken(), TTL_SECONDS);
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'DELETE') {
    setSessionCookie(req, res, '', 0);
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ error: 'Method not allowed' });
};
