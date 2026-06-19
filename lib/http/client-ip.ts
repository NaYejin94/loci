import type { NextRequest } from "next/server";

// 프록시/리버스프록시 뒤의 클라이언트 IP 추정 (레이트리밋 키로 사용).
// 주의: 카페는 공용 와이파이 → 여러 손님이 같은 공인 IP를 공유할 수 있다.
export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}
