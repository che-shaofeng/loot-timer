export function generateInviteCode(length = 6): string {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < length; i += 1) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return code;
}

export function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function getAvailableAt(
  lootedAt: string | null,
  durationSeconds: number,
): Date | null {
  if (!lootedAt) return null;
  return new Date(new Date(lootedAt).getTime() + durationSeconds * 1000);
}

export function isOnCooldown(
  lootedAt: string | null,
  durationSeconds: number,
  now = Date.now(),
): boolean {
  const availableAt = getAvailableAt(lootedAt, durationSeconds);
  if (!availableAt) return false;
  return availableAt.getTime() > now;
}

export function remainingSeconds(
  lootedAt: string | null,
  durationSeconds: number,
  now = Date.now(),
): number {
  const availableAt = getAvailableAt(lootedAt, durationSeconds);
  if (!availableAt) return 0;
  return Math.max(0, Math.ceil((availableAt.getTime() - now) / 1000));
}

export function durationPresets() {
  return [
    { label: "15 分钟", seconds: 15 * 60 },
    { label: "30 分钟", seconds: 30 * 60 },
    { label: "1 小时", seconds: 60 * 60 },
    { label: "2 小时", seconds: 2 * 60 * 60 },
    { label: "4 小时", seconds: 4 * 60 * 60 },
  ] as const;
}
