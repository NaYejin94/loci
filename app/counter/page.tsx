"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CupLabel from "@/components/CupLabel";
import { useLang } from "@/components/Lang";

const CAT_BY_NEED: Record<string, string> = {
  idea: "/cat_idea.png",
  energy: "/cat_energy.png",
  calm: "/cat_calm.png",
  cheer: "/cat_cheer.png",
};

type Item = {
  id: string;
  cupName: string;
  nabiLine: string;
  coupon: string;
  couponLabel: string;
  cardCode?: string;
  need?: string;
  createdAt: string;
};

function timeAgo(iso: string, now: number) {
  const diff = Math.floor((now - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}초 전`;
  if (diff < 3600) return `${Math.floor(diff / 60)}분 전`;
  return `${Math.floor(diff / 3600)}시간 전`;
}

export default function CounterPage() {
  const { s } = useLang();
  const [queue, setQueue] = useState<Item[]>([]);
  const [done, setDone] = useState<Item[]>([]);
  const [printing, setPrinting] = useState<Item | null>(null);
  const [auto, setAuto] = useState(false);
  const [now, setNow] = useState(Date.now());
  const seen = useRef<Set<string>>(new Set());

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);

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
      setDone((d) => [printing, ...d].slice(0, 5));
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
    <main className="mx-auto w-full max-w-2xl flex-1 px-5 pb-10 pt-14">
      {/* 헤더 */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-1">
        <div>
          <h1 className="text-lg font-bold text-stone-800">{s.counterTitle}</h1>
          <p className="text-xs text-stone-400">{s.counterHint(queue.length)}</p>
        </div>

        {/* 자동 출력 토글 */}
        <label className="flex items-center gap-2 cursor-pointer select-none self-start sm:self-auto">
          <div
            onClick={() => setAuto((a) => !a)}
            className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
              auto ? "bg-amber-400" : "bg-stone-200"
            }`}
          >
            <div
              className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${
                auto ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </div>
          <span className="text-sm text-stone-600">{s.autoPrint}</span>
        </label>
      </div>

      {/* 대기열 */}
      <div className="mt-5 space-y-3">
        {queue.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-stone-200 py-12 text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/cat_intro.gif"
              alt=""
              style={{ width: 72, imageRendering: "pixelated" }}
            />
            <p className="text-stone-700 text-sm font-medium">골골... 지금은 조용하다냥 🐾</p>
            <p className="text-stone-400 text-xs">새 주문이 들어오면 여기에 나타나요</p>
          </div>
        )}

        {queue.map((item) => (
          <div
            key={item.id}
            className="flex items-stretch rounded-3xl bg-white shadow-sm border border-stone-100 overflow-hidden"
            style={{ animation: "chat-in 0.25s ease-out" }}
          >
            <div className="w-1.5 bg-amber-400 shrink-0" />
            <div className="flex-1 py-4 px-4 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-black text-stone-900 text-lg leading-tight truncate">
                    {item.cupName}
                  </p>
                  <p className="text-sm text-stone-400 mt-0.5 truncate">"{item.nabiLine}"</p>
                </div>
                <span className="text-xs text-stone-300 shrink-0 mt-1">
                  {timeAgo(item.createdAt, now)}
                </span>
              </div>
              <div className="flex items-center justify-between mt-3 gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {item.cardCode && (
                    <span className="font-mono text-xs bg-stone-100 text-stone-500 px-2 py-0.5 rounded-full">
                      {item.cardCode}
                    </span>
                  )}
                  {item.couponLabel && (
                    <span className="text-xs bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                      🎟 {item.couponLabel}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => doPrint(item)}
                  className="shrink-0 rounded-2xl bg-amber-400 px-5 py-2 font-bold text-stone-900 active:scale-95 transition hover:bg-amber-300 text-sm"
                >
                  {s.printBtn}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* 최근 출력 완료 */}
      {done.length > 0 && (
        <div className="mt-8">
          <p className="text-xs font-bold text-stone-400 tracking-widest uppercase mb-3">
            출력 완료
          </p>
          <div className="space-y-2">
            {done.map((item, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-2xl bg-white/60 px-4 py-3 opacity-60"
              >
                <span className="text-green-500 text-sm">✓</span>
                <span className="text-sm text-stone-600 truncate font-medium">{item.cupName}</span>
                {item.cardCode && (
                  <span className="font-mono text-xs text-stone-400 ml-auto shrink-0">
                    {item.cardCode}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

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
              catSrc={CAT_BY_NEED[printing.need ?? ""] ?? "/nabi_avatar.svg"}
            />
          </div>,
          document.body,
        )}
    </main>
  );
}
