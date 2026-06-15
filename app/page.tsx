"use client";

import Link from "next/link";
import { useLang } from "@/components/Lang";

export default function Home() {
  const { s } = useLang();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="text-7xl">🐈‍⬛</div>
      <div>
        <p className="text-sm text-stone-400">{s.cafeName}</p>
        <h1 className="mt-2 text-3xl font-black leading-snug text-stone-100">
          {s.brandTitle.map((line, i) => (
            <span key={i}>
              {line}
              {i < s.brandTitle.length - 1 && <br />}
            </span>
          ))}
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-stone-400">
          {s.landingBody.map((line, i) => (
            <span key={i}>
              {line}
              {i < s.landingBody.length - 1 && <br />}
            </span>
          ))}
        </p>
      </div>
      <Link
        href="/nabi"
        className="w-full rounded-2xl bg-amber-300 py-4 text-center font-bold text-stone-900 transition active:scale-95"
      >
        {s.meetNabi}
      </Link>
      <div className="mt-6 flex gap-6 text-xs text-stone-600">
        <Link href="/counter" className="underline underline-offset-4">
          {s.counterLink}
        </Link>
        <Link href="/dashboard" className="underline underline-offset-4">
          {s.dashboardLink}
        </Link>
      </div>
    </main>
  );
}
