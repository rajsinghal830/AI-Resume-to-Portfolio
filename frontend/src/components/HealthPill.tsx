import type { HealthState } from "../types";

type Tone = { pill: string; dot: string; label: string };

function toneFor(health: HealthState): Tone {
  if (health.status === "online") {
    if (health.llmConfigured) {
      return {
        pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-500",
        label: "AI ready",
      };
    }
    return {
      pill: "border-amber-200 bg-amber-50 text-amber-800",
      dot: "bg-amber-500",
      label: "AI key missing",
    };
  }

  if (health.status === "offline") {
    return {
      pill: "border-rose-200 bg-rose-50 text-rose-700",
      dot: "bg-rose-500",
      label: "API offline",
    };
  }

  return {
    pill: "border-line bg-white text-muted",
    dot: "animate-pulse bg-slate-400",
    label: "Checking API…",
  };
}

export function HealthPill({ health }: { health: HealthState }) {
  const tone = toneFor(health);
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${tone.pill}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
      {tone.label}
    </span>
  );
}
