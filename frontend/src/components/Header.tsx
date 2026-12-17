import type { HealthState } from "../types";
import { HealthPill } from "./HealthPill";

type Props = {
  health: HealthState;
  onHome: () => void;
  onRetryHealth: () => void;
};

export function Header({ health, onHome, onRetryHealth }: Props) {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onHome}
          aria-label="Resume to Portfolio — back to upload"
          className="group flex items-center gap-3 rounded-xl text-left focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-paper focus-visible:outline-none"
        >
          <span className="relative grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-ink font-display text-lg leading-none text-white shadow-sm transition-colors group-hover:bg-accent-strong">
            R
            <span className="absolute right-1 bottom-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-sm font-semibold tracking-tight text-ink">
              Resume <span className="text-accent">→</span> Portfolio
            </span>
            <span className="mt-0.5 text-[9px] font-semibold tracking-[0.2em] text-muted uppercase">
              Work2Hire assessment
            </span>
          </span>
        </button>

        <HealthPill health={health} onRetry={onRetryHealth} />
      </div>
    </header>
  );
}
