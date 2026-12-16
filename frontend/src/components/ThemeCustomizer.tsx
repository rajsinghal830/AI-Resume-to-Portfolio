import { ACCENT_OPTIONS, TEMPLATE_OPTIONS } from "../lib/templates";
import type { AccentId, TemplateId } from "../types";
import { CheckIcon, PaletteIcon } from "./Icons";

type Props = {
  template: TemplateId;
  accent: AccentId;
  disabled?: boolean;
  onTemplateChange: (template: TemplateId) => void;
  onAccentChange: (accent: AccentId) => void;
};

export function ThemeCustomizer({
  template,
  accent,
  disabled = false,
  onTemplateChange,
  onAccentChange,
}: Props) {
  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <PaletteIcon className="h-4 w-4 text-accent" />
            <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">
              Portfolio Template
            </p>
          </div>
          <div className="mt-2.5 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Portfolio template">
            {TEMPLATE_OPTIONS.map((option) => {
              const selected = option.id === template;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={disabled}
                  onClick={() => onTemplateChange(option.id)}
                  data-testid={`template-${option.id}`}
                  className={`rounded-xl border px-3 py-2.5 text-left transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                    selected
                      ? "border-accent bg-accent-soft/70 shadow-xs"
                      : "border-line bg-paper/50 hover:border-accent/40 hover:bg-white"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">{option.name}</span>
                    {selected && <CheckIcon className="h-3.5 w-3.5 shrink-0 text-accent" strokeWidth={2.5} />}
                  </div>
                  <p className="mt-0.5 text-[11px] leading-snug text-muted">{option.tagline}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 lg:border-l lg:border-line lg:pl-5">
          <p className="text-xs font-semibold tracking-[0.14em] text-muted uppercase">
            Accent Color
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Accent color">
            {ACCENT_OPTIONS.map((option) => {
              const selected = option.id === accent;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={option.name}
                  title={option.name}
                  disabled={disabled}
                  onClick={() => onAccentChange(option.id)}
                  data-testid={`accent-${option.id}`}
                  className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-xs font-medium transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
                    selected
                      ? "border-ink bg-ink text-white shadow-xs"
                      : "border-line bg-paper/70 text-body hover:border-ink/40 hover:bg-white"
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full border border-black/15"
                    style={{ backgroundColor: option.swatch }}
                    aria-hidden="true"
                  />
                  <span>{option.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
