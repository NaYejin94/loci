import { geminiKeys, GEMINI_KEY_COOLDOWN_MS } from "./config";

// 회전 키 풀 — 서로 다른 프로젝트의 키 여러 개를 라운드로빈으로 사용.
// 429 맞은 키는 잠시 쿨다운시키고 다음 키로 넘어간다. (단일 키면 사실상 무동작)
// 상태는 인메모리(단일 서버). 다중 인스턴스 확장 시 공유 저장소로 이전.

type KeyState = { key: string; cooldownUntil: number };
let pool: KeyState[] | null = null;
let rr = 0;

function ensure(): KeyState[] {
  if (!pool) pool = geminiKeys().map((key) => ({ key, cooldownUntil: 0 }));
  return pool;
}

export function poolSize(): number {
  return ensure().length;
}

// 쿨다운이 아닌 키를 라운드로빈으로. 전부 쿨다운이면 가장 빨리 풀리는 키라도 반환.
export function pickKey(now: number): string | null {
  const ks = ensure();
  if (ks.length === 0) return null;
  for (let i = 0; i < ks.length; i++) {
    const idx = (rr + i) % ks.length;
    if (ks[idx].cooldownUntil <= now) {
      rr = (idx + 1) % ks.length;
      return ks[idx].key;
    }
  }
  let soonest = ks[0];
  for (const k of ks) if (k.cooldownUntil < soonest.cooldownUntil) soonest = k;
  return soonest.key;
}

export function markRateLimited(key: string, now: number): void {
  const k = ensure().find((x) => x.key === key);
  if (k) k.cooldownUntil = now + GEMINI_KEY_COOLDOWN_MS;
}

// 로그용 키 식별자 — 시크릿 노출 방지 (끝 4자리만).
export function keyId(key: string): string {
  return "…" + key.slice(-4);
}
