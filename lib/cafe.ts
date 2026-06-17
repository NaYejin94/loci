import { prisma } from "./db";
import { CAFE } from "./flow";
import type { Cafe } from "@prisma/client";

// 단일 카페 보장 (시드 단계 없이 첫 호출에서 생성).
// 결과를 메모이즈해 매 요청마다 upsert 왕복하지 않도록 한다 (장기 실행 서버 기준).
let cached: Cafe | null = null;

export async function getCafe() {
  if (cached) return cached;
  cached = await prisma.cafe.upsert({
    where: { slug: CAFE.slug },
    update: {},
    create: {
      slug: CAFE.slug,
      name: CAFE.name,
      character: CAFE.character,
      themeKey: "default",
    },
  });
  return cached;
}
