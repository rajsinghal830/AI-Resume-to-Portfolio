import { useEffect, useMemo, useRef, useState } from "react";

import type { Profile } from "../types";
import { CheckIcon, ChevronDownIcon, CopyIcon } from "./Icons";

type CopyState = "idle" | "copied" | "failed";

export function RawJsonPanel({ profile }: { profile: Profile }) {
  const [open, setOpen] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<number | null>(null);

  const json = useMemo(() => JSON.stringify(profile, null, 2), [profile]);

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
      }
    };
  }, []);

  async function handleCopy() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(json);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }

    if (resetTimer.current !== null) {
      window.clearTimeout(resetTimer.current);
    }
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), 2000);
  }

  return (
    <section className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="raw-json-panel"
        data-testid="raw-json-toggle"
        className="flex w-full items-center justify-between gap-4 px-4 py-4 text-left transition-colors hover:bg-paper/70 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none focus-visible:ring-inset sm:px-5"
      >
        <span className="flex min-w-0 items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink font-mono text-[11px] font-bold text-white">
            {"{ }"}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-ink">Raw extracted profile</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted">
              The normalized JSON that shapes the portfolio — inspect exactly what was extracted.
            </span>
          </span>
        </span>

        <span className="flex shrink-0 items-center gap-2 text-muted">
          <span className="hidden text-xs font-medium sm:inline">{open ? "Hide" : "Show"}</span>
          <ChevronDownIcon
            className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open && (
        <div id="raw-json-panel" className="animate-fade-in border-t border-line">
          <div className="flex items-center justify-between gap-3 bg-paper/70 px-4 py-2.5 sm:px-5">
            <span className="font-mono text-[11px] tracking-wide text-muted">profile.json</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-body transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            >
              {copyState === "copied" ? (
                <CheckIcon className="h-3.5 w-3.5 text-accent" />
              ) : (
                <CopyIcon className="h-3.5 w-3.5" />
              )}
              {copyState === "copied"
                ? "Copied!"
                : copyState === "failed"
                  ? "Copy failed"
                  : "Copy JSON"}
            </button>
          </div>
          <pre
            className="max-h-[420px] overflow-auto bg-[#fbfbf8] p-4 font-mono text-[12px] leading-relaxed text-body sm:p-5"
            tabIndex={0}
          >
            {json}
          </pre>
        </div>
      )}
    </section>
  );
}
