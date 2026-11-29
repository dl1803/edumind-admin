const SECONDS_PATTERN = /^(\d+)s$/i;
const CLOCK_PATTERN = /^(?:(\d+):)?([0-5]?\d):([0-5]\d)$/;

export function parseTriggerTimestamp(value: string): number | null {
  const text = value.trim();
  const secondsMatch = SECONDS_PATTERN.exec(text);
  if (secondsMatch) return Number(secondsMatch[1]);
  const clockMatch = CLOCK_PATTERN.exec(text);
  if (!clockMatch) return null;
  const hours = clockMatch[1] ? Number(clockMatch[1]) : 0;
  return hours * 3600 + Number(clockMatch[2]) * 60 + Number(clockMatch[3]);
}

export function formatTriggerTimestamp(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${pad(minutes)}:${pad(secs)}`;
}
