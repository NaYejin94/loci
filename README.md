# 나비의 한 잔 — 프로토타입

커피를 기다리는 1분을 매장만의 경험으로 바꾸는 카페 전용 감성 마케팅 도구.
손님이 나비(까망 고양이)와 대화 → 이름이 박힌 컵 라벨이 출력 → SNS 공유 → 무가입 멤버십(NABI 번호)으로 재방문.

> 자세한 기획은 [`pitch.md`](./pitch.md) / [`pitch-eng.md`](./pitch-eng.md) 참고.

## 화면 (4개)

| 경로 | 용도 | 누가 봄 |
|------|------|---------|
| `/nabi` | 손님 대화 플로우 (QR 진입점) | 손님 (휴대폰) |
| `/counter` | 라벨 출력 대기열 (자동 출력 토글) | 카운터 (라벨 프린터 연결된 PC) |
| `/dashboard` | 사장님 실시간 퍼널 | 사장님 |
| `/` | 랜딩 + 데모 링크 | — |

## 로컬 실행

```bash
pnpm install
pnpm prisma db push      # SQLite (prisma/dev.db) 생성
pnpm dev                 # http://localhost:3000
```

### Gemini (선택)
`.env`의 `GEMINI_API_KEY`를 채우면 나비의 컵 이름/응원이 LLM으로 생성됨.
**비어 있어도 동작** — 템플릿 폴백이 "{이름}의 {모드} {음료}" + 필요별 응원을 만든다.

## 사내 테스트 (휴대폰으로 QR)

가장 빠른 방법 — 같은 와이파이에서:
```bash
pnpm dev -H 0.0.0.0
node scripts/qr.mjs http://<내-PC-IP>:3000/nabi   # nabi-qr.png 출력
```
사무실 와이파이가 기기 간 통신을 막으면 아래 배포를 사용.

## 배포 (Vercel + Neon)

서버리스에선 SQLite가 안 됨 → Postgres로 교체:
1. [Neon](https://neon.tech) 무료 DB 생성, 연결 문자열 복사
2. `prisma/schema.prisma` → `provider = "postgresql"`
3. Vercel 환경변수: `DATABASE_URL`(Neon), `GEMINI_API_KEY`
4. `pnpm prisma db push` → `vercel --prod`
5. `node scripts/qr.mjs https://<배포주소>/nabi`

## 라벨 프린터

`/counter`에서 **출력** 버튼 또는 **자동 출력** 토글. OS 인쇄 다이얼로그로 보내므로
드라이버만 있으면 어떤 라벨 프린터든 동작 (기본값 **62×29mm**, `app/globals.css`의 `@page`에서 변경).
다이얼로그 없이 자동 인쇄하려면 Chrome을 `--kiosk-printing`으로 실행.

## 무엇을 검증하나

- **감성·말투**: 나비가 매력적인가, 오글거리지 않나 → 결과 화면 1탭 평점 🐾 + 한 줄 의견
- **공유 의도**: 컵을 실제로 올릴까 → "자랑하기" 탭 수 (`shares`)
- **멤버십 루프**: NABI 번호로 다시 들어올까 → 같은 번호 재진입 시 도장 +1 (당일 재사용 가능)
- **대시보드 가치**: 사장님에게 숫자가 와닿나 → `/dashboard`

## 주차별 테마 교체

`lib/flow.ts`의 `THEME` / `MODES` / `NEEDS` 한 곳만 바꾸면 "이번 주 나비"가 바뀐다.
(시험기간 응원, 비 오는 날 위로, 크리스마스 편지 등)

## 스택

Next.js 16 (App Router) · Prisma + SQLite(→Postgres) · Gemini 2.5 Flash(폴백 내장) · Tailwind v4
