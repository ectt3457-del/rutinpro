export function toDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function getLastNDays(n: number): string[] {
  const days: string[] = [];
  const today = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    days.push(toDateKey(d));
  }
  return days;
}

export function formatShortTurkishDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export function formatRemainingPlanTime(expiresAt: number | null): string {
  if (!expiresAt) return '';
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'Süresi doldu';
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  return `${days} gün ${hours} saat kaldı`;
}

export function calculateHabitStreak(habitLogs: Record<string, string[]>, totalHabits: number): number {
  if (totalHabits === 0) return 0;
  let streak = 0;
  const today = new Date();
  const todayKey = toDateKey(today);
  const todayDone = (habitLogs[todayKey]?.length ?? 0) > 0;

  for (let offset = todayDone ? 0 : 1; offset < 365; offset++) {
    const d = new Date(today);
    d.setDate(today.getDate() - offset);
    const key = toDateKey(d);
    const completed = habitLogs[key]?.length ?? 0;
    if (completed > 0) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}
