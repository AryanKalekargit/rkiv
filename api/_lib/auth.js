const crypto = require('crypto');

const COOKIE_NAME = 'rkiv_session';
const TTL_SECONDS = 30 * 24 * 60 * 60;

function getSecret() {
  return process.env.RKIV_SESSION_SECRET || process.env.RKIV_PASSWORD || '';
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sign(exp) {
  const secret = getSecret();
  return crypto.createHmac('sha256', secret).update(String(exp)).digest('hex');
}

function makeCookieToken() {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  return `${exp}.${sign(exp)}`;
}

function parseCookies(req) {
  const raw = req.headers?.cookie || '';
  const out = {};
  for (const part of raw.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = decodeURIComponent(v);
  }
  return out;
}

function isAuthenticated(req) {
  if (!process.env.RKIV_PASSWORD || !getSecret()) return false;
  const cookies = parseCookies(req);
  const token = cookies[COOKIE_NAME];
  if (!token || !token.includes('.')) return false;
  const [expStr, sig] = token.split('.');
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || exp * 1000 <= Date.now()) return false;
  return safeEqual(sig, sign(exp));
}

function setSessionCookie(req, res, token, maxAge) {
  const isHttps = Boolean(process.env.VERCEL || req.headers?.['x-forwarded-proto'] === 'https');
  const attrs = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`
  ];
  if (isHttps) attrs.push('Secure');
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function requireAuth(req, res) {
  if (!process.env.RKIV_PASSWORD) {
    res.status(503).json({ error: 'Set RKIV_PASSWORD in Vercel environment variables to enable the discovery proxy.' });
    return false;
  }
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: 'Unauthorized. Sign in to rkiv. first.' });
    return false;
  }
  return true;
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  return new Promise(resolve => {
    let raw = '';
    req.on('data', chunk => { raw += chunk; if (raw.length > 65536) raw = ''; });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

module.exports = {
  TTL_SECONDS,
  safeEqual,
  makeCookieToken,
  isAuthenticated,
  setSessionCookie,
  requireAuth,
  readJsonBody
};
