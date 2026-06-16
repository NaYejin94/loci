import { NextResponse } from "next/server";

// 헬스체크 — 배포 파이프라인 확인용.
export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "loci",
    checkedAt: new Date().toISOString(),
  });
}
