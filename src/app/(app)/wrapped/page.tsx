"use client";

import { useTranslations } from "next-intl";
import { Sparkles } from "lucide-react";

import { useMyRelationshipDetails } from "@/features/relationship/queries";
import { WrappedGenerator } from "@/features/wrapped/components/wrapped-generator";
import HeaderWithoutShell from "@/components/layout/header-without-shell";

export default function WrappedPage() {
  const featureText = useTranslations("featureUi");

  const { data: relationshipDetails, isLoading } =
    useMyRelationshipDetails();

  if (isLoading) {
    return (
      <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4">
        <div className="pointer-events-none absolute -left-32 top-20 size-80 rounded-full bg-pink-200/20 blur-[120px]" />

        <div className="pointer-events-none absolute -right-32 bottom-20 size-80 rounded-full bg-blue-200/20 blur-[120px]" />

        <div className="relative text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-50 to-blue-50">
            <Sparkles
              size={17}
              strokeWidth={1.8}
              className="animate-pulse text-pink-400"
            />
          </div>

          <p className="mt-3 text-[12px] text-neutral-400">{featureText("preparingYourWrapped")}</p>
        </div>
      </div>
    );
  }

  if (!relationshipDetails) {
    return (
      <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4">
        <div className="pointer-events-none absolute -left-32 top-20 size-80 rounded-full bg-blue-200/20 blur-[120px]" />

        <div className="pointer-events-none absolute -right-32 bottom-20 size-80 rounded-full bg-pink-200/20 blur-[120px]" />

        <div className="relative text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-50 to-blue-50">
            <Sparkles
              size={17}
              strokeWidth={1.8}
              className="text-pink-400"
            />
          </div>

          <h2 className="mt-4 text-base font-semibold tracking-[-0.03em] text-neutral-800">{featureText("connectWithYourPartner")}</h2>

          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-5 text-neutral-400">{featureText("connectYourRelationshipFirstToCreateYourSharedWrapped")}</p>
        </div>
      </div>
    );
  }

  const { relationship } = relationshipDetails;

  if (!relationship.started_at) {
    return (
      <div className="relative flex min-h-[70vh] items-center justify-center overflow-hidden px-4">
        <div className="pointer-events-none absolute -left-32 top-20 size-80 rounded-full bg-pink-200/20 blur-[120px]" />

        <div className="pointer-events-none absolute -right-32 bottom-20 size-80 rounded-full bg-blue-200/20 blur-[120px]" />

        <div className="relative text-center">
          <div className="mx-auto flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-pink-50 to-blue-50">
            <Sparkles
              size={17}
              strokeWidth={1.8}
              className="text-pink-400"
            />
          </div>

          <h2 className="mt-4 text-base font-semibold tracking-[-0.03em] text-neutral-800">{featureText("startYourStory")}</h2>

          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-5 text-neutral-400">{featureText("setYourRelationshipStartDateFirstToCreateYourWrapped")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative overflow-x-hidden p-4">
      <div className="pointer-events-none absolute -left-40 top-20 size-96 rounded-full bg-pink-200/15 blur-[140px]" />

      <div className="pointer-events-none absolute -right-40 bottom-20 size-96 rounded-full bg-blue-200/15 blur-[140px]" />

      <HeaderWithoutShell title="Wrapped" text={featureText("shareTheMoment")} />

      <div className="relative mt-6 sm:mt-8">
        <WrappedGenerator
          relationshipId={relationship.id}
          relationshipName={relationship.name}
          startedAt={relationship.started_at}
        />
      </div>
    </div>
  );
}