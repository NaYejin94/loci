"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CupLabel from "@/components/CupLabel";
import { useLang } from "@/components/Lang";

type Item = {
  id: string;
  cupName: string;
  nabiLine: string;
  coupon: string;
  couponLabel: string;
  cardCode?: string;
};

export default function CounterPage() {
  const { s } = useLang();
  const [queue, setQueue] = useState<Item[]>([]);
  const [printing, setPrinting] = useState<Item | null>(null);
  const [auto, setAuto] = useState(false);
  const seen = useRef<Set<string>>(new Set());

  const load = useCallback(async () => {
    const r = await fetch("/api/counter");
    const d = await r.json();
    setQueue(d.queue);
    return d.queue as Item[];
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, [load]);

  // 자동 출력: 새 항목이 들어오면 순서대로 인쇄
  useEffect(() => {
    if (!auto || printing) return;
    const next = queue.find((q) => !seen.current.has(q.id));
    if (next) doPrint(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, auto, printing]);

  function doPrint(item: Item) {
    seen.current.add(item.id);
    setPrinting(item);
  }

  useEffect(() => {
    if (!printing) return;
    const after = async () => {
      await fetch("/api/counter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ visitId: printing.id }),
      });
      setPrinting(null);
      load();
    };
    window.addEventListener("afterprint", after, { once: true });
    const id = setTimeout(() => window.print(), 100);
    return () => {
      clearTimeout(id);
      window.removeEventListener("afterprint", after);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [printing]);

  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-6 py-8 pt-14">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-stone-100">{s.counterTitle}</h1>
        <label className="flex items-center gap-2 text-sm text-stone-300">
          <input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} />
          {s.autoPrint}
        </label>
      </div>
      <p className="mt-1 text-sm text-stone-500">{s.counterHint(queue.length)}</p>

      <div className="mt-6 space-y-3">
        {queue.length === 0 && (
          <p className="rounded-2xl border border-dashed border-stone-700 py-10 text-center text-stone-600">
            {s.emptyQueue}
          </p>
        )}
        {queue.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between gap-4 rounded-2xl border border-stone-700 bg-stone-800/40 p-4"
          >
            <div className="min-w-0">
              <p className="truncate font-bold text-stone-100">{item.cupName}</p>
              <p className="truncate text-sm text-stone-400">“{item.nabiLine}”</p>
              <p className="mt-1 text-xs text-stone-500">
                {item.cardCode} · 🎟 {item.couponLabel}
              </p>
            </div>
            <button
              onClick={() => doPrint(item)}
              className="shrink-0 rounded-xl bg-amber-300 px-4 py-2 font-bold text-stone-900 active:scale-95"
            >
              {s.printBtn}
            </button>
          </div>
        ))}
      </div>

      {/* 인쇄 전용 영역 — body 직속으로 portal, 화면 밖에 두고 print 시에만 보임 */}
      {printing &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="print-root pointer-events-none fixed -left-[9999px] top-0">
            <CupLabel
              cafeName={s.cafeName}
              character={s.character}
              cupName={printing.cupName}
              nabiLine={printing.nabiLine}
              coupon={printing.couponLabel}
              cardCode={printing.cardCode}
            />
          </div>,
          document.body,
        )}
    </main>
  );
}
