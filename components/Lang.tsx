"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { type Lang, t, type Strings } from "@/lib/i18n";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; s: Strings }>({
  lang: "ko",
  setLang: () => {},
  s: t("ko"),
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ko");

  useEffect(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "en" || saved === "ko") setLangState(saved);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("lang", l);
  };

  return <Ctx.Provider value={{ lang, setLang, s: t(lang) }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div className="fixed right-3 top-3 z-50 flex overflow-hidden rounded-full border border-stone-700 text-xs">
      {(["ko", "en"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-3 py-1.5 font-bold transition ${
            lang === l ? "bg-amber-300 text-stone-900" : "bg-stone-900 text-stone-400"
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  );
}
