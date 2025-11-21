import { chromium } from 'playwright';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';

export class TrueWalletAngpao {
  /**
   * @param {{ dataDir?: string, acceptText?: string, successText?: string }} opts
   */
  constructor(opts = {}) {
    this.dataDir = opts.dataDir || path.resolve('api/data');
    this.acceptText = opts.acceptText || process.env.TM_ACCEPT_TEXT || 'รับซอง';
    this.successText = opts.successText || process.env.TM_SUCCESS_TEXT || 'สำเร็จ';
    this.sessionsDir = path.join(this.dataDir, 'sessions');
    this.redeemLog = path.join(this.dataDir, 'redeems.json');
  }

  async _ensure() {
    await fs.mkdir(this.dataDir, { recursive: true });
    await fs.mkdir(this.sessionsDir, { recursive: true });
    try { await fs.access(this.redeemLog); } catch { await fs.writeFile(this.redeemLog, JSON.stringify({ ids: [] }, null, 2)); }
  }

  _cookieFile(msisdn) {
    return path.join(this.sessionsDir, `${String(msisdn)}.cookies.json`);
  }

  /** นำเข้าคุกกี้ (ของเบอร์ร้าน) เก็บแยกตาม msisdn */
  async importCookie(msisdn, cookieString) {
    await this._ensure();
    const arr = String(cookieString).split(';').map(s => {
      const t = s.trim();
      const i = t.indexOf('=');
      const name = t.slice(0, i);
      const value = t.slice(i + 1);
      return { name, value, domain: '.truemoney.com', path: '/', httpOnly: false, secure: true, sameSite: 'Lax' };
    });
    await fs.writeFile(this._cookieFile(msisdn), JSON.stringify(arr, null, 2));
  }

  /** ตรวจว่ามีคุกกี้ของเบอร์นี้หรือยัง */
  async hasCookie(msisdn) {
    try {
      const buf = await fs.readFile(this._cookieFile(msisdn), 'utf8');
      const j = JSON.parse(buf);
      return Array.isArray(j) && j.length > 0;
    } catch { return false; }
  }

  /** redeem โดยอิง msisdn + code/link (แยก session ต่อเบอร์) */
  async redeem({ msisdn, codeOrUrl, timeoutMs = 30000 }) {
    await this._ensure();
    const db = JSON.parse(await fs.readFile(this.redeemLog, 'utf8'));
    const transactionId = 'tm-' + crypto.createHash('sha1').update(String(codeOrUrl)).digest('hex').slice(0, 16);
    if (db.ids.includes(transactionId)) {
      const err = new Error('duplicate'); err.code = 'DUPLICATE'; err.details = { transactionId }; throw err;
    }

    const amountTHB = await this._redeemWithBrowser(msisdn, codeOrUrl, timeoutMs);
    db.ids.push(transactionId);
    await fs.writeFile(this.redeemLog, JSON.stringify(db, null, 2));
    return { transactionId, amountTHB, message: 'redeemed' };
  }

  _toUrl(codeOrUrl) {
    try { return new URL(String(codeOrUrl)).toString(); }
    catch { return 'https://gift.truemoney.com/campaign/?v=' + encodeURIComponent(String(codeOrUrl)); }
  }

  _extractAmountTHB(html) {
    const i = html.indexOf('บาท');
    if (i > 0) {
      const s = html.slice(Math.max(0, i - 24), i);
      const digits = s.split('').filter(ch => '0123456789.'.includes(ch)).join('');
      const n = Number(digits); if (!Number.isNaN(n) && n > 0) return n;
    }
    const j = html.indexOf('THB');
    if (j > 0) {
      const s = html.slice(Math.max(0, j - 24), j);
      const digits = s.split('').filter(ch => '0123456789.'.includes(ch)).join('');
      const n = Number(digits); if (!Number.isNaN(n) && n > 0) return n;
    }
    const k = html.indexOf('฿');
    if (k > 0) {
      const s = html.slice(k + 1, k + 12);
      const digits = s.split('').filter(ch => '0123456789.'.includes(ch)).join('');
      const n = Number(digits); if (!Number.isNaN(n) && n > 0) return n;
    }
    return 0;
  }

  async _redeemWithBrowser(msisdn, codeOrUrl, timeoutMs) {
    const url = this._toUrl(codeOrUrl);
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext();
    try {
      // โหลดคุกกี้ของเบอร์นั้น
      try {
        const buf = await fs.readFile(this._cookieFile(msisdn), 'utf8');
        const cookies = JSON.parse(buf);
        if (Array.isArray(cookies) && cookies.length) await context.addCookies(cookies);
      } catch {}

      const page = await context.newPage();
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: timeoutMs });

      // กดรับซอง
      try { await page.getByText(this.acceptText, { exact: false }).first().click({ timeout: 5000 }); } catch {}
      try { await page.locator('button').filter({ hasText: 'รับ' }).first().click({ timeout: 5000 }); } catch {}

      await page.waitForTimeout(3000);
      const html = await page.content();

      if (/ใช้ไปแล้ว|already\s*used|หมดอายุ/i.test(html)) {
        const err = new Error('already used'); err.code = 'DUPLICATE'; throw err;
      }

      const amountTHB = this._extractAmountTHB(html);
      return amountTHB;
    } finally { await browser.close(); }
  }
}