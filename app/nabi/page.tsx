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
  | "result"
  | "error";

type AnimPhase = "peek" | "rising" | "done";

type Result = {
  cupName: string;
  nabiLine: string;
  coupon: { code: string; label: string };
  card: { code: string; stamps: number; isNew: boolean };
  drinkLabel: string;
};

const FLOW_STEPS: Step[] = ["drink", "mode", "need", "worry"];
const INTRO_HEADER = "골골골... 안녕! 🐾";
const INTRO_HEADER_CHARS = Array.from(INTRO_HEADER);

/* ── 고양이 GIF ── */
function NabiImg({ src, size = 80 }: { src: string; size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt="나비"
      style={{ width: size, flexShrink: 0, imageRendering: "pixelated" }}
    />
  );
}

/* ── 말풍선 (고양이 오른쪽에 위치, 왼쪽 삼각형 꼬리) ── */
function Bubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex-1">
      <div
        className="absolute top-4 w-0 h-0"
        style={{
          left: "-10px",
          borderTop: "8px solid transparent",
          borderBottom: "8px solid transparent",
          borderRight: "10px solid #57534e",
        }}
      />
      <div className="bg-stone-600 rounded-3xl p-4 text-[15px] leading-relaxed">
        {children}
      </div>
    </div>
  );
}

