import { ImageResponse } from "next/og";
import { messages } from "@/lib/messages";

export const runtime = "nodejs";
export const alt = messages.site.nameBn;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default social-card image for every route without its own (B6/SEO). */
export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "flex-start",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        padding: "80px",
        background: "linear-gradient(135deg, #2554c7 0%, #1a2850 100%)",
        color: "#ffffff",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: "72px",
            height: "72px",
            borderRadius: "16px",
            background: "#ffffff",
            color: "#2554c7",
            fontSize: "40px",
            fontWeight: 700,
          }}
        >
          P
        </div>
        <div style={{ fontSize: "56px", fontWeight: 700 }}>{messages.site.nameBn}</div>
      </div>
      <div style={{ marginTop: "36px", fontSize: "32px", lineHeight: 1.4, opacity: 0.9 }}>
        {messages.site.description}
      </div>
      <div style={{ marginTop: "28px", fontSize: "24px", opacity: 0.75 }}>{messages.site.name}</div>
    </div>,
    { ...size },
  );
}
