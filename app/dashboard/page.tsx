"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/components/Lang";

const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

const MOCK_WEEKLY = Array.from({ length: 7 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (6 - i));
  return {
    label: WEEKDAYS[d.getDay()],
    scanned: Math.floor(Math.random() * 18) + 3,
    finished: Math.floor(Math.random() * 12) + 1,
  };
});

const MOCK_MONTHLY = Array.from({ length: 30 }, (_, i) => {
  const d = new Date();
  d.setDate(d.getDate() - (29 - i));
  const day = d.getDate();
  return {
    label: day === 1 || day % 10 === 0 ? `${day}일` : "",
    scanned: Math.floor(Math.random() * 22) + 2,
    finished: Math.floor(Math.random() * 14) + 1,
  };
});

function LineChart({ data }: { data: { label: string; scanned: number; finished: number }[] }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const max = Math.max(...data.map((d) => d.scanned), 1);
  const mid = Math.round(max / 2);

  return (
    <div className="mt-3 flex gap-2">
      {/* Y축 */}
      <div className="flex flex-col justify-between text-right shrink-0" style={{ height: 88 }}>
        <span className="text-[9px] text-stone-300 leading-none">{max}</span>
        <span className="text-[9px] text-stone-300 leading-none">{mid}</span>
        <span className="text-[9px] text-stone-300 leading-none">0</span>
      </div>

      {/* 차트 + x축 */}
      <div className="flex-1 min-w-0">
        <div className="flex items-end gap-0.5" style={{ height: 88 }}>
          {data.map((d, i) => (
            <div
              key={i}
              className="flex-1 relative h-full"
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              <div className="absolute bottom-0 w-full rounded-t bg-amber-100" style={{ height: `${(d.scanned / max) * 100}%` }} />
              <div className="absolute bottom-0 w-full rounded-t bg-amber-400" style={{ height: `${(d.finished / max) * 100}%` }} />
              {hovered === i && (
                <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-xl bg-stone-800 px-2.5 py-1.5 text-[10px] text-white shadow-lg">
                  <p className="font-bold mb-0.5">{d.label}</p>
                  <p className="text-amber-200">스캔 {d.scanned}</p>
                  <p className="text-amber-400">완료 {d.finished}</p>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex mt-1.5">
          {data.map((d, i) => (
            <span key={i} className="flex-1 text-center text-[9px] text-stone-400 leading-none">{d.label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

type Data = {
  cafe: string;
  metrics: {
    scanned: number;
    finished: number;
    labeled: number;
    couponsIssued: number;
    couponsRedeemed: number;
    newCards: number;
    shares: number;
  };
  avgRating: number | null;
  ratingCount: number;
  recent: { cupName: string; cardCode?: string; shared: boolean; rating: number | null }[];
};

function WeeklyMonthlyChart() {
  const [tab, setTab] = useState<"week" | "month">("week");
  const data = tab === "week" ? MOCK_WEEKLY : MOCK_MONTHLY;
  return (
    <div className="mt-3 rounded-3xl bg-white shadow-sm p-5">
      <div className="flex items-center justify-between mb-1">
        <p className="text-sm font-bold text-stone-700">방문 추이</p>
        <div className="flex rounded-xl bg-stone-100 p-0.5 text-xs font-medium">
          <button
            onClick={() => setTab("week")}
            className={`px-3 py-1 rounded-lg transition-colors ${tab === "week" ? "bg-white text-stone-800 shadow-sm" : "text-stone-400"}`}
          >
            7일
          </button>
          <button
            onClick={() => setTab("month")}
            className={`px-3 py-1 rounded-lg transition-colors ${tab === "month" ? "bg-white text-stone-800 shadow-sm" : "text-stone-400"}`}
          >
            30일
          </button>
        </div>
      </div>
      <LineChart data={data} />
      <div className="flex items-center gap-3 mt-2">
        <span className="flex items-center gap-1 text-[10px] text-stone-400">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-100" />스캔
        </span>
        <span className="flex items-center gap-1 text-[10px] text-stone-400">
          <span className="inline-block w-2.5 h-2.5 rounded-sm bg-amber-400" />완료
        </span>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  accent = false,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-3xl p-5 shadow-sm ${accent ? "bg-amber-400" : "bg-white"}`}>
      <p className={`text-xs font-medium ${accent ? "text-amber-900" : "text-stone-400"}`}>
        {label}
      </p>
      <p className={`mt-1 text-3xl font-black ${accent ? "text-stone-900" : "text-stone-800"}`}>
        {value}
      </p>
      {sub && (
        <p className={`mt-0.5 text-xs ${accent ? "text-amber-800" : "text-stone-400"}`}>{sub}</p>
      )}
    </div>
  );
}

function FunnelBar({
  label,
  value,
  max,
  color,
}: {
  label: string;
  value: number;
  max: number;
  color: string;
}) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3">
      <span className="text-xs text-stone-500 w-24 shrink-0">{label}</span>
      <div className="flex-1 h-4 rounded-full bg-stone-100 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-sm font-bold text-stone-700 w-6 text-right">{value}</span>
      <span className="text-xs text-stone-400 w-10 text-right">{pct}%</span>
    </div>
  );
}

export default function DashboardPage() {
  const { s } = useLang();
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    const load = () =>
      fetch("/api/dashboard")
        .then((r) => r.json())
        .then(setD);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  if (!d)
    return (
      <main className="flex-1 p-8 pt-14 text-stone-400">{s.loading}</main>
    );

  const m = d.metrics;
  const conv = m.scanned ? Math.round((m.finished / m.scanned) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-10 pt-14">
      {/* 헤더 */}
      <div className="flex items-center gap-3 mb-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/nabi_avatar.svg"
          alt="나비"
          style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "contain" }}
        />
        <div>
          <h1 className="text-lg font-bold text-stone-800">
            {s.cafeName} · {s.dashToday}
          </h1>
          <p className="text-xs text-stone-400">{s.refreshNote}</p>
        </div>
      </div>

      {/* 핵심 지표 그리드 */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label={s.mScanned} value={m.scanned} accent />
        <StatCard label={s.mFinished} value={m.finished} sub={s.completionRate(conv)} />
        <StatCard label={s.mLabeled} value={m.labeled} />
        <StatCard label={s.mNewCards} value={m.newCards} sub={s.mNewCardsSub} />
        <StatCard label={s.mShares} value={m.shares} sub={s.mSharesSub} />
        <StatCard
          label={s.mRating}
          value={d.avgRating ? `${d.avgRating.toFixed(1)} 🐾` : "—"}
          sub={s.mRatingSub(d.ratingCount)}
        />
      </div>

      {/* 쿠폰 */}
      <div className="mt-3 rounded-3xl bg-white shadow-sm p-5">
        <p className="text-xs font-medium text-stone-400">{s.mCoupon}</p>
        <div className="flex items-end gap-2 mt-1">
          <span className="text-3xl font-black text-stone-800">{m.couponsRedeemed}</span>
          <span className="text-stone-400 text-sm mb-1">
            / {m.couponsIssued} {s.mCouponSub}
          </span>
        </div>
      </div>

      {/* 고객 퍼널 */}
      <div className="mt-3 rounded-3xl bg-white shadow-sm p-5">
        <p className="text-sm font-bold text-stone-700 mb-4">고객 퍼널</p>
        <div className="flex flex-col gap-3">
          <FunnelBar label={s.mScanned} value={m.scanned} max={m.scanned} color="bg-amber-400" />
          <FunnelBar label={s.mFinished} value={m.finished} max={m.scanned} color="bg-amber-500" />
          <FunnelBar label={s.mLabeled} value={m.labeled} max={m.scanned} color="bg-orange-400" />
          <FunnelBar label={s.mShares} value={m.shares} max={m.scanned} color="bg-rose-400" />
        </div>
      </div>

      {/* 주간/월간 그래프 */}
      <WeeklyMonthlyChart />

      {/* 최근 컵 */}
      <div className="mt-5">
        <p className="text-sm font-bold text-stone-600 mb-3">{s.recentCups}</p>
        <div className="space-y-2">
          {d.recent.length === 0 && (
            <p className="text-sm text-stone-400">{s.none}</p>
          )}
          {d.recent.map((r, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-2xl bg-white px-4 py-3 shadow-sm"
            >
              <span className="truncate text-stone-800 font-medium text-sm">{r.cupName}</span>
              <div className="ml-3 shrink-0 flex items-center gap-2">
                {r.shared && (
                  <span className="text-xs bg-blue-50 text-blue-500 px-2 py-0.5 rounded-full">
                    📸 공유
                  </span>
                )}
                {r.rating != null && (
                  <span className="text-xs text-stone-400">{r.rating}🐾</span>
                )}
                {r.cardCode && (
                  <span className="font-mono text-xs text-stone-300">{r.cardCode}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 스태프 링크 */}
      <div className="mt-8 flex justify-center gap-6 text-xs text-stone-400">
        <a href="/counter" className="underline underline-offset-4 hover:text-stone-600">
          카운터
        </a>
        <a href="/nabi" className="underline underline-offset-4 hover:text-stone-600">
          나비
        </a>
      </div>
    </main>
  );
}
