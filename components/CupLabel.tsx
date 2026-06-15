// 62×29mm 라벨 프린터에 그대로 인쇄되는 컵 라벨.
export default function CupLabel({
  cafeName,
  character = "나비",
  cupName,
  nabiLine,
  coupon,
  cardCode,
}: {
  cafeName: string;
  character?: string;
  cupName: string;
  nabiLine: string;
  coupon: string;
  cardCode?: string;
}) {
  return (
    <div
      className="print-label box-border flex flex-col justify-between bg-white text-black"
      style={{ width: "62mm", height: "29mm", padding: "2mm 2.5mm" }}
    >
      <div className="flex items-center justify-between" style={{ fontSize: "6pt" }}>
        <span className="font-bold tracking-tight">🐈‍⬛ {cafeName} · {character}</span>
        {cardCode && <span className="font-mono">{cardCode}</span>}
      </div>
      <div className="font-black leading-tight" style={{ fontSize: "10.5pt" }}>
        {cupName}
      </div>
      <div className="leading-snug" style={{ fontSize: "6.5pt" }}>
        “{nabiLine}”
      </div>
      <div
        className="self-start rounded-sm border border-black px-1 font-bold"
        style={{ fontSize: "6pt" }}
      >
        🎟 {coupon}
      </div>
    </div>
  );
}
