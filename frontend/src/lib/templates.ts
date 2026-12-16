import type { AccentId, TemplateId } from "../types";

export type TemplateOption = {
  id: TemplateId;
  name: string;
  tagline: string;
};

export type AccentOption = {
  id: AccentId;
  name: string;
  swatch: string;
};

export const TEMPLATE_OPTIONS: readonly TemplateOption[] = [
  {
    id: "modern",
    name: "Modern Developer",
    tagline: "Editorial hero, timeline & elevated cards",
  },
  {
    id: "minimal",
    name: "Minimal Professional",
    tagline: "Crisp Swiss typography & clean dividers",
  },
  {
    id: "bento",
    name: "Creative Bento",
    tagline: "Modular grid cards & bold focal tiles",
  },
];

export const ACCENT_OPTIONS: readonly AccentOption[] = [
  { id: "teal", name: "Teal", swatch: "#0f766e" },
  { id: "indigo", name: "Indigo", swatch: "#4338ca" },
  { id: "emerald", name: "Emerald", swatch: "#047857" },
  { id: "amber", name: "Amber", swatch: "#b45309" },
  { id: "rose", name: "Rose", swatch: "#be123c" },
  { id: "slate", name: "Slate", swatch: "#334155" },
];
