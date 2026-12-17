import { useState } from "react";

import { buildApiUrl } from "../lib/api";
import type { AccentId, GenerateResponse, TemplateId, UiError } from "../types";
import { ErrorAlert } from "./ErrorAlert";
import {
  ArrowLeftIcon,
  DownloadIcon,
  EditIcon,
  ExternalLinkIcon,
  FileTextIcon,
  MonitorIcon,
  PhoneIcon,
} from "./Icons";
import { RawJsonPanel } from "./RawJsonPanel";
import { ThemeCustomizer } from "./ThemeCustomizer";

type Viewport = "desktop" | "mobile";

type Props = {
  result: GenerateResponse;
  sourceName: string;
  template: TemplateId;
  accent: AccentId;
  isRendering: boolean;
  error: UiError | null;
  onTemplateChange: (template: TemplateId) => void;
  onAccentChange: (accent: AccentId) => void;
  onEditDetails: () => void;
  onRegenerate: () => void;
  onReset: () => void;
  onDismissError: () => void;
};

export function PreviewView({
  result,
  sourceName,
  template,
  accent,
  isRendering,
  error,
  onTemplateChange,
  onAccentChange,
  onEditDetails,
  onRegenerate,
  onReset,
  onDismissError,
}: Props) {
  const [viewport, setViewport] = useState<Viewport>("desktop");
  const displayName = result.profile.name?.trim();
  const heading = displayName ? `${displayName}'s portfolio is ready.` : "Your portfolio is ready.";
  const previewUrl = buildApiUrl(result.preview_url);
  const downloadUrl = buildApiUrl(result.download_url);

  return (
    <div className="animate-fade-in mx-auto w-full max-w-6xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 lg:px-8">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-accent uppercase">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-accent-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            Portfolio ready
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight tracking-[-0.015em] text-ink sm:text-4xl lg:text-[2.65rem]">
            {heading}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            Built from <span className="font-medium text-body">{sourceName || "your resume"}</span>.
            Switch templates or colors below without re-running AI, inspect mobile layout, or download standalone HTML.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-body shadow-sm transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper focus-visible:outline-none"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Upload another
          </button>
          <button
            type="button"
            onClick={onEditDetails}
            data-testid="edit-details-button"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-ink shadow-sm transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper focus-visible:outline-none"
          >
            <EditIcon className="h-4 w-4" />
            Edit details
          </button>
          <a
            href={downloadUrl}
            download={result.filename}
            data-testid="download-button"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper focus-visible:outline-none"
          >
            <DownloadIcon className="h-4 w-4" />
            Download portfolio
          </a>
        </div>
      </div>

      {error && (
        <div className="mt-6 space-y-2">
          <ErrorAlert error={error} onDismiss={onDismissError} />
          {error.code === "PORTFOLIO_NOT_FOUND" && (
            <button
              type="button"
              disabled={isRendering}
              onClick={onRegenerate}
              className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
            >
              Regenerate preview now
            </button>
          )}
        </div>
      )}

      <div className="mt-6">
        <ThemeCustomizer
          template={template}
          accent={accent}
          disabled={isRendering}
          onTemplateChange={onTemplateChange}
          onAccentChange={onAccentChange}
        />
      </div>

      <div className="mt-6 overflow-hidden rounded-[1.75rem] border border-line bg-white shadow-[0_28px_70px_-34px_rgba(18,22,29,0.3)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
              <FileTextIcon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-ink">{result.filename}</p>
              <p className="text-xs text-muted">
                {isRendering
                  ? "Updating preview…"
                  : "Live preview · downloaded HTML matches this view"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Preview width"
              className="inline-flex rounded-full border border-line bg-paper p-1"
            >
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                aria-pressed={viewport === "desktop"}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  viewport === "desktop"
                    ? "bg-white text-ink shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                <MonitorIcon className="h-3.5 w-3.5" />
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                aria-pressed={viewport === "mobile"}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  viewport === "mobile" ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                <PhoneIcon className="h-3.5 w-3.5" />
                Mobile
              </button>
            </div>

            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              title="Open preview in a new tab"
              className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold text-body transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none sm:inline-flex"
            >
              <ExternalLinkIcon className="h-3.5 w-3.5" />
              Open
            </a>
          </div>
        </div>

        <div className="relative bg-[#ecece4] p-2 sm:p-4">
          {isRendering && (
            <div
              aria-live="polite"
              className="absolute inset-0 z-10 grid place-items-center bg-paper/65 backdrop-blur-[1px]"
            >
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-xs font-semibold text-ink shadow-sm">
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                Updating template…
              </span>
            </div>
          )}
          <div
            className={
              viewport === "mobile"
                ? "mx-auto w-[390px] max-w-full overflow-hidden rounded-[2rem] border-[6px] border-ink bg-white shadow-2xl transition-all duration-300"
                : "overflow-hidden rounded-2xl border border-line bg-white shadow-sm"
            }
          >
            <iframe
              key={previewUrl}
              src={previewUrl}
              title={`${displayName ?? "Generated"} portfolio preview`}
              className="block h-[68vh] max-h-[860px] min-h-[520px] w-full border-0 bg-white"
            />
          </div>
          <p className="mt-2 text-center text-[11px] text-muted" aria-live="polite">
            {viewport === "mobile"
              ? "Mobile preview · 390 px · use the moon/sun button inside the preview to switch Dark / Light mode"
              : "Desktop preview · use the moon/sun button inside the preview to switch Dark / Light mode"}
          </p>
        </div>
      </div>

      <RawJsonPanel profile={result.profile} />
    </div>
  );
}
