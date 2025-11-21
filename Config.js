export default {
token: "",
clientId: "1399469585542938624",
guildId: "1397606218712879215", // แนะนำใช้ guild command เพื่อลงเร็ว


// UI/Embed
brandColor: 0x7987AC, // สีประจำโปรเจกต์ของ Dev
shopName: "Role Shop",
currencyLabel: "เครดิต", // แสดงผลใน embed
thbToCreditRate: 1, // 1 THB = 1 เครดิต


// TrueWallet Provider
truewallet: {
mode: "mock", // "mock" | "http"
// เมื่อ mode = http จะเรียก API ภายนอกของ Dev เอง (เขียนเอง/เชื่อมเอง)
baseUrl: "https://your-truewallet-api.example.com", // เช่น https endpoint ของ Dev
apiKey: "YOUR_API_KEY" // ถ้าจำเป็น (แนบใน header)
}
};