// 한 매장 = 한 테넌트. 프로토타입은 단일 카페로 고정.
// DB에는 한국어 이름으로 저장하고, 화면 표기는 i18n에서 언어별로 처리한다.
export const CAFE = {
  slug: "moment",
  name: "카페 모먼트",
  character: "나비",
};

export const MODE_KEYS = ["focus", "refresh", "deadline", "chat", "rest"] as const;
export const NEED_KEYS = ["idea", "energy", "calm", "cheer"] as const;
export const DRINK_KEYS = ["americano", "latte", "tea", "etc"] as const;

export type CupInput = {
  nickname: string;
  drink: string; // 표시 라벨 (아메리카노 / Americano)
  mode: string; // key
  need: string; // key
  worry: string;
};
