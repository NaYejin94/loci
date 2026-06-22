// 언어별 카피 + 데이터. 서버/클라이언트 양쪽에서 import (React 의존 없음).
export type Lang = "ko" | "en";
export const LANGS: Lang[] = ["ko", "en"];

export type Strings = {
  cafeName: string;
  character: string;

  // landing
  brandTitle: string[];
  landingBody: string[];
  meetNabi: string;
  counterLink: string;
  dashboardLink: string;

  // flow
  greeting: string;
  nicknamePlaceholder: string;
  next: string;
  haveCard: string;
  recallPrompt: string;
  recallNotFound: string;
  enter: string;
  startOver: string;
  drinkPrompt: string;
  modePrompt: (n: string) => string;
  needPrompt: string;
  worryPrompt: string;
  worryPresets: string[];
  worrySkip: string;
  worryCustom: string;
  worryPlaceholder: string;
  askNabi: string;
  generating: string;

  // result
  resultIntro: string;
  todaysCup: string;
  nabiSays: string;
  share: string;
  shared: string;
  shareText: (cup: string) => string;
  cardNew: string;
  cardReturn: string;
  stampHint: string;
  howWas: string;
  feedbackPlaceholder: string;
  sendFeedback: string;
  thanks: (n: string) => string;
  copyCardLink: string;
  cardLinkCopied: string;
  saveCardLink: string;
  saveCardDone: string;
  shareAfter: string;
  resultIntroWithWorry: (w: string) => string;

  // counter
  counterTitle: string;
  autoPrint: string;
  counterHint: (n: number) => string;
  emptyQueue: string;
  printBtn: string;

  // dashboard
  dashToday: string;
  refreshNote: string;
  mScanned: string;
  mFinished: string;
  mLabeled: string;
  mCoupon: string;
  mCouponSub: string;
  mNewCards: string;
  mNewCardsSub: string;
  mRating: string;
  mRatingSub: (n: number) => string;
  mShares: string;
  mSharesSub: string;
  completionRate: (p: number) => string;
  recentCups: string;
  none: string;
  loading: string;
  errorTitle: string;
  errorRetry: string;

  // data
  modes: Record<string, string>;
  needs: Record<string, string>;
  drinks: Record<string, string>;
  drinkReply: Record<string, string>;
  modeReply: Record<string, string>;
  needReply: Record<string, string>;
  coupon: string;

  // card recognition (재방문 인사) — {n} 치환
  recallGreeting: (n: string) => string;

  // AI 없을 때의 최후 폴백 (거의 안 쓰임) — persona 데이터가 비어도 빈 문자열을 내지 않기 위함
  cupFallbackName: string;
  cupFallbackLine: string;
  greetingFallback: (num: string, ending: string) => string;
};

