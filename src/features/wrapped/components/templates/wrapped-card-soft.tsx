"use client";

import { useTranslations, useLocale } from "next-intl";
import { forwardRef } from "react";
import Image from "next/image";

import {
  getTotalDaysLdr,
  formatRupiah,
} from "../../utils";

import type {
  MoodSummaryItem,
  GoalsWrappedSummary,
  MeetupSummary,
  ScreenTimeWrappedSummary,
} from "../../types";

import happyEmot from "@/assets/emoticon/happy-fluffy.webp";
import neutralEmot from "@/assets/emoticon/neutral-fluffy.webp";
import sadEmot from "@/assets/emoticon/sad-fluffy.png";
import stressedEmot from "@/assets/emoticon/stressed-fluffy-2.webp";
import tiredEmot from "@/assets/emoticon/tired-fluffy-2.webp";
import logoImg from "@/assets/logo.png";

import { TierIcon } from "@/features/screen-time/components/tier-icon";
import { formatHours } from "@/features/screen-time/tiers";
import { useIconStyle } from "@/features/screen-time/use-icon-style";

import { WrappedCard } from "../wrapped-card";

interface WrappedCardSoftProps {
  relationshipName: string;
  startedAt: string;
  moodSummary: MoodSummaryItem[];
  goalsSummary: GoalsWrappedSummary;
  meetupSummary: MeetupSummary;
  milestoneLabel: string;
  showMood: boolean;
  showMeetup: boolean;
  showGoals: boolean;
  showScreenTime: boolean;
  screenTimeSummary: ScreenTimeWrappedSummary | null;
}

const moodImages: Record<string, typeof happyEmot> = {
  happy: happyEmot,
  neutral: neutralEmot,
  sad: sadEmot,
  stressed: stressedEmot,
  tired: tiredEmot,
};

export const WrappedCardSoft = forwardRef<
  HTMLDivElement,
  WrappedCardSoftProps
