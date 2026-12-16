export type Contact = {
  email: string | null;
  phone: string | null;
  location: string | null;
};

export type ProfileLink = {
  label: string | null;
  url: string | null;
};

export type EducationItem = {
  institution: string | null;
  degree: string | null;
  field: string | null;
  start: string | null;
  end: string | null;
  details: string | null;
};

export type ExperienceItem = {
  company: string | null;
  role: string | null;
  start: string | null;
  end: string | null;
  location: string | null;
  bullets: string[];
};

export type SkillGroup = {
  category: string | null;
  items: string[];
};

export type ProjectItem = {
  name: string | null;
  description: string | null;
  tech: string[];
  link: string | null;
};

export type CertificationItem = {
  name: string | null;
  issuer: string | null;
  year: string | null;
  link: string | null;
};

export type Profile = {
  name: string | null;
  headline: string | null;
  about: string | null;
  contact: Contact | null;
  links: ProfileLink[];
  education: EducationItem[];
  experience: ExperienceItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  achievements: string[];
};

export type TemplateId = "modern" | "minimal" | "bento";

export type AccentId = "teal" | "indigo" | "emerald" | "amber" | "rose" | "slate";

export type StudioStep = "upload" | "review" | "preview";

export type ExtractResponse = {
  filename: string;
  profile: Profile;
};

export type RenderRequest = {
  profile: Profile;
  template: TemplateId;
  accent: AccentId;
};

export type GenerateResponse = {
  portfolio_id: string;
  filename: string;
  profile: Profile;
  template: TemplateId;
  accent: AccentId;
  preview_url: string;
  download_url: string;
};

export type HealthResponse = {
  status: string;
  llm_configured: boolean;
};

export type HealthState =
  | { status: "loading" }
  | { status: "online"; llmConfigured: boolean }
  | { status: "offline" };

export type UiError = {
  code: string;
  title: string;
  message: string;
  details?: string;
};
