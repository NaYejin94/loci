"use client";

import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/Lang";
import { MODE_KEYS, NEED_KEYS, DRINK_KEYS } from "@/lib/flow";
import type { Strings } from "@/lib/i18n";

type Step =
  | "boot"
  | "intro"
  | "recall"
  | "drink"
  | "mode"
  | "need"
  | "worry"
  | "generating"
  | "result";

type Result = {
  cupName: string;
  nabiLine: string;
  coupon: { code: string; label: string };
  card: { code: string; stamps: number; isNew: boolean };
  drinkLabel: string;
};

const Cat = ({ className = "" }: { className?: string }) => (
  <span className={`select-none ${className}`}>🐈‍⬛</span>
);

function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl rounded-tl-sm bg-stone-800/70 px-5 py-4 text-[15px] leading-relaxed text-stone-100 ring-1 ring-stone-700/60">
      {children}
    </div>
  );
}

function Choices({
  items,
  onPick,
}: {
  items: { key: string; label: string }[];
  onPick: (k: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => onPick(it.key)}
          className="rounded-2xl border border-stone-700 bg-stone-800/40 px-4 py-4 text-center text-[15px] font-medium text-stone-100 transition active:scale-95 hover:border-amber-300/60 hover:bg-stone-800"
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

export default function NabiPage() {
  const { lang, s } = useLang();
  const [step, setStep] = useState<Step>("boot");
  const [visitId, setVisitId] = useState<string | null>(null);
  const [nickname, setNickname] = useState("");
  const [cardCode, setCardCode] = useState<string | null>(null);
  const [recallGreeting, setRecallGreeting] = useState<string | null>(null);
  const [drink, setDrink] = useState("");
  const [mode, setMode] = useState("");
  const [need, setNeed] = useState("");
  const [worry, setWorry] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const started = useRef(false);

  const modeItems = MODE_KEYS.map((k) => ({ key: k, label: s.modes[k] }));
  const needItems = NEED_KEYS.map((k) => ({ key: k, label: s.needs[k] }));
  const drinkItems = DRINK_KEYS.map((k) => ({ key: k, label: s.drinks[k] }));

  // QR 진입 → 방문 생성
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetch("/api/visit", { method: "POST" })
      .then((r) => r.json())
      .then((d) => {
        setVisitId(d.visitId);
        setStep("intro");
      });
  }, []);

  const patch = (data: Record<string, unknown>) => {
    if (!visitId) return;
    fetch("/api/visit", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, ...data }),
    });
  };

  async function lookupCard(code: string) {
    const r = await fetch(`/api/card?code=${encodeURIComponent(code)}&lang=${lang}`);
    const d = await r.json();
    if (d.found) {
      setCardCode(d.code);
      setRecallGreeting(d.greeting);
      if (d.nickname) setNickname(d.nickname);
      setStep("intro");
    } else {
      setRecallGreeting(s.recallNotFound);
    }
  }

  async function submit() {
    setStep("generating");
    patch({ worry, stepReached: "worry" });
    const r = await fetch("/api/result", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, nickname, drink, mode, need, worry, cardCode, lang }),
    });
    const d: Result = await r.json();
    setResult(d);
    setStep("result");
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-14">
      {step === "boot" && (
        <div className="flex flex-1 items-center justify-center">
          <Cat className="animate-pulse text-5xl" />
        </div>
      )}

      {step === "recall" && (
        <RecallView s={s} onSubmit={lookupCard} onBack={() => setStep("intro")} note={recallGreeting} />
      )}

      {step === "intro" && (
        <div className="flex flex-col gap-5">
          <div className="flex items-end gap-3">
            <Cat className="text-4xl" />
            <span className="pb-1 text-sm text-stone-400">{s.cafeName}</span>
          </div>
          <Bubble>{recallGreeting ?? s.greeting}</Bubble>
          {cardCode && nickname ? (
            // 재방문 — 나비가 이미 이름을 안다. 이름 다시 안 묻고 바로 진행.
            <button
              onClick={() => {
                patch({ stepReached: "mode" });
                setStep("drink");
              }}
              className="rounded-2xl bg-amber-300 py-4 font-bold text-stone-900 transition active:scale-95"
            >
              {s.next}
            </button>
          ) : (
            <>
              <input
                autoFocus
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                placeholder={s.nicknamePlaceholder}
                maxLength={16}
                className="rounded-2xl border border-stone-700 bg-stone-900 px-4 py-4 text-stone-100 outline-none focus:border-amber-300"
              />
              <button
                disabled={!nickname.trim()}
                onClick={() => {
                  patch({ stepReached: "mode" });
                  setStep("drink");
                }}
                className="rounded-2xl bg-amber-300 py-4 font-bold text-stone-900 transition active:scale-95 disabled:opacity-40"
              >
                {s.next}
              </button>
              {!cardCode && (
                <button
                  onClick={() => setStep("recall")}
                  className="text-center text-sm text-stone-500 underline underline-offset-4"
                >
                  {s.haveCard}
                </button>
              )}
            </>
          )}
        </div>
      )}

      {step === "drink" && (
        <Question title={s.drinkPrompt}>
          <Choices
            items={drinkItems}
            onPick={(k) => {
              setDrink(k);
              setStep("mode");
            }}
          />
        </Question>
      )}

      {step === "mode" && (
        <Question title={s.modePrompt(nickname)}>
          <Choices
            items={modeItems}
            onPick={(k) => {
              setMode(k);
              patch({ mode: k, need: null });
              setStep("need");
            }}
          />
        </Question>
      )}

      {step === "need" && (
        <Question title={s.needPrompt}>
          <Choices
            items={needItems}
            onPick={(k) => {
              setNeed(k);
              patch({ need: k });
              setStep("worry");
            }}
          />
        </Question>
      )}

      {step === "worry" && (
        <Question title={s.worryPrompt}>
          <textarea
            autoFocus
            value={worry}
            onChange={(e) => setWorry(e.target.value)}
            placeholder={s.worryPlaceholder}
            maxLength={120}
            rows={2}
            className="w-full resize-none rounded-2xl border border-stone-700 bg-stone-900 px-4 py-4 text-stone-100 outline-none focus:border-amber-300"
          />
          <button
            onClick={submit}
            className="mt-1 rounded-2xl bg-amber-300 py-4 font-bold text-stone-900 transition active:scale-95"
          >
            {s.askNabi}
          </button>
        </Question>
      )}

      {step === "generating" && (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
          <Cat className="animate-bounce text-5xl" />
          <p className="text-stone-300">{s.generating}</p>
        </div>
      )}

      {step === "result" && result && (
        <ResultView s={s} visitId={visitId!} nickname={nickname} result={result} />
      )}
    </main>
  );
}

