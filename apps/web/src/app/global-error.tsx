"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const isVi =
    typeof document !== "undefined" &&
    document.documentElement.lang?.toLowerCase() === "vi";

  useEffect(() => {
    console.error("Unhandled global error:", error);
  }, [error]);

  return (
    <html lang={isVi ? "vi" : "en"}>
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "1.5rem",
          fontFamily: "system-ui, -apple-system, sans-serif",
          background: "#f3f5f8",
          color: "#0f172a",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "26rem",
            borderRadius: "0.75rem",
            border: "1px solid rgba(15, 23, 42, 0.1)",
            background: "#ffffff",
            padding: "1.75rem",
            boxShadow: "0 2px 8px rgba(15, 23, 42, 0.06)",
          }}
        >
          <h1 style={{ margin: 0, fontSize: "1.125rem", fontWeight: 600 }}>
            {isVi ? "Ứng dụng gặp sự cố" : "Application error"}
          </h1>
          <p
            style={{
              marginTop: "0.5rem",
              fontSize: "0.875rem",
              lineHeight: 1.6,
              color: "#475569",
            }}
          >
            {isVi
              ? "Không thể tải giao diện ứng dụng. Hãy thử tải lại trang."
              : "The application could not render this page. Try reloading."}
          </p>
          {error.digest ? (
            <p
              style={{
                marginTop: "0.75rem",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: "0.75rem",
                color: "#64748b",
              }}
            >
              {isVi ? "Mã sự cố:" : "Reference:"} {error.digest}
            </p>
          ) : null}
          <div style={{ marginTop: "1.25rem", display: "flex", gap: "0.5rem" }}>
            <button
              type="button"
              onClick={reset}
              style={{
                height: "2.25rem",
                padding: "0 0.875rem",
                borderRadius: "0.375rem",
                border: 0,
                background: "#1d4ed8",
                color: "#ffffff",
                fontSize: "0.875rem",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {isVi ? "Tải lại" : "Reload"}
            </button>
            <button
              type="button"
              onClick={() => window.location.assign(window.location.origin)}
              style={{
                height: "2.25rem",
                padding: "0 0.875rem",
                borderRadius: "0.375rem",
                border: "1px solid rgba(15, 23, 42, 0.16)",
                background: "#ffffff",
                color: "#0f172a",
                fontSize: "0.875rem",
                fontWeight: 500,
                cursor: "pointer",
              }}
            >
              {isVi ? "Về trang chủ" : "Go home"}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
