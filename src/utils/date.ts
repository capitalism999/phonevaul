const MONTHS_GEN = [
  'января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
  'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря',
];

const pad = (n: number) => String(n).padStart(2, '0');

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** Сколько календарных дней назад (0 — сегодня) */
export function daysAgo(ts: number, now = Date.now()): number {
  return Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000);
}

/** 14:22 */
export function formatTime(ts: number): string {
  const d = new Date(ts);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** «Сегодня» / «Вчера» / «24 ноября» — заголовок группы в истории */
export function dayLabel(ts: number): string {
  const ago = daysAgo(ts);
  if (ago === 0) return 'Сегодня';
  if (ago === 1) return 'Вчера';
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}

/** Короткая метка справа в строке: время сегодня, иначе «вчера» / «24.11» */
export function shortWhen(ts: number): string {
  const ago = daysAgo(ts);
  if (ago === 0) return formatTime(ts);
  if (ago === 1) return 'вчера';
  const d = new Date(ts);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

/** «27 ноября 2026, 14:22» */
export function fullDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]} ${d.getFullYear()}, ${formatTime(ts)}`;
}
