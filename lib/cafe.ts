import { prisma } from "./db";
import { CAFE } from "./flow";

// 단일 카페 보장 (시드 단계 없이 첫 호출에서 생성).
export async function getCafe() {
  return prisma.cafe.upsert({
    where: { slug: CAFE.slug },
    update: {},
    create: {
      slug: CAFE.slug,
      name: CAFE.name,
      character: CAFE.character,
      themeKey: "default",
    },
  });
}
