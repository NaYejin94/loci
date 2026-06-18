// 나비 스타일 QR 생성: node scripts/qr-cat.mjs <URL> [out.svg]
// 예: node scripts/qr-cat.mjs https://nabi.vercel.app/nabi
// 둥근 모듈 + 브랜드 컬러(크림/먹색) + 가운데 나비 얼굴(nabi_avatar.svg).
import QRCode from "qrcode";
import { readFileSync, writeFileSync } from "node:fs";

const url = process.argv[2];
const out = process.argv[3] ?? "nabi-qr.svg";
if (!url) {
  console.error("사용법: node scripts/qr-cat.mjs <URL> [out.svg]");
  process.exit(1);
}

// 브랜드 컬러 (app/globals.css)
const BG = "#F5EDD8"; // 크림 배경
const FG = "#292524"; // 먹색 모듈

// 가운데 로고는 에러보정 H에서 안전. quietZone(여백) 4모듈.
const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
const n = qr.modules.size;
const data = qr.modules.data;
const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 0 : data[r * n + c]);

const QZ = 4; // quiet zone
const total = n + QZ * 2;
const S = 24; // 모듈당 px
const px = total * S;

// 파인더(코너 3개) 영역인지 — 둥근 사각으로 따로 그림
const inFinder = (r, c) =>
  (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

// 가운데 로고가 덮을 영역(모듈 좌표) — 이 안의 점은 생략해 깔끔하게
const logoModules = Math.round(n * 0.2);
const lo = Math.floor((n - logoModules) / 2);
const hi = lo + logoModules;
const inLogo = (r, c) => r >= lo && r < hi && c >= lo && c < hi;

let dots = "";
for (let r = 0; r < n; r++) {
  for (let c = 0; c < n; c++) {
    if (!at(r, c) || inFinder(r, c) || inLogo(r, c)) continue;
    const x = (c + QZ) * S;
    const y = (r + QZ) * S;
    // 살짝 둥근 사각 — 인접 모듈이 붙어 스캔이 안정적 (도트보다 디코딩 강함)
    const rad = S * 0.32;
    dots += `<rect x="${x}" y="${y}" width="${S}" height="${S}" rx="${rad}" />`;
  }
}

// 파인더: 바깥 둥근 사각 + 안쪽 둥근 점. 귀처럼 살짝 부드럽게.
function finder(rr, cc) {
  const x = (cc + QZ) * S;
  const y = (rr + QZ) * S;
  const o = S * 7;
  const rad = S * 2.2;
  return `
    <rect x="${x}" y="${y}" width="${o}" height="${o}" rx="${rad}" fill="${FG}"/>
    <rect x="${x + S}" y="${y + S}" width="${o - 2 * S}" height="${o - 2 * S}" rx="${rad - S}" fill="${BG}"/>
    <rect x="${x + 2 * S}" y="${y + 2 * S}" width="${o - 4 * S}" height="${o - 4 * S}" rx="${rad - 2 * S}" fill="${FG}"/>`;
}

// 가운데 나비 얼굴 (public/nabi_avatar.svg — 앱 전체에서 쓰는 브랜드 마크)
const cat = readFileSync(new URL("../public/nabi_avatar.svg", import.meta.url), "utf8");
let catInner = cat.replace(/^[\s\S]*?<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
// clipPath 의존 제거(일부 래스터라이저가 클립을 무시해 본체가 사라짐) — 본체 path는 이미 닫힌 도형
catInner = catInner.replace(/<defs>[\s\S]*?<\/defs>/g, "").replace(/\s*clip-path="[^"]*"/g, "");
// nabi_avatar.svg는 960x540 와이드 — 고양이 실제 영역으로 크롭해 원 안에 꽉 채움
// crop bbox: x 150, y 8, w 644, h 540 (중심 472,278)
const cw = 644, ch = 540, ccx = 472, ccy = 278;
const logoPx = logoModules * S;
const logoX = (lo + QZ) * S;
const logoY = (lo + QZ) * S;
const r = logoPx / 2 + S * 0.7;
const cx = logoX + logoPx / 2;
const cy = logoY + logoPx / 2;
const D = r * 2 * 0.92; // 원 안쪽으로 살짝 여유
const s = D / Math.max(cw, ch);
const tx = cx - ccx * s;
const ty = cy - ccy * s;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${px}" height="${px}" viewBox="0 0 ${px} ${px}">
  <rect width="${px}" height="${px}" rx="${S * 3}" fill="${BG}"/>
  <g fill="${FG}">${dots}</g>
  ${finder(0, 0)}
  ${finder(0, n - 7)}
  ${finder(n - 7, 0)}
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="${BG}"/>
  <g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})">${catInner}</g>
</svg>`;

writeFileSync(out, svg);
console.log(`✅ ${out} 생성 완료 → ${url}`);
console.log(await QRCode.toString(url, { type: "terminal", small: true }));
