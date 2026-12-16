import { CheckIcon } from "./Icons";

const STEPS = [
  { label: "Upload", detail: "Sending your PDF securely" },
  { label: "Extract", detail: "Reading every page" },
  { label: "Structure", detail: "Mapping roles, skills and projects" },
  { label: "Prepare", detail: "Loading review & template studio" },
] as const;

export function ProgressPanel({ step }: { step: number }) {
  const progress = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="animate-rise" aria-live="polite" data-testid="progress-panel">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-accent-soft">
          <span className="h-5 w-5 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
        </span>
        <div>
          <p className="font-semibold text-ink">Extracting your resume…</p>
          <p className="mt-0.5 text-sm text-muted">
            This usually takes 10–20 seconds. Keep this tab open.
          </p>
        </div>
      </div>

      <ol className="mt-6 space-y-1" aria-label="Generation progress">
        {STEPS.map((item, index) => {
          const isDone = index < step;
          const isActive = index === step;
          return (
            <li
              key={item.label}
              aria-current={isActive ? "step" : undefined}
              className={`flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors ${
                isActive ? "bg-accent-soft/70" : ""
              }`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-colors ${
                  isDone
                    ? "border-accent bg-accent text-white"
                    : isActive
                      ? "border-accent/40 bg-white text-accent"
                      : "border-line bg-white text-muted"
                }`}
              >
                {isDone ? (
                  <CheckIcon className="h-3.5 w-3.5" />
                ) : isActive ? (
                  <span className="h-3 w-3 animate-spin rounded-full border-2 border-accent/25 border-t-accent" />
                ) : (
                  index + 1
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-semibold ${
                    isDone || isActive ? "text-ink" : "text-muted"
                  }`}
                >
                  {item.label}
                </p>
                <p className="text-xs text-muted">{item.detail}</p>
              </div>

              {isActive && (
                <span className="hidden text-[11px] font-semibold tracking-wide text-accent uppercase sm:inline">
                  In progress
                </span>
              )}
              {isDone && (
                <span className="hidden text-[11px] font-medium text-muted sm:inline">Done</span>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-accent-soft">
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-700 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
