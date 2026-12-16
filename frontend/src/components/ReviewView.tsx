import type { FormEvent, ReactNode } from "react";

import type {
  AccentId,
  CertificationItem,
  EducationItem,
  ExperienceItem,
  Profile,
  ProfileLink,
  ProjectItem,
  SkillGroup,
  TemplateId,
  UiError,
} from "../types";
import { ErrorAlert } from "./ErrorAlert";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  PlusIcon,
  SparklesIcon,
  TrashIcon,
} from "./Icons";
import { ThemeCustomizer } from "./ThemeCustomizer";

type Props = {
  profile: Profile;
  sourceName: string;
  isSample: boolean;
  template: TemplateId;
  accent: AccentId;
  isRendering: boolean;
  error: UiError | null;
  onChange: (profile: Profile) => void;
  onTemplateChange: (template: TemplateId) => void;
  onAccentChange: (accent: AccentId) => void;
  onGenerate: () => void;
  onBack: () => void;
  onDismissError: () => void;
};

const INPUT_CLASS =
  "w-full rounded-xl border border-line bg-paper/40 px-3 py-2 text-sm text-ink placeholder:text-muted/60 transition focus:border-accent focus:bg-white focus:ring-2 focus:ring-accent/20 focus:outline-none";

const LABEL_CLASS = "block text-xs font-semibold text-body mb-1.5";

function SectionCard({
  title,
  subtitle,
  action,
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line/80 pb-3.5">
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function AddButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper/70 px-2.5 py-1.5 text-xs font-semibold text-accent transition hover:border-accent/40 hover:bg-accent-soft focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
    >
      <PlusIcon className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-muted transition hover:bg-rose-50 hover:text-rose-700 focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:outline-none"
    >
      <TrashIcon className="h-3.5 w-3.5" />
      <span>Remove</span>
    </button>
  );
}

function updateItem<T>(items: T[], index: number, patch: Partial<T>): T[] {
  return items.map((item, i) => (i === index ? { ...item, ...patch } : item));
}

function removeItem<T>(items: T[], index: number): T[] {
  return items.filter((_, i) => i !== index);
}

function splitLines(value: string): string[] {
  return value.split(/\r?\n/);
}

function splitTags(value: string): string[] {
  return value.split(",");
}

