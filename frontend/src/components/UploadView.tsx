import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, DragEvent, FormEvent } from "react";

import type { HealthState, UiError } from "../types";
import {
  formatBytes,
  MAX_FILE_MB,
  multipleFilesError,
  validateResumeFile,
} from "../lib/validation";
import { ErrorAlert } from "./ErrorAlert";
import { ProgressPanel } from "./ProgressPanel";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  FileTextIcon,
  LockIcon,
  ShieldIcon,
  SparklesIcon,
  UploadIcon,
  XIcon,
} from "./Icons";

type Props = {
  isGenerating: boolean;
  isLoadingSample: boolean;
  error: UiError | null;
  health: HealthState;
  onGenerate: (file: File) => void;
  onTrySample: () => void;
  onValidationError: (error: UiError) => void;
  onDismissError: () => void;
};

const FEATURES = [
  "Gemini extracts the structure — never the facts",
  "Review & edit every detail before exporting",
  "3 templates + 6 accent colors, 100% offline HTML",
] as const;

export function UploadView({
  isGenerating,
  isLoadingSample,
  error,
  health,
  onGenerate,
  onTrySample,
  onValidationError,
  onDismissError,
}: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [step, setStep] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const selectionSeq = useRef(0);

  // The backend is a single request, so progress is time-based. It stops on the last step.
  useEffect(() => {
    if (!isGenerating) {
      setStep(0);
      return;
    }

    setStep(0);
    const timers = [
      window.setTimeout(() => setStep(1), 1100),
      window.setTimeout(() => setStep(2), 2600),
      window.setTimeout(() => setStep(3), 4400),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [isGenerating]);

  async function acceptFile(file: File) {
    if (isGenerating || isLoadingSample) {
      return;
    }

    const token = ++selectionSeq.current;
    const validationError = await validateResumeFile(file);
    if (token !== selectionSeq.current) {
      return;
    }
    if (validationError) {
      setSelectedFile(null);
      onValidationError(validationError);
      return;
    }

    onDismissError();
    setSelectedFile(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = event.target.files;
    if (files && files.length > 1) {
      setSelectedFile(null);
      onValidationError(multipleFilesError());
    } else if (files?.[0]) {
      void acceptFile(files[0]);
    }
    // Reset so choosing the same file again still fires onChange.
    event.target.value = "";
  }

  function handleDragEnter(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    if (!isGenerating) {
      setIsDragging(true);
    }
  }

  function handleDragOver(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
  }

  function handleDragLeave(event: DragEvent<HTMLButtonElement>) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setIsDragging(false);
    const files = event.dataTransfer.files;
    if (files.length > 1) {
      setSelectedFile(null);
      onValidationError(multipleFilesError());
      return;
    }
    if (files[0]) {
      void acceptFile(files[0]);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedFile && !isGenerating) {
      onGenerate(selectedFile);
    }
  }

  function openPicker() {
    onDismissError();
    inputRef.current?.click();
  }

  function clearSelection() {
    setSelectedFile(null);
    onDismissError();
  }

  const showHealthNotice = !error && !isGenerating;

  return (
    <section className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -top-40 right-[-12%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(15,118,110,0.14),transparent_65%)]" />
        <div className="absolute bottom-[-180px] left-[-10%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(15,118,110,0.07),transparent_65%)]" />
      </div>

      <div className="relative mx-auto grid max-w-6xl gap-10 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-8 lg:pt-20 lg:pb-24">
        <div>
          <p className="flex items-center gap-3 text-[11px] font-semibold tracking-[0.24em] text-accent uppercase">
            <span className="h-px w-8 bg-accent/60" />
            Resume → Portfolio
          </p>

          <h1 className="mt-5 font-display text-[2.75rem] leading-[1.04] tracking-[-0.02em] text-ink sm:text-6xl">
            Your resume,
            <br />
            <span className="text-accent italic">beautifully told.</span>
          </h1>

          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Upload a PDF and get a polished, shareable portfolio website in under a minute.
            Every word comes from your resume — nothing is invented.
          </p>

          <ul className="mt-8 space-y-3.5">
            {FEATURES.map((feature) => (
              <li key={feature} className="flex items-center gap-3 text-sm text-body">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                  <CheckIcon className="h-3 w-3" strokeWidth={2.4} />
                </span>
                {feature}
              </li>
            ))}
          </ul>

          <div className="mt-10 hidden flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6 text-xs text-muted lg:flex">
            <span className="font-medium tracking-[0.16em] uppercase">FastAPI</span>
            <span className="h-1 w-1 rounded-full bg-line" />
            <span className="font-medium tracking-[0.16em] uppercase">Gemini</span>
            <span className="h-1 w-1 rounded-full bg-line" />
            <span className="font-medium tracking-[0.16em] uppercase">Jinja2</span>
            <span className="h-1 w-1 rounded-full bg-line" />
            <span className="font-medium tracking-[0.16em] uppercase">React</span>
          </div>
        </div>

        <div>
          <div className="rounded-[1.75rem] border border-line/90 bg-white p-5 shadow-[0_28px_70px_-32px_rgba(18,22,29,0.28)] sm:p-6">
            {error && !isGenerating && (
              <div className="mb-4">
                <ErrorAlert error={error} onDismiss={onDismissError} />
              </div>
            )}

            {isGenerating ? (
              <ProgressPanel step={step} />
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                {showHealthNotice && health.status === "online" && !health.llmConfigured && (
                  <div className="mb-4 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-relaxed text-amber-900">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      <span className="font-semibold">AI key missing.</span> PDF extraction needs{" "}
                      <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                        GEMINI_API_KEY
                      </code>
                      , or click <span className="font-semibold">Try sample resume</span> below.
                    </p>
                  </div>
                )}

                {showHealthNotice && health.status === "offline" && (
                  <div className="mb-4 flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs leading-relaxed text-rose-800">
                    <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
                    <p>
                      <span className="font-semibold">The API isn't reachable.</span> If the
                      server is waking up from idle, wait a few seconds and refresh.
                    </p>
                  </div>
                )}

                <input
                  ref={inputRef}
                  id="resume-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={handleInputChange}
                  disabled={isGenerating}
                  aria-label="Choose a PDF resume"
                />

                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  onDragEnter={handleDragEnter}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  aria-label="Upload your resume: drop a PDF here or browse files"
                  data-testid="dropzone"
                  className={`group block w-full cursor-pointer rounded-2xl border-2 border-dashed px-5 py-8 text-center transition-all duration-200 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none sm:py-10 ${
                    isDragging
                      ? "scale-[1.01] border-accent bg-accent-soft"
                      : "border-line bg-paper/60 hover:border-accent/50 hover:bg-accent-soft/50"
                  }`}
                >
                  <span
                    className={`mx-auto grid h-14 w-14 place-items-center rounded-2xl transition-transform duration-200 ${
                      isDragging
                        ? "scale-110 bg-accent text-white"
                        : "bg-accent-soft text-accent group-hover:-translate-y-0.5"
                    }`}
                  >
                    <UploadIcon className="h-6 w-6" />
                  </span>

                  <span className="mt-4 block text-base font-semibold text-ink">
                    {isDragging ? "Drop your PDF to upload" : "Drop your resume here"}
                  </span>
                  <span className="mt-1 block text-sm text-muted">
                    or{" "}
                    <span className="font-semibold text-accent underline decoration-accent/30 underline-offset-4">
                      browse files
                    </span>
                  </span>
                  <span className="mt-3 block text-xs text-muted">
                    PDF only · up to {MAX_FILE_MB} MB
                  </span>
                </button>

                {selectedFile && (
                  <div
                    className="animate-rise mt-4 flex items-center gap-3 rounded-2xl border border-line bg-white p-3 shadow-sm"
                    data-testid="selected-file"
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
                      <FileTextIcon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {selectedFile.name}
                      </p>
                      <p className="mt-0.5 text-xs text-muted">
                        {formatBytes(selectedFile.size)} · Ready to generate
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={openPicker}
                      className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                    >
                      Change
                    </button>
                    <button
                      type="button"
                      onClick={clearSelection}
                      aria-label="Remove selected file"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-paper hover:text-ink focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                    >
                      <XIcon className="h-4 w-4" />
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!selectedFile || isLoadingSample}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-5 py-3.5 text-sm font-semibold text-white shadow-lg shadow-ink/10 transition-all duration-200 hover:bg-accent-strong hover:shadow-accent/20 focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-white focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
                >
                  {selectedFile ? (
                    <>
                      <SparklesIcon className="h-4 w-4" />
                      Extract &amp; review resume
                      <ArrowRightIcon className="h-4 w-4" />
                    </>
                  ) : (
                    "Choose a PDF to get started"
                  )}
                </button>

                <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-muted">
                  <span className="h-px flex-1 bg-line" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-line" />
                </div>

                <button
                  type="button"
                  disabled={isLoadingSample || isGenerating}
                  onClick={onTrySample}
                  data-testid="try-sample-button"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-line bg-paper/70 px-4 py-2.5 text-xs font-semibold text-ink transition hover:border-accent/50 hover:bg-accent-soft/50 hover:text-accent-strong focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
                >
                  <FileTextIcon className="h-3.5 w-3.5 text-accent" />
                  {isLoadingSample ? "Loading sample resume…" : "Try Sample Resume (Instant Demo)"}
                </button>
              </form>
            )}
          </div>

          <p className="mt-4 flex items-start justify-center gap-2 px-2 text-center text-xs leading-relaxed text-muted">
            <ShieldIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent/80" />
            Your PDF is processed in memory and never saved to a database.
          </p>

          <p className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-muted/70">
            <LockIcon className="h-3 w-3" />
            Nothing is uploaded until you press Generate
          </p>
        </div>
      </div>
    </section>
  );
}
