
"use client";

import { useTranslations, useLocale } from "next-intl";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Crown,
  HeartPlus,
  Loader2,
  Sparkles,
} from "lucide-react";
import {
  useMySubscription,
  useStartTrialManual,
} from "@/features/subscription/queries";
import CheckoutPanel from "@/features/payments/components/checkout-panel";
import type { PaidPlan } from "@/features/payments/types";
import Image from "next/image";
import logo from "@/assets/logo-white.png";

export default function SubscriptionPlanPage() {
  const featureText = useTranslations("featureUi");
  const uiLocale = useLocale();
  const priceLabel = (amount: number) => `Rp ${amount.toLocaleString(uiLocale)}`;

  const PLANS = [
    {
      id: "free",
      name: "DUONEAR Free",
      shortName: "Free",
      price: priceLabel(0),
      oldPrice: null,
      accent: "neutral",
      icon: Sparkles,
      eyebrow: featureText("startTogether"),
      title: featureText("everythingStartsHere"),
      description:
        featureText("aSimpleWayToStayConnectedShareMomentsAndBuildYourRelationshipTogether"),
      features: [
        [featureText("aiDebates"), featureText("3Messages")],
        [featureText("debateRooms"), featureText("limited")],
        [featureText("dailyCheckInMood"), featureText("3EditsDay")],
        [featureText("meetingCountdown"), featureText("1Active")],
        ["LDR Wrapped", featureText("basic")],
      ],
    },
    {
      id: "plus",
      name: "DUONEAR Plus",
      shortName: "Plus",
      price: priceLabel(17999),
      oldPrice: priceLabel(35000),
      accent: "pink",
      icon: HeartPlus,
      eyebrow: featureText("forMoreMoments"),
      title: featureText("moreSpaceForTheTwoOfYou"),
      description:
        featureText("moreRoomForSharedPlansCheckInsCountdownsAndMemories"),
      features: [
        [featureText("aiDebates"), featureText("10MessagesRoom")],
        [featureText("debateRooms"), featureText("10RoomsMonth")],
        [featureText("dailyCheckInMood"), featureText("10EditsDay")],
        [featureText("meetingCountdown"), featureText("upTo3Active")],
        ["LDR Wrapped", featureText("premiumTemplates")],
        [featureText("shareCards"), featureText("allTemplates")],
      ],
    },
    {
      id: "pro",
      name: "DUONEAR Pro",
      shortName: "Pro",
      price: priceLabel(25999),
      oldPrice: priceLabel(50000),
      accent: "blue",
      icon: Crown,
      eyebrow: featureText("everythingUnlimited"),
      title: featureText("moreRoomForEverything"),
      description:
        featureText("unlockTheFullDuonearExperienceWithHigherLimitsAndUnlimitedAccess"),
      features: [
        [featureText("aiDebates"), featureText("unlimitedMessages")],
        [featureText("debateRooms"), featureText("unlimited")],
        [featureText("dailyCheckInMood"), featureText("unlimited")],
        [featureText("meetingCountdown"), featureText("unlimited")],
        ["LDR Wrapped", featureText("customTemplates")],
        [featureText("shareCards"), featureText("allTemplates")],
      ],
    },
  ];

  const router = useRouter();

  const [activePlan, setActivePlan] = useState(0);
  const [selectedPlan, setSelectedPlan] = useState<PaidPlan | null>(null);

  const { data: subscription } = useMySubscription();

  const {
    mutate: startTrial,
    isPending: isTrialPending,
    error: trialError,
  } = useStartTrialManual();

  const alreadyUsedTrial = subscription?.has_used_trial ?? false;

  const plan = PLANS[activePlan];
  const Icon = plan.icon;

  function handleStartTrial() {
    startTrial(undefined, {
      onSuccess: () => {
        setTimeout(() => {
          router.push("/subscription");
        }, 1800);
      },
    });
  }

  const error = trialError;

  const isFree = plan.id === "free";
  const isPlus = plan.id === "plus";

  return (
    <main className="h-dvh overflow-y-auto overflow-x-hidden bg-primary">
      <div className="mx-auto flex min-h-full w-full max-w-[1180px] flex-col px-4 py-4 sm:px-8 sm:py-6 lg:px-10">
        {/* HEADER */}
        <header className="flex shrink-0 items-center justify-between">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-2 text-xs font-medium text-secondary transition hover:text-secondary"
          >
            <span className="flex size-8 items-center justify-center rounded-full border border-white/10 bg-subprimary transition group-hover:border-white/20">
              <ArrowLeft size={17} />
            </span>

            <span className="sm:inline">{featureText("back")}</span>
          </button>

          <div className="flex items-center">
            <Image src={logo} alt="DUONEAR" className="size-4" />

            <span className="text-sm font-semibold text-secondary">
              DUONEAR
            </span>
          </div>
        </header>

        {/* MAIN */}
        <section className="relative flex flex-1 items-center justify-center py-5 sm:py-7 lg:py-8">
          {/* AMBIENT */}
          <div className="pointer-events-none absolute left-[8%] top-[8%] size-[260px] rounded-full bg-pink-500/10 blur-[110px]" />

          <div className="pointer-events-none absolute bottom-[5%] right-[5%] size-[300px] rounded-full bg-blue-500/10 blur-[115px]" />

          <div className="relative flex w-full max-w-[1040px] flex-col">
            {selectedPlan ? (
              <CheckoutPanel
                plan={selectedPlan}
                onBack={() => setSelectedPlan(null)}
                onClose={() => router.push("/subscription")}
              />
            ) : (
              <>
                {/* TOP COPY */}
                <div className="mb-4 px-1 sm:mb-5">
                  <div className="hidden items-end justify-between gap-4 sm:flex">
                    <div>
                      <p className="mb-2 text-[9px] font-semibold uppercase tracking-[0.18em] text-description">{featureText("chooseYourPlan")}</p>

                      <h1 className="text-2xl font-semibold tracking-[-0.055em] text-secondary sm:text-3xl">{featureText("pickWhatFitsTheTwoOfYou")}</h1>
                    </div>

                    <div className="hidden text-right sm:block">
                      <p className="text-xs text-description">{featureText("changeAnytime")}</p>

                      <p className="mt-0.5 text-xs text-description">{featureText("noLongTermCommitment")}</p>
                    </div>
                  </div>
                </div>

                {/* PLAN SELECTOR */}
                <div className="mb-4 sm:mb-5">
                  <div className="w-full rounded-full border border-white/10 bg-primary p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.04)] backdrop-blur-sm sm:w-fit">
                    <div className="grid grid-cols-3 gap-1 sm:flex sm:min-w-[390px]">
                      {PLANS.map((item, index) => {
                        const selected = activePlan === index;
                        const itemIsFree = item.id === "free";
                        const itemIsPlus = item.id === "plus";

                        return (
                          <button
                            key={item.id}
                            onClick={() => setActivePlan(index)}
                            className={`relative flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full px-3 py-2 transition-all duration-300 sm:min-h-[48px] sm:px-5 ${
                              selected
                                ? itemIsFree
                                  ? "bg-subprimary text-secondary shadow-sm"
                                  : itemIsPlus
                                    ? "bg-pink-500/15 text-secondary shadow-sm"
                                    : "bg-blue-500/15 text-secondary shadow-sm"
                                : "text-description hover:bg-white/5 hover:text-secondary"
                            }`}
                          >
                            <span className="text-sm font-semibold sm:text-sm">
                              {item.shortName}
                            </span>

                            {item.id === "plus" && (
                              <span
                                className={`rounded-full px-1.5 py-0.5 text-[7px] font-semibold uppercase tracking-[0.08em] ${
                                  selected
                                    ? "bg-pink-500/20 text-pink-300"
                                    : "bg-pink-500/10 text-pink-400"
                                }`}
                              >{featureText("popular")}</span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* PLAN CARD */}
                <div className="relative overflow-hidden rounded-[1.75rem] border border-white/10 bg-primary shadow-[0_30px_100px_rgba(0,0,0,0.07)] sm:rounded-[2rem]">
                  {/* PLAN AMBIENT */}
                  <div
                    className={`pointer-events-none absolute left-[-100px] top-[-100px] size-[320px] rounded-full blur-[110px] ${
                      isFree
                        ? "bg-white/5"
                        : isPlus
                          ? "bg-pink-500/10"
                          : "bg-blue-500/10"
                    }`}
                  />

                  <div className="relative grid lg:grid-cols-[0.9fr_1.1fr]">
                    {/* LEFT */}
                    <div className="flex flex-col p-6 sm:p-8 lg:p-10 xl:p-11">
                      <div>
                        <h2 className="max-w-md text-[2.35rem] font-semibold leading-[0.95] tracking-[-0.065em] text-secondary sm:text-5xl lg:text-[3.35rem]">
                          {plan.title}
                        </h2>

                        <p className="mt-5 max-w-md text-sm leading-6 text-description">
                          {plan.description}
                        </p>
                      </div>

                      {/* PRICE */}
                      <div className="mt-8 border-t border-white/10 pt-6">
                        <div className="flex items-end gap-2">
                          <span className="text-3xl font-semibold text-secondary sm:text-4xl">
                            {plan.price}
                          </span>

                          {!isFree && (
                            <span className="mb-1 text-xs text-description">{featureText("month")}</span>
                          )}
                        </div>

                        {!isFree && (
                          <div className="mt-2 flex items-center gap-2">
                            <span className="text-xs text-description line-through">
                              {plan.oldPrice}
                            </span>

                            <span
                              className={`rounded-full px-2 py-1 text-[8px] font-medium uppercase tracking-[0.08em] ${
                                isPlus
                                  ? "bg-pink-500/10 text-pink-400"
                                  : "bg-blue-500/10 text-blue-400"
                              }`}
                            >{featureText("introPrice")}</span>
                          </div>
                        )}

                        {isFree && (
                          <p className="mt-2 text-xs text-description">{featureText("noPaymentRequired")}</p>
                        )}
                      </div>
                    </div>

                    {/* RIGHT */}
                    <div className="relative m-3 overflow-hidden rounded-[1.4rem] bg-subprimary text-secondary sm:m-4 lg:m-4 lg:ml-0 lg:rounded-[1.65rem]">
                      {/* GLOWS */}
                      <div
                        className={`pointer-events-none absolute right-[-100px] top-[-120px] size-[320px] rounded-full blur-[95px] ${
                          isFree
                            ? "bg-white/5"
                            : isPlus
                              ? "bg-pink-400/15"
                              : "bg-blue-400/15"
                        }`}
                      />

                      <div
                        className={`pointer-events-none absolute bottom-[-130px] left-[-100px] size-[320px] rounded-full blur-[95px] ${
                          isFree
                            ? "bg-neutral-400/5"
                            : isPlus
                              ? "bg-blue-400/10"
                              : "bg-pink-400/10"
                        }`}
                      />

                      <div className="relative flex h-full flex-col p-6 sm:p-8 lg:p-9">
                        {/* HEADER */}
                        <div className="flex items-start justify-between gap-5">
                          <div>
                            <div className="flex items-center gap-2">
                              <Icon
                                size={14}
                                className={
                                  isFree
                                    ? "text-description"
                                    : isPlus
                                      ? "text-pink-200"
                                      : "text-blue-200"
                                }
                              />

                              <p className="text-[9px] font-medium uppercase tracking-[0.18em] text-description">
                                {plan.name}
                              </p>
                            </div>

                            <h3 className="mt-3 text-xl font-semibold tracking-[-0.045em] sm:text-2xl">{featureText("whatSIncluded")}</h3>
                          </div>

                          <div
                            className={`flex size-9 shrink-0 items-center justify-center rounded-full border bg-white/[0.05] ${
                              isFree
                                ? "border-white/10"
                                : isPlus
                                  ? "border-pink-200/10"
                                  : "border-blue-200/10"
                            }`}
                          >
                            <Sparkles
                              size={13}
                              className={
                                isFree
                                  ? "text-description"
                                  : isPlus
                                    ? "text-pink-200"
                                    : "text-blue-200"
                              }
                            />
                          </div>
                        </div>

                        {/* FEATURES */}
                        <div className="mt-7 space-y-4 sm:mt-8 sm:space-y-5">
                          {plan.features.map(([label, detail]) => (
                            <div
                              key={label}
                              className="flex items-center justify-between gap-4"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div
                                  className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                                    isFree
                                      ? "bg-white/5 text-description"
                                      : isPlus
                                        ? "bg-pink-300/10 text-pink-200"
                                        : "bg-blue-300/10 text-blue-200"
                                  }`}
                                >
                                  <Check size={11} strokeWidth={1.8} />
                                </div>

                                <span className="truncate text-xs text-secondary">
                                  {label}
                                </span>
                              </div>

                              <span
                                className={`shrink-0 text-[9px] ${
                                  isFree
                                    ? "text-description"
                                    : isPlus
                                      ? "text-pink-200/75"
                                      : "text-blue-200/75"
                                }`}
                              >
                                {detail}
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* ERROR */}
                        {error && (
                          <p className="mt-5 text-center text-[10px] text-rose-300">
                            {featureText(error.message.includes("Trial sudah pernah digunakan") ? "trialErrorUsed" : "trialErrorUnknown")}
                          </p>
                        )}

                        {/* CTA */}
                        <div className="mt-7 border-t border-white/10 pt-5 sm:mt-auto sm:pt-7">
                          {isPlus && !alreadyUsedTrial && (
                            <button
                              onClick={handleStartTrial}
                              disabled={isTrialPending}
                              className="mb-3 flex w-full items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.05] px-5 py-3.5 text-sm font-medium text-secondary transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isTrialPending ? (
                                <>
                                  <Loader2
                                    size={14}
                                    className="animate-spin"
                                  />{featureText("activatingTrial")}</>
                              ) : (
                                <>
                                  <Sparkles size={14} />{featureText("tryPlusFreeFor3Days")}</>
                              )}
                            </button>
                          )}

                          {isFree ? (
                            <button
                              onClick={() => router.push("/subscription")}
                              className="group flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-3.5 text-sm font-medium text-secondary transition hover:-translate-y-0.5 hover:bg-white/[0.1]"
                            >{featureText("freePlan")}</button>
                          ) : (
                            <button
                              onClick={() =>
                                setSelectedPlan(plan.id as PaidPlan)
                              }
                              className="group flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-primary px-5 py-3.5 text-sm font-medium text-secondary transition hover:-translate-y-0.5 hover:bg-primary"
                            >{featureText("choose")}{" "}{plan.name}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* MOBILE HELPER */}
                <p className="mt-3 text-center text-[10px] text-description sm:hidden">{featureText("chooseAPlanToSeeItsDetailsAndPrice")}</p>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
