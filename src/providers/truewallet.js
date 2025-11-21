import Config from '../../Config.js';


/**
* @typedef {Object} RedeemResult
* @property {string} transactionId - ไอดีธุรกรรมของซอง (ไว้ป้องกันซ้ำ)
* @property {number} amountTHB - จำนวนเงิน (บาท)
* @property {string} message - ข้อความสรุปผลลัพธ์
*/


/**
* รับซอง TrueWallet จากลิงก์หรือโค้ด แล้วคืนค่า RedeemResult
* @param {{ linkOrCode: string, userId: string }} input
* @returns {Promise<RedeemResult>}
*/
export async function redeemEnvelope({ linkOrCode, userId }) {
const mode = Config.truewallet.mode;


if (mode === 'mock') {
// DEMO: ใส่ TEST<amount> เช่น TEST100 -> 100 บาท
const m = /TEST(\d+)/i.exec(linkOrCode);
const amount = m ? Number(m[1]) : 0;
if (!amount) {
throw new Error('โค้ด mock ไม่ถูกต้อง (ตัวอย่าง: TEST100)');
}
return {
transactionId: `mock-${userId}-${Date.now()}`,
amountTHB: amount,
message: `เติมเงิน mock สำเร็จ ${amount} บาท`
};
}


if (mode === 'http') {
const url = new URL('/redeem', Config.truewallet.baseUrl);
url.searchParams.set('code', linkOrCode);
url.searchParams.set('userId', userId);


const res = await fetch(url, {
headers: {
'Content-Type': 'application/json',
'Authorization': Config.truewallet.apiKey ? `Bearer ${Config.truewallet.apiKey}` : ''
}
});
if (!res.ok) {
const txt = await res.text().catch(() => '');
throw new Error(`API ตอบกลับผิดพลาด: ${res.status} ${txt}`);
}
/** @type {{transactionId:string, amount:number, message?:string}} */
const data = await res.json();
if (!data?.transactionId || typeof data.amount !== 'number') {
throw new Error('รูปแบบข้อมูลจาก API ไม่ถูกต้อง');
}
return {
transactionId: data.transactionId,
amountTHB: data.amount,
message: data.message || 'เติมเงินสำเร็จ'
};
}


throw new Error('Config.truewallet.mode ต้องเป็น "mock" หรือ "http"');
}