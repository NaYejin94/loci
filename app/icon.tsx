import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 120,
        }}
      >
        <div style={{ fontSize: 300, lineHeight: 1 }}>🐾</div>
        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            color: "#92400e",
            marginTop: 16,
          }}
        >
          나비
        </div>
      </div>
    ),
    { ...size }
  );
}
