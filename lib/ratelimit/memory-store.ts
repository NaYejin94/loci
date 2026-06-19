import type { RateStore } from "./store";

// 인메모리 슬라이딩 윈도우 (단일 서버용). 재시작하면 초기화되고, 인스턴스별로 분리됨.
// 누수 방지를 위해 주기적으로 오래된 키를 청소한다.
const buckets = new Map<string, number[]>();
let lastSweep = 0;

export const memoryStore: RateStore = {
  async hit(key, windowMs) {
    const now = Date.now();
    const recent = (buckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
    recent.push(now);
    buckets.set(key, recent);

    if (now - lastSweep > windowMs) {
      lastSweep = now;
      for (const [k, v] of buckets) {
        const keep = v.filter((ts) => now - ts < windowMs);
        if (keep.length) buckets.set(k, keep);
        else buckets.delete(k);
      }
    }
    return recent.length;
  },
};
