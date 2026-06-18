import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          background: "#F5EDD8",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 40,
        }}
      >
        <div style={{ fontSize: 100, lineHeight: 1 }}>🐾</div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 900,
            color: "#92400e",
            marginTop: 8,
          }}
        >
          나비
        </div>
      </div>
    ),
    { ...size }
  );
}
