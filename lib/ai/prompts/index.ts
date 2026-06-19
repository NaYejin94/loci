import type { Lang } from "@/lib/i18n";
import type { PromptSet } from "./types";
import { ko } from "./ko";
import { en } from "./en";

const SETS: Record<Lang, PromptSet> = { ko, en };

// 선택된 언어의 프롬프트 모음을 돌려준다. 새 언어 추가 = 파일 하나 더 + 여기 등록.
export function promptsFor(lang: Lang): PromptSet {
  return SETS[lang] ?? SETS.ko;
}

export type { PromptSet };
