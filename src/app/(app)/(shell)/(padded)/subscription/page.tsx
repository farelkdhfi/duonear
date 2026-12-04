"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { useHydrated } from "@/features/subscription/use-hydrated";
import {
  Crown,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  MessageSquare,
  CalendarDays,
  Smile,
  Palette,
  HeartPlus,
  Loader2,
} from "lucide-react";
import {
  useMySubscription,
  useStartTrialManual,
} from "@/features/subscription/queries";

import {
  getActivePlanType,
  isOnTrial,
  isNearingExpiry,
  getDaysUntilExpiry,
} from "@/features/subscription/utils";
import Header from "@/components/layout/header";
import Link from "next/link";

function formatDate(dateString: string | null, locale: string): string {
  if (!dateString) return "-";

  return new Date(dateString).toLocaleDateString(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function SubscriptionPage() {
  const featureText = useTranslations("featureUi");
  const uiLocale = useLocale();

  const { data: subscription, isLoading } = useMySubscription();

  const {
    mutate: startTrial,
    isPending: isTrialPending,
    error: trialError,
  } = useStartTrialManual();

  const [trialSuccess, setTrialSuccess] = useState(false);

  const hydrated = useHydrated();

  if (!hydrated || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-primary">
        <div className="flex items-center gap-2 text-xs text-description">
          <Loader2 size={14} className="animate-spin" />{featureText("loadingSubscription")}</div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-primary px-5">
        <div className="max-w-sm text-center">
          <div className="mx-auto flex size-11 items-center justify-center rounded-full border border-white/10 bg-subprimary">
            <HeartPlus size={17} className="text-pink-400" />
          </div>

          <h2 className="mt-5 text-lg font-semibold tracking-[-0.04em] text-secondary">{featureText("notConnectedYet")}</h2>

          <p className="mt-2 text-sm leading-6 text-description">{featureText("connectWithYourPartnerBeforeManagingYourDuonearSubscription")}</p>
        </div>
      </div>
    );
  }

  const planType = getActivePlanType(subscription);
  const trial = isOnTrial(subscription);
  const nearingExpiry = isNearingExpiry(subscription);
  const daysLeft = getDaysUntilExpiry(subscription);

  const isPlus = planType === "plus";
  const isPro = planType === "pro";
  const isPaid = isPlus || isPro;

  const expiryDate = trial
    ? subscription.trial_ends_at
    : subscription.current_period_end;

  function handleStartTrial() {
    startTrial(undefined, {
      onSuccess: () => setTrialSuccess(true),
    });
  }

  const limitItems = [
    {
      icon: MessageSquare,
      label: "AI Debate",
      value: isPro
        ? featureText("unlimited")
        : isPlus
          ? featureText("10MessagesRoom")
          : featureText("3MessagesRoom"),
    },
    {
      icon: CalendarDays,
      label: featureText("debateRoom"),
      value: isPro
        ? featureText("unlimitedMonth")
        : isPlus
          ? featureText("10RoomsMonth")
          : featureText("3RoomsMonth"),
    },
    {
      icon: CalendarDays,
      label: featureText("activeCountdowns2"),
      value: isPro
        ? featureText("unlimited")
        : isPlus
          ? featureText("3Countdowns")
          : "1 countdown",
    },
    {
      icon: Smile,
      label: featureText("moodCheckIn"),
      value: isPro
        ? featureText("unlimited")
        : isPlus
          ? featureText("10EditsDay")
          : featureText("3EditsDay"),
    },
    {
      icon: Palette,
      label: featureText("shareCard"),
      value: isPro
        ? featureText("allCustom")
        : isPlus
          ? featureText("5TemplatesCustom")
          : featureText("2FreeTemplates"),
    },
  ];

  return (
    <>
      <main className="min-h-screen bg-primary">
        <div className="mx-auto">
          {/* HEADER */}
          <Header
            title={featureText("subscription")}
            description={featureText("manageDuonearAccessAndSeeWhatIsAvailableForYourRelationship")}
          />

          {/* CURRENT PLAN */}
          <section className="my-10">
            <div
              className={`relative overflow-hidden rounded-[1.75rem] border p-6 sm:p-8 ${
                nearingExpiry
                  ? "border-amber-500/30 bg-amber-500/10"
                  : isPaid
                    ? "border-white/10 bg-subprimary text-secondary"
                    : "border-white/10 bg-primary"
              }`}
            >
              {isPaid && !nearingExpiry && (
                <>
                  <div className="pointer-events-none absolute -right-24 -top-28 size-72 rounded-full bg-pink-400/10 blur-[90px]" />
                  <div className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-blue-400/10 blur-[100px]" />
                </>
              )}

              {nearingExpiry && (
                <div className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-amber-500/10 blur-[80px]" />
              )}

              <div className="relative">
                <div className="flex items-start justify-between gap-5">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex size-10 items-center justify-center rounded-full border ${
                        nearingExpiry
                          ? "border-amber-500/30 bg-amber-500/20 text-amber-400"
                          : isPaid
                            ? "border-white/10 bg-white/[0.06] text-pink-200"
                            : "border-white/10 bg-subprimary text-description"
                      }`}
                    >
                      {nearingExpiry ? (
                        <AlertTriangle size={16} />
                      ) : trial ? (
                        <Sparkles size={16} />
                      ) : isPro ? (
                        <Crown size={16} />
                      ) : isPlus ? (
                        <Sparkles size={16} />
                      ) : (
                        <Sparkles size={16} />
                      )}
                    </div>

                    <div>
                      <h2
                        className={`text-sm font-semibold tracking-[-0.055em] sm:text-3xl ${
                          nearingExpiry
                            ? "text-amber-400"
                            : "text-secondary"
                        }`}
                      >
                        {trial
                          ? featureText("premiumTrial")
                          : isPro
                            ? "Pro"
                            : isPlus
                              ? "Plus"
                              : "Free"}
                      </h2>

                      <p
                        className={`mt-1 text-xs ${
                          nearingExpiry
                            ? "text-amber-400/70"
                            : "text-description"
                        }`}
                      >
                        {trial
                          ? featureText("yourPremiumAccessIsActive")
                          : isPro
                            ? featureText("fullAccessToEverythingInDuonear")
                            : isPlus
                              ? featureText("moreRoomForYourRelationship")
                              : featureText("theEssentialsForStayingConnected")}
                      </p>
                    </div>
                  </div>

                  {trial && (
                    <span
                      className={`rounded-full px-3 py-1.5 text-[8px] font-medium uppercase tracking-[0.14em] ${
                        nearingExpiry
                          ? "bg-amber-500/20 text-amber-400"
                          : "border border-white/10 bg-white/[0.06] text-pink-100"
                      }`}
                    >
                      Trial
                    </span>
                  )}
                </div>

                {(trial || (isPaid && subscription.current_period_end)) && (
                  <div
                    className={`mt-8 flex items-center gap-2.5 border-t pt-5 text-xs ${
                      nearingExpiry
                        ? "border-amber-500/30 text-amber-400"
                        : "border-white/10 text-description"
                    }`}
                  >
                    <Clock size={14} />

                    {nearingExpiry ? (
                      <span>
                        <span className="font-medium">
                          {daysLeft === 0
                            ? featureText("endsToday")
                            : featureText("endsInDays", { days: daysLeft ?? 0 })}
                        </span>
                        <span className="ml-1.5 opacity-60">
                          · {formatDate(expiryDate, uiLocale)}
                        </span>
                      </span>
                    ) : (
                      <span>{featureText("endsOn")}{" "}
                        <span className="text-secondary">
                          {formatDate(expiryDate, uiLocale)}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* ACCESS */}
          <section className="mb-10">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-description">{featureText("currentAccess")}</span>

                <h3 className="mt-2 text-sm font-semibold tracking-[-0.045em] text-secondary">{featureText("yourAvailableFeatures")}</h3>
              </div>
            </div>

            <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-primary">
              {limitItems.map((item, index) => {
                const Icon = item.icon;
                const unlimited =
                  item.value === "Unlimited" ||
                  item.value.includes("Semua");

                return (
                  <div
                    key={item.label}
                    className={`flex items-center justify-between gap-5 px-5 py-4.5 sm:px-6 sm:py-5 ${
                      index !== limitItems.length - 1
                        ? "border-b border-white/10"
                        : ""
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-subprimary text-description">
                        <Icon size={13} />
                      </div>

                      <span className="truncate text-xs font-medium text-secondary">
                        {item.label}
                      </span>
                    </div>

                    <span
                      className={`shrink-0 text-right text-[11px] font-medium ${
                        unlimited ? "text-pink-500" : "text-description"
                      }`}
                    >
                      {item.value}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* TRIAL */}
          <section className="mb-10">
            <div className="mb-3">
              <span className="text-[9px] font-medium uppercase tracking-[0.2em] text-description">{featureText("freeExperience")}</span>
            </div>

            <div className="rounded-[1.5rem] border border-white/10 bg-primary p-5 sm:p-6">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-4">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-pink-500/10 text-pink-400">
                    {subscription.has_used_trial ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <Sparkles size={15} />
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold tracking-[-0.035em] text-secondary">
                      {subscription.has_used_trial
                        ? featureText("trialAlreadyUsed")
                        : featureText("tryDuonearForFree")}
                    </h3>

                    <p className="mt-1.5 max-w-md text-xs leading-5 text-description">
                      {subscription.has_used_trial
                        ? featureText("youHaveAlreadyUsedYour3DayPremiumTrial")
                        : featureText("enjoyPlusAccessFor3DaysAtNoCost")}
                    </p>
                  </div>
                </div>

                {!subscription.has_used_trial && !trialSuccess && (
                  <button
                    onClick={handleStartTrial}
                    disabled={isTrialPending}
                    className="group flex shrink-0 items-center justify-center gap-2 rounded-full border border-white/10 bg-subprimary px-5 py-2.5 text-sm font-medium text-secondary transition hover:border-white/20 hover:bg-subprimary disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isTrialPending ? (
                      <>
                        <Loader2 size={13} className="animate-spin" />{featureText("activating")}</>
                    ) : (
                      <>{featureText("startTrial")}</>
                    )}
                  </button>
                )}

                {trialSuccess && (
                  <div className="flex shrink-0 items-center gap-2 text-sm font-medium text-emerald-500">
                    <CheckCircle2 size={15} />{featureText("trialActive")}</div>
                )}
              </div>

              {trialError && (
                <div className="mt-5 border-t border-white/10 pt-4">
                  <p className="text-xs text-rose-500">
                    {featureText(trialError.message.includes("Trial sudah pernah digunakan") ? "trialErrorUsed" : "trialErrorUnknown")}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* PREMIUM CTA */}
          {(!isPaid || nearingExpiry) && (
            <section className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-primary text-secondary">
              <div className="pointer-events-none absolute -right-24 -top-32 size-80 rounded-full bg-pink-400/10 blur-[100px]" />
              <div className="pointer-events-none absolute -bottom-32 -left-20 size-72 rounded-full bg-blue-400/10 blur-[100px]" />

              <div className="relative p-6 sm:p-8 lg:p-9">
                <div className="max-w-xl">
                  <div className="flex items-center gap-2">
                    <Crown size={14} className="text-pink-200" />

                    <span className="text-[9px] font-medium uppercase tracking-[0.22em] text-description">{featureText("duonearPlan")}</span>
                  </div>

                  <h3 className="mt-5 max-w-lg text-lg font-semibold leading-[1.05] tracking-[-0.055em] sm:text-3xl">
                    {nearingExpiry
                      ? featureText("keepYourPremiumMomentsGoing")
                      : featureText("makeMoreSpaceForYourRelationship")}
                  </h3>

                  <p className="mt-3 max-w-md text-xs leading-6 text-description">{featureText("moreRoomForDebatesCountdownsCheckInsAndMemoriesYouWantToKeepTogether")}</p>

                  <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center">
                    <Link
                      href="/subscription/plan"
                      className="group flex items-center justify-center gap-3 rounded-full border border-white/10 bg-subprimary px-5 py-3 text-sm font-medium text-secondary transition hover:bg-subprimary"
                    >{featureText("explorePremium")}</Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* FOOTER */}
          {isPaid && !nearingExpiry && (
            <div className="mt-7 flex flex-col gap-2 text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
              <p className="text-[9px] text-description">{featureText("duonearGivesYouMoreRoomForTheMomentsThatMatter")}</p>

              <div className="flex items-center justify-center gap-2 text-[8px] uppercase tracking-[0.14em] text-description">
                <span className="size-1 rounded-full bg-pink-300" />{featureText("privateForTwo")}</div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
