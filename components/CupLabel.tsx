// 62×29mm 라벨 프린터에 그대로 인쇄되는 컵 라벨.
export default function CupLabel({
  cafeName,
  character = "나비",
  cupName,
  nabiLine,
  coupon,
  cardCode,
  catSrc = "/nabi_avatar.svg",
}: {
  cafeName: string;
  character?: string;
  cupName: string;
  nabiLine: string;
  coupon: string;
  cardCode?: string;
  catSrc?: string;
}) {
  return (
    <div
      className="print-label box-border flex bg-white text-black overflow-hidden"
      style={{ width: "62mm", height: "29mm" }}
    >
      {/* 왼쪽 — 원형 아이콘 + 브랜드 */}
      <div
        style={{
          width: "22mm",
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "1mm",
          borderRight: "0.5px dashed #92400e",
          padding: "1.5mm",
        }}
      >
        {/* 원형 고양이 아이콘 */}
        <div
          style={{
            width: "14mm",
            height: "14mm",
            borderRadius: "50%",
            border: "0.8px solid #1c1917",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#fff",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={catSrc}
            alt={character}
            style={{ width: "12mm", height: "12mm", objectFit: "contain" }}
          />
        </div>
        <span style={{ fontSize: "5pt", fontWeight: 700, color: "#1c1917", letterSpacing: "0.05em" }}>
          {character}
        </span>
        <span style={{ fontSize: "4pt", color: "#92400e", letterSpacing: "0.1em" }}>
          {cafeName}
        </span>
      </div>

      {/* 오른쪽 — 컵 이름 + 내용 */}
      <div
        className="flex flex-col justify-between flex-1"
        style={{ padding: "1.8mm 2mm 1.8mm 2.5mm" }}
      >
        {/* 컵 이름 */}
        <div
          style={{
            fontFamily: "'YoonChoWooSan', sans-serif",
            fontSize: "11pt",
            fontWeight: 900,
            lineHeight: 1.05,
            color: "#1c1917",
          }}
        >
          {cupName}
        </div>

        {/* 나비 한마디 */}
        <div style={{ fontSize: "5pt", lineHeight: 1.3, color: "#78716c", fontStyle: "italic" }}>
          "{nabiLine}"
        </div>

        {/* 하단 — 카드번호 + 쿠폰 */}
        <div className="flex items-center justify-between">
          {cardCode && (
            <span style={{ fontFamily: "monospace", fontSize: "4.5pt", color: "#a8a29e" }}>
              {cardCode}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
