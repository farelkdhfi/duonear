"use client";

import { useEffect } from "react";
import { useAddScreenTime } from "../queries";

const HEARTBEAT_INTERVAL_MS = 30_000;
const MAX_HEARTBEAT_SECONDS = 60;

export function ScreenTimeTracker() {
  const { mutate: addTime } = useAddScreenTime();

  useEffect(() => {
    let visibleSince: number | null =
      document.visibilityState === "visible"
        ? Date.now()
        : null;

    let accumulatedMs = 0;

    function accumulateVisibleTime() {
      if (visibleSince === null) return;

      const now = Date.now();

      accumulatedMs += Math.max(
        0,
        now - visibleSince,
      );

      visibleSince = now;
    }

    function handleVisibilityChange() {
      accumulateVisibleTime();

      visibleSince =
        document.visibilityState === "visible"
          ? Date.now()
          : null;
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

    const interval = setInterval(
      sendHeartbeat,
      HEARTBEAT_INTERVAL_MS,
    );

    return () => {
      document.removeEventListener(
        "visibilitychange",
        handleVisibilityChange,
      );

      clearInterval(interval);
    };
  }, [addTime]);

  return null;
}