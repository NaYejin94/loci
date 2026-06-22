"use client";

import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useLang } from "@/components/Lang";
import { MODE_KEYS, NEED_KEYS, DRINK_KEYS } from "@/lib/flow";
import type { Strings } from "@/lib/i18n";
import type { FlowLeadIns } from "@/lib/ai";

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

/* ── 발바닥 모양 canvas helper ── */
function drawPaw(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, alpha: number) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = "#78716c";
  // 중앙 패드
  ctx.beginPath(); ctx.ellipse(x, y, size * 0.55, size * 0.48, 0, 0, Math.PI * 2); ctx.fill();
  // 작은 발가락 4개
  const toes = [[-0.55, -0.72], [0, -0.88], [0.55, -0.72], [0.8, -0.3]];
  for (const [dx, dy] of toes) {
    ctx.beginPath();
    ctx.ellipse(x + dx * size * 0.6, y + dy * size * 0.55, size * 0.28, size * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/* ── 점선 helper ── */
function dashedLine(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number) {
  ctx.save();
  ctx.setLineDash([6, 5]);
  ctx.strokeStyle = "#c9a96e";
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  ctx.restore();
}

/* ── 텍스트 줄바꿈 helper ── */
function fillWrappedText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number) {
  const chars = text.split("");
  let line = "";
  let curY = y;
  for (const ch of chars) {
    const test = line + ch;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, curY); line = ch; curY += lineH;
    } else { line = test; }
  }
  if (line) ctx.fillText(line, x, curY);
  return curY;
}

