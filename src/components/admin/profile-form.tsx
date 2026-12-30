"use client";

import { useState, type FormEvent } from "react";
import { profileUpdateSchema } from "@/domain/schemas";
import type { ProfileSettings } from "@/domain/types";
import { updateProfileAction } from "@/app/admin/actions";

interface ProfileFormProps {
  profile: ProfileSettings;
}

interface EditableSkillGroup {
  group: string;
  itemsText: string;
}

const INPUT_CLASS =
  "mt-1.5 min-h-[44px] w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--ink)]";
const LABEL_CLASS = "block text-sm font-semibold text-[var(--ink)]";
const ERROR_CLASS = "mt-1 text-xs font-medium text-[var(--danger)]";

export function ProfileForm({ profile }: ProfileFormProps) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [preferredName, setPreferredName] = useState(profile.preferred_name);
  const [roleTitle, setRoleTitle] = useState(profile.role_title);
  const [tagline, setTagline] = useState(profile.tagline);
  const [location, setLocation] = useState(profile.location);
  const [availability, setAvailability] = useState(profile.availability);
  const [bioText, setBioText] = useState(profile.bio_paragraphs.join("\n\n"));

  const [email, setEmail] = useState(profile.socials.email);
  const [github, setGithub] = useState(profile.socials.github);
  const [linkedin, setLinkedin] = useState(profile.socials.linkedin);
  const [medium, setMedium] = useState(profile.socials.medium);
  const [devto, setDevto] = useState(profile.socials.devto);

  const [skills, setSkills] = useState<EditableSkillGroup[]>(
    profile.skills.map((skill) => ({
      group: skill.group,
      itemsText: skill.items.join(", "),
    })),
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  function handleAddSkillGroup() {
    setSkills((prev) => [...prev, { group: "", itemsText: "" }]);
  }

  function handleRemoveSkillGroup(index: number) {
    setSkills((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSkillChange(
    index: number,
    key: keyof EditableSkillGroup,
    value: string,
  ) {
    setSkills((prev) =>
      prev.map((row, i) => (i === index ? { ...row, [key]: value } : row)),
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormError(null);
    setSaved(false);

    const parsed = profileUpdateSchema.safeParse({
      full_name: fullName,
      preferred_name: preferredName,
      role_title: roleTitle,
      tagline,
      location,
      availability,
      bio_paragraphs: bioText
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0),
      socials: {
        email,
        github,
        linkedin,
        medium,
        devto,
      },
      skills: skills
        .filter(
          (row) => row.group.trim().length > 0 || row.itemsText.trim().length > 0,
        )
        .map((row) => ({
          group: row.group,
          items: row.itemsText
            .split(",")
            .map((item) => item.trim())
            .filter((item) => item.length > 0),
        })),
    });

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "form";
        if (!nextErrors[key]) {
          nextErrors[key] =
            issue.path.length > 0
              ? `${issue.path.join(".")}: ${issue.message}`
              : issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setFormError(
        Object.values(nextErrors)[0] ??
          "Fix the highlighted profile fields before saving.",
      );
      return;
    }

    setSaving(true);
    try {
      const result = await updateProfileAction(parsed.data);
      if (!result.ok) {
        setFormError(result.error);
        return;
      }
      setSaved(true);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save profile.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-6 rounded-xl border border-[var(--line)] bg-[var(--pan)] p-5 shadow-sm sm:p-8"
    >
      {formError ? (
        <div
          role="alert"
          className="rounded-md border border-[var(--danger)]/50 bg-[var(--danger)]/10 px-4 py-3 text-sm text-[var(--danger)]"
        >
          {formError}
        </div>
      ) : null}

      {saved ? (
        <div
          role="status"
          className="rounded-md border border-[var(--brass-stroke)]/50 bg-[var(--brass)]/10 px-4 py-3 text-sm font-medium text-[var(--ink)]"
        >
          Profile settings saved.
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-full-name" className={LABEL_CLASS}>
            Full name
          </label>
          <input
            id="profile-full-name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.full_name)}
            className={INPUT_CLASS}
          />
          {fieldErrors.full_name ? (
            <p className={ERROR_CLASS}>{fieldErrors.full_name}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="profile-preferred-name" className={LABEL_CLASS}>
            Preferred name
          </label>
          <input
            id="profile-preferred-name"
            type="text"
            value={preferredName}
            onChange={(e) => setPreferredName(e.target.value)}
            aria-invalid={Boolean(fieldErrors.preferred_name)}
            className={INPUT_CLASS}
          />
          {fieldErrors.preferred_name ? (
            <p className={ERROR_CLASS}>{fieldErrors.preferred_name}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-role-title" className={LABEL_CLASS}>
            Role title
          </label>
          <input
            id="profile-role-title"
            type="text"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            aria-invalid={Boolean(fieldErrors.role_title)}
            className={INPUT_CLASS}
          />
          {fieldErrors.role_title ? (
            <p className={ERROR_CLASS}>{fieldErrors.role_title}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="profile-location" className={LABEL_CLASS}>
            Location
          </label>
          <input
            id="profile-location"
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            aria-invalid={Boolean(fieldErrors.location)}
            className={INPUT_CLASS}
          />
          {fieldErrors.location ? (
            <p className={ERROR_CLASS}>{fieldErrors.location}</p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-tagline" className={LABEL_CLASS}>
            Tagline
          </label>
          <input
            id="profile-tagline"
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            aria-invalid={Boolean(fieldErrors.tagline)}
            className={INPUT_CLASS}
          />
          {fieldErrors.tagline ? (
            <p className={ERROR_CLASS}>{fieldErrors.tagline}</p>
          ) : null}
        </div>

        <div>
          <label htmlFor="profile-availability" className={LABEL_CLASS}>
            Availability
          </label>
          <input
            id="profile-availability"
            type="text"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            aria-invalid={Boolean(fieldErrors.availability)}
            className={INPUT_CLASS}
          />
          {fieldErrors.availability ? (
            <p className={ERROR_CLASS}>{fieldErrors.availability}</p>
          ) : null}
        </div>
      </div>

      <div>
        <label htmlFor="profile-bio" className={LABEL_CLASS}>
          Bio paragraphs
        </label>
        <p className="mt-0.5 text-xs text-[var(--mut)]">
          Separate paragraphs with a blank line.
        </p>
        <textarea
          id="profile-bio"
          rows={5}
          value={bioText}
          onChange={(e) => setBioText(e.target.value)}
          className="mt-1.5 w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2.5 text-sm leading-relaxed text-[var(--ink)]"
        />
      </div>

      <fieldset className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/40 p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
          Social &amp; contact links
        </legend>

        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="social-email" className={LABEL_CLASS}>
              Email
            </label>
            <input
              id="social-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors["socials.email"])}
              className={INPUT_CLASS}
            />
            {fieldErrors["socials.email"] ? (
              <p className={ERROR_CLASS}>{fieldErrors["socials.email"]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="social-github" className={LABEL_CLASS}>
              GitHub URL
            </label>
            <input
              id="social-github"
              type="text"
              value={github}
              onChange={(e) => setGithub(e.target.value)}
              aria-invalid={Boolean(fieldErrors["socials.github"])}
              className={INPUT_CLASS}
            />
            {fieldErrors["socials.github"] ? (
              <p className={ERROR_CLASS}>{fieldErrors["socials.github"]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="social-linkedin" className={LABEL_CLASS}>
              LinkedIn URL
            </label>
            <input
              id="social-linkedin"
              type="text"
              value={linkedin}
              onChange={(e) => setLinkedin(e.target.value)}
              aria-invalid={Boolean(fieldErrors["socials.linkedin"])}
              className={INPUT_CLASS}
            />
            {fieldErrors["socials.linkedin"] ? (
              <p className={ERROR_CLASS}>{fieldErrors["socials.linkedin"]}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="social-medium" className={LABEL_CLASS}>
              Medium URL
            </label>
            <input
              id="social-medium"
              type="text"
              value={medium}
              onChange={(e) => setMedium(e.target.value)}
              aria-invalid={Boolean(fieldErrors["socials.medium"])}
              className={INPUT_CLASS}
            />
            {fieldErrors["socials.medium"] ? (
              <p className={ERROR_CLASS}>{fieldErrors["socials.medium"]}</p>
            ) : null}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="social-devto" className={LABEL_CLASS}>
              Dev.to URL
            </label>
            <input
              id="social-devto"
              type="text"
              value={devto}
              onChange={(e) => setDevto(e.target.value)}
              aria-invalid={Boolean(fieldErrors["socials.devto"])}
              className={INPUT_CLASS}
            />
            {fieldErrors["socials.devto"] ? (
              <p className={ERROR_CLASS}>{fieldErrors["socials.devto"]}</p>
            ) : null}
          </div>
        </div>
      </fieldset>

      <fieldset className="rounded-lg border border-[var(--line)] bg-[var(--bg)]/40 p-4">
        <legend className="px-1 text-sm font-semibold text-[var(--ink)]">
          Skill groups
        </legend>

        <div className="mt-2 space-y-3">
          {skills.map((skill, index) => (
            <div
              key={index}
              className="grid items-end gap-2 sm:grid-cols-[1fr_2fr_auto]"
            >
              <div>
                <label
                  htmlFor={`skill-group-${index}`}
                  className="block text-xs font-medium text-[var(--mut)]"
                >
                  Group {index + 1}
                </label>
                <input
                  id={`skill-group-${index}`}
                  type="text"
                  value={skill.group}
                  onChange={(e) =>
                    handleSkillChange(index, "group", e.target.value)
                  }
                  className={INPUT_CLASS}
                  placeholder="Languages"
                />
              </div>

              <div>
                <label
                  htmlFor={`skill-items-${index}`}
                  className="block text-xs font-medium text-[var(--mut)]"
                >
                  Items (comma-separated)
                </label>
                <input
                  id={`skill-items-${index}`}
                  type="text"
                  value={skill.itemsText}
                  onChange={(e) =>
                    handleSkillChange(index, "itemsText", e.target.value)
                  }
                  className={INPUT_CLASS}
                  placeholder="TypeScript, Python, SQL"
                />
              </div>

              <button
                type="button"
                onClick={() => handleRemoveSkillGroup(index)}
                className="hover-brass inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-md border border-[var(--line)] bg-[var(--pan)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                Remove
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={handleAddSkillGroup}
          className="hover-brass mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-md border border-[var(--line)] bg-[var(--pan)] px-3 text-xs font-semibold text-[var(--ink)]"
        >
          + Add skill group
        </button>
      </fieldset>

      <div className="flex justify-end border-t border-[var(--line)] pt-5">
        <button
          type="submit"
          disabled={saving}
          className="hover-brass-fill inline-flex min-h-[44px] cursor-pointer items-center rounded-md bg-[var(--brass)] px-5 text-sm font-semibold text-[var(--pan)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save profile"}
        </button>
      </div>
    </form>
  );
}
