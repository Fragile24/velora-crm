"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/i18n-context";

let lastAnnouncement = "";

function legacyCopyText(text: string): boolean {
  const previousFocus = document.activeElement as HTMLElement | null;
  const field = Object.assign(document.createElement("textarea"), {
    value: text,
  });
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    previousFocus?.focus({ preventScroll: true });
  }
}

interface CopyLinkButtonProps {
  text: string;
  label: string;
  copiedLabel: string;
  ariaLabel?: string;
}

export function CopyLinkButton({
  text,
  label,
  copiedLabel,
  ariaLabel,
}: CopyLinkButtonProps) {
  const { tr } = useI18n();
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);

    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopyText(text);
    }

    let message = ok ? copiedLabel : tr("Copy failed", "Sao chép thất bại");
    if (message === lastAnnouncement) {
      message += "\u00A0";
    }
    lastAnnouncement = message;

    setStatus(ok ? "copied" : "failed");
    setAnnouncement("");
    requestAnimationFrame(() => setAnnouncement(message));

    timerRef.current = setTimeout(() => {
      setStatus("idle");
      setAnnouncement("");
    }, 2000);
  };

  return (
    <span className="relative inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        aria-label={ariaLabel}
        data-copied={status === "copied" ? "" : undefined}
        data-failed={status === "failed" ? "" : undefined}
        className="inline-flex min-h-7 min-w-7 items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 data-copied:border-emerald-300 data-copied:bg-emerald-50 data-copied:text-emerald-800 data-failed:border-red-300 data-failed:bg-red-50 data-failed:text-red-700"
      >
        {status === "copied" ? (
          <CheckIcon className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <CopyIcon className="h-3.5 w-3.5" aria-hidden="true" />
        )}
        <span>{status === "copied" ? copiedLabel : label}</span>
      </button>
      <span role="status" className="visually-hidden">
        {announcement}
      </span>
    </span>
  );
}
