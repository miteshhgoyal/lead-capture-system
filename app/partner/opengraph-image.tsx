import { ImageResponse } from "next/og";

export const alt = "FCL Partner Program: bring your audience, we handle the rest";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0f1f3d", color: "#ffffff", padding: 72 }}>
        <div style={{ display: "flex", fontSize: 34, color: "#c8d5ec" }}>Free Course Link Partner Program</div>
        <div style={{ display: "flex", flexDirection: "column", fontSize: 96, lineHeight: 1.05, letterSpacing: -4 }}><span>Bring your audience.</span><span style={{ color: "#f2b33d" }}>We handle the rest.</span></div>
        <div style={{ display: "flex", alignSelf: "flex-start", background: "#1d5fe0", borderRadius: 24, padding: "20px 34px", fontSize: 36 }}>freecourselink.com/yourname</div>
      </div>
    ),
    size,
  );
}