function Question({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <Cat className="text-3xl" />
        <Bubble>{title}</Bubble>
      </div>
      {children}
    </div>
  );
}

function RecallView({
  s,
  onSubmit,
  onBack,
  note,
}: {
  s: Strings;
  onSubmit: (code: string) => void;
  onBack: () => void;
  note: string | null;
}) {
  const [code, setCode] = useState("NABI-");
  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start gap-3">
        <Cat className="text-3xl" />
        <Bubble>{note ?? s.recallPrompt}</Bubble>
      </div>
      <input
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="NABI-0142"
        className="rounded-2xl border border-stone-700 bg-stone-900 px-4 py-4 font-mono text-stone-100 outline-none focus:border-amber-300"
      />
      <button
        onClick={() => onSubmit(code)}
        className="rounded-2xl bg-amber-300 py-4 font-bold text-stone-900 active:scale-95"
      >
        {s.enter}
      </button>
      <button onClick={onBack} className="text-center text-sm text-stone-500 underline underline-offset-4">
        {s.startOver}
      </button>
    </div>
  );
}

function ResultView({
  s,
  visitId,
  nickname,
  result,
}: {
  s: Strings;
  visitId: string;
  nickname: string;
  result: Result;
}) {
  const [shared, setShared] = useState(false);
  const [rating, setRating] = useState(0);
  const [fb, setFb] = useState("");
  const [sent, setSent] = useState(false);

  const feedback = (data: Record<string, unknown>) =>
    fetch("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, ...data }),
    });

  async function share() {
    setShared(true);
    feedback({ shared: true });
    try {
      if (navigator.share) await navigator.share({ text: s.shareText(result.cupName) });
    } catch {
      /* 취소 무시 */
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* 컵 — 스크린샷용 히어로 */}
      <div className="relative mt-2 overflow-hidden rounded-3xl bg-gradient-to-b from-stone-100 to-stone-200 p-6 text-stone-900 shadow-xl">
        <div className="flex items-center justify-between text-xs font-bold text-stone-500">
          <span>🐈‍⬛ {s.cafeName} · {s.character}</span>
          <span className="font-mono">{result.card.code}</span>
        </div>
        <p className="mt-4 text-xs font-semibold tracking-wide text-amber-700">{s.todaysCup}</p>
        <h1 className="mt-1 text-2xl font-black leading-snug">{result.cupName}</h1>
        <div className="mt-5 rounded-2xl bg-white/70 px-4 py-3">
          <p className="text-xs font-bold text-stone-500">{s.nabiSays}</p>
          <p className="mt-1 text-[15px] leading-relaxed">“{result.nabiLine}”</p>
        </div>
        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-amber-300 px-3 py-1.5 text-sm font-bold text-stone-900">
          🎟 {result.coupon.label}
        </div>
      </div>

      <button
        onClick={share}
        className="rounded-2xl bg-amber-300 py-4 font-bold text-stone-900 active:scale-95"
      >
        {shared ? s.shared : s.share}
      </button>

      {/* 나비 카드 */}
      <div className="rounded-2xl border border-stone-700 bg-stone-800/40 p-5">
        <p className="text-sm text-stone-300">
          <b className="font-mono text-amber-300">{result.card.code}</b>{" "}
          {result.card.isNew ? s.cardNew : s.cardReturn}
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <span
              key={i}
              className={`flex h-7 w-7 items-center justify-center rounded-full text-sm ${
                i < result.card.stamps
                  ? "bg-amber-300 text-stone-900"
                  : "border border-stone-600 text-stone-600"
              }`}
            >
              {i < result.card.stamps ? "🐾" : i + 1}
            </span>
          ))}
        </div>
        <p className="mt-2 text-xs text-stone-500">{s.stampHint}</p>
      </div>

      {/* 피드백 (사내 테스트용) */}
      {!sent ? (
        <div className="rounded-2xl border border-stone-800 p-5">
          <p className="text-sm text-stone-300">{s.howWas}</p>
          <div className="mt-3 flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setRating(n)}
                className={`text-2xl transition ${n <= rating ? "" : "opacity-30"}`}
              >
                🐾
              </button>
            ))}
          </div>
          <textarea
            value={fb}
            onChange={(e) => setFb(e.target.value)}
            placeholder={s.feedbackPlaceholder}
            rows={2}
            className="mt-3 w-full resize-none rounded-xl border border-stone-700 bg-stone-900 px-3 py-2 text-sm text-stone-100 outline-none focus:border-amber-300"
          />
          <button
            disabled={!rating}
            onClick={async () => {
              await feedback({ rating, feedback: fb });
              setSent(true);
            }}
            className="mt-3 w-full rounded-xl bg-stone-700 py-3 text-sm font-bold text-stone-100 disabled:opacity-40"
          >
            {s.sendFeedback}
          </button>
        </div>
      ) : (
        <p className="text-center text-sm text-stone-500">{s.thanks(nickname)}</p>
      )}
    </div>
  );
}