export const STRINGS: Record<Lang, Strings> = {
  ko: {
    cafeName: "카페 모먼트",
    character: "나비",
    brandTitle: ["까망 고양이 나비의", "한 잔"],
    landingBody: [
      "나는 여기 사는 까망 고양이 나비야.",
      "기다리는 그 잠깐,",
      "네 이름이 붙은 커피 한 잔, 내가 만들어줄게.",
    ],
    meetNabi: "나비 만나기",
    counterLink: "카운터 화면",
    dashboardLink: "사장님 대시보드",

    greeting:
      "반갑다냥. 나는 여기 사는 까망 고양이 나비야.\n커피 나올 때까지 잠깐 오늘의 네 한 잔, 세상에 딱 하나뿐인 이름으로 내가 이름 지어줄게.\n먼저 너를 뭐라고 부르면 될까?",
    nicknamePlaceholder: "이름 또는 별명",
    next: "다음",
    haveCard: "이미 나비 카드가 있어 →",
    recallPrompt: "나비 카드 번호를 알려줘. 내가 너를 기억하고 도장을 찍어줄게.",
    recallNotFound: "음... 그 번호로는 못 찾겠다냥. 처음부터 시작해도 괜찮아.",
    enter: "들어가기",
    startOver: "← 처음부터 시작할래",
    drinkPrompt: "오늘은 뭘 마실 거야?",
    modePrompt: (n) => `${n}, 이름 예쁘다냥 🐾 지금 이 순간, 너는 어떤 모드야?`,
    needPrompt: "그렇구나. 오늘 이 한 잔에 뭘 담아줄까?",
    worryPrompt: "마지막으로 — 지금 기분이 어때? 골라도 되고, 직접 써도 돼.",
    worryPresets: ["일이 많아서 지침", "마감이 코앞이야", "그냥 기분이 별로야", "쉬고 싶어"],
    worrySkip: "지금은 괜찮아, 넘어갈게",
    worryCustom: "직접 쓸게...",
    worryPlaceholder: "짧아도 괜찮아. 나비한테만 하는 말이야.",
    askNabi: "나비에게 오늘의 한 잔 받기",
    generating: "나비가 오늘의 한 잔을 짓는 중...",

    resultIntro: "완성됐다냥 🐾 세상에 하나뿐인 오늘의 한 잔이야.",
    todaysCup: "오늘의 한 잔",
    nabiSays: "나비의 한마디",
    share: "자랑하기 / 공유하기",
    shared: "고마워! 스크린샷해서 올려줘 📸",
    shareText: (cup) => `고양이가 내 커피 이름 지어줌. "${cup}"래 🐈‍⬛ @카페 모먼트`,
    cardNew:
      "— 너만의 나비 카드가 생겼어. 다음에 이 번호로 들어오면 내가 너를 기억하고 도장을 찍어줄게.",
    cardReturn: "— 또 왔구나! 도장 하나 더 찍었다냥.",
    stampHint: "10잔 채우면 한 잔은 내가 쏠게. 묘약 같은 거지.",
    howWas: "이 경험, 어땠어?",
    feedbackPlaceholder: "한 줄 의견 (선택)",
    sendFeedback: "의견 보내기",
    thanks: (n) => `고마워, ${n}. 또 보자냥 🐈‍⬛`,
    copyCardLink: "내 카드 링크 복사",
    cardLinkCopied: "복사됐어!",
    saveCardLink: "내 카드 링크 저장하기",
    saveCardDone: "저장됐어! 다음에 이 링크로 와줘 🐾",
    shareAfter: "나비가 응원할게 ☕ 오늘도 잘 버텨줬어.",
    resultIntroWithWorry: (w) => `완성됐다냥 🐾 "${w}"... 잘 들었어. 오늘의 한 잔이야.`,

    counterTitle: "☕ 카운터 · 라벨 출력",
    autoPrint: "자동 출력",
    counterHint: (n) => `대기열 ${n}건 · 라벨 프린터를 기본 프린터로 설정하세요 (62×29mm)`,
    emptyQueue: "대기 중인 주문이 없어요",
    printBtn: "출력",

    dashToday: "오늘",
    refreshNote: "4초마다 자동 새로고침",
    mScanned: "QR 찍은 손님",
    mFinished: "끝까지 체험",
    mLabeled: "컵 라벨 받아 간",
    mCoupon: "쿠폰",
    mCouponSub: "실제 주문 / 발행",
    mNewCards: "새 나비 카드",
    mNewCardsSub: "다시 올 이유",
    mRating: "평균 만족도",
    mRatingSub: (n) => `${n}명 응답`,
    mShares: "공유 탭",
    mSharesSub: "자랑하기 누름",
    completionRate: (p) => `완주율 ${p}%`,
    recentCups: "최근 지어준 한 잔",
    none: "아직 없어요",
    loading: "불러오는 중...",
    errorTitle: "골골... 잠깐 길을 잃었다냥. 다시 해볼래?",
    errorRetry: "다시 시도",

    modes: {
      focus: "집중 모드",
      refresh: "기분전환 모드",
      deadline: "마감 모드",
      chat: "수다 모드",
      rest: "휴식 모드",
    },
    needs: {
      idea: "아이디어",
      energy: "체력",
      calm: "평정심",
      cheer: "한 줄의 응원",
    },
    drinks: { americano: "아메리카노", latte: "라떼", tea: "차", etc: "그 외" },
    drinkReply: {
      americano: "오늘은 아메리카노 마실 거야",
      latte: "라떼로 할게",
      tea: "오늘은 차 마실 거야",
      etc: "다른 거 마실 거야",
    },
    modeReply: {
      focus: "집중해야 할 것 같아",
      refresh: "기분전환이 필요해",
      deadline: "마감이 코앞이야...",
      chat: "오늘은 수다 떨고 싶어",
      rest: "그냥 좀 쉬고 싶어",
    },
    needReply: {
      idea: "아이디어가 필요해",
      energy: "에너지가 필요해",
      calm: "마음이 좀 잠잠해졌으면 해",
      cheer: "응원 한 마디가 필요해",
    },
    coupon: "브라우니 10% 할인",
    recallGreeting: (n) => `${n}, 또 왔구나. 기다리고 있었다냥.`,
    cupFallbackName: "오늘의 한 잔",
    cupFallbackLine: "오늘 한 잔 맛있게 즐겨요냥.",
    greetingFallback: (num, ending) => `${num}님, 또 오셨네요${ending}!`,
  },

  en: {
    cafeName: "Café Moment",
    character: "Nabi",
    brandTitle: ["Black Cat Nabi's", "One Cup"],
    landingBody: [
      "I'm Nabi, the black cat who lives here.",
      "while you wait —",
      "let me name today's cup just for you.",
    ],
    meetNabi: "Meet Nabi",
    counterLink: "Counter screen",
    dashboardLink: "Owner dashboard",

    greeting:
      "Purr purr... hi. I'm Nabi, the black cat who lives in this café. While you wait for your order, I'll name today's cup just for you. First — what should I call you?",
    nicknamePlaceholder: "Name or nickname",
    next: "Next",
    haveCard: "I already have a Nabi card →",
    recallPrompt: "Tell me your Nabi card number. I'll remember you and add a stamp.",
    recallNotFound: "Hmm... can't find that number, meow. It's okay to start fresh.",
    enter: "Enter",
    startOver: "← I'll start over",
    drinkPrompt: "What are you drinking today?",
    modePrompt: (n) => `Nice to meet you, ${n}, meow. What mode are you in right now?`,
    needPrompt: "So what do you need most today?",
    worryPrompt: "Last thing — how are you feeling right now? Pick one or write it yourself.",
    worryPresets: ["Too much to do", "Deadline right ahead", "Just not feeling it", "I need rest"],
    worrySkip: "I'm okay, skip this",
    worryCustom: "I'll type it...",
    worryPlaceholder: "Tell Nabi. Even one line is fine.",
    askNabi: "Ask Nabi for a cup",
    generating: "Nabi is naming today's cup...",

    resultIntro: "Ta-da! It's done. Here's your cup today 🐾",
    todaysCup: "Today's one cup",
    nabiSays: "A word from Nabi",
    share: "Show it off / Share",
    shared: "Thanks! Screenshot it and post it 📸",
    shareText: (cup) => `A cat named my coffee — "${cup}" 🐈‍⬛ @Café Moment`,
    cardNew:
      "— you've got your own Nabi card now. Come back with this number and I'll remember you and add a stamp.",
    cardReturn: "— you came back! Added one more stamp, meow.",
    stampHint: "Fill 10 cups and one's on me. Like a little magic potion.",
    howWas: "How was it?",
    feedbackPlaceholder: "One line of feedback (optional)",
    sendFeedback: "Send feedback",
    thanks: (n) => `Thanks, ${n}. See you again, meow 🐈‍⬛`,
    copyCardLink: "Copy my card link",
    cardLinkCopied: "Copied!",
    saveCardLink: "Save my card link",
    saveCardDone: "Saved! Come back with this link 🐾",
    shareAfter: "Nabi's cheering for you ☕ You did great today.",
    resultIntroWithWorry: (w) => `All done, meow 🐾 "${w}"... I heard you. Here's today's cup.`,

    counterTitle: "☕ Counter · Label printing",
    autoPrint: "Auto-print",
    counterHint: (n) => `${n} in queue · set your label printer as default (62×29mm)`,
    emptyQueue: "No orders waiting",
    printBtn: "Print",

    dashToday: "Today",
    refreshNote: "Auto-refreshes every 4s",
    mScanned: "Scanned the QR",
    mFinished: "Finished experience",
    mLabeled: "Took a cup label",
    mCoupon: "Coupons",
    mCouponSub: "redeemed / issued",
    mNewCards: "New Nabi cards",
    mNewCardsSub: "reasons to return",
    mRating: "Avg. rating",
    mRatingSub: (n) => `${n} responses`,
    mShares: "Share taps",
    mSharesSub: "tapped 'show off'",
    completionRate: (p) => `${p}% completion`,
    recentCups: "Recently named cups",
    none: "Nothing yet",
    loading: "Loading...",
    errorTitle: "Purr... I lost my way for a second. Try again?",
    errorRetry: "Try again",

    modes: {
      focus: "Focus mode",
      refresh: "Refresh mode",
      deadline: "Deadline mode",
      chat: "Chat mode",
      rest: "Rest mode",
    },
    needs: {
      idea: "Ideas",
      energy: "Energy",
      calm: "A calm mind",
      cheer: "A line of encouragement",
    },
    drinks: { americano: "Americano", latte: "Latte", tea: "Tea", etc: "Other" },
    drinkReply: {
      americano: "I'll have an americano today",
      latte: "A latte sounds good",
      tea: "Tea for me today",
      etc: "Something else for me",
    },
    modeReply: {
      focus: "I need to focus",
      refresh: "I need a refresh",
      deadline: "Deadline mode...",
      chat: "Feeling chatty today",
      rest: "I just want to rest",
    },
    needReply: {
      idea: "I need some ideas",
      energy: "I need energy",
      calm: "I need a calm mind",
      cheer: "I could use some encouragement",
    },
    coupon: "10% off a brownie",
    recallGreeting: (n) => `${n}, you came back. I was waiting for you, meow.`,
    cupFallbackName: "Today's cup",
    cupFallbackLine: "Enjoy your cup today.",
    greetingFallback: (num, ending) => `${num}, you're back, ${ending}!`,
  },
};

export const t = (lang: Lang): Strings => STRINGS[lang] ?? STRINGS.ko;
export const asLang = (v: unknown): Lang => (v === "en" ? "en" : "ko");
