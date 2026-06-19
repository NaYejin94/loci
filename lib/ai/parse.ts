// LLM JSON 파싱 + 검증 유틸 (순수 함수 — 단위 테스트 가능).

// 코드펜스("```json")/머리말이 붙거나, 끝이 잘려(닫는 중괄호 없음) 와도 최대한 본문 JSON을 살린다.
export function parseJsonLoose<T>(raw: string): T {
  let s = (raw ?? "").trim();
  s = s.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

  const start = s.indexOf("{");
  if (start === -1) throw new Error("no JSON object in response");
  s = s.slice(start);

  const end = s.lastIndexOf("}");
  if (end > 0) s = s.slice(0, end + 1);
  else s = s + "}"; // 잘린 응답 — 닫는 중괄호 보정 (구조가 온전한 경우 복구)

  const t = s.trim();
  if (t === "{}" || t === "{" || t === "{}}") throw new Error("empty JSON object");
  return JSON.parse(s) as T;
}

// 공백만 있는 값도 비어있는 것으로 본다 (빈 라벨 방지).
export function nonEmpty(v: unknown): v is string {
  return typeof v === "string" && v.trim().length > 0;
}