/* ── 스텝 인디케이터 ── */
function StepDots({ step }: { step: Step }) {
  const idx = FLOW_STEPS.indexOf(step);
  if (idx < 0) return null;
  return (
    <div className="flex items-center gap-2">
      {FLOW_STEPS.map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-300 ${
            i === idx
              ? "h-2 w-8 bg-stone-800"
              : i < idx
              ? "h-2 w-2 bg-stone-500"
              : "h-2 w-2 bg-stone-300"
          }`}
        />
      ))}
      <p className="text-xs text-stone-400 ml-auto">
        {idx + 1} / {FLOW_STEPS.length}
      </p>
    </div>
  );
}

/* ── 선택 버튼 그리드 ── */
function Choices({
  items,
  onPick,
}: {
  items: { key: string; label: string }[];
  onPick: (k: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const pick = (k: string) => {
    if (selected) return;
    setSelected(k);
    setTimeout(() => onPick(k), 220);
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => pick(it.key)}
          className={`rounded-2xl border-2 bg-white px-4 py-4 text-center text-[15px] font-medium text-stone-800 shadow-sm transition-all active:scale-95 ${
            selected === it.key
              ? "border-stone-800 bg-stone-50"
              : "border-transparent hover:border-stone-200"
          }`}
        >
          {it.label}
          {selected === it.key && <span className="ml-1 text-stone-600">✓</span>}
        </button>
      ))}
    </div>
  );
}

/* ── 질문 레이아웃 (고양이 + 말풍선 + 하위 선택) ── */
function Question({
  title,
  step,
  children,
}: {
  title: string;
  step?: Step;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5">
      {step && <StepDots step={step} />}
      <div className="flex items-start gap-3">
        <NabiImg src="/cat_intro.gif" size={72} />
        <Bubble>
          <p className="text-sm text-stone-200">{title}</p>
        </Bubble>
      </div>
      {children}
    </div>
  );
}

/* ══════════════════════════════════════════
   메인 페이지
══════════════════════════════════════════ */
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
  const [animPhase, setAnimPhase] = useState<AnimPhase>("peek");
  const [apiReady, setApiReady] = useState(false);
  const [introTypedCount, setIntroTypedCount] = useState(0);
  const [introTypingDone, setIntroTypingDone] = useState(false);
  const introIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(false);
  const [chatHistory, setChatHistory] = useState<{ from: "nabi" | "user"; text: string }[]>([]);
  const [nabiTyping, setNabiTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [bgmMuted, setBgmMuted] = useState(false);

  const modeItems = MODE_KEYS.map((k) => ({ key: k, label: s.modes[k] }));
  const needItems = NEED_KEYS.map((k) => ({ key: k, label: s.needs[k] }));
  const drinkItems = DRINK_KEYS.map((k) => ({ key: k, label: s.drinks[k] }));

  // 고양이 등장 애니메이션
  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase("rising"), 1600);
    const t2 = setTimeout(() => setAnimPhase("done"), 2350);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);

  // 애니메이션 + API 둘 다 완료되면 intro로
  useEffect(() => {
    if (step === "boot" && animPhase === "done" && apiReady) setStep("intro");
  }, [step, animPhase, apiReady]);

  // intro 진입 시 헤더 → 본문 순서로 타이핑
  useEffect(() => {
    if (step !== "intro") return;
    const greetingChars = Array.from(recallGreeting ?? s.greeting);
    const total = INTRO_HEADER_CHARS.length + 1 + greetingChars.length;
    setIntroTypedCount(0);
    setIntroTypingDone(false);
    const interval = setInterval(() => {
      setIntroTypedCount((c) => {
        if (c >= total) {
          clearInterval(interval);
          setIntroTypingDone(true);
          return c;
        }
        return c + 1;
      });
    }, 60);
    introIntervalRef.current = interval;
    return () => clearInterval(interval);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // BGM: intro 진입 시 생성 + 재생 (autoplay 차단 시 첫 탭에서 시작)
  useEffect(() => {
    if (step !== "intro" || audioRef.current) return;
    const audio = new Audio("/bgm.mp3");
    audio.loop = true;
    audio.volume = 0.3;
    audioRef.current = audio;
    audio.play().catch(() => {});
  }, [step]);

  useEffect(() => {
    const resume = () => {
      if (audioRef.current && audioRef.current.paused && !bgmMuted)
        audioRef.current.play().catch(() => {});
    };
    document.addEventListener("pointerdown", resume, { once: true });
    return () => document.removeEventListener("pointerdown", resume);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 채팅 새 메시지 → 하단 스크롤
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  // QR 진입 → 방문 생성
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetch("/api/visit", { method: "POST" })
      .then((r) => {
        if (!r.ok) throw new Error("visit failed");
        return r.json();
      })
      .then((d) => {
        setVisitId(d.visitId);
        setApiReady(true);
      })
      .catch(() => setStep("error"));
  }, []);

  const toggleMute = () => {
    setBgmMuted((m) => {
      const next = !m;
      if (audioRef.current) audioRef.current.muted = next;
      return next;
    });
  };

  const patch = (data: Record<string, unknown>) => {
    if (!visitId) return;
    fetch("/api/visit", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, ...data }),
    });
  };

  function handleDrinkPick(k: string) {
    setDrink(k);
    setChatHistory((h) => [...h, { from: "user", text: s.drinkReply[k] }]);
    setNabiTyping(true);
    setTimeout(() => {
      setNabiTyping(false);
      setChatHistory((h) => [...h, { from: "nabi", text: s.modePrompt(nickname) }]);
      setStep("mode");
    }, 900);
  }

  function handleModePick(k: string) {
    setMode(k);
    patch({ mode: k, need: null });
    setChatHistory((h) => [...h, { from: "user", text: s.modeReply[k] }]);
    setNabiTyping(true);
    setTimeout(() => {
      setNabiTyping(false);
      setChatHistory((h) => [...h, { from: "nabi", text: s.needPrompt }]);
      setStep("need");
    }, 900);
  }

  function handleNeedPick(k: string) {
    setNeed(k);
    patch({ need: k });
    setChatHistory((h) => [...h, { from: "user", text: s.needReply[k] }]);
    setNabiTyping(true);
    setTimeout(() => {
      setNabiTyping(false);
      setChatHistory((h) => [...h, { from: "nabi", text: s.worryPrompt }]);
      setStep("worry");
    }, 900);
  }

  async function lookupCard(code: string) {
    const r = await fetch(
      `/api/card?code=${encodeURIComponent(code)}&lang=${lang}`
    );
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
    try {
      const r = await fetch("/api/result", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          visitId,
          nickname,
          drink,
          mode,
          need,
          worry,
          cardCode,
          lang,
        }),
      });
      if (!r.ok) throw new Error("result failed");
      const d: Result = await r.json();
      setResult(d);
      setStep("result");
    } catch {
      setStep("error");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-14">
      {/* 상단 좌측 — BGM + 홈 */}
      {step !== "boot" && (
        <div className="fixed top-4 left-4 z-30 flex items-center gap-3">
          <button
            onClick={toggleMute}
            className={`text-xl transition active:scale-90 ${
              bgmMuted ? "text-stone-300" : "text-stone-500"
            }`}
          >
            ♪
          </button>
          <a
            href="/"
            className="text-stone-400 transition active:scale-90 hover:text-stone-600"
            aria-label="홈으로"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5z"/>
              <polyline points="9 21 9 12 15 12 15 21"/>
            </svg>
          </a>
        </div>
      )}

      {/* 고양이 등장 오버레이 (landing과 동일) */}
      {animPhase !== "done" && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-none"
          style={{
            backgroundColor: "#F5EDD8",
            transform: animPhase === "rising" ? "translateY(-100%)" : "translateY(0)",
            transition: animPhase === "rising" ? "transform 0.75s cubic-bezier(0.4, 0, 0.2, 1)" : "none",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/cat_peek.gif"
            alt="나비 등장"
            style={{ display: "block", width: "72vw", maxWidth: "300px", imageRendering: "pixelated" }}
          />
        </div>
      )}

      {/* API 지연 엣지케이스: 애니메이션 끝났는데 API 아직 응답 중 */}
      {step === "boot" && animPhase === "done" && (
        <div className="fixed inset-0 z-40 flex items-center justify-center" style={{ backgroundColor: "#F5EDD8" }}>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div key={i} className="w-2 h-2 bg-stone-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      )}

      {/* recall */}
      {step === "recall" && (
        <RecallView
          s={s}
          onSubmit={lookupCard}
          onBack={() => setStep("intro")}
          note={recallGreeting}
        />
      )}

      {/* intro */}
      {step === "intro" && (
        <div className="flex flex-col items-center gap-4">
          {/* 카페 레이블 */}
          <p className="self-start text-xs text-stone-400 tracking-widest uppercase">
            {s.cafeName}
          </p>

          {/* 고양이 */}
          <NabiImg src="/cat_intro.gif" size={300} />

          {/* 말풍선 — 탭하면 타이핑 스킵 */}
          <div
            className="relative w-full -mt-2"
            onClick={() => {
              if (introTypingDone) return;
              if (introIntervalRef.current) clearInterval(introIntervalRef.current);
              setIntroTypedCount(Number.MAX_SAFE_INTEGER);
              setIntroTypingDone(true);
            }}
          >
            <div
              className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0"
              style={{
                borderLeft: "12px solid transparent",
                borderRight: "12px solid transparent",
                borderBottom: "14px solid #44403c",
              }}
            />
            <div className="bg-stone-700 rounded-3xl p-5 text-center min-h-[80px]">
              {(() => {
                const greetingChars = Array.from(recallGreeting ?? s.greeting);
                const displayedHeader = INTRO_HEADER_CHARS.slice(0, Math.min(introTypedCount, INTRO_HEADER_CHARS.length)).join("");
                const bodyCount = Math.max(0, introTypedCount - INTRO_HEADER_CHARS.length - 1);
                const displayedBody = greetingChars.slice(0, bodyCount).join("");
                const cursorInHeader = introTypedCount <= INTRO_HEADER_CHARS.length;
                return (
                  <>
                    <p className="text-base font-bold text-amber-300">
                      {displayedHeader}
                      {cursorInHeader && !introTypingDone && <span className="animate-pulse opacity-70">▋</span>}
                    </p>
                    {introTypedCount > INTRO_HEADER_CHARS.length && (
                      <p className="text-stone-200 text-sm mt-2 leading-relaxed text-left">
                        {displayedBody}
                        {!introTypingDone && <span className="animate-pulse opacity-70">▋</span>}
                      </p>
                    )}
                  </>
                );
              })()}
            </div>
          </div>

          {/* 이름 입력 — body 이후 등장 */}
          <div
            className="w-full flex flex-col gap-3"
            style={{
              opacity: introTypingDone ? 1 : 0,
              transform: introTypingDone ? "translateY(0)" : "translateY(8px)",
              transition: "opacity 0.4s ease-out, transform 0.4s ease-out",
            }}
          >
            {cardCode && nickname ? (
              <button
                onClick={() => { patch({ stepReached: "drink" }); setChatHistory([{ from: "nabi", text: s.drinkPrompt }]); setStep("drink"); }}
                className="rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
              >
                {s.next}
              </button>
            ) : (
              <>
                <input
                  autoFocus={introTypingDone}
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && nickname.trim()) {
                      patch({ stepReached: "mode" });
                      setStep("drink");
                    }
                  }}
                  placeholder={s.nicknamePlaceholder}
                  maxLength={16}
                  className="rounded-2xl border-2 border-stone-200 bg-white px-4 py-4 text-stone-800 placeholder-stone-300 outline-none focus:border-stone-500"
                />
                <button
                  disabled={!nickname.trim()}
                  onClick={() => { patch({ stepReached: "drink" }); setChatHistory([{ from: "nabi", text: s.drinkPrompt }]); setStep("drink"); }}
                  className="rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300 disabled:opacity-40"
                >
                  {s.next}
                </button>
                {!cardCode && (
                  <button
                    onClick={() => setStep("recall")}
                    className="text-center text-sm text-stone-400 underline underline-offset-4"
                  >
                    {s.haveCard}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* 채팅 흐름: drink → mode → need → worry */}
      {(["drink", "mode", "need", "worry"] as Step[]).includes(step) && (
        <div className="flex flex-col -mx-5">
          {/* 채팅 헤더 */}
          <div className="flex items-center gap-3 px-5 py-3 border-b border-stone-200 bg-white/60">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/nabi_avatar.svg"
              alt="나비"
              style={{ width: 34, height: 34, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }}
            />
            <div>
              <p className="font-bold text-stone-800 text-sm leading-tight">나비</p>
              <p className="text-xs text-stone-400">이 카페에 사는 까망 고양이</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-xs text-stone-400">온라인</span>
            </div>
          </div>

          {/* 메시지 영역 */}
          <div className="flex flex-col gap-3 px-5 py-5 min-h-[180px]">
            {chatHistory.map((msg, i) =>
              msg.from === "nabi" ? (
                <div key={i} className="flex items-end gap-2" style={{ animation: "chat-in 0.22s ease-out" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/nabi_avatar.svg"
                    alt=""
                    style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }}
                  />
                  <div
                    className="bg-white text-stone-800 rounded-3xl rounded-bl-sm px-4 py-3 text-[15px] leading-relaxed shadow-sm"
                    style={{ maxWidth: "78%" }}
                  >
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div key={i} className="flex justify-end" style={{ animation: "chat-in 0.22s ease-out" }}>
                  <div
                    className="bg-amber-400 text-stone-900 font-medium rounded-3xl rounded-br-sm px-4 py-3 text-[15px]"
                    style={{ maxWidth: "78%" }}
                  >
                    {msg.text}
                  </div>
                </div>
              )
            )}

            {/* 나비 타이핑 인디케이터 */}
            {nabiTyping && (
              <div className="flex items-end gap-2" style={{ animation: "chat-in 0.22s ease-out" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/nabi_avatar.svg"
                  alt=""
                  style={{ width: 30, height: 30, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }}
                />
                <div className="bg-white rounded-3xl rounded-bl-sm px-4 py-3 shadow-sm">
                  <div className="flex gap-1 items-center h-5">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="w-2 h-2 bg-stone-400 rounded-full animate-bounce"
                        style={{ animationDelay: `${i * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* 입력 영역 */}
          <div className="px-5 pt-4 pb-6 border-t border-stone-200 bg-white/40 flex flex-col gap-3">
            {step === "drink" && <Choices items={drinkItems} onPick={handleDrinkPick} />}
            {step === "mode" && <Choices items={modeItems} onPick={handleModePick} />}
            {step === "need" && <Choices items={needItems} onPick={handleNeedPick} />}
            {step === "worry" && (
              <>
                <textarea
                  autoFocus
                  value={worry}
                  onChange={(e) => setWorry(e.target.value)}
                  placeholder={s.worryPlaceholder}
                  maxLength={120}
                  rows={3}
                  className="w-full resize-none rounded-2xl border-2 border-stone-200 bg-white px-4 py-4 text-stone-800 placeholder-stone-300 outline-none focus:border-stone-500"
                />
                <button
                  onClick={submit}
                  className="rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
                >
                  {s.askNabi}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* generating */}
      {step === "generating" && (
        <div
          className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-5"
          style={{ backgroundColor: "#F5EDD8" }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/cat_run_cup.gif"
            alt="나비가 커피를 가져오는 중"
            style={{
              width: "280px",
              imageRendering: "pixelated",
              animation: "nabi-bob 700ms ease-in-out infinite",
            }}
          />
          <p className="text-stone-600 text-base font-medium animate-pulse">
            {s.generating}
          </p>
          <div className="flex gap-2">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="w-2 h-2 bg-stone-400 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      )}

      {step === "error" && (
        <div
          className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-6 px-8 text-center"
          style={{ backgroundColor: "#F5EDD8" }}
        >
          <NabiImg src="/cat_peek.gif" size={120} />
          <p className="text-stone-600 text-base font-medium">{s.errorTitle}</p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-2xl bg-stone-800 px-8 py-4 font-bold text-white transition active:scale-95"
          >
            {s.errorRetry}
          </button>
        </div>
      )}

      {/* result */}
      {step === "result" && result && (
        <ResultView
          s={s}
          visitId={visitId!}
          nickname={nickname}
          result={result}
        />
      )}

      {/* 개발용 링크 */}
      <div className="mt-auto pt-8 flex justify-center gap-6 text-xs text-stone-400">
        <a href="/counter" className="underline underline-offset-4 hover:text-stone-600">카운터</a>
        <a href="/dashboard" className="underline underline-offset-4 hover:text-stone-600">대시보드</a>
      </div>
    </main>
  );
}

/* ── 카드 번호 입력 화면 ── */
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
    <div className="flex flex-col items-center gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/cat_intro.gif" alt="나비" style={{ width: "80vw", maxWidth: 360, imageRendering: "pixelated" }} />

      {/* 말풍선 — 위쪽 삼각형 꼬리 */}
      <div className="relative w-full -mt-2">
        <div
          className="absolute -top-3 left-1/2 -translate-x-1/2 w-0 h-0"
          style={{
            borderLeft: "12px solid transparent",
            borderRight: "12px solid transparent",
            borderBottom: "14px solid #44403c",
          }}
        />
        <div className="bg-stone-700 rounded-3xl p-5 text-center">
          <p className="text-stone-200 text-sm leading-relaxed">{note ?? s.recallPrompt}</p>
        </div>
      </div>
      <input
        autoFocus
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="NABI-0142"
        className="w-full rounded-2xl border-2 border-stone-200 bg-white px-4 py-4 font-mono text-stone-800 outline-none focus:border-stone-500"
      />
      <button
        onClick={() => onSubmit(code)}
        className="w-full rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 active:scale-95 hover:bg-amber-300"
      >
        {s.enter}
      </button>
      <button
        onClick={onBack}
        className="text-center text-sm text-stone-400 underline underline-offset-4"
      >
        {s.startOver}
      </button>
    </div>
  );
}

/* ── 결과 화면 ── */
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
  const [cardFlipped, setCardFlipped] = useState(false);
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
      if (navigator.share)
        await navigator.share({ text: s.shareText(result.cupName) });
    } catch {
      /* 취소 무시 */
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* 나비 인사 버블 */}
      <div className="flex items-end gap-2" style={{ animation: "chat-in 0.3s ease-out" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/nabi_avatar.svg" alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
        <div className="bg-white text-stone-800 rounded-3xl rounded-bl-sm px-4 py-3 text-[15px] leading-relaxed shadow-sm">
          {s.resultIntro}
        </div>
      </div>

      {/* 컵 카드 — 스크린샷용 히어로 */}
      <div className="relative overflow-hidden rounded-3xl bg-white shadow-xl border border-stone-100">
        {/* 배경 발바닥 SVG 워터마크 */}
        <div className="pointer-events-none absolute inset-0 select-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/paw.svg" alt="" style={{ position: "absolute", top: "2%",  right: "6%",  width: 80, opacity: 0.07, transform: "rotate(18deg)"  }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/paw.svg" alt="" style={{ position: "absolute", top: "30%", left: "3%",  width: 64, opacity: 0.05, transform: "rotate(-22deg)" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/paw.svg" alt="" style={{ position: "absolute", top: "55%", right: "30%", width: 56, opacity: 0.05, transform: "rotate(40deg)"  }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/paw.svg" alt="" style={{ position: "absolute", top: "70%", left: "20%", width: 70, opacity: 0.04, transform: "rotate(-10deg)" }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/paw.svg" alt="" style={{ position: "absolute", top: "15%", left: "35%", width: 48, opacity: 0.04, transform: "rotate(55deg)"  }} />
        </div>

        {/* 컨텐츠 */}
        <div className="relative p-6 pb-5">
          {/* 헤더 */}
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-stone-300">{result.card.code}</span>
          </div>

          {/* 컵 이름 */}
          <div className="mt-6">
            <p className="text-[10px] font-bold tracking-[0.2em] text-amber-500 uppercase">{s.todaysCup}</p>
            <h1
              className="mt-2 text-stone-900 leading-tight"
              style={{ fontFamily: "'YoonChoWooSan', sans-serif", fontSize: "2.2rem", fontWeight: 900, WebkitTextStroke: "0.5px #1c1917" }}
            >
              {result.cupName}
            </h1>
          </div>

          {/* 구분 */}
          <div className="mt-4 h-px bg-stone-100" />

          {/* 나비 한마디 */}
          <div className="mt-4 pr-4">
            <p className="text-[10px] font-bold tracking-[0.2em] text-stone-400 uppercase">{s.nabiSays}</p>
            <p
              className="mt-2 text-stone-600 leading-relaxed"
              style={{ fontFamily: "'YoonChoWooSan', sans-serif", fontSize: "1rem", fontWeight: 700 }}
            >
              "{result.nabiLine}"
            </p>
          </div>

          {/* 쿠폰 */}
          <div className="mt-5 mb-16 inline-flex items-center gap-2 rounded-full bg-amber-400 px-4 py-2 text-sm font-bold text-stone-900">
            🎟 {result.coupon.label}
          </div>
        </div>

        {/* 나비 — 카드 우하단 */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/cat_card.svg"
          alt="나비"
          className="w-130 h-96"
          style={{
            position: "absolute",
            bottom: -110,
            right: -100,
            objectFit: "contain",
          }}
        />
      </div>

      {/* 공유 버튼 */}
      <button
        onClick={share}
        className="rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 active:scale-95 hover:bg-amber-300 transition"
      >
        {shared ? s.shared : s.share}
      </button>

      {/* 섹션 구분 */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-stone-200" />
        <span className="text-xs text-stone-400 font-medium tracking-wide">나비 카드</span>
        <div className="flex-1 h-px bg-stone-200" />
      </div>

      {/* 나비 카드 — 멤버십 카드 (양면 flip) */}
      <div
        style={{ perspective: "1200px", cursor: "pointer" }}
        onClick={() => setCardFlipped((f) => !f)}
      >
        <div
          style={{
            transformStyle: "preserve-3d",
            transition: "transform 0.55s cubic-bezier(0.4,0.2,0.2,1)",
            transform: cardFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
            position: "relative",
          }}
        >
          {/* ── 앞면 ── */}
          <div
            className="relative overflow-hidden rounded-2xl shadow-xl"
            style={{
              background: "linear-gradient(135deg, #92400e 0%, #6b2d0f 100%)",
              backfaceVisibility: "hidden",
            }}
          >
            <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/15" />
            <div className="pointer-events-none absolute -left-10 -bottom-10 h-36 w-36 rounded-full bg-amber-900/40" />

            <div className="relative flex flex-col gap-4 p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.25em] text-amber-400 uppercase">Nabi Card</p>
                  <p className="text-xs text-amber-100/50">{s.cafeName}</p>
                </div>
              </div>

              <p className="font-mono text-xl font-bold tracking-widest text-white">
                {result.card.code}
              </p>

              <div className="flex flex-col gap-2">
                {[0, 5].map((offset) => (
                  <div key={offset} className="flex gap-2">
                    {Array.from({ length: 5 }).map((_, i) => {
                      const idx = offset + i;
                      const filled = idx < result.card.stamps;
                      return (
                        <div
                          key={idx}
                          className={`flex-1 aspect-square rounded-full text-sm transition-all relative flex items-center justify-center ${
                            filled
                              ? "bg-amber-400 shadow-md"
                              : "border border-white/20 bg-white/10"
                          }`}
                        >
                          {filled ? (
                            <span className="text-base leading-none">🐾</span>
                          ) : (
                            <span className="text-white/30 text-xs">{idx + 1}</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              <div className="flex items-end justify-between pt-1">
                <p className="text-xs text-amber-100/70 leading-relaxed">
                  {result.card.isNew ? "오늘 첫 도장 찍었다냥 🐾" : "또 왔구나! 도장 하나 더 찍었다냥"}
                </p>
                <p className="text-[10px] text-amber-100/30 shrink-0 ml-3">탭해서 뒤집기 ↺</p>
              </div>
            </div>
          </div>

          {/* ── 뒷면 ── */}
          <div
            className="absolute inset-0 overflow-hidden rounded-2xl shadow-xl flex flex-col items-center justify-between p-5"
            style={{
              background: "linear-gradient(135deg, #3b1506 0%, #78350f 100%)",
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
          >
            {/* 배경 발바닥들 */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/paw.svg" alt="" aria-hidden style={{ position: "absolute", bottom: -10, right: -15, width: 130, opacity: 0.07, transform: "rotate(22deg)", pointerEvents: "none" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/paw.svg" alt="" aria-hidden style={{ position: "absolute", top: 10, left: -20, width: 100, opacity: 0.05, transform: "rotate(-30deg)", pointerEvents: "none" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/paw.svg" alt="" aria-hidden style={{ position: "absolute", top: "40%", right: -25, width: 80, opacity: 0.04, transform: "rotate(50deg)", pointerEvents: "none" }} />

            {/* 상단 브랜드 */}
            <p className="text-[10px] font-bold tracking-[0.25em] text-amber-400/70 uppercase self-start">Nabi Card</p>

            {/* 메시지 */}
            <p
              className="text-amber-100/95 text-xl leading-relaxed text-center px-2"
              style={{ fontFamily: "'YoonChoWooSan', sans-serif", WebkitTextStroke: "0.4px rgba(255,220,150,0.3)" }}
            >
              {result.nabiLine}
            </p>

            {/* 하단 카드 번호 */}
            <p className="font-mono text-xs text-amber-100/25 tracking-widest">{result.card.code}</p>
          </div>
        </div>
      </div>

      {/* 피드백 — 미니멀 */}
      {!sent ? (
        <div className="flex flex-col items-center gap-3 pt-2">
          <p className="text-sm text-stone-400">{s.howWas}</p>
          <div className="flex gap-3">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setRating(n)}
                className={`text-2xl transition-all ${n <= rating ? "scale-110" : "opacity-30"}`}
              >
                🐾
              </button>
            ))}
          </div>
          {rating > 0 && (
            <div className="w-full flex flex-col gap-2" style={{ animation: "chat-in 0.2s ease-out" }}>
              <textarea
                value={fb}
                onChange={(e) => setFb(e.target.value)}
                placeholder={s.feedbackPlaceholder}
                rows={2}
                className="w-full resize-none rounded-xl border-2 border-stone-200 bg-white px-3 py-2 text-sm text-stone-800 outline-none focus:border-stone-400 placeholder-stone-300"
              />
              <button
                onClick={async () => { await feedback({ rating, feedback: fb }); setSent(true); }}
                className="w-full rounded-xl bg-stone-800 py-3 text-sm font-bold text-amber-50 active:scale-95 transition"
              >
                {s.sendFeedback}
              </button>
            </div>
          )}
        </div>
      ) : (
        <p className="text-center text-sm text-stone-500 pb-2">{s.thanks(nickname)}</p>
      )}
    </div>
  );
}
