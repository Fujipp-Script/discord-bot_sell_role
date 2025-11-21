import { Router } from 'express';
import { TrueWalletAngpao } from '../../packages/tw-angpao/src/index.js';

const r = Router();
const svc = new TrueWalletAngpao();

// auth ง่าย ๆ: X-API-Key หรือ Bearer
r.use((req, res, next) => {
  const apiKey = process.env.API_KEY || '';
  if (!apiKey) return next();
  const bearer = (req.headers['authorization'] || '').replace(/^Bearer\s+/i, '');
  const ok = req.get('x-api-key') === apiKey || bearer === apiKey;
  return ok ? next() : res.status(401).json({ error: 'unauthorized' });
});

r.get('/health', (req, res) => res.json({ ok: true }));

// นำเข้าคุกกี้ให้เบอร์ที่เลือก
r.post('/session/:msisdn/import-cookie', async (req, res) => {
  try {
    const { msisdn } = req.params;
    const { cookieString } = req.body || {};
    if (!cookieString) return res.status(400).json({ error: 'cookieString required' });
    await svc.importCookie(msisdn, cookieString);
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

r.get('/session/:msisdn/status', async (req, res) => {
  try {
    const { msisdn } = req.params;
    const has = await svc.hasCookie(msisdn);
    res.json({ msisdn, hasCookies: has });
  } catch (e) { res.status(500).json({ error: String(e.message || e) }); }
});

// POST: { msisdn, codeOrUrl }
r.post('/redeem', async (req, res) => {
  try {
    const { msisdn, codeOrUrl } = req.body || {};
    if (!msisdn || !codeOrUrl) return res.status(400).json({ error: 'msisdn and codeOrUrl required' });
    const rdm = await svc.redeem({ msisdn, codeOrUrl, timeoutMs: Number(process.env.REDEEM_TIMEOUT_MS || 30000) });
    res.json({ transactionId: rdm.transactionId, amount: rdm.amountTHB, message: rdm.message });
  } catch (e) {
    if (e.code === 'DUPLICATE') return res.status(409).json({ error: 'duplicate' });
    res.status(500).json({ error: String(e.message || e) });
  }
});

// GET: /redeem?msisdn=...&code=...
r.get('/redeem', async (req, res) => {
  try {
    const { msisdn, code } = req.query;
    if (!msisdn || !code) return res.status(400).json({ error: 'msisdn and code required' });
    const rdm = await svc.redeem({ msisdn, codeOrUrl: code, timeoutMs: Number(process.env.REDEEM_TIMEOUT_MS || 30000) });
    res.json({ transactionId: rdm.transactionId, amount: rdm.amountTHB, message: rdm.message });
  } catch (e) {
    if (e.code === 'DUPLICATE') return res.status(409).json({ error: 'duplicate' });
    res.status(500).json({ error: String(e.message || e) });
  }
});

export default r;