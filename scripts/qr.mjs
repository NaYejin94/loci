// 테이블용 QR 생성: node scripts/qr.mjs <URL>
// 예: node scripts/qr.mjs https://nabi.vercel.app/c/<slug>/nabi
import QRCode from "qrcode";

const url = process.argv[2];
if (!url) {
  console.error("사용법: node scripts/qr.mjs <URL>");
  process.exit(1);
}

await QRCode.toFile("nabi-qr.png", url, { width: 800, margin: 2 });
console.log(`✅ nabi-qr.png 생성 완료 → ${url}`);
console.log(await QRCode.toString(url, { type: "terminal", small: true }));
