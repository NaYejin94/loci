import type { Lang } from "./i18n";

// 시즌/이벤트는 달력에서 추측하지 않는다 (손님이 학생/특정 명절을 쇤다고 단정하면 안 됨).
// 오직 카페 사장이 명시적으로 설정한 테마(themeKey)에서만 라벨을 가져온다. 기본값은 없음(null).
const BY_THEME: Record<string, { ko: string; en: string }> = {
  finals: { ko: "기말고사 시즌", en: "finals season" },
  midterms: { ko: "중간고사 시즌", en: "midterm season" },
  holiday: { ko: "연말·크리스마스 시즌", en: "the year-end / holiday season" },
  spring: { ko: "봄", en: "spring" },
  newyear: { ko: "새해", en: "the new year" },
};

// 사장이 설정한 테마가 시즌 라벨을 가질 때만 반환. "default"/미지정 → null (시즌 언급 안 함).
export function seasonLabel(themeKey: string | null | undefined, lang: Lang): string | null {
  const s = themeKey ? BY_THEME[themeKey] : null;
  return s ? s[lang] : null;
}
