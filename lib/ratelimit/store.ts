// 레이트리밋 저장소 인터페이스 — 이게 "확장 이음새(seam)"다.
// 지금은 인메모리 구현(memory-store)을 쓰고, 다중 인스턴스로 커지면
// 같은 인터페이스의 Redis/Upstash 구현으로 교체하면 호출부는 그대로다.
export interface RateStore {
  // key의 windowMs 창 안 요청 수를 1 증가시키고, 현재 창 내 누적 횟수를 돌려준다.
  hit(key: string, windowMs: number): Promise<number>;
}