>(
  (
    {
      relationshipName,
      startedAt,
      moodSummary,
      goalsSummary,
      meetupSummary,
      screenTimeSummary,
      milestoneLabel,
      showMood,
      showMeetup,
      showGoals,
      showScreenTime,
    },
    ref
  ) => {
  const featureText = useTranslations("featureUi");
  const uiLocale = useLocale();

    const totalDays = getTotalDaysLdr(startedAt);

    const topMood = moodSummary[0] ?? null;

    const totalCheckins = moodSummary.reduce(
      (sum, mood) => sum + mood.count,
      0
    );

    const topGoals = [...goalsSummary.goals]
      .sort((a, b) => b.totalSaved - a.totalSaved)
      .slice(0, 3);

    const moodImage = topMood
      ? moodImages[topMood.mood] ?? happyEmot
      : happyEmot;

    const { style: iconStyle } = useIconStyle();

    return (
      <WrappedCard ref={ref}>
        {/* THEME CONTAINER */}
        <div className="relative h-full w-full overflow-hidden bg-[#f7f5f1] text-[#171717] shadow-[0_35px_100px_rgba(0,0,0,0.14)]">
          {/* BACKGROUND */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute bottom-[-65px] right-[-135px] h-[225px] w-[405px] rounded-full bg-[#c7d8f0]/45 blur-[105px]" />

            <div className="absolute left-[80px] top-[165px] h-[215px] w-[380px] rounded-full bg-white/75 blur-[90px]" />

            <div className="absolute inset-0 opacity-[0.025] [background-image:radial-gradient(#111_0.6px,transparent_0.6px)] [background-size:5px_5px]" />
          </div>

          {/* CONTENT */}
          <div className="relative flex h-full flex-col px-10 py-8">
            {/* HEADER */}
            <header className="absolute right-8 top-8">
              <div className="text-right">
                <div className="flex items-center gap-x-1">
                  <Image
                    src={logoImg}
                    alt="logo"
                    width={17}
                    height={17}
                  />

                  <p className="text-[15px] font-bold tracking-[-0.05em] text-neutral-900">
                    DUONEAR
                  </p>
                </div>

                <p className="mt-1 text-[6px] font-semibold uppercase tracking-[0.24em] text-neutral-500">{featureText("madeForTwo")}</p>
              </div>
            </header>

            {/* INTRO */}
            <section>
              <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-neutral-500">{featureText("aLittleStoryAbout")}</p>

              <h1 className="mt-3 max-w-[400px] break-words text-[36px] font-semibold leading-[0.88] tracking-[-0.08em] text-neutral-900 capitalize">
                {relationshipName}
              </h1>

              <div className="mt-5 flex items-center gap-3">
                <span className="h-px w-10 bg-gradient-to-r from-[#d98ca6] to-[#a9bddd]" />

                <p className="text-[7px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{featureText("stillChoosingEachOther")}</p>
              </div>
            </section>

            {/* TOGETHER + SCREEN TIME */}
            <section className="mt-10">
              <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-neutral-500">{featureText("togetherAcrossTheDistance")}</p>

              <div className="mt-4 flex items-center">
                {/* TOTAL DAYS */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3">
                    <span className="text-[60px] font-semibold leading-[0.8] tracking-[-0.1em] text-neutral-900">
                      {totalDays}
                    </span>

                    <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-neutral-500">{featureText("days")}</span>
                  </div>
                </div>

                {/* DIVIDER */}
                {showScreenTime && screenTimeSummary && (
                  <div className="mx-5 h-[72px] w-px shrink-0 bg-gradient-to-b from-transparent via-black/[0.12] to-transparent" />
                )}

                {/* SCREEN TIME */}
                {showScreenTime && screenTimeSummary && (
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[7px] font-bold uppercase tracking-[0.16em] text-neutral-500">{featureText("sharedTime")}</p>

                      <p className="mt-1.5 truncate text-[30px] font-semibold tracking-[-0.055em] text-neutral-900">
                        {formatHours(screenTimeSummary.totalSeconds, uiLocale)}
                      </p>

                      <p className="mt-1 text-[7px] font-medium text-neutral-600">
                        Tier {screenTimeSummary.tierLevel} ·{" "}
                        {screenTimeSummary.tierName}
                      </p>
                    </div>

                    <TierIcon
                      level={screenTimeSummary.tierLevel}
                      theme={iconStyle.theme ?? screenTimeSummary.iconTheme}
                      size={80}
                      color={iconStyle.color}
                    />
                  </div>
                )}
              </div>

              <p className="mt-4 max-w-[320px] text-[9px] font-medium leading-[1.65] text-neutral-600">{featureText("everyDayApartBecameAnother")}<br />{featureText("dayYouChoseToStayTogether")}</p>
            </section>

            {/* MOOD */}
            {showMood && topMood && (
              <section className="relative mt-8 rounded-[1.6rem] border border-black/[0.06] bg-white/65 px-5 py-4 backdrop-blur-xl">
                <div className="pointer-events-none absolute -right-8 -top-8 size-28 rounded-full bg-[#f1d5df]/50 blur-2xl" />

                <div className="relative flex items-center">
                  <div className="min-w-0 flex-1">
                    <p className="text-[7px] font-bold uppercase tracking-[0.2em] text-neutral-500">{featureText("theFeelingYouSharedMost")}</p>

                    <p className="mt-2 text-[18px] font-semibold tracking-[-0.055em] text-neutral-900">
                      {(({ happy: featureText("moodHappy"), neutral: featureText("moodNeutral"), sad: featureText("moodSad"), tired: featureText("moodTired"), stressed: featureText("moodStressed") } as Record<string, string>)[topMood.mood] ?? featureText("moodUnknown"))}
                    </p>

                    <p className="mt-1.5 text-[8px] font-medium text-neutral-600">
                      {topMood.count}{" "}{featureText("of")}{" "}{totalCheckins}{" "}{featureText("checkIns")}</p>
                  </div>

                  <div className="relative ml-4 flex size-[82px] shrink-0 items-center justify-center">
                    <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white to-[#f3e9e9] shadow-[0_12px_35px_rgba(0,0,0,0.08)]" />

                    <Image
                      src={moodImage}
                      alt={(({ happy: featureText("moodHappy"), neutral: featureText("moodNeutral"), sad: featureText("moodSad"), tired: featureText("moodTired"), stressed: featureText("moodStressed") } as Record<string, string>)[topMood.mood] ?? featureText("moodUnknown"))}
                      width={82}
                      height={82}
                      priority
                      className="relative size-[76px] object-contain"
                    />
                  </div>
                </div>
              </section>
            )}

            {/* MEETUP */}
            {showMeetup && meetupSummary.totalMeetups > 0 && (
              <section className="mt-7">
                <div className="mb-3 flex items-center gap-3">
                  <p className="shrink-0 text-[7px] font-bold uppercase tracking-[0.2em] text-neutral-500">{featureText("memoriesBetweenTheMiles")}</p>

                  <div className="h-px flex-1 bg-black/[0.09]" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-[1.25rem] border border-black/[0.06] bg-white/55 px-4 py-3.5">
                    <p className="text-[7px] font-bold uppercase tracking-[0.15em] text-neutral-500">{featureText("timesTogether2")}</p>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-[24px] font-semibold leading-none tracking-[-0.07em] text-neutral-900">
                        {meetupSummary.totalMeetups}
                      </span>

                      <span className="text-[7px] font-semibold text-neutral-500">{featureText("visits")}</span>
                    </div>
                  </div>

                  <div className="rounded-[1.25rem] border border-black/[0.06] bg-white/55 px-4 py-3.5">
                    <p className="text-[7px] font-bold uppercase tracking-[0.15em] text-neutral-500">{featureText("distanceCrossed")}</p>

                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-[24px] font-semibold leading-none tracking-[-0.07em] text-neutral-900">
                        {Math.round(
                          meetupSummary.totalDistanceKm
                        ).toLocaleString(uiLocale)}
                      </span>

                      <span className="text-[7px] font-semibold text-neutral-500">
                        km
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* GOALS */}
            {showGoals && goalsSummary.totalGoalsCount > 0 && (
              <section className="mt-7 rounded-[1.55rem] bg-[#1b1b1b] px-5 py-4 text-white shadow-[0_15px_40px_rgba(0,0,0,0.1)]">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-[7px] font-semibold uppercase tracking-[0.19em] text-white/60">{featureText("somethingYouBuiltTogether")}</p>

                    <p className="mt-2 text-[22px] font-semibold leading-none tracking-[-0.07em]">
                      {formatRupiah(goalsSummary.totalSavedAllGoals, uiLocale)}
                    </p>
                  </div>

                  <div className="rounded-full border border-white/15 px-2.5 py-1">
                    <p className="text-[6px] font-semibold uppercase tracking-[0.15em] text-white/60">
                      {goalsSummary.totalGoalsCount}{" "}{featureText("goals")}</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2.5">
                  {topGoals.map((goal, index) => (
                    <div
                      key={goal.goalId}
                      className="flex min-h-[28px] items-center justify-between border-t border-white/[0.1] pt-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-5 shrink-0 items-center justify-center rounded-full bg-white/[0.09]">
                          <span className="text-[8px]">
                            ✦
                          </span>
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-[8px] font-medium text-white/85">
                            {goal.title}
                          </p>

                          <p className="mt-0.5 text-[6px] font-medium uppercase tracking-[0.12em] text-white/45">{featureText("goal")}{" "}
                            {String(index + 1).padStart(2, "0")}
                          </p>
                        </div>
                      </div>

                      <span className="ml-3 shrink-0 text-[8px] font-semibold text-white/70">
                        {formatRupiah(goal.totalSaved, uiLocale)}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* FOOTER */}
            <section className="mt-auto pt-8">
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#dba2b5] to-transparent" />

                <span className="text-[20px] text-[#c9829c]">
                  ♥
                </span>

                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#aebfdd] to-transparent" />
              </div>

              <p className="mt-4 text-center text-[10px] font-semibold leading-[1.55] tracking-[-0.015em] text-neutral-700">{featureText("theDistanceWasNever")}<br />{featureText("theWholeStory")}</p>
            </section>
          </div>
        </div>
      </WrappedCard>
    );
  }
);

WrappedCardSoft.displayName = "WrappedCardSoft";