/* ── 컵 카드 Canvas 이미지 생성 (Nabi's Word Card 스타일) ── */
async function drawCardCanvas(
  result: { cupName: string; nabiLine: string; card: { code: string } },
  _todaysCupLabel: string,
  _nabiSaysLabel: string,
  _cafeName: string,
  catSrc = "/nabi_avatar.svg",
): Promise<string> {
  const W = 560, SCALE = 2;
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = 1000 * SCALE;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(SCALE, SCALE);

  const BG = "#FAF6EE";
  const BROWN = "#92400e";
  const PAD = 44;
  let y = 0;

  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, 1000);

  // ── 아크 헤더 (근사 표현) ──
  y = 42;
  ctx.fillStyle = BROWN;
  ctx.font = "800 16px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("✦  Nabi's Word Card  ✦", W / 2, y);
  y += 22;

  // 원형 고양이 이미지
  const R = 70;
  const cx = W / 2, cy = y + R;
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = "#fff8f0"; ctx.fill();
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => res(i); i.onerror = rej;
      i.src = catSrc;
    });
    ctx.drawImage(img, cx - R + 4, cy - R + 4, (R - 4) * 2, (R - 4) * 2);
  } catch {
    try {
      const fallback = await new Promise<HTMLImageElement>((res, rej) => {
        const i = new Image(); i.onload = () => res(i); i.onerror = rej;
        i.src = "/nabi_avatar.svg";
      });
      ctx.drawImage(fallback, cx - R + 4, cy - R + 4, (R - 4) * 2, (R - 4) * 2);
    } catch { /* ignore */ }
  }
  ctx.restore();
  ctx.strokeStyle = BROWN; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

  // ── 고양이 원 주변 장식 ──
  ctx.textAlign = "center";
  // 상단 좌 ☕
  ctx.save(); ctx.font = "22px sans-serif";
  ctx.translate(cx - R - 36, cy - R - 2); ctx.rotate(-22 * Math.PI / 180);
  ctx.fillText("☕", 0, 0); ctx.restore();
  ctx.font = "15px sans-serif"; ctx.fillStyle = "#b45309"; ctx.fillText("✦", cx - R - 8, cy - R + 10);
  ctx.font = "12px sans-serif"; ctx.fillStyle = "#c9a96e"; ctx.fillText("✧", cx - R - 22, cy - R + 18);
  // 상단 우 🫘
  ctx.save(); ctx.font = "20px sans-serif";
  ctx.translate(cx + R + 28, cy - R - 4); ctx.rotate(12 * Math.PI / 180);
  ctx.fillText("🫘", 0, 0); ctx.restore();
  ctx.font = "20px sans-serif"; ctx.fillStyle = "#b45309"; ctx.fillText("✦", cx + R + 10, cy - R + 14);
  ctx.font = "12px sans-serif"; ctx.fillStyle = "#c9a96e"; ctx.fillText("✧", cx + R + 22, cy - R + 5);
  // 중간 좌 🫘 ✦
  ctx.save(); ctx.font = "18px sans-serif";
  ctx.translate(cx - R - 16, cy + 4); ctx.rotate(-15 * Math.PI / 180);
  ctx.fillText("🫘", 0, 0); ctx.restore();
  ctx.font = "14px sans-serif"; ctx.fillStyle = "#b45309"; ctx.fillText("✦", cx - R - 4, cy + 24);
  // 중간 우 ✦ ✧
  ctx.font = "20px sans-serif"; ctx.fillStyle = "#b45309"; ctx.fillText("✦", cx + R + 18, cy + 6);
  ctx.font = "13px sans-serif"; ctx.fillStyle = "#c9a96e"; ctx.fillText("✧", cx + R + 8, cy + 30);
  // 하단 좌 🐾 ✦
  ctx.font = "22px sans-serif"; ctx.fillStyle = "#78716c"; ctx.fillText("🐾", cx - R - 22, cy + R + 12);
  ctx.font = "15px sans-serif"; ctx.fillStyle = "#b45309"; ctx.fillText("✦", cx - R, cy + R + 15);
  // 하단 우 🐾 ✧
  ctx.font = "20px sans-serif"; ctx.fillStyle = "#78716c"; ctx.fillText("🐾", cx + R + 20, cy + R + 10);
  ctx.font = "14px sans-serif"; ctx.fillStyle = "#c9a96e"; ctx.fillText("✧", cx + R + 8, cy + R + 20);

  y = cy + R + 18;

  // 장식 별
  ctx.fillStyle = "#b45309";
  ctx.font = "14px sans-serif";
  ctx.fillText("✦  ✦  ✦", W / 2, y);
  y += 24;

  dashedLine(ctx, PAD, y, W - PAD);
  y += 54;

  // ── 컵 이름 ──
  ctx.fillStyle = "#1c1917";
  ctx.font = `900 42px 'YoonChoWooSan', 'Noto Sans KR', sans-serif`;
  ctx.textAlign = "center";

  const nameLines: string[] = [];
  let nameLine = "";
  for (const ch of result.cupName.split("")) {
    const test = nameLine + ch;
    if (ctx.measureText(test).width > W - PAD * 2 && nameLine) {
      nameLines.push(nameLine); nameLine = ch;
    } else { nameLine = test; }
  }
  if (nameLine) nameLines.push(nameLine);
  nameLines.forEach((line, i) => ctx.fillText(line, W / 2, y + i * 52));
  y += nameLines.length * 52 + 24;

  dashedLine(ctx, PAD, y, W - PAD);
  y += 28;

  // ── 나비 한마디 ──
  ctx.fillStyle = "#57534e";
  ctx.font = `italic 19px 'Noto Sans KR', sans-serif`;
  const nabiText = `"${result.nabiLine}"`;
  const nabiLines: string[] = [];
  let nabiCur = "";
  for (const ch of nabiText.split("")) {
    const test = nabiCur + ch;
    if (ctx.measureText(test).width > W - PAD * 2 && nabiCur) {
      nabiLines.push(nabiCur); nabiCur = ch;
    } else { nabiCur = test; }
  }
  if (nabiCur) nabiLines.push(nabiCur);
  nabiLines.forEach((line, i) => ctx.fillText(line, W / 2, y + i * 30));
  y += nabiLines.length * 30 + 28;

  dashedLine(ctx, PAD, y, W - PAD);
  y += 28;

  // ── 카드 정보 ──
  ctx.fillStyle = "#a8a29e";
  ctx.font = "11px sans-serif";
  ctx.letterSpacing = "2px";
  ctx.fillText("NABI Card membership", W / 2, y);
  ctx.letterSpacing = "0px";
  y += 24;
  ctx.fillStyle = "#78716c";
  ctx.font = "bold 20px monospace";
  ctx.fillText(result.card.code, W / 2, y);
  y += 32;

  dashedLine(ctx, PAD, y, W - PAD);
  y += 40;

  // 발바닥 행
  ctx.font = "28px sans-serif";
  ctx.fillText("🐾  🐾  🐾  🐾  🐾", W / 2, y);
  y += 42;

  // crop
  const finalCanvas = document.createElement("canvas");
  finalCanvas.width = W * SCALE;
  finalCanvas.height = y * SCALE;
  const fCtx = finalCanvas.getContext("2d")!;
  fCtx.drawImage(canvas, 0, 0, W * SCALE, y * SCALE, 0, 0, W * SCALE, y * SCALE);

  return finalCanvas.toDataURL("image/png");
}
const INTRO_HEADER = "골골골... 안녕! 🐾";
const INTRO_HEADER_CHARS = Array.from(INTRO_HEADER);

