# tmw-topup-bot-js
- Config ทั้งหมดอยู่ใน `src/config.js`
- บอทจะ **auto-register commands** ตอนรัน ถ้าตั้ง `registerOnStart: true`


## เริ่มใช้งาน
1) แก้ `src/config.js` ใส่ `token` (และ `guildId` หากต้องการ register แบบ guild)
2) ติดตั้งและรัน
```bash
npm i
npm start