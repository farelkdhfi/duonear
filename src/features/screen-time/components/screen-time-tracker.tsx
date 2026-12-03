"use client";

import { useEffect } from "react";
import { useAddScreenTime } from "../queries";

const HEARTBEAT_INTERVAL_MS = 30_000;
const MAX_HEARTBEAT_SECONDS = 60;
const LOCK_NAME = "duonear:screen-time-tracker";

export function ScreenTimeTracker() {
  const { mutate: addTime } = useAddScreenTime();

  useEffect(() => {
    const locks = navigator.locks;
    let disposed = false;
    let isLeader = !locks;

    let visibleSince: number | null = null;
    let accumulatedMs = 0;

    let lockController: AbortController | null = null;
    let releaseLock: (() => void) | null = null;

    function accumulateVisibleTime() {
      if (visibleSince === null) return;

      const now = Date.now();

      accumulatedMs += Math.max(
        0,
        now - visibleSince,
      );

      visibleSince = now;
    }

    function startTracking() {
      if (
        disposed ||
        !isLeader ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      if (visibleSince === null) {
        visibleSince = Date.now();
      }
    }

    function stopTracking() {
      accumulateVisibleTime();
      visibleSince = null;
    }

    function requestLeadership() {
      if (!locks) {
        startTracking();
        return;
      }

      if (
        disposed ||
        lockController ||
        document.visibilityState !== "visible"
      ) {
        return;
      }

      const controller = new AbortController();
      lockController = controller;

      void locks.request(
        LOCK_NAME,
        {
          mode: "exclusive",
          signal: controller.signal,
        },
        async () => {
          if (
            disposed ||
            controller.signal.aborted ||
            document.visibilityState !== "visible"
          ) {
            return;
          }

          isLeader = true;
          startTracking();

          await new Promise<void>((resolve) => {
            releaseLock = resolve;
          });

          stopTracking();
          isLeader = false;
          releaseLock = null;
        },
      )
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            console.warn(
              "Screen time lock unavailable:",
              error,
            );
          }
        })
        .finally(() => {
          if (lockController === controller) {
            lockController = null;
          }
        });
    }

    function releaseLeadership() {
      stopTracking();

      const controller = lockController;
      lockController = null;

      controller?.abort();
      releaseLock?.();
    }

    function handleVisibilityChange() {
      if (document.visibilityState === "visible") {
        requestLeadership();
      } else {
        releaseLeadership();
      }
    }

    function sendHeartbeat() {
      accumulateVisibleTime();

      const seconds = Math.min(
        Math.floor(accumulatedMs / 1000),
        MAX_HEARTBEAT_SECONDS,
      );

      if (seconds <= 0) return;

      accumulatedMs -= seconds * 1000;

      addTime(seconds);
    }

    document.addEventListener(
      "visibilitychange",
      handleVisibilityChange,
    );

    requestLeadership();

    const interval = setInterval(
      sendHeartbeat,
      HEARTBEAT_INTERVAL_MS,
    );

    return () => {
      disposed = true;

      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      clearInterval(interval);
      releaseLeadership();
    };
  }, [addTime]);

  return null;
}