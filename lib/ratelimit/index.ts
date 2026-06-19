import type { NextRequest } from "next/server";
import { RATE_LIMIT } from "@/lib/ai/config";
import { getClientIp } from "@/lib/http/client-ip";
import { memoryStore } from "./memory-store";
import type { RateStore } from "./store";

// 지금은 인메모리. 다중 인스턴스로 확장 시 이 한 줄을 redisStore로 교체하면 끝.
const store: RateStore = memoryStore;

// 허용이면 true, 한도 초과면 false.
export async function checkRateLimit(
  key: string,
  opts: { max?: number; windowMs?: number } = {},
): Promise<boolean> {
  const max = opts.max ?? RATE_LIMIT.max;
  const windowMs = opts.windowMs ?? RATE_LIMIT.windowMs;
  const count = await store.hit(key, windowMs);
  return count <= max;
}

// 라우트용 헬퍼: 엔드포인트별로 버킷을 분리("namespace:ip")해 한 기능이 다른 기능을 굶기지 않게 하고,
// 카운터 자체가 깨지면 손님을 막지 않는다(fail-open).
export async function rateLimitOk(
  req: NextRequest,
  namespace: string,
  opts: { max?: number; windowMs?: number } = {},
): Promise<boolean> {
  try {
    return await checkRateLimit(`${namespace}:${getClientIp(req)}`, opts);
  } catch (e) {
    console.error("[ratelimit] check failed → fail-open:", (e as Error).message);
    return true;
  }
}
