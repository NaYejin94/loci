// 언어별 프롬프트 모음 인터페이스.
// 빌더는 "이미 해결된 평문 문자열"만 받는다 → 언어 파일에는 문구만 있고 데이터 구조 의존이 없다.
export interface PromptSet {
  cupSystem(p: { name: string; species: string; ending: string; voice: string; examples: string }): string;
  cupUser(p: {
    name: string;
    species: string;
    nickname: string;
    drink: string;
    flavor: string;
    need: string;
    worry: string;
  }): string;

  greetingSystem(p: { name: string; species: string; ending: string; voice: string }): string;
  greetingUser(p: {
    numTail: string;
    previousVisits: number;
    daysSinceLast: number | null;
    lastMode: string;
    lastNeed: string;
    lastDrink: string;
    usualDrink: string;
    usualMode: string;
    moodArc: string | null; // 해결된 라벨 또는 null
    season: string | null;
  }): string;

  flowSystem(p: { name: string; species: string; ending: string; voice: string }): string;
  flowUser(p: {
    nickname: string;
    returning: boolean;
    daysSinceLast: number | null;
    moodArc: string | null; // mode 키 또는 null
    season: string | null;
  }): string;
}
