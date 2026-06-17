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
      className="print-label box-border flex bg-white text-black overflow-hidden"
      style={{ width: "62mm", height: "29mm" }}
    >
      {/* 왼쪽 세로 다크 스트립 */}
      <div
        style={{
          width: "5mm",
          background: "#1c1917",
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <span style={{ fontSize: "7pt", color: "#d6d3d1", writingMode: "vertical-rl", letterSpacing: "0.05em", fontWeight: 700 }}>
          {character}
        </span>
      </div>

      {/* 메인 콘텐츠 */}
      <div
        className="flex flex-col justify-between flex-1"
        style={{ padding: "1.8mm 2mm 1.8mm 2.5mm" }}
      >
        {/* 상단: 카페명 + 카드코드 */}
        <div className="flex items-center justify-between" style={{ fontSize: "5.5pt", lineHeight: 1 }}>
          <span className="font-bold tracking-tight">🐈‍⬛ {cafeName}</span>
          {cardCode && (
            <span className="font-mono" style={{ opacity: 0.45 }}>{cardCode}</span>
          )}
        </div>

        {/* 컵 이름 */}
        <div
          style={{
            fontFamily: "'YoonChoWooSan', sans-serif",
            fontSize: "11pt",
            fontWeight: 900,
            lineHeight: 1.1,
            WebkitTextStroke: "0.3px #1c1917",
          }}
        >
          {cupName}
        </div>

        {/* 하단: 나비 한마디 + 쿠폰 */}
        <div className="flex items-end justify-between gap-2">
          <div style={{ fontSize: "5.5pt", lineHeight: 1.3, flex: 1, color: "#57534e" }}>
            "{nabiLine}"
          </div>
          <div
            className="shrink-0 font-bold"
            style={{
              fontSize: "5pt",
              border: "0.8px solid #1c1917",
              borderRadius: "2px",
              padding: "0.5mm 1mm",
              whiteSpace: "nowrap",
            }}
          >
            🎟 {coupon}
          </div>
        </div>
      </div>
    </div>
  );
}