export function ReviewView({
  profile,
  sourceName,
  isSample,
  template,
  accent,
  isRendering,
  error,
  onChange,
  onTemplateChange,
  onAccentChange,
  onGenerate,
  onBack,
  onDismissError,
}: Props) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isRendering) {
      onGenerate();
    }
  }

  function updateContact(field: "email" | "phone" | "location", value: string) {
    onChange({
      ...profile,
      contact: {
        email: profile.contact?.email ?? null,
        phone: profile.contact?.phone ?? null,
        location: profile.contact?.location ?? null,
        [field]: value || null,
      },
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="animate-fade-in mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 lg:px-8"
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.22em] text-accent uppercase">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-accent-soft">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            </span>
            {isSample ? "Sample resume loaded" : "Extraction complete"}
          </p>
          <h1 className="mt-3 font-display text-3xl leading-tight tracking-[-0.015em] text-ink sm:text-4xl">
            Review &amp; refine your details.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-muted sm:text-base">
            Extracted from <span className="font-medium text-body">{sourceName || "your resume"}</span>.
            Edit any field below, pick a template and accent color, and generate without calling the AI again.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            disabled={isRendering}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-body shadow-sm transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
          >
            <ArrowLeftIcon className="h-4 w-4" />
            Upload another
          </button>
          <button
            type="submit"
            disabled={isRendering}
            data-testid="generate-portfolio-btn"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
          >
            <SparklesIcon className="h-4 w-4" />
            {isRendering ? "Generating…" : "Generate portfolio"}
            <ArrowRightIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-6">
          <ErrorAlert error={error} onDismiss={onDismissError} />
        </div>
      )}

      <div className="mt-6">
        <ThemeCustomizer
          template={template}
          accent={accent}
          disabled={isRendering}
          onTemplateChange={onTemplateChange}
          onAccentChange={onAccentChange}
        />
      </div>

      <div className="mt-6 space-y-6">
        <SectionCard title="Basic Information" subtitle="Shown in your hero header and About section.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-name" className={LABEL_CLASS}>
                Full Name
              </label>
              <input
                id="edit-name"
                type="text"
                className={INPUT_CLASS}
                value={profile.name ?? ""}
                onChange={(e) => onChange({ ...profile, name: e.target.value || null })}
                placeholder="Alex Sharma"
              />
            </div>
            <div>
              <label htmlFor="edit-headline" className={LABEL_CLASS}>
                Headline / Role
              </label>
              <input
                id="edit-headline"
                type="text"
                className={INPUT_CLASS}
                value={profile.headline ?? ""}
                onChange={(e) => onChange({ ...profile, headline: e.target.value || null })}
                placeholder="Full Stack Developer"
              />
            </div>
          </div>
          <div>
            <label htmlFor="edit-about" className={LABEL_CLASS}>
              Summary / About
            </label>
            <textarea
              id="edit-about"
              rows={3}
              className={INPUT_CLASS}
              value={profile.about ?? ""}
              onChange={(e) => onChange({ ...profile, about: e.target.value || null })}
              placeholder="Concise professional summary..."
            />
          </div>
        </SectionCard>

        <SectionCard
          title="Contact & Links"
          subtitle="Blank fields are automatically omitted from your portfolio."
          action={
            <AddButton
              label="Add link"
              onClick={() =>
                onChange({
                  ...profile,
                  links: [...profile.links, { label: "", url: "" } as ProfileLink],
                })
              }
            />
          }
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="edit-email" className={LABEL_CLASS}>
                Email
              </label>
              <input
                id="edit-email"
                type="email"
                className={INPUT_CLASS}
                value={profile.contact?.email ?? ""}
                onChange={(e) => updateContact("email", e.target.value)}
                placeholder="alex@example.com"
              />
            </div>
            <div>
              <label htmlFor="edit-phone" className={LABEL_CLASS}>
                Phone
              </label>
              <input
                id="edit-phone"
                type="text"
                className={INPUT_CLASS}
                value={profile.contact?.phone ?? ""}
                onChange={(e) => updateContact("phone", e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
            <div>
              <label htmlFor="edit-location" className={LABEL_CLASS}>
                Location
              </label>
              <input
                id="edit-location"
                type="text"
                className={INPUT_CLASS}
                value={profile.contact?.location ?? ""}
                onChange={(e) => updateContact("location", e.target.value)}
                placeholder="Bengaluru, India"
              />
            </div>
          </div>

          {profile.links.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-semibold text-body">Profile Links</p>
              {profile.links.map((item, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto] sm:items-center">
                  <input
                    type="text"
                    className={INPUT_CLASS}
                    aria-label={`Link ${idx + 1} label`}
                    value={item.label ?? ""}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        links: updateItem(profile.links, idx, { label: e.target.value }),
                      })
                    }
                    placeholder="GitHub"
                  />
                  <input
                    type="url"
                    className={INPUT_CLASS}
                    aria-label={`Link ${idx + 1} URL`}
                    value={item.url ?? ""}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        links: updateItem(profile.links, idx, { url: e.target.value }),
                      })
                    }
                    placeholder="https://github.com/username"
                  />
                  <RemoveButton
                    label={`Remove link ${idx + 1}`}
                    onClick={() =>
                      onChange({ ...profile, links: removeItem(profile.links, idx) })
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Experience"
          subtitle="One bullet point per line."
          action={
            <AddButton
              label="Add role"
              onClick={() =>
                onChange({
                  ...profile,
                  experience: [
                    ...profile.experience,
                    { company: "", role: "", start: "", end: "", location: "", bullets: [] } as ExperienceItem,
                  ],
                })
              }
            />
          }
        >
          {profile.experience.length === 0 ? (
            <p className="text-xs text-muted">No experience entries. Click "Add role" to add one.</p>
          ) : (
            profile.experience.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-line/80 bg-paper/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Role {idx + 1}
                  </span>
                  <RemoveButton
                    label={`Remove role ${idx + 1}`}
                    onClick={() =>
                      onChange({ ...profile, experience: removeItem(profile.experience, idx) })
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Job Title</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.role ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          experience: updateItem(profile.experience, idx, {
                            role: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Company</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.company ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          experience: updateItem(profile.experience, idx, {
                            company: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={LABEL_CLASS}>Start</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.start ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          experience: updateItem(profile.experience, idx, {
                            start: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>End</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.end ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          experience: updateItem(profile.experience, idx, {
                            end: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Location</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.location ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          experience: updateItem(profile.experience, idx, {
                            location: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Highlights (one per line)</label>
                  <textarea
                    rows={3}
                    className={INPUT_CLASS}
                    value={item.bullets.join("\n")}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        experience: updateItem(profile.experience, idx, {
                          bullets: splitLines(e.target.value),
                        }),
                      })
                    }
                  />
                </div>
              </div>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Projects"
          subtitle="Separate technologies with commas."
          action={
            <AddButton
              label="Add project"
              onClick={() =>
                onChange({
                  ...profile,
                  projects: [
                    ...profile.projects,
                    { name: "", description: "", tech: [], link: "" } as ProjectItem,
                  ],
                })
              }
            />
          }
        >
          {profile.projects.length === 0 ? (
            <p className="text-xs text-muted">No projects added. Click "Add project" to add one.</p>
          ) : (
            profile.projects.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-line/80 bg-paper/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Project {idx + 1}
                  </span>
                  <RemoveButton
                    label={`Remove project ${idx + 1}`}
                    onClick={() =>
                      onChange({ ...profile, projects: removeItem(profile.projects, idx) })
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Project Name</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.name ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          projects: updateItem(profile.projects, idx, {
                            name: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Project Link</label>
                    <input
                      type="url"
                      className={INPUT_CLASS}
                      value={item.link ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          projects: updateItem(profile.projects, idx, {
                            link: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                </div>
                <div>
                  <label className={LABEL_CLASS}>Description</label>
                  <textarea
                    rows={2}
                    className={INPUT_CLASS}
                    value={item.description ?? ""}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        projects: updateItem(profile.projects, idx, {
                          description: e.target.value || null,
                        }),
                      })
                    }
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Tech Stack (comma-separated)</label>
                  <input
                    type="text"
                    className={INPUT_CLASS}
                    value={item.tech.join(", ")}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        projects: updateItem(profile.projects, idx, {
                          tech: splitTags(e.target.value),
                        }),
                      })
                    }
                  />
                </div>
              </div>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Skills"
          subtitle="Group skills by category and separate items with commas."
          action={
            <AddButton
              label="Add skill group"
              onClick={() =>
                onChange({
                  ...profile,
                  skills: [...profile.skills, { category: "", items: [] } as SkillGroup],
                })
              }
            />
          }
        >
          {profile.skills.length === 0 ? (
            <p className="text-xs text-muted">No skill groups. Click "Add skill group" to add one.</p>
          ) : (
            profile.skills.map((group, idx) => (
              <div
                key={idx}
                className="grid gap-3 rounded-xl border border-line/80 bg-paper/30 p-3.5 sm:grid-cols-[1fr_2fr_auto] sm:items-end"
              >
                <div>
                  <label className={LABEL_CLASS}>Category</label>
                  <input
                    type="text"
                    className={INPUT_CLASS}
                    value={group.category ?? ""}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        skills: updateItem(profile.skills, idx, {
                          category: e.target.value || null,
                        }),
                      })
                    }
                    placeholder="Languages"
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>Skills (comma-separated)</label>
                  <input
                    type="text"
                    className={INPUT_CLASS}
                    value={group.items.join(", ")}
                    onChange={(e) =>
                      onChange({
                        ...profile,
                        skills: updateItem(profile.skills, idx, {
                          items: splitTags(e.target.value),
                        }),
                      })
                    }
                    placeholder="Python, TypeScript, React"
                  />
                </div>
                <RemoveButton
                  label={`Remove skill group ${idx + 1}`}
                  onClick={() =>
                    onChange({ ...profile, skills: removeItem(profile.skills, idx) })
                  }
                />
              </div>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Education"
          action={
            <AddButton
              label="Add education"
              onClick={() =>
                onChange({
                  ...profile,
                  education: [
                    ...profile.education,
                    {
                      institution: "",
                      degree: "",
                      field: "",
                      start: "",
                      end: "",
                      details: "",
                    } as EducationItem,
                  ],
                })
              }
            />
          }
        >
          {profile.education.length === 0 ? (
            <p className="text-xs text-muted">No education entries. Click "Add education" to add one.</p>
          ) : (
            profile.education.map((item, idx) => (
              <div key={idx} className="rounded-xl border border-line/80 bg-paper/30 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold tracking-wide text-muted uppercase">
                    Education {idx + 1}
                  </span>
                  <RemoveButton
                    label={`Remove education ${idx + 1}`}
                    onClick={() =>
                      onChange({ ...profile, education: removeItem(profile.education, idx) })
                    }
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className={LABEL_CLASS}>Institution</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.institution ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          education: updateItem(profile.education, idx, {
                            institution: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Degree</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.degree ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          education: updateItem(profile.education, idx, {
                            degree: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={LABEL_CLASS}>Start</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.start ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          education: updateItem(profile.education, idx, {
                            start: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>End</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.end ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          education: updateItem(profile.education, idx, {
                            end: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>Details / GPA</label>
                    <input
                      type="text"
                      className={INPUT_CLASS}
                      value={item.details ?? ""}
                      onChange={(e) =>
                        onChange({
                          ...profile,
                          education: updateItem(profile.education, idx, {
                            details: e.target.value || null,
                          }),
                        })
                      }
                    />
                  </div>
                </div>
              </div>
            ))
          )}
        </SectionCard>

        <SectionCard
          title="Certifications & Achievements"
          action={
            <AddButton
              label="Add certification"
              onClick={() =>
                onChange({
                  ...profile,
                  certifications: [
                    ...profile.certifications,
                    { name: "", issuer: "", year: "", link: "" } as CertificationItem,
                  ],
                })
              }
            />
          }
        >
          {profile.certifications.map((cert, idx) => (
            <div
              key={idx}
              className="grid gap-3 rounded-xl border border-line/80 bg-paper/30 p-3.5 sm:grid-cols-[2fr_1.5fr_0.8fr_auto] sm:items-end"
            >
              <div>
                <label className={LABEL_CLASS}>Certification</label>
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={cert.name ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      certifications: updateItem(profile.certifications, idx, {
                        name: e.target.value || null,
                      }),
                    })
                  }
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Issuer</label>
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={cert.issuer ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      certifications: updateItem(profile.certifications, idx, {
                        issuer: e.target.value || null,
                      }),
                    })
                  }
                />
              </div>
              <div>
                <label className={LABEL_CLASS}>Year</label>
                <input
                  type="text"
                  className={INPUT_CLASS}
                  value={cert.year ?? ""}
                  onChange={(e) =>
                    onChange({
                      ...profile,
                      certifications: updateItem(profile.certifications, idx, {
                        year: e.target.value || null,
                      }),
                    })
                  }
                />
              </div>
              <RemoveButton
                label={`Remove certification ${idx + 1}`}
                onClick={() =>
                  onChange({
                    ...profile,
                    certifications: removeItem(profile.certifications, idx),
                  })
                }
              />
            </div>
          ))}

          <div>
            <label htmlFor="edit-achievements" className={LABEL_CLASS}>
              Achievements (one per line)
            </label>
            <textarea
              id="edit-achievements"
              rows={3}
              className={INPUT_CLASS}
              value={profile.achievements.join("\n")}
              onChange={(e) =>
                onChange({ ...profile, achievements: splitLines(e.target.value) })
              }
              placeholder="Hackathon wins, honors, or notable milestones..."
            />
          </div>
        </SectionCard>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-line pt-6">
        <button
          type="button"
          onClick={onBack}
          disabled={isRendering}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-body shadow-sm transition hover:border-accent/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-60"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          Upload another
        </button>
        <button
          type="submit"
          disabled={isRendering}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-accent/20 transition hover:bg-accent-strong focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
        >
          <SparklesIcon className="h-4 w-4" />
          {isRendering ? "Generating…" : "Generate portfolio"}
          <ArrowRightIcon className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
