import type { HealthState } from "../types";

type Tone = { pill: string; dot: string; label: string; title: string };

function toneFor(health: HealthState): Tone {
  if (health.status === "online") {
    if (health.llmConfigured) {
      return {
        pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-500",
        label: "Backend ready",
        title: "Backend API is online and GEMINI_API_KEY is configured (live Gemini availability depends on upstream service).",
      };
    }
    return {
      pill: "border-amber-200 bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
      label: "AI key missing",
      title: "Backend API is online, but GEMINI_API_KEY is not configured.",
    };
  }

  if (health.status === "offline") {
    return {
      pill: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100",
      dot: "bg-rose-500",
      label: "API offline · Retry",
      title: "Backend API could not be reached yet. Click to re-check.",
    };
  }

  return {
    pill: "border-line bg-white text-muted",
    dot: "animate-pulse bg-slate-400",
    label: "Connecting API…",
    title: "Checking backend availability (free-tier instances may take 30–60s to wake).",
  };
}

export function HealthPill({
  health,
  onRetry,
}: {
  health: HealthState;
  onRetry?: () => void;
}) {
  const tone = toneFor(health);
  if (health.status === "offline" && onRetry) {
    return (
      <button
        type="button"
        onClick={onRetry}
        title={tone.title}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${tone.pill}`}
      >
        <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
        {tone.label}
      </button>
    );
  }
  return (
    <span
      title={tone.title}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${tone.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {tone.label}
    </span>
  );
}
