import Link from "next/link";

export default function NotFound() {
  return (
    <main
      className="flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center"
      style={{ backgroundColor: "#F5EDD8", minHeight: "100dvh" }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/cat_404.gif"
        alt="나비"
        style={{ width: 280, imageRendering: "pixelated" }}
      />

      <div className="flex flex-col gap-2">
        <p className="text-5xl font-black text-stone-800">404</p>
        <p className="text-base font-medium text-stone-600">
          골골... 이 페이지는 없는 것 같다냥 🐾
        </p>
        <p className="text-sm text-stone-400">나비도 길을 잃었어요</p>
      </div>

      <Link
        href="/"
        className="rounded-2xl bg-amber-400 px-8 py-4 font-bold text-stone-900 transition active:scale-95 hover:bg-amber-300"
      >
        홈으로 돌아가기
      </Link>
    </main>
  );
}
