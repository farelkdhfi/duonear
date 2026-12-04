"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Lock,
  Palette,
} from "lucide-react";

import {
  WRAPPED_TEMPLATES,
  canAccessWrappedTemplate,
} from "../template-registry";

import {
  useWrappedPreference,
  useUpsertWrappedPreference,
} from "../queries";

import { useMySubscription } from "@/features/subscription/queries";

import type {
  ScreenTimeWrappedSummary,
  WrappedPlanAccess,
  WrappedTemplateId,
} from "../types";
import { IconCustomizerSection } from "@/features/screen-time/components/icon-customizer-section";

import { getActivePlanType } from "@/features/subscription/utils";

interface WrappedPreferencePickerProps {
  relationshipId: string;
  onTemplateSelect?: () => void;
  screenTimeSummary?: ScreenTimeWrappedSummary | null;
}

const TEMPLATES_PER_PAGE = 3;

export function WrappedPreferencePicker({
  relationshipId,
  onTemplateSelect,
  screenTimeSummary,
}: WrappedPreferencePickerProps) {
  const featureText = useTranslations("featureUi");

  const { data: subscription } = useMySubscription();

  const { data: preference } =
    useWrappedPreference(relationshipId);

  const {
    mutate: savePreference,
    isPending,
  } = useUpsertWrappedPreference();

  const currentPlan: WrappedPlanAccess =
  getActivePlanType(subscription ?? null);

  const [templateId, setTemplateId] =
    useState<WrappedTemplateId>(
      preference?.template_id ?? "soft",
    );

  const [showMood, setShowMood] =
    useState(preference?.show_mood ?? true);

  const [showMeetup, setShowMeetup] =
    useState(preference?.show_meetup ?? true);

  const [showGoals, setShowGoals] =
    useState(preference?.show_goals ?? true);

  const [showScreenTime, setShowScreenTime] =
    useState(
      preference?.show_screen_time ?? true,
    );

  const [customPrimary, setCustomPrimary] =
    useState(
      preference?.custom_color_primary ??
      "#171717",
    );

  const [customSecondary, setCustomSecondary] =
    useState(
      preference?.custom_color_secondary ??
      "#ec4899",
    );

  const [templatePage, setTemplatePage] =
    useState(0);

  useEffect(() => {
    if (!preference) return;

    setTemplateId(preference.template_id);
    setShowMood(preference.show_mood);
    setShowMeetup(preference.show_meetup);
    setShowGoals(preference.show_goals);
    setShowScreenTime(
      preference.show_screen_time,
    );

    if (preference.custom_color_primary) {
      setCustomPrimary(
        preference.custom_color_primary,
      );
    }

    if (preference.custom_color_secondary) {
      setCustomSecondary(
        preference.custom_color_secondary,
      );
    }
  }, [preference]);

  const totalTemplatePages = Math.ceil(
    WRAPPED_TEMPLATES.length /
    TEMPLATES_PER_PAGE,
  );

  const visibleTemplates =
    WRAPPED_TEMPLATES.slice(
      templatePage * TEMPLATES_PER_PAGE,
      templatePage * TEMPLATES_PER_PAGE +
      TEMPLATES_PER_PAGE,
    );

  function persist(
    overrides?: Partial<{
      templateId: WrappedTemplateId;
      showMood: boolean;
      showMeetup: boolean;
      showGoals: boolean;
      showScreenTime: boolean;
      customPrimary: string;
      customSecondary: string;
    }>,
  ) {
    const next = {
      templateId:
        overrides?.templateId ?? templateId,
      showMood:
        overrides?.showMood ?? showMood,
      showMeetup:
        overrides?.showMeetup ?? showMeetup,
      showGoals:
        overrides?.showGoals ?? showGoals,
      showScreenTime:
        overrides?.showScreenTime ??
        showScreenTime,
      customPrimary:
        overrides?.customPrimary ??
        customPrimary,
      customSecondary:
        overrides?.customSecondary ??
        customSecondary,
    };

    const selectedTemplate =
      WRAPPED_TEMPLATES.find(
        (template) =>
          template.id === next.templateId,
      );

    const canCustomize =
      selectedTemplate?.supportsCustomColor ===
      true && currentPlan !== "free";

    savePreference({
      relationshipId,
      templateId: next.templateId,
      showMood: next.showMood,
      showMeetup: next.showMeetup,
      showGoals: next.showGoals,
      showScreenTime: next.showScreenTime,
      customColorPrimary: canCustomize
        ? next.customPrimary
        : null,
      customColorSecondary: canCustomize
        ? next.customSecondary
        : null,
    });
  }

  function handleSelectTemplate(
    id: WrappedTemplateId,
  ) {
    const template = WRAPPED_TEMPLATES.find(
      (item) => item.id === id,
    );

    if (!template) {
      return;
    }

    const hasAccess = canAccessWrappedTemplate(
      template,
      currentPlan,
    );

    if (!hasAccess) {
      return;
    }

    setTemplateId(id);

    persist({
      templateId: id,
    });

    onTemplateSelect?.();
  }

  function handleToggleSection(
    section:
      | "mood"
      | "meetup"
      | "goals"
      | "screenTime",
    value: boolean,
  ) {
    if (section === "mood") {
      setShowMood(value);
      persist({ showMood: value });
      return;
    }

    if (section === "meetup") {
      setShowMeetup(value);
      persist({ showMeetup: value });
      return;
    }

    if (section === "goals") {
      setShowGoals(value);
      persist({ showGoals: value });
      return;
    }

    setShowScreenTime(value);
    persist({
      showScreenTime: value,
    });
  }

  function handleApplyCustomColor() {
    persist({
      customPrimary,
      customSecondary,
    });
  }

  function handlePreviousTemplatePage() {
    setTemplatePage((current) =>
      Math.max(0, current - 1),
    );
  }

  function handleNextTemplatePage() {
    setTemplatePage((current) =>
      Math.min(
        totalTemplatePages - 1,
        current + 1,
      ),
    );
  }

  const sections = [
    {
      key: "mood" as const,
      label: featureText("moodCheckIn"),
      description: featureText("yourEmotionalRhythm"),
      value: showMood,
    },
    {
      key: "meetup" as const,
      label: featureText("meetupsDistance"),
      description:
        featureText("visitsAndDistanceTraveled"),
      value: showMeetup,
    },
    {
      key: "goals" as const,
      label: featureText("goalsSavings"),
      description:
        featureText("thingsYouReBuildingTogether"),
      value: showGoals,
    },
    {
      key: "screenTime" as const,
      label: featureText("screenTimeStreak"),
      description:
        featureText("yourDigitalTimeTogether"),
      value: showScreenTime,
    },
  ];

  return (
    <div className="grid gap-8 lg:grid-cols-2 lg:gap-0">
      {/* ================================================= */}
      {/* LEFT — TEMPLATE */}
      {/* ================================================= */}

      <section className="min-w-0 lg:border-r lg:border-white/[0.05] lg:pr-7">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-secondary">{featureText("appearance")}</p>

            <h3 className="mt-1 text-xs font-semibold tracking-[-0.025em] text-description">{featureText("chooseYourTemplate")}</h3>
          </div>

          {isPending && (
            <span className="text-[10px] font-medium text-description">{featureText("saving")}</span>
          )}
        </div>

        <div className="mt-4 space-y-2">
          {visibleTemplates.map(
            (template) => {
              const isLocked =
                !canAccessWrappedTemplate(
                  template,
                  currentPlan,
                );

              const isSelected =
                templateId === template.id;

              return (
                <button
                  key={template.id}
                  type="button"
                  disabled={
                    isLocked || isPending
                  }
                  onClick={() =>
                    handleSelectTemplate(
                      template.id,
                    )
                  }
                  className={`group relative flex w-full items-center gap-3.5 rounded-2xl border border-subprimary px-3.5 py-3 text-left transition-all duration-200 ${isSelected
                    ? "border-black/[0.10] bg-black"
                    : "border-black/[0.05] bg-subprimary"
                    } ${isLocked
                      ? "cursor-not-allowed opacity-55"
                      : ""
                    }`}
                >
                  <TemplatePreview
                    templateId={template.id}
                    selected={isSelected}
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-secondary">
                        {template.name}
                      </span>

                      {template.minPlan !== "free" && (
                        <span className="rounded-full border border-description bg-black px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-[0.08em] text-pink-200">
                          {template.minPlan === "plus"
                            ? "Plus"
                            : "Pro"}
                        </span>
                      )}
                    </div>

                    <p className="mt-0.5 truncate text-[10px] leading-4 text-secondary/60">
                      {({ soft: featureText("templateSoft"), bold: featureText("templateBold"), minimal: featureText("templateMinimal"), noir: featureText("templateNoir"), bloom: featureText("templateBloom"), night: featureText("templateNight") })[template.id]}
                    </p>
                  </div>

                  <div
                    className={`flex size-6 shrink-0 items-center justify-center rounded-full border transition ${isSelected
                      ? "border-neutral-900 bg-neutral-900 text-white"
                      : "border-secondary/30 bg-black text-transparent"
                      }`}
                  >
                    {isLocked ? (
                      <Lock
                        size={10}
                        className="text-neutral-400"
                      />
                    ) : (
                      <Check
                        size={11}
                        strokeWidth={2.5}
                      />
                    )}
                  </div>
                </button>
              );
            },
          )}
        </div>

        {totalTemplatePages > 1 && (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={
                handlePreviousTemplatePage
              }
              disabled={templatePage === 0}
              className="flex size-8 items-center justify-center rounded-full border border-secondary/20 bg-subprimary text-secondary transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
              aria-label={featureText("previousTemplates")}
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5">
              {Array.from({
                length: totalTemplatePages,
              }).map((_, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() =>
                    setTemplatePage(index)
                  }
                  aria-label={`Go to template page ${index + 1
                    }`}
                  className={`size-1.5 rounded-full transition-all ${templatePage === index
                    ? "w-4 bg-neutral-900"
                    : "bg-neutral-200 hover:bg-neutral-300"
                    }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={
                handleNextTemplatePage
              }
              disabled={
                templatePage ===
                totalTemplatePages - 1
              }
              className="flex size-8 items-center justify-center rounded-full border border-secondary/20 bg-subprimary text-secondary transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-30"
              aria-label={featureText("nextTemplates")}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        )}

        {totalTemplatePages > 1 && (
          <p className="mt-2 text-center text-[9px] font-medium text-secondary/40">
            {templatePage + 1} /{" "}
            {totalTemplatePages}
          </p>
        )}
      </section>

      {/* ================================================= */}
      {/* RIGHT — PREFERENCES */}
      {/* ================================================= */}

      <div className="min-w-0 lg:pl-7">
        <section>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-secondary">{featureText("yourStory")}</p>

            <h3 className="mt-1 text-xs font-semibold tracking-[-0.025em] text-description">{featureText("chooseWhatToDisplay")}</h3>
          </div>

          <div className="mt-4 overflow-hidden rounded-2xl border border-secondary/[0.05]">
            {sections.map(
              (item, index) => (
                <PreferenceRow
                  key={item.key}
                  label={item.label}
                  description={
                    item.description
                  }
                  checked={item.value}
                  disabled={isPending}
                  first={index === 0}
                  onChange={(value) =>
                    handleToggleSection(
                      item.key,
                      value,
                    )
                  }
                />
              ),
            )}
          </div>

          <p className="mt-2.5 text-[10px] leading-4 text-secondary/60">{featureText("theTotalDaysOfYourRelationshipWillAlwaysAppearInYourWrapped")}</p>
        </section>

        {/* ================================================= */}
        {/* SCREEN TIME ICON */}
        {/* ================================================= */}

        {showScreenTime && screenTimeSummary && (
          <section className="mt-7 border-t border-black/[0.05] pt-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-secondary">{featureText("screenTime")}</p>

              <h3 className="mt-1 text-xs font-semibold tracking-[-0.025em] text-description">{featureText("customizeYourIcon")}</h3>
            </div>

            <div className="mt-4">
              <IconCustomizerSection
                totalSeconds={screenTimeSummary.totalSeconds}
                theme={screenTimeSummary.iconTheme}
              />
            </div>
          </section>
        )}

        {/* ================================================= */}
        {/* CUSTOM COLOR */}
        {/* ================================================= */}

        {templateId === "bold" && (
          <section className="mt-7 border-t border-black/[0.05] pt-6">
            <div className="flex items-start gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-black/[0.05] bg-subprimary text-secondary/50">
                <Palette size={15} />
              </div>

              <div>
                <p className="text-sm font-semibold tracking-[-0.025em] text-secondary">{featureText("customColors")}</p>

                <p className="mt-0.5 text-xs leading-4 text-secondary/40">{featureText("personalizeTheGradientColorsOnYourWrappedCard")}</p>
              </div>
            </div>

            {currentPlan !== "free" ? (
              <div className="mt-5">
                <div className="grid grid-cols-2 gap-3">
                  <ColorInput
                    label={featureText("primary")}
                    value={customPrimary}
                    onChange={
                      setCustomPrimary
                    }
                  />

                  <ColorInput
                    label={featureText("secondary")}
                    value={customSecondary}
                    onChange={
                      setCustomSecondary
                    }
                  />
                </div>

                <button
                  type="button"
                  onClick={
                    handleApplyCustomColor
                  }
                  disabled={isPending}
                  className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-subprimary text-sm font-medium text-secondary transition hover:opacity-40 disabled:opacity-40"
                >
                  <span>
                    {isPending
                      ? featureText("saving")
                      : featureText("applyColors")}
                  </span>

                  {!isPending && (
                    <ChevronRight size={13} />
                  )}
                </button>
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-black/[0.05] bg-subprimary p-4">
                <div className="flex items-start gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-black text-secondary/80">
                    <Lock size={12} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-secondary">{featureText("plusCustomization")}</p>

                    <p className="mt-1 text-[10px] leading-4 text-secondary/40">{featureText("customColorsAreAvailableStartingFromTheDuonearPlusPlan")}</p>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}

/* ========================================================= */
/* TEMPLATE PREVIEW */
/* ========================================================= */

function TemplatePreview({
  templateId,
  selected,
}: {
  templateId: WrappedTemplateId;
  selected: boolean;
}) {
  if (templateId === "bold") {
    return (
      <div
        className={`relative flex h-14 w-10 shrink-0 overflow-hidden rounded-lg border ${selected
          ? "border-black/[0.10]"
          : "border-black/[0.06]"
          } bg-neutral-900`}
      >
        <div className="absolute -right-4 -top-4 size-10 rounded-full bg-pink-500/30 blur-md" />

        <div className="absolute -bottom-4 -left-3 size-9 rounded-full bg-blue-500/20 blur-md" />

        <div className="relative m-auto h-7 w-7">
          <div className="h-1 w-4 rounded-full bg-white/80" />

          <div className="mt-1 h-2.5 w-6 rounded bg-white/20" />

          <div className="mt-1 h-1 w-5 rounded bg-white/10" />
        </div>
      </div>
    );
  }

  if (templateId === "noir") {
    return (
      <div
        className={`relative flex h-14 w-10 shrink-0 overflow-hidden rounded-lg border ${selected
          ? "border-black/[0.14]"
          : "border-black/[0.06]"
          } bg-[#11110f]`}
      >
        <div className="absolute -right-4 -top-4 size-9 rounded-full bg-[#b69b79]/20 blur-md" />

        <div className="relative m-auto w-7">
          <div className="h-1 w-4 bg-[#f5f1e8]/90" />

          <div className="mt-1.5 h-3.5 w-7 bg-[#f5f1e8]/[0.08]" />

          <div className="mt-1.5 h-px w-7 bg-[#b69b79]/50" />

          <div className="mt-1.5 h-1 w-5 bg-[#f5f1e8]/30" />
        </div>
      </div>
    );
  }

  if (templateId === "bloom") {
    return (
      <div
        className={`relative flex h-14 w-10 shrink-0 overflow-hidden rounded-lg border ${selected
          ? "border-[#d99aad]/40"
          : "border-black/[0.06]"
          } bg-[#fbf7f6]`}
      >
        <div className="absolute -left-3 -top-3 size-9 rounded-full bg-[#efc8d4]/70 blur-md" />

        <div className="absolute -right-3 top-5 size-8 rounded-full bg-[#d8d3ed]/60 blur-md" />

        <div className="absolute -bottom-3 left-2 size-8 rounded-full bg-[#f4dfc7]/60 blur-md" />

        <div className="relative m-auto w-7">
          <div className="h-1 w-4 rounded-full bg-[#40373b]/80" />

          <div className="mt-1.5 h-3.5 w-7 rounded-md border border-white/80 bg-white/50" />

          <div className="mt-1.5 h-1 w-5 rounded-full bg-[#40373b]/15" />
        </div>
      </div>
    );
  }

  if (templateId === "night") {
    return (
      <div
        className={`relative flex h-14 w-10 shrink-0 overflow-hidden rounded-lg border ${selected
          ? "border-[#8195ff]/40"
          : "border-black/[0.06]"
          } bg-[#0b1020]`}
      >
        <div className="absolute -right-4 -top-4 size-10 rounded-full bg-[#7386ff]/25 blur-md" />

        <div className="absolute -left-4 top-6 size-8 rounded-full bg-[#b17cff]/15 blur-md" />

        <div className="relative m-auto w-7">
          <div className="h-1 w-4 rounded-full bg-white/85" />

          <div className="mt-1.5 h-3.5 w-7 rounded-md border border-white/10 bg-white/[0.06]" />

          <div className="mt-1.5 h-1 w-5 rounded-full bg-white/20" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-14 w-10 shrink-0 overflow-hidden rounded-lg border ${selected
        ? "border-black/[0.10]"
        : "border-black/[0.06]"
        } bg-[#f3f1ee]`}
    >
      <div className="absolute -right-3 -top-3 size-8 rounded-full bg-pink-200/60 blur-md" />

      <div className="absolute -bottom-3 -left-3 size-8 rounded-full bg-blue-200/40 blur-md" />

      <div className="relative m-auto h-7 w-7">
        <div className="h-1 w-4 rounded-full bg-neutral-800/80" />

        <div className="mt-1 h-2.5 w-6 rounded bg-neutral-800/10" />

        <div className="mt-1 h-1 w-5 rounded bg-neutral-800/10" />
      </div>
    </div>
  );
}

/* ========================================================= */
/* PREFERENCE ROW */
/* ========================================================= */

function PreferenceRow({
  label,
  description,
  checked,
  disabled,
  first,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  disabled: boolean;
  first: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-4 bg-subprimary px-3.5 py-3 transition hover:bg-neutral-50 ${!first
        ? "border-t border-black/[0.045]"
        : ""
        }`}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-secondary">
          {label}
        </p>

        <p className="mt-0.5 truncate text-[9px] text-secondary/40">
          {description}
        </p>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${checked
          ? "bg-black"
          : "bg-neutral-400"
          } ${disabled
            ? "cursor-not-allowed opacity-50"
            : "cursor-pointer"
          }`}
      >
        <span
          className={`block size-4 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.2)] transition-transform duration-200 ease-out ${checked
            ? "translate-x-4"
            : "translate-x-0"
            }`}
        />
      </button>
    </div>
  );
}

/* ========================================================= */
/* COLOR INPUT */
/* ========================================================= */

function ColorInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[9px] font-semibold uppercase tracking-[0.12em] text-secondary/60">
        {label}
      </span>

      <div className="flex h-10 items-center gap-2 rounded-xl border border-black/[0.06] bg-primary px-2">
        <input
          type="color"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          className="size-6 cursor-pointer overflow-hidden rounded-lg border-0 bg-transparent p-0"
        />

        <span className="font-mono text-[10px] uppercase text-secondary/60">
          {value}
        </span>
      </div>
    </label>
  );
}