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

function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: string }) {
  return (
    <div className="rounded-2xl border border-stone-700 bg-stone-800/40 p-5">
      <p className="text-sm text-stone-400">{label}</p>
      <p className="mt-1 text-3xl font-black text-stone-100">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-stone-500">{sub}</p>}
    </div>
  );
}

export default function DashboardPage() {
  const { s } = useLang();
  const [d, setD] = useState<Data | null>(null);

  useEffect(() => {
    const load = () => fetch("/api/dashboard").then((r) => r.json()).then(setD);
    load();
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, []);

  if (!d) return <main className="flex-1 p-8 pt-14 text-stone-500">{s.loading}</main>;
  const m = d.metrics;
  const conv = m.scanned ? Math.round((m.finished / m.scanned) * 100) : 0;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-8 pt-14">
      <h1 className="text-xl font-bold text-stone-100">
        📊 {s.cafeName} · {s.dashToday}
      </h1>
      <p className="mt-1 text-sm text-stone-500">{s.refreshNote}</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label={s.mScanned} value={m.scanned} />
        <Stat label={s.mFinished} value={m.finished} sub={s.completionRate(conv)} />
        <Stat label={s.mLabeled} value={m.labeled} />
        <Stat label={s.mCoupon} value={`${m.couponsRedeemed}/${m.couponsIssued}`} sub={s.mCouponSub} />
        <Stat label={s.mNewCards} value={m.newCards} sub={s.mNewCardsSub} />
        <Stat
          label={s.mRating}
          value={d.avgRating ? `${d.avgRating.toFixed(1)}🐾` : "—"}
          sub={s.mRatingSub(d.ratingCount)}
        />
        <Stat label={s.mShares} value={m.shares} sub={s.mSharesSub} />
      </div>

      <h2 className="mt-8 text-sm font-bold text-stone-400">{s.recentCups}</h2>
      <div className="mt-3 space-y-2">
        {d.recent.length === 0 && <p className="text-sm text-stone-600">{s.none}</p>}
        {d.recent.map((r, i) => (
          <div
            key={i}
            className="flex items-center justify-between rounded-xl border border-stone-800 px-4 py-3 text-sm"
          >
            <span className="truncate text-stone-200">{r.cupName}</span>
            <span className="ml-3 shrink-0 font-mono text-xs text-stone-500">
              {r.shared && "📸 "}
              {r.rating ? `${r.rating}🐾 ` : ""}
              {r.cardCode}
            </span>
          </div>
        ))}
      </div>
    </main>
  );
}
