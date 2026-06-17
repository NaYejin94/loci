"use client";

import { useEffect, useState } from "react";
import { useLang } from "@/components/Lang";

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