const NABI_LOADING_MSGS = [
  "냥냥... 레시피 연구 중이야 ☕",
  "골골골... 딱 맞는 이름 찾는 중",
  "커피향이 나는 것 같지 않아? 🐾",
  "세상에 딱 하나뿐인 이름 짓는 중 ✨",
  "조금만 기다려, 거의 다 됐다냥",
];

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
  const slug = useParams<{ slug: string }>().slug;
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
  // 플로우 시작 시 1회 받아오는 캐릭터·맥락 lead-in (없으면 정적 i18n으로 폴백)
  const [leadIns, setLeadIns] = useState<Partial<FlowLeadIns> | null>(null);
  const [animPhase, setAnimPhase] = useState<AnimPhase>("peek");
  const [apiReady, setApiReady] = useState(false);
  const [introTypedCount, setIntroTypedCount] = useState(0);
  const [introTypingDone, setIntroTypingDone] = useState(false);
  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const introIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const started = useRef(false);
  const [chatHistory, setChatHistory] = useState<{ from: "nabi" | "user"; text: string }[]>([]);
  const [nabiTyping, setNabiTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [bgmMuted, setBgmMuted] = useState(false);
  const [worryCustomMode, setWorryCustomMode] = useState(false);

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

  // generating 메시지 순환
  useEffect(() => {
    if (step !== "generating") return;
    const t = setInterval(() => setLoadingMsgIdx((i) => (i + 1) % NABI_LOADING_MSGS.length), 1800);
    return () => clearInterval(t);
  }, [step]);

  // 채팅 새 메시지 → 하단 스크롤
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatHistory]);

  // QR 진입 → 방문 생성 (URL ?card= 파라미터로 재방문 자동 인식)
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetch(`/c/${slug}/api/visit`, { method: "POST" })
      .then((r) => { if (!r.ok) throw new Error("visit failed"); return r.json(); })
      .then(async (d) => {
        setVisitId(d.visitId);
        const urlCard = new URLSearchParams(window.location.search).get("card");
        const storedCard = (() => { try { return localStorage.getItem("nabi_card"); } catch { return null; } })();
        const cardToUse = urlCard || storedCard;
        if (cardToUse) {
          try {
            const cr = await fetch(`/c/${slug}/api/card?code=${encodeURIComponent(cardToUse)}&lang=${lang}`);
            const cd = await cr.json();
            if (cd.found) {
              setCardCode(cd.code);
              setRecallGreeting(cd.greeting);
              if (cd.nickname) setNickname(cd.nickname);
            } else {
              // 저장된 카드가 유효하지 않으면 삭제
              try { localStorage.removeItem("nabi_card"); } catch { /* ignore */ }
            }
          } catch { /* ignore */ }
        }
        setApiReady(true);
      })
      .catch(() => setStep("error"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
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
    fetch(`/c/${slug}/api/visit`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, ...data }),
    });
  };

  // 플로우 진입 시 1회: 캐릭터·맥락 lead-in을 비동기로 받아온다 (실패/지연이면 정적 폴백).
  // 첫 질문(drink)은 즉시 정적 문구로 띄우되, lead-in이 도착하고 아직 그 질문에 머물러 있으면
  // 캐릭터 lead-in으로 교체한다 (이미 다음 단계로 넘어갔으면 그대로 둔다).
  function fetchLeadIns() {
    fetch(`/c/${slug}/api/flow-intro`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nickname, cardCode, lang }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const ins: Partial<FlowLeadIns> | undefined = d?.leadIns ?? undefined;
        if (!ins) return;
        setLeadIns(ins);
        // 첫 인사가 정적 drinkPrompt 한 줄뿐이고 lead-in drink가 왔으면 교체.
        if (ins.drink) {
          setChatHistory((h) =>
            h.length === 1 && h[0].from === "nabi" ? [{ from: "nabi", text: ins.drink! }] : h,
          );
        }
      })
      .catch((e) => console.warn("[flow-intro] lead-in 실패, 정적 문구 유지:", e));
  }

  // intro → 첫 질문(drink)으로 진입하는 공통 처리.
  function startFlow() {
    patch({ stepReached: "drink" });
    fetchLeadIns();
    setChatHistory([{ from: "nabi", text: leadIns?.drink || s.drinkPrompt }]);
    setStep("drink");
  }

  function handleDrinkPick(k: string) {
    setDrink(k);
    setChatHistory((h) => [...h, { from: "user", text: s.drinkReply[k] }]);
    setNabiTyping(true);
    setTimeout(() => {
      setNabiTyping(false);
      setChatHistory((h) => [...h, { from: "nabi", text: leadIns?.mode || s.modePrompt(nickname) }]);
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
      setChatHistory((h) => [...h, { from: "nabi", text: leadIns?.need || s.needPrompt }]);
      setStep("need");
    }, 900);
  }

  function handleNeedPick(k: string) {
    setNeed(k);
    setWorryCustomMode(false);
    patch({ need: k });
    setChatHistory((h) => [...h, { from: "user", text: s.needReply[k] }]);
    setNabiTyping(true);
    setTimeout(() => {
      setNabiTyping(false);
      setChatHistory((h) => [...h, { from: "nabi", text: leadIns?.worry || s.worryPrompt }]);
      setStep("worry");
    }, 900);
  }

  async function lookupCard(code: string) {
    const r = await fetch(
      `/c/${slug}/api/card?code=${encodeURIComponent(code)}&lang=${lang}`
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

  function goBack() {
    const idx = FLOW_STEPS.indexOf(step as Step);
    if (idx <= 0) return;
    setChatHistory((h) => h.slice(0, -2));
    setStep(FLOW_STEPS[idx - 1]);
  }

  async function submit(worryOverride?: string) {
    const worryText = worryOverride ?? worry;
    setStep("generating");
    patch({ worry: worryText, stepReached: "worry" });
    try {
      const r = await fetch(`/c/${slug}/api/result`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          visitId,
          nickname,
          drink,
          mode,
          need,
          worry: worryText,
          cardCode,
          lang,
        }),
      });
      if (!r.ok) throw new Error("result failed");
      const d: Result = await r.json();
      try { localStorage.setItem("nabi_card", d.card.code); } catch { /* ignore */ }
      setResult(d);
      setStep("result");
    } catch {
      setStep("error");
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-20">
      {/* 상단 좌측 — BGM + 홈 */}
      {step !== "boot" && (
        <div className="fixed top-3 left-3 z-30 flex items-center gap-1 rounded-full bg-white/80 px-3 py-2 shadow-md backdrop-blur-sm">
          <button
            onClick={toggleMute}
            title={bgmMuted ? "BGM 켜기" : "BGM 끄기"}
            className={`flex h-7 w-7 items-center justify-center rounded-full text-base transition active:scale-90 ${
              bgmMuted ? "text-stone-300" : "text-stone-500"
            }`}
          >
            {bgmMuted ? "🔇" : "♪"}
          </button>
          <div className="w-px h-4 bg-stone-200" />
          <a
            href="/"
            className="flex h-7 w-7 items-center justify-center rounded-full text-stone-400 transition active:scale-90 hover:text-stone-600"
            aria-label="홈으로"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
                      <p className="text-stone-200 text-sm mt-2 leading-relaxed text-left whitespace-pre-line">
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
                onClick={startFlow}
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
                    if (e.key === "Enter" && nickname.trim()) startFlow();
                  }}
                  placeholder={s.nicknamePlaceholder}
                  maxLength={16}
                  className="rounded-2xl border-2 border-stone-200 bg-white px-4 py-4 text-stone-800 placeholder-stone-300 outline-none focus:border-stone-500"
                />
                <button
                  disabled={!nickname.trim()}
                  onClick={startFlow}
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
                {!worryCustomMode ? (
                  <>
                    <div className="grid grid-cols-2 gap-3">
                      {s.worryPresets.map((preset) => (
                        <button
                          key={preset}
                          onClick={() => {
                            setWorry(preset);
                            setChatHistory((h) => [...h, { from: "user", text: preset }]);
                            setTimeout(() => submit(preset), 220);
                          }}
                          className="rounded-2xl border-2 border-transparent bg-white px-4 py-4 text-center text-[15px] font-medium text-stone-800 shadow-sm transition-all active:scale-95 hover:border-stone-200"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button
                        onClick={() => setWorryCustomMode(true)}
                        className="flex-1 text-center text-sm text-stone-400 underline underline-offset-4"
                      >
                        {s.worryCustom}
                      </button>
                      <button
                        onClick={() => submit("")}
                        className="flex-1 text-center text-sm text-stone-400 underline underline-offset-4"
                      >
                        {s.worrySkip}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <textarea
                      autoFocus
                      value={worry}
                      onChange={(e) => setWorry(e.target.value)}
                      onFocus={(e) => setTimeout(() => e.target.scrollIntoView({ behavior: "smooth", block: "center" }), 300)}
                      placeholder={s.worryPlaceholder}
                      maxLength={120}
                      rows={3}
                      className="w-full resize-none rounded-2xl border-2 border-stone-200 bg-white px-4 py-4 text-stone-800 placeholder-stone-300 outline-none focus:border-stone-500"
                    />
                    <button
                      onClick={() => submit()}
                      className="rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
                    >
                      {s.askNabi}
                    </button>
                  </>
                )}
              </>
            )}
            {FLOW_STEPS.indexOf(step as Step) > 0 && (
              <button
                onClick={goBack}
                className="text-xs text-stone-300 text-center pt-1 active:text-stone-500 transition"
              >
                ← 다시 선택할게
              </button>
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
          <p
            key={loadingMsgIdx}
            className="text-stone-600 text-base font-medium text-center"
            style={{ animation: "chat-in 0.3s ease-out" }}
          >
            {NABI_LOADING_MSGS[loadingMsgIdx]}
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
          need={need}
          worry={worry}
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

/* need → 고양이 이미지 매핑 (이미지 파일 추가 시 자동 반영) */
const CAT_BY_NEED: Record<string, string> = {
  idea: "/cat_idea.png",
  energy: "/cat_energy.png",
  calm: "/cat_calm.png",
  cheer: "/cat_cheer.png",
};

/* ── 결과 화면 ── */
function ResultView({
  s,
  visitId,
  nickname,
  result,
  need,
  worry,
}: {
  s: Strings;
  visitId: string;
  nickname: string;
  result: Result;
  need: string;
  worry: string;
}) {
  const slug = useParams<{ slug: string }>().slug;
  const [shared, setShared] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [rating, setRating] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [cardRevealed, setCardRevealed] = useState(false);
  const [fb, setFb] = useState("");
  const [sent, setSent] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const cupCardRef = useRef<HTMLDivElement>(null);
  const catImgSrc = CAT_BY_NEED[need] ?? "/nabi_avatar.svg";

  // Word Card 3초 후 자동 뒤집기
  useEffect(() => {
    const t = setTimeout(() => setCardRevealed(true), 3000);
    return () => clearTimeout(t);
  }, []);

  const feedback = (data: Record<string, unknown>) =>
    fetch(`/c/${slug}/api/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ visitId, ...data }),
    });

  async function prepareShare() {
    if (sharing) return;
    setSharing(true);
    try {
      const dataUrl = await drawCardCanvas(result, s.todaysCup, s.nabiSays, s.cafeName, catImgSrc);
      setPreviewUrl(dataUrl);
    } catch (e) {
      console.error("[share] canvas error:", e);
    }
    setSharing(false);
  }

  async function confirmShare(dataUrl: string) {
    setPreviewUrl(null);
    try {
      const isMobile = /iPhone|iPad|Android/i.test(navigator.userAgent);
      if (isMobile && navigator.canShare) {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const file = new File([blob], "nabi-cup.png", { type: "image/png" });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ files: [file], text: s.shareText(result.cupName) });
        }
      } else {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        const win = window.open(blobUrl, "_blank");
        if (!win) {
          const a = document.createElement("a");
          a.href = blobUrl;
          a.download = "nabi-cup.png";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
      }
      setShared(true);
      feedback({ shared: true });
    } catch (e) {
      console.error("[share] error:", e);
    }
  }

  async function saveCardUrl() {
    const url = `${window.location.origin}/c/${slug}/nabi?card=${encodeURIComponent(result.card.code)}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "내 나비 카드",
          text: `나비 카드: ${result.card.code} 🐾`,
          url,
        });
        setLinkCopied(true);
        return;
      } catch {
        // 취소 시 clipboard fallback
      }
    }
    await navigator.clipboard.writeText(url);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 3000);
  }

  return (
    <div className="flex flex-col gap-5 pb-6">
      {/* 나비 인사 버블 */}
      <div className="flex items-end gap-2" style={{ animation: "chat-in 0.3s ease-out" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/nabi_avatar.svg" alt="" style={{ width: 40, height: 40, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
        <div className="bg-white text-stone-800 rounded-3xl rounded-bl-sm px-4 py-3 text-[15px] leading-relaxed shadow-sm">
          {worry ? s.resultIntroWithWorry(worry) : s.resultIntro}
        </div>
      </div>

      {/* 컵 카드 — 타로 뽑기 → Nabi's Word Card */}
      <div
        style={{ perspective: "1200px", cursor: cardRevealed ? "default" : "pointer" }}
        onClick={() => !cardRevealed && setCardRevealed(true)}
      >
        <div style={{
          transformStyle: "preserve-3d",
          transition: "transform 0.9s cubic-bezier(0.4,0,0.2,1)",
          transform: cardRevealed ? "rotateY(0deg)" : "rotateY(180deg)",
          position: "relative",
        }}>
        {/* ── 앞면 ── */}
        <div
          ref={cupCardRef}
          style={{
            background: "#FAF6EE",
            border: "1.5px solid #e0d4bc",
            borderRadius: "22px",
            overflow: "hidden",
            boxShadow: "0 8px 32px rgba(120,80,20,0.15)",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
          }}
        >
        {/* 아크 헤더 */}
        <div style={{ textAlign: "center", paddingTop: "20px" }}>
          <svg viewBox="0 0 300 50" width="260" height="42" style={{ display: "block", margin: "0 auto", overflow: "visible" }}>
            <defs>
              <path id="card-arc" d="M 18,45 Q 150,6 282,45" />
            </defs>
            <text fontSize="15" fill="#92400e" fontWeight="800" fontFamily="'Noto Sans KR', sans-serif" letterSpacing="1.5">
              <textPath href="#card-arc" startOffset="50%" textAnchor="middle">
                ✦  Nabi&apos;s Word Card  ✦
              </textPath>
            </text>
          </svg>
        </div>

        {/* 원형 고양이 이미지 + 장식 */}
        <div style={{ position: "relative", width: "230px", margin: "0 auto 6px", padding: "18px 0 16px" }}>
          {/* 상단 좌 */}
          <span style={{ position: "absolute", top: 0, left: 4, fontSize: 28, transform: "rotate(-22deg)", display: "block", lineHeight: 1 }}>☕</span>
          <span style={{ position: "absolute", top: 8, left: 44, fontSize: 16, color: "#b45309", display: "block" }}>✦</span>
          <span style={{ position: "absolute", top: 2, left: 30, fontSize: 13, color: "#c9a96e", display: "block" }}>✧</span>
          {/* 상단 우 */}
          <span style={{ position: "absolute", top: 0, right: 6, fontSize: 26, transform: "rotate(12deg)", display: "block", lineHeight: 1 }}>🫘</span>
          <span style={{ position: "absolute", top: 10, right: 42, fontSize: 22, color: "#b45309", display: "block" }}>✦</span>
          <span style={{ position: "absolute", top: 4, right: 32, fontSize: 12, color: "#c9a96e", display: "block" }}>✧</span>
          {/* 중간 좌우 */}
          <span style={{ position: "absolute", top: "38%", left: -4, fontSize: 22, transform: "rotate(-15deg)", display: "block" }}>🫘</span>
          <span style={{ position: "absolute", top: "55%", left: 8, fontSize: 14, color: "#b45309", display: "block" }}>✦</span>
          <span style={{ position: "absolute", top: "42%", right: -2, fontSize: 20, color: "#b45309", display: "block" }}>✦</span>
          <span style={{ position: "absolute", top: "62%", right: 10, fontSize: 13, color: "#c9a96e", display: "block" }}>✧</span>
          {/* 하단 */}
          <span style={{ position: "absolute", bottom: 2, left: 8, fontSize: 26, display: "block", lineHeight: 1 }}>🐾</span>
          <span style={{ position: "absolute", bottom: 6, left: 46, fontSize: 15, color: "#b45309", display: "block" }}>✦</span>
          <span style={{ position: "absolute", bottom: 0, right: 10, fontSize: 24, display: "block", lineHeight: 1 }}>🐾</span>
          <span style={{ position: "absolute", bottom: 8, right: 46, fontSize: 14, color: "#c9a96e", display: "block" }}>✧</span>

          <div style={{
            width: 148, height: 148,
            borderRadius: "50%",
            border: "3px solid #92400e",
            margin: "0 auto",
            overflow: "hidden",
            background: "#fff8f0",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={catImgSrc}
              alt="나비"
              onError={(e) => { e.currentTarget.src = "/nabi_avatar.svg"; }}
              style={{ width: 136, height: 136, objectFit: "contain" }}
            />
          </div>
        </div>

        {/* 별 장식 행 */}
        <div style={{ textAlign: "center", fontSize: "14px", letterSpacing: "10px", color: "#b45309", marginBottom: "14px" }}>
          ✦ ✦ ✦ ✦ ✦
        </div>

        {/* 구분선 */}
        <div style={{ borderTop: "1.5px dashed #c9a96e", margin: "0 22px" }} />

        {/* 컵 이름 */}
        <div style={{ padding: "18px 28px 14px", textAlign: "center" }}>
          <h1 style={{
            fontFamily: "'YoonChoWooSan', 'Noto Sans KR', sans-serif",
            fontSize: "clamp(1.25rem, 5vw, 1.65rem)",
            fontWeight: 900,
            color: "#1c1917",
            lineHeight: 1.3,
            margin: 0,
          }}>
            {result.cupName}
          </h1>
          {result.drinkLabel && (
            <p style={{ fontSize: "11px", color: "#b45309", fontWeight: 700, letterSpacing: "0.2em", marginTop: "8px", textTransform: "uppercase" }}>
              {result.drinkLabel}
            </p>
          )}
        </div>

        {/* 구분선 */}
        <div style={{ borderTop: "1.5px dashed #c9a96e", margin: "0 22px" }} />

        {/* 나비 한마디 */}
        <div style={{ padding: "16px 30px", textAlign: "center" }}>
          <p style={{ fontSize: "0.875rem", color: "#57534e", lineHeight: 1.8, fontStyle: "italic" }}>
            &ldquo;{result.nabiLine}&rdquo;
          </p>
        </div>

        {/* 구분선 */}
        <div style={{ borderTop: "1.5px dashed #c9a96e", margin: "0 22px" }} />

        {/* 카드 정보 */}
        <div style={{ padding: "14px 24px 12px", textAlign: "center" }}>
          <p style={{ fontSize: "9.5px", color: "#a8a29e", letterSpacing: "0.18em", fontWeight: 600, textTransform: "uppercase", margin: 0 }}>
            NABI Card membership
          </p>
          <p style={{ fontFamily: "monospace", fontSize: "16px", fontWeight: 700, color: "#78716c", marginTop: "5px", letterSpacing: "0.08em" }}>
            {result.card.code}
          </p>
        </div>

        {/* 발바닥 행 */}
        <div style={{
          borderTop: "1.5px dashed #c9a96e",
          textAlign: "center",
          padding: "13px 0 17px",
          fontSize: "20px",
          letterSpacing: "6px",
          color: "#b45309",
        }}>
          🐾🐾🐾🐾🐾
        </div>
        </div>

        {/* ── 뒷면 — 타로 스타일 ── */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            minHeight: "440px",
            backfaceVisibility: "hidden",
            WebkitBackfaceVisibility: "hidden",
            transform: "rotateY(180deg)",
            borderRadius: "22px",
            background: "linear-gradient(160deg, #2d0e03 0%, #5b1f08 50%, #8b3a10 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            overflow: "hidden",
          }}
        >
          {/* 마름모 배경 패턴 */}
          <div style={{
            position: "absolute", inset: 0,
            backgroundImage: "repeating-linear-gradient(45deg, rgba(201,169,110,0.07) 0, rgba(201,169,110,0.07) 1px, transparent 0, transparent 50%), repeating-linear-gradient(-45deg, rgba(201,169,110,0.07) 0, rgba(201,169,110,0.07) 1px, transparent 0, transparent 50%)",
            backgroundSize: "28px 28px",
          }} />

          {/* 이중 보더 프레임 */}
          <div style={{ position: "absolute", inset: 10, border: "1.5px solid rgba(201,169,110,0.4)", borderRadius: "14px", pointerEvents: "none" }} />
          <div style={{ position: "absolute", inset: 16, border: "0.5px solid rgba(201,169,110,0.2)", borderRadius: "10px", pointerEvents: "none" }} />

          {/* 코너 별 장식 */}
          {(["20px 0 0 20px","20px 20px 0 0","0 0 20px 20px","0 20px 20px 0"] as const).map((r, i) => (
            <span key={i} style={{ position: "absolute", fontSize: 16, color: "rgba(201,169,110,0.35)", top: i < 2 ? 24 : "auto", bottom: i >= 2 ? 24 : "auto", left: i % 2 === 0 ? 28 : "auto", right: i % 2 === 1 ? 28 : "auto" }}>✦</span>
          ))}

          {/* 중앙 엠블럼 */}
          <div style={{
            width: 110, height: 110,
            borderRadius: "50%",
            border: "2px solid rgba(201,169,110,0.5)",
            background: "rgba(0,0,0,0.35)",
            display: "flex", alignItems: "center", justifyContent: "center",
            marginBottom: "20px",
            boxShadow: "0 0 32px rgba(201,169,110,0.12), inset 0 0 24px rgba(0,0,0,0.3)",
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/nabi_avatar.svg" alt="나비" style={{ width: 88, height: 88, objectFit: "contain", opacity: 0.85 }} />
          </div>

          {/* 카드 이름 + 별 */}
          <p style={{ fontSize: "11px", fontWeight: 800, letterSpacing: "0.3em", color: "rgba(201,169,110,0.9)", textTransform: "uppercase", marginBottom: "12px" }}>
            Nabi&apos;s Word Card
          </p>
          <p style={{ fontSize: "18px", letterSpacing: "8px", color: "rgba(201,169,110,0.4)" }}>✦ ✦ ✦</p>

          {/* 탭 힌트 */}
          <div className="absolute bottom-5 flex flex-col items-center gap-1" style={{ animation: "nabi-bob 1s ease-in-out infinite" }}>
            <p style={{ fontSize: "22px" }}>👆</p>
            <p style={{ fontSize: "12px", fontWeight: 700, color: "rgba(201,169,110,0.9)", letterSpacing: "0.15em" }}>탭해서 카드 뽑기</p>
          </div>
        </div>

        </div>
      </div>

      {cardRevealed && (<>
      {/* 공유 버튼 */}
      <button
        onClick={prepareShare}
        disabled={sharing}
        className="rounded-2xl py-4 font-bold text-stone-900 transition disabled:opacity-60"
        style={{
          background: shared ? "#86efac" : "#fbbf24",
          transform: shared ? "scale(1.03)" : "scale(1)",
          transition: "background 0.4s, transform 0.3s",
        }}
      >
        {sharing ? "이미지 준비 중..." : shared ? `✓ ${s.shared}` : s.share}
      </button>

      {/* 공유 후 나비 말풍선 */}
      {shared && (
        <div className="flex items-end gap-2" style={{ animation: "chat-in 0.3s ease-out" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/nabi_avatar.svg" alt="" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "contain", flexShrink: 0 }} />
          <div className="bg-white text-stone-800 rounded-3xl rounded-bl-sm px-4 py-3 text-[14px] leading-relaxed shadow-sm">
            {s.shareAfter}
          </div>
        </div>
      )}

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
                  {result.card.isNew
                    ? "오늘 첫 도장 찍었다냥 🐾 번호 꼭 저장해둬!"
                    : result.card.stamps >= 8
                    ? `벌써 ${result.card.stamps}개다냥! 다음엔 내가 쏠게 ☕`
                    : result.card.stamps >= 5
                    ? `${result.card.stamps}번째 도장이야! 단골이 돼가는 중 🐾`
                    : `${result.card.stamps}번째 도장 찍었다냥. 또 오자!`}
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

      {/* 카드 링크 저장 */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 flex flex-col gap-2">
        <p className="text-xs text-amber-700 text-center leading-relaxed">
          이 링크를 저장하면 다음에도 도장을 이어받을 수 있어요
        </p>
        <button
          onClick={saveCardUrl}
          className="flex items-center justify-center gap-2 rounded-xl bg-amber-400 py-3 text-sm font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
        >
          <span>{linkCopied ? "✓" : "🔗"}</span>
          <span>{linkCopied ? s.saveCardDone : s.saveCardLink}</span>
        </button>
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
      </>)}

      {/* 공유 미리보기 모달 */}
      {previewUrl && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-end gap-3 p-4"
          style={{ backgroundColor: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }}
          onClick={() => setPreviewUrl(null)}
        >
          <div className="w-full max-w-sm flex flex-col gap-3" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={previewUrl} alt="공유 미리보기" className="w-full rounded-2xl shadow-xl" />
            <button
              onClick={() => confirmShare(previewUrl)}
              className="w-full rounded-2xl bg-amber-400 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
            >
              이대로 공유하기
            </button>
            <button
              onClick={() => setPreviewUrl(null)}
              className="w-full py-2 text-sm text-white/70 transition hover:text-white"
            >
              취소
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
