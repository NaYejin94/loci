import { GEMINI_MAX_CONCURRENCY } from "./config";

// 인메모리 동시성 제한 세마포어 — 동시에 N개까지만 실행, 나머지는 줄 세운다.
// (단일 서버 기준. 다중 인스턴스로 확장 시 공유 카운터(Redis 등)로 교체.)

let active = 0;
const waiters: Array<() => void> = [];

export async function runLimited<T>(fn: () => Promise<T>): Promise<T> {
  if (active < GEMINI_MAX_CONCURRENCY) {
    active++;
  } else {
    await new Promise<void>((resolve) => waiters.push(resolve)); // 슬롯이 넘어올 때까지 대기
  }
  try {
    return await fn();
  } finally {
    const next = waiters.shift();
    if (next) next(); // 슬롯을 대기자에게 인계 (active 유지)
    else active--; // 대기자 없으면 슬롯 반납
  }
}
