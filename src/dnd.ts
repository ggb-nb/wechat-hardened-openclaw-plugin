/**
 * DND window — pure port of features.py is_dnd_now() (Batch 1 target).
 * Wall-clock hours in Asia/Shanghai. Default 23:00–07:00.
 * `now` is a Date; callers must pass a Shanghai wall-clock time or
 * a Date already converted to Asia/Shanghai (the Gateway runs in the
 * host timezone — see PORTING-PLAN.md §5 for the timezone risk).
 */
export const DND_START_HOUR = 23;
export const DND_END_HOUR = 7;

export function isDndNow(now: Date = new Date(), startHour = DND_START_HOUR, endHour = DND_END_HOUR): boolean {
  const h = now.getHours();
  return h >= startHour || h < endHour;
}
