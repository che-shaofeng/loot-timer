"use client";

import { Countdown } from "@/components/Countdown";
import { formatDuration, isOnCooldown } from "@/lib/utils";
import type { LootPoint } from "@/lib/types";

export function LootPointCard({
  point,
  now,
  onLoot,
  onEdit,
  onDelete,
  busy,
}: {
  point: LootPoint;
  now: number | null;
  onLoot: (id: string) => void;
  onEdit: (point: LootPoint) => void;
  onDelete: (id: string) => void;
  busy?: boolean;
}) {
  const cooling =
    point.looted_at != null &&
    (now == null || isOnCooldown(point.looted_at, point.duration_seconds, now));
  const looterName = point.looter?.display_name;

  return (
    <article
      className={`panel overflow-hidden transition ${
        cooling
          ? "border-cool/50 shadow-[inset_0_0_0_1px_rgba(196,71,58,0.25)]"
          : "border-ok/40 shadow-[inset_0_0_0_1px_rgba(61,154,106,0.2)]"
      }`}
    >
      <button
        type="button"
        disabled={busy || cooling}
        onClick={() => onLoot(point.id)}
        className={`flex w-full flex-col items-start gap-2 px-4 py-5 text-left transition ${
          cooling
            ? "bg-gradient-to-br from-cool-deep/70 to-panel cursor-not-allowed"
            : "bg-gradient-to-br from-ok-deep/80 to-panel hover:brightness-110"
        }`}
      >
        <div className="flex w-full items-start justify-between gap-3">
          <h3 className="text-lg font-semibold">{point.name}</h3>
          <span
            className={`rounded-md px-2 py-1 text-xs font-medium ${
              cooling ? "bg-cool/30 text-[#ffd0cb]" : "bg-ok/25 text-[#b8f0d0]"
            }`}
          >
            {cooling ? "冷却中" : "可摸"}
          </span>
        </div>

        {cooling ? (
          <div className="text-3xl font-semibold text-[#ffd7d2]">
            <Countdown lootedAt={point.looted_at} durationSeconds={point.duration_seconds} now={now} />
          </div>
        ) : (
          <p className="text-sm text-[#c9f0d9]">点击标记已摸，开始倒计时</p>
        )}

        <p className="text-xs text-muted">
          刷新时长 {formatDuration(point.duration_seconds)}
          {looterName ? ` · 最近：${looterName}` : ""}
        </p>
      </button>

      <div className="flex gap-2 border-t border-line/70 px-3 py-2">
        <button
          type="button"
          className="btn btn-ghost flex-1 py-1.5 text-sm"
          onClick={() => onEdit(point)}
          disabled={busy}
        >
          编辑
        </button>
        <button
          type="button"
          className="btn btn-danger flex-1 py-1.5 text-sm"
          onClick={() => onDelete(point.id)}
          disabled={busy}
        >
          删除
        </button>
      </div>
    </article>
  );
}
