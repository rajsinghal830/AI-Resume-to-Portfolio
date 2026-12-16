import type { StudioStep } from "../types";
import { CheckIcon } from "./Icons";

type StepDef = {
  id: StudioStep;
  number: number;
  label: string;
};

const STEPS: readonly StepDef[] = [
  { id: "upload", number: 1, label: "Upload" },
  { id: "review", number: 2, label: "Review & Edit" },
  { id: "preview", number: 3, label: "Customize & Export" },
];

type Props = {
  current: StudioStep;
  canReview: boolean;
  canPreview: boolean;
  disabled?: boolean;
  onSelectStep: (step: StudioStep) => void;
};

export function StepIndicator({
  current,
  canReview,
  canPreview,
  disabled = false,
  onSelectStep,
}: Props) {
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <nav aria-label="Workflow steps" className="border-b border-line/70 bg-white/75 backdrop-blur-sm">
      <ol className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:gap-4 sm:px-6 lg:px-8">
        {STEPS.map((step, index) => {
          const isCurrent = step.id === current;
          const isDone = index < currentIndex;
          const isReachable =
            !disabled &&
            (step.id === "upload" ||
              (step.id === "review" && canReview) ||
              (step.id === "preview" && canPreview));

          return (
            <li key={step.id} className="flex shrink-0 items-center gap-2 sm:gap-3">
              {index > 0 && <span className="h-px w-4 bg-line sm:w-8" aria-hidden="true" />}
              <button
                type="button"
                disabled={!isReachable || isCurrent}
                onClick={() => isReachable && onSelectStep(step.id)}
                aria-current={isCurrent ? "step" : undefined}
                className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                  isCurrent
                    ? "bg-accent-soft text-accent-strong"
                    : isReachable
                      ? "cursor-pointer text-body hover:bg-paper hover:text-ink"
                      : "cursor-default text-muted/70"
                }`}
              >
                <span
                  className={`grid h-5 w-5 place-items-center rounded-full text-[11px] font-bold ${
                    isCurrent
                      ? "bg-accent text-white"
                      : isDone
                        ? "bg-emerald-600 text-white"
                        : "border border-line bg-white text-muted"
                  }`}
                >
                  {isDone ? <CheckIcon className="h-3 w-3" strokeWidth={2.5} /> : step.number}
                </span>
                <span>{step.label}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
