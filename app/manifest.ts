import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "나비의 한 잔",
    short_name: "나비",
    description: "커피를 기다리는 1분, 나비가 지어주는 오늘의 한 잔",
    start_url: "/nabi",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F5EDD8",
    theme_color: "#92400e",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
