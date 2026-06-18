// 고양이 모양 QR 생성: node scripts/qr-cat-shape.mjs <URL> [out.svg]
// QR(스캔 가능한 정사각형)은 고양이의 "얼굴", 그 둘레에 귀·꼬리·발을 붙여 실루엣을 만든다.
// 데이터 모듈은 정사각형이라야 스캔되므로 모양은 장식 프레임으로 표현.
import QRCode from "qrcode";
import { writeFileSync } from "node:fs";

const url = process.argv[2];
const out = process.argv[3] ?? "nabi-qr-shape.svg";
if (!url) {
  console.error("사용법: node scripts/qr-cat-shape.mjs <URL> [out.svg]");
  process.exit(1);
}

// 브랜드 컬러 (app/globals.css)
const BG = "#F5EDD8"; // 크림 (얼굴 / QR 배경)
const FG = "#292524"; // 먹색 (모듈 / 고양이 털)
const EAR = "#C99A9A"; // 귀 안쪽 분홍

const qr = QRCode.create(url, { errorCorrectionLevel: "H" });
const n = qr.modules.size;
const data = qr.modules.data;
const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? 0 : data[r * n + c]);

const QZ = 3; // quiet zone (얼굴 안 여백)
const total = n + QZ * 2;
const S = 24; // 모듈당 px
const qrPx = total * S; // 얼굴(QR) 한 변

const inFinder = (r, c) =>
  (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);

// ── 얼굴/머리 배치 ──────────────────────────────────────────
const B = S * 2.4; // 얼굴 둘레 털 두께
const headSide = qrPx + 2 * B;
const earH = qrPx * 0.2; // 귀 높이
const tailExtra = qrPx * 0.16; // 오른쪽 꼬리 영역
const pawExtra = qrPx * 0.07; // 아래 발 영역
const OM = qrPx * 0.04; // 바깥 여백

const headX = OM;
const headY = OM + earH;
const faceX = headX + B;
const faceY = headY + B;
const canvasW = OM + headSide + tailExtra + OM;
const canvasH = OM + earH + headSide + pawExtra + OM;

// ── QR 모듈 (얼굴 무늬) ─────────────────────────────────────
const X = (c) => faceX + (c + QZ) * S;
const Y = (r) => faceY + (r + QZ) * S;

let dots = "";
for (let r = 0; r < n; r++) {
  for (let c = 0; c < n; c++) {
    if (!at(r, c) || inFinder(r, c)) continue;
    dots += `<rect x="${X(c)}" y="${Y(r)}" width="${S}" height="${S}" rx="${S * 0.32}" />`;
  }
}

function finder(rr, cc) {
  const x = X(cc), y = Y(rr);
  const o = S * 7, rad = S * 2.2;
  return `
    <rect x="${x}" y="${y}" width="${o}" height="${o}" rx="${rad}" fill="${FG}"/>
    <rect x="${x + S}" y="${y + S}" width="${o - 2 * S}" height="${o - 2 * S}" rx="${rad - S}" fill="${BG}"/>
    <rect x="${x + 2 * S}" y="${y + 2 * S}" width="${o - 4 * S}" height="${o - 4 * S}" rx="${rad - 2 * S}" fill="${FG}"/>`;
}

// ── 고양이 파츠 ─────────────────────────────────────────────
// 귀: 둥근 삼각형 (stroke-linejoin round 로 모서리 부드럽게)
function ear(cx, peakDx) {
  const baseY = headY + S * 1.5;
  const bw = headSide * 0.34; // 귀 밑변 폭
  const b1 = cx - bw / 2, b2 = cx + bw / 2;
  const px = cx + peakDx, py = headY - earH;
  const outer = `<path d="M ${b1} ${baseY} L ${px} ${py} L ${b2} ${baseY} Z" fill="${FG}" stroke="${FG}" stroke-width="${S * 1.4}" stroke-linejoin="round"/>`;
  // 안쪽 귀(분홍) — 중심점 기준 0.5 축소
  const cxm = (b1 + px + b2) / 3, cym = (baseY + py + baseY) / 3;
  const sc = 0.46;
  const ix = (x, y) => `${cxm + (x - cxm) * sc} ${cym + (y - cym) * sc}`;
  const inner = `<path d="M ${ix(b1, baseY)} L ${ix(px, py)} L ${ix(b2, baseY)} Z" fill="${EAR}" stroke="${EAR}" stroke-width="${S * 0.8}" stroke-linejoin="round"/>`;
  return outer + inner;
}

// 꼬리: 머리 뒤에서 나와 오른쪽으로 말리는 두꺼운 곡선
const tsx = headX + headSide - B * 0.5;
const tsy = headY + headSide * 0.66;
const tail = `<path d="M ${tsx} ${tsy}
  C ${tsx + qrPx * 0.2} ${tsy + qrPx * 0.04},
    ${tsx + qrPx * 0.24} ${tsy - qrPx * 0.2},
    ${tsx + qrPx * 0.08} ${tsy - qrPx * 0.3}"
  fill="none" stroke="${FG}" stroke-width="${S * 3}" stroke-linecap="round"/>`;

// 발: 머리 아래로 살짝 삐져나온 두 개
const pawY = headY + headSide - S * 0.4;
const paw = (cx) =>
  `<ellipse cx="${cx}" cy="${pawY + pawExtra}" rx="${S * 3}" ry="${S * 2.2}" fill="${FG}"/>`;
const paws = paw(headX + headSide * 0.34) + paw(headX + headSide * 0.66);

// 머리: 둥근 사각형 (얼굴 둘레 털)
const head = `<rect x="${headX}" y="${headY}" width="${headSide}" height="${headSide}" rx="${B * 3}" fill="${FG}"/>`;
// 얼굴: 크림 (QR 배경)
const face = `<rect x="${faceX}" y="${faceY}" width="${qrPx}" height="${qrPx}" rx="${S * 2.5}" fill="${BG}"/>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasW.toFixed(0)}" height="${canvasH.toFixed(0)}" viewBox="0 0 ${canvasW.toFixed(0)} ${canvasH.toFixed(0)}">
  <rect width="${canvasW.toFixed(0)}" height="${canvasH.toFixed(0)}" fill="${BG}"/>
  ${tail}
  ${paws}
  ${ear(headX + headSide * 0.27, -headSide * 0.05)}
  ${ear(headX + headSide * 0.73, headSide * 0.05)}
  ${head}
  ${face}
  <g fill="${FG}">${dots}</g>
  ${finder(0, 0)}
  ${finder(0, n - 7)}
  ${finder(n - 7, 0)}
</svg>`;

writeFileSync(out, svg);
console.log(`✅ ${out} 생성 완료 → ${url}`);
console.log(await QRCode.toString(url, { type: "terminal", small: true }));
