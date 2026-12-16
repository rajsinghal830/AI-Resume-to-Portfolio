import type { UiError } from "../types";
import { AlertIcon, XIcon } from "./Icons";

type Props = {
  error: UiError;
  onDismiss: () => void;
};

export function ErrorAlert({ error, onDismiss }: Props) {
  return (
    <div
      role="alert"
      data-error-code={error.code}
      className="animate-rise flex gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4 text-left"
    >
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-700">
        <AlertIcon className="h-4.5 w-4.5" />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold text-ink">{error.title}</h3>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss error"
            className="-mt-1 -mr-1 shrink-0 rounded-full p-1.5 text-rose-400 transition hover:bg-rose-100 hover:text-rose-700 focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:outline-none"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-sm leading-relaxed text-rose-950/80">{error.message}</p>
        {error.details && (
          <p className="mt-1.5 text-xs leading-relaxed text-rose-950/60">{error.details}</p>
        )}
        <p className="mt-2.5 inline-flex rounded-md bg-rose-100 px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wide text-rose-700">
          {error.code}
        </p>
      </div>
    </div>
  );
}
