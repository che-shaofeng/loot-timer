"use client";

import { formatDuration, remainingSeconds } from "@/lib/utils";

export function Countdown({
  lootedAt,
  durationSeconds,
  now,
}: {
  lootedAt: string | null;
  durationSeconds: number;
  now: number | null;
}) {
  if (now == null) {
    return <span className="font-mono tabular-nums tracking-wider">--:--</span>;
  }

  const left = remainingSeconds(lootedAt, durationSeconds, now);
  return <span className="font-mono tabular-nums tracking-wider">{formatDuration(left)}</span>;
}
