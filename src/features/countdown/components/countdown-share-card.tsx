"use client";

import { useTranslations, useLocale } from "next-intl";
import { forwardRef } from "react";
import Image from "next/image";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";

import type { MeetupCountdown } from "../types";
import { useTemplatePreference } from "@/features/share-template/queries";
import {
  resolveTemplateColors,
  getCustomGradientStyle,
} from "@/features/share-template/utils";
import logoImg from "@/assets/DUONEAR-logo3.png";

interface CountdownShareCardProps {
  countdown: MeetupCountdown;
  relationshipId: string;
  timeLeft: {
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
  };
  partnerAName?: string;
  partnerBName?: string;
}

/**
 * Kartu share fixed 360 × 640 (9:16).
 * Export 3x → 1080 × 1920 px.
 *
 * Semua ukuran memakai px tetap, tanpa breakpoint, vw/vh, atau aspect-ratio,
 * jadi tampilannya identik di semua device.
 */
export const CountdownShareCard = forwardRef<
  HTMLDivElement,
  CountdownShareCardProps
>(
  (
    {
      countdown,
      relationshipId,
      timeLeft,
      partnerAName = "A",
      partnerBName = "B",
    },
    ref
  ) => {
  const featureText = useTranslations("featureUi");
  const uiLocale = useLocale();

    const { data: preference } = useTemplatePreference(relationshipId);

    const { gradientClass } = resolveTemplateColors(preference ?? null);

    const customStyle = getCustomGradientStyle(preference ?? null);

    const meetupDate = new Date(countdown.meetup_date);

    const formattedDate = meetupDate.toLocaleDateString(uiLocale, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    const formattedTime = meetupDate.toLocaleTimeString(uiLocale, {
      hour: "2-digit",
      minute: "2-digit",
    });

    const formattedDay = meetupDate.toLocaleDateString(uiLocale, {
      weekday: "long",
    });

    const distance =
      countdown.distance_km !== null
        ? Math.round(countdown.distance_km).toLocaleString(uiLocale)
        : null;

    const locationA = countdown.location_user_a_text || "-";

    const locationB = countdown.location_user_b_text || "-";

    const hasRoute =
      Boolean(countdown.location_user_a_text) ||
      Boolean(countdown.location_user_b_text);

    const timeItems = [
      { label: featureText("days2"), value: timeLeft.days },
      { label: featureText("hours"), value: timeLeft.hours },
      { label: featureText("minutes"), value: timeLeft.minutes },
      { label: featureText("seconds"), value: timeLeft.seconds },
    ];

    // Ukuran angka disamakan untuk semua kolom dan mengecil otomatis
    // kalau jumlah hari 3-4 digit, supaya tidak saling menimpa.
    const longestValue = Math.max(
      ...timeItems.map((item) => item.value.toString().padStart(2, "0").length)
    );

    const digitFontSize =
      longestValue <= 2 ? 47 : longestValue === 3 ? 42 : 32;

    return (
      <div
        ref={ref}
        style={{
          ...customStyle,
          // Cegah browser mobile membesarkan/mengecilkan teks sendiri.
          WebkitTextSizeAdjust: "100%",
        }}
        className={`relative flex h-[640px] w-[360px] shrink-0 flex-col overflow-hidden p-6 text-neutral-900 ${
          customStyle ? "" : `bg-gradient-to-br ${gradientClass}`
        }`}
      >
        {/* Ambient atmosphere */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-28 -top-28 size-[260px] rounded-full bg-white/45 blur-[70px]" />

          <div className="absolute -left-28 bottom-[-80px] size-[260px] rounded-full bg-white/35 blur-[75px]" />

          <div className="absolute left-1/2 top-1/2 size-[220px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/20 blur-[90px]" />
        </div>

        <div className="relative z-10 flex h-full min-h-0 flex-col">
          {/* Header */}
          <header className="flex shrink-0 items-start justify-between">
            <div className="min-w-0 flex-1 pr-4">
              <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{featureText("yourNextMoment")}</p>

              <h1 className="mt-2 line-clamp-2 break-words text-[22px] font-semibold leading-[1.08] tracking-[-0.055em] text-neutral-900">
                {countdown.title}
              </h1>

              {countdown.location && (
                <div className="mt-2.5 flex items-center gap-1.5 text-[9px] text-neutral-400">
                  <MapPin size={10} strokeWidth={1.8} className="shrink-0" />

                  <span className="truncate">{countdown.location}</span>
                </div>
              )}
            </div>

            <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/55 text-neutral-500 shadow-sm">
              <Image
                src={logoImg}
                width={20}
                height={20}
                alt="DUONEAR"
                loading="eager"
                unoptimized
              />
            </div>
          </header>

          {/* Main */}
          <main className="flex min-h-0 flex-1 flex-col justify-center">
            {/* Countdown */}
            <section>
              <p className="text-center text-[8px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{featureText("countingDownTo")}</p>

              <div className="mt-7 grid grid-cols-4 gap-1">
                {timeItems.map((item) => (
                  <div
                    key={item.label}
                    className="flex min-w-0 flex-col items-center"
                  >
                    <p
                      className="whitespace-nowrap font-medium leading-none tracking-[-0.06em] text-neutral-900 tabular-nums"
                      style={{ fontSize: digitFontSize }}
                    >
                      {item.value.toString().padStart(2, "0")}
                    </p>

                    <p className="mt-3 text-[7px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {/* Date */}
            <div className="mx-auto mt-9 flex w-fit items-center gap-2 whitespace-nowrap rounded-full border border-white/70 bg-white/55 px-4 py-2.5 shadow-sm">
              <CalendarDays
                size={12}
                strokeWidth={1.8}
                className="shrink-0 text-neutral-400"
              />

              <span className="text-[9px] font-medium text-neutral-500">
                {formattedDay}
              </span>

              <span className="text-neutral-300">·</span>

              <span className="text-[9px] font-medium text-neutral-500">
                {formattedDate}
              </span>

              <span className="text-neutral-300">·</span>

              <span className="text-[9px] font-medium text-neutral-500">
                {formattedTime}
              </span>
            </div>

            {/* Description */}
            {countdown.description && (
              <div className="mx-auto mt-7 max-w-[270px]">
                <p className="line-clamp-2 break-words text-center text-[9px] leading-4 text-neutral-400">
                  {countdown.description}
                </p>
              </div>
            )}
          </main>

          {/* Bottom */}
          <div className="shrink-0">
            {/* Route */}
            {hasRoute && (
              <section className="rounded-[18px] border border-white/65 bg-white/45 px-4 py-3.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[7px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                      {partnerAName}
                    </p>

                    <p className="mt-1 truncate text-[9px] font-medium text-neutral-600">
                      {locationA}
                    </p>
                  </div>

                  <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/55">
                    <ArrowRight
                      size={10}
                      strokeWidth={1.5}
                      className="text-neutral-400"
                    />
                  </div>

                  <div className="min-w-0 flex-1 text-right">
                    <p className="truncate text-[7px] font-semibold uppercase tracking-[0.16em] text-neutral-400">
                      {partnerBName}
                    </p>

                    <p className="mt-1 truncate text-[9px] font-medium text-neutral-600">
                      {locationB}
                    </p>
                  </div>
                </div>

                {distance && (
                  <div className="mt-2.5 flex items-center justify-between border-t border-neutral-900/5 pt-2.5">
                    <p className="text-[7px] font-semibold uppercase tracking-[0.16em] text-neutral-400">{featureText("distance")}</p>

                    <p className="text-[8px] font-medium text-neutral-500">
                      {distance} km
                    </p>
                  </div>
                )}
              </section>
            )}

            {/* Footer */}
            <footer
              className={`flex items-center justify-between ${
                hasRoute ? "mt-3" : "mt-0"
              }`}
            >
              <div className="min-w-0">
                <p className="text-[7px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{featureText("together")}</p>

                <p className="mt-1 truncate text-[9px] font-medium text-neutral-500">
                  {partnerAName}
                  <span className="mx-1 text-neutral-300">×</span>
                  {partnerBName}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className="text-[7px] font-semibold uppercase tracking-[0.2em] text-neutral-300">{featureText("madeWithDuonear")}</span>

                <span className="size-1 rounded-full bg-neutral-300" />
              </div>
            </footer>
          </div>
        </div>
      </div>
    );
  }
);

CountdownShareCard.displayName = "CountdownShareCard";