import type { Lang } from "./i18n";

// 월 기준의 간단한 시즌/이벤트 라벨 (한국 카페 맥락).
// 첫 방문자에게도 쓰여 "콜드스타트" 인사 가치를 준다. 없으면 null.
const BY_MONTH: Record<number, { ko: string; en: string }> = {
  1: { ko: "새해의 시작", en: "the start of a new year" },
  3: { ko: "새 학기와 봄", en: "spring and a new semester" },
  4: { ko: "중간고사 시즌", en: "midterm season" },
  6: { ko: "기말고사 시즌", en: "finals season" },
  7: { ko: "한여름 더위", en: "the peak of summer" },
  8: { ko: "한여름 더위", en: "the peak of summer" },
  10: { ko: "중간고사 시즌", en: "midterm season" },
  12: { ko: "연말·크리스마스 시즌", en: "the year-end and Christmas season" },
};

export function seasonLabel(date: Date, lang: Lang): string | null {
  const s = BY_MONTH[date.getMonth() + 1];
  return s ? s[lang] : null;
}
