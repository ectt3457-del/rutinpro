import { UserAccount } from '../types';
import { calculateHabitStreak, getLastNDays, getTodayKey } from './date';

export interface CoachActionItem {
  id: string;
  priority: 'Kritik' | 'Öncelikli' | 'Tavsiye';
  title: string;
  detail: string;
  targetModule: 'dashboard' | 'nutrition' | 'workout' | 'focus';
}

export interface DailyCoachBriefing {
  score: number;
  verdict: string;
  headline: string;
  actions: CoachActionItem[];
  source: 'gemini' | 'local';
}

export interface UserStatsSnapshot {
  tarih: string;
  kullaniciAdi: string;
  seviye: number;
  toplamXp: number;
  aliskanliklar: {
    bugunTamamlanan: number;
    toplam: number;
    yuzde: number;
    seriGun: number;
    tamamlananlar: string[];
    bekleyenler: string[];
    son30GunToplamIsaretleme: number;
  };
  suTuketimi: {
    bugunMl: number;
    hedefMl: number;
    yuzde: number;
  };
  beslenme: {
    bugunKalori: number;
    hedefKalori: number;
    proteinGram: number;
    hedefProteinGram: number;
    karbonhidratGram: number;
    yagGram: number;
    ogunSayisi: number;
    bugunkuOgunler: string[];
  };
  odaklanma: {
    bugunDakika: number;
    bugunOturumSayisi: number;
    son7GunDakika: number;
  };
  antrenmanVeFizik: {
    toplamAntrenmanSayisi: number;
    sonAntrenman: string | null;
    guncelKiloKg: number | null;
    kiloDegisimiKg: number | null;
  };
  durusVeMeydanOkuma: {
    bugunDurusKontrolu: number;
    aktifMeydanOkumaIlerleme: Array<{ baslik: string; gun: number; hedefGun: number }>;
  };
  haftalikDisiplinPuaniOrtalamasi: number;
}

export function computeDailyScore(user: UserAccount): number {
  const today = getTodayKey();
  const totalHabits = user.habits.length;
  const doneHabits = user.habitLogs[today]?.length ?? 0;
  const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

  const waterMl = user.waterMlByDate[today] ?? 0;
  const waterTarget = user.settings.waterTargetMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / waterTarget) * 100));

  const meals = user.mealsByDate[today] ?? [];
  const todayFocusMin = user.focusSessions
    .filter((f) => f.date === today)
    .reduce((s, f) => s + f.minutes, 0);
  const todayWorkouts = user.workoutLogs.filter((w) => w.date === today).length;

  return Math.min(
    100,
    Math.round(
      habitPct * 0.35 +
        waterPct * 0.2 +
        Math.min(100, (todayFocusMin / 50) * 100) * 0.25 +
        (meals.length > 0 ? 10 : 0) +
        (todayWorkouts > 0 ? 10 : 0)
    )
  );
}

export function buildUserStatsSnapshot(user: UserAccount): UserStatsSnapshot {
  const today = getTodayKey();
  const doneIds = user.habitLogs[today] ?? [];
  const totalHabits = user.habits.length;
  const habitPct = totalHabits > 0 ? Math.round((doneIds.length / totalHabits) * 100) : 0;
  const streak = calculateHabitStreak(user.habitLogs, totalHabits);

  const completedNames = user.habits
    .filter((h) => doneIds.includes(h.id))
    .map((h) => h.title);
  const pendingNames = user.habits
    .filter((h) => !doneIds.includes(h.id))
    .map((h) => h.title);

  const last30 = getLastNDays(30);
  const total30Completions = last30.reduce(
    (sum, d) => sum + (user.habitLogs[d]?.length ?? 0),
    0
  );

  const waterMl = user.waterMlByDate[today] ?? 0;
  const waterTarget = user.settings.waterTargetMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / waterTarget) * 100));

  const meals = user.mealsByDate[today] ?? [];
  const totalCal = meals.reduce((s, m) => s + m.calories, 0);
  const totalProt = meals.reduce((s, m) => s + m.protein, 0);
  const totalCarb = meals.reduce((s, m) => s + m.carbs, 0);
  const totalFat = meals.reduce((s, m) => s + m.fat, 0);

  const last7 = getLastNDays(7);
  const todayFocusSessions = user.focusSessions.filter((f) => f.date === today);
  const todayFocusMin = todayFocusSessions.reduce((s, f) => s + f.minutes, 0);
  const weekFocusMin = user.focusSessions
    .filter((f) => last7.includes(f.date))
    .reduce((s, f) => s + f.minutes, 0);

  const sortedWeights = [...user.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = sortedWeights.length > 0 ? sortedWeights[sortedWeights.length - 1].weightKg : null;
  const firstWeight = sortedWeights.length > 0 ? sortedWeights[0].weightKg : null;
  const weightDelta =
    latestWeight !== null && firstWeight !== null
      ? Number((latestWeight - firstWeight).toFixed(1))
      : null;

  const weeklyAvgScore = Math.round(
    last7.reduce((sum, day) => {
      const hDone = user.habitLogs[day]?.length ?? 0;
      const hTot = Math.max(1, user.habits.length);
      const wMl = user.waterMlByDate[day] ?? 0;
      const fMin = user.focusSessions
        .filter((f) => f.date === day)
        .reduce((s, f) => s + f.minutes, 0);
      const dayScore = Math.min(
        100,
        Math.round(
          (hDone / hTot) * 50 +
            Math.min(1, wMl / Math.max(1, waterTarget)) * 25 +
            Math.min(1, fMin / 25) * 25
        )
      );
      return sum + dayScore;
    }, 0) / 7
  );

  return {
    tarih: today,
    kullaniciAdi: user.name,
    seviye: Math.floor(user.xp / 250) + 1,
    toplamXp: user.xp,
    aliskanliklar: {
      bugunTamamlanan: doneIds.length,
      toplam: totalHabits,
      yuzde: habitPct,
      seriGun: streak,
      tamamlananlar: completedNames,
      bekleyenler: pendingNames,
      son30GunToplamIsaretleme: total30Completions,
    },
    suTuketimi: {
      bugunMl: waterMl,
      hedefMl: waterTarget,
      yuzde: waterPct,
    },
    beslenme: {
      bugunKalori: totalCal,
      hedefKalori: user.settings.dailyCalorieTarget,
      proteinGram: totalProt,
      hedefProteinGram: user.settings.proteinTarget,
      karbonhidratGram: totalCarb,
      yagGram: totalFat,
      ogunSayisi: meals.length,
      bugunkuOgunler: meals.map((m) => `${m.name} (${m.calories} kcal)`),
    },
    odaklanma: {
      bugunDakika: todayFocusMin,
      bugunOturumSayisi: todayFocusSessions.length,
      son7GunDakika: weekFocusMin,
    },
    antrenmanVeFizik: {
      toplamAntrenmanSayisi: user.workoutLogs.length,
      sonAntrenman: user.workoutLogs[0]
        ? `${user.workoutLogs[0].routineName} (${user.workoutLogs[0].date})`
        : null,
      guncelKiloKg: latestWeight,
      kiloDegisimiKg: weightDelta,
    },
    durusVeMeydanOkuma: {
      bugunDurusKontrolu: user.postureChecksByDate[today] ?? 0,
      aktifMeydanOkumaIlerleme: user.challenges.map((ch) => ({
        baslik: ch.title,
        gun: ch.completedDates.length,
        hedefGun: ch.targetDays,
      })),
    },
    haftalikDisiplinPuaniOrtalamasi: weeklyAvgScore,
  };
}

export async function fetchAiCoachStatus(): Promise<{
  configured: boolean;
  model: string;
}> {
  const res = await fetch('/api/coach', { method: 'GET' });
  if (!res.ok) {
    return { configured: false, model: 'gemini-4-hydrogen' };
  }
  const data = (await res.json()) as { configured?: boolean; model?: string };
  return {
    configured: Boolean(data.configured),
    model: data.model ?? 'gemini-4-hydrogen',
  };
}

export async function verifyAiCoachConnection(): Promise<{
  ok: boolean;
  message: string;
  model?: string;
}> {
  const res = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'verify' }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    model?: string;
    reply?: string;
    error?: string;
  };
  if (!res.ok || !data.ok) {
    return {
      ok: false,
      message: data.error ?? 'API doğrulaması başarısız oldu.',
    };
  }
  return {
    ok: true,
    model: data.model ?? 'gemini-4-hydrogen',
    message: `Gemini API bağlantısı aktif (${data.model ?? 'gemini-4-hydrogen'}) — Koç canlı istatistiklerine erişebiliyor.`,
  };
}

export async function fetchLiveAiBriefing(user: UserAccount): Promise<{
  ok: true;
  briefing: DailyCoachBriefing;
} | { ok: false; error: string }> {
  const snapshot = buildUserStatsSnapshot(user);
  const res = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'briefing',
      statsSummary: snapshot,
    }),
  });
  const data = (await res.json()) as {
    ok?: boolean;
    error?: string;
    briefing?: {
      headline?: string;
      verdict?: string;
      actions?: Array<{
        priority?: string;
        title?: string;
        detail?: string;
        targetModule?: string;
      }>;
    };
  };
  if (!res.ok || !data.ok || !data.briefing) {
    return { ok: false, error: data.error ?? 'AI koç değerlendirmesi alınamadı.' };
  }

  const normalizedActions: CoachActionItem[] = (data.briefing.actions ?? [])
    .slice(0, 3)
    .map((a, idx) => {
      const p =
        a.priority === 'Kritik' || a.priority === 'Öncelikli' || a.priority === 'Tavsiye'
          ? a.priority
          : 'Öncelikli';
      const mod =
        a.targetModule === 'dashboard' ||
        a.targetModule === 'nutrition' ||
        a.targetModule === 'workout' ||
        a.targetModule === 'focus'
          ? a.targetModule
          : 'dashboard';
      return {
        id: `ai_act_${idx}`,
        priority: p,
        title: a.title ?? 'Aksiyon',
        detail: a.detail ?? '',
        targetModule: mod,
      };
    });

  return {
    ok: true,
    briefing: {
      score: computeDailyScore(user),
      headline: data.briefing.headline ?? 'Günlük Performans Özeti',
      verdict: data.briefing.verdict ?? '',
      actions: normalizedActions,
      source: 'gemini',
    },
  };
}

export async function askLiveAiCoach(
  user: UserAccount,
  question: string
): Promise<{ ok: true; answer: string } | { ok: false; error: string }> {
  const snapshot = buildUserStatsSnapshot(user);
  const res = await fetch('/api/coach', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'chat',
      statsSummary: snapshot,
      question,
      history: user.coachHistory.slice(-6).map((m) => ({ role: m.role, text: m.text })),
    }),
  });
  const data = (await res.json()) as { ok?: boolean; answer?: string; error?: string };
  if (!res.ok || !data.ok || !data.answer) {
    return { ok: false, error: data.error ?? 'AI koç yanıt üretemedi.' };
  }
  return { ok: true, answer: data.answer };
}

export function generateLocalCoachBriefing(user: UserAccount): DailyCoachBriefing {
  const today = getTodayKey();
  const totalHabits = user.habits.length;
  const doneHabits = user.habitLogs[today]?.length ?? 0;
  const habitPct = totalHabits > 0 ? Math.round((doneHabits / totalHabits) * 100) : 0;

  const waterMl = user.waterMlByDate[today] ?? 0;
  const waterTarget = user.settings.waterTargetMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / waterTarget) * 100));

  const meals = user.mealsByDate[today] ?? [];
  const totalCal = meals.reduce((s, m) => s + m.calories, 0);
  const totalProtein = meals.reduce((s, m) => s + m.protein, 0);
  const proteinTarget = user.settings.proteinTarget || 140;

  const todayFocusMin = user.focusSessions
    .filter((f) => f.date === today)
    .reduce((s, f) => s + f.minutes, 0);

  const streak = calculateHabitStreak(user.habitLogs, totalHabits);
  const score = computeDailyScore(user);

  let headline = 'Disiplin seviyen henüz ısınma aşamasında.';
  let verdict =
    'Bahanelere yer yok. Bugünkü verilerin gösteriyor ki potansiyelinin altında kalıyorsun; şimdi ilk somut adımı at.';

  if (score >= 80) {
    headline = 'Elit seviye ivme yakaladın. Temponu bozma.';
    verdict = `Bugün %${habitPct} alışkanlık tamamlama ve ${streak} günlük seri ile üst düzey istikrar gösteriyorsun. Bu ritmi akşam saatlerine kadar koru.`;
  } else if (score >= 50) {
    headline = 'Sağlam ilerliyorsun ama açıkların var.';
    verdict = `Alışkanlıklarda %${habitPct}, suda %${waterPct} seviyesindesin. Günü ortalama kapatmak yerine eksik halkaları tamamla.`;
  }

  const actions: CoachActionItem[] = [];

  if (waterPct < 70) {
    actions.push({
      id: 'act-water',
      priority: 'Kritik',
      title: `Hemen ${Math.max(250, waterTarget - waterMl)} ml Su Açığını Kapat`,
      detail: `Şu ana kadar ${waterMl} ml içtin. Hidrasyon düşüşü odaklanmayı ve metabolik performansı doğrudan etkiler.`,
      targetModule: 'dashboard',
    });
  }

  if (habitPct < 100 && totalHabits > 0) {
    actions.push({
      id: 'act-habit',
      priority: 'Öncelikli',
      title: `Kalan ${totalHabits - doneHabits} Alışkanlığı Tamamla`,
      detail: `Zinciri kırmamak için (${streak} gün) en az zorlandığın maddeden hemen başla.`,
      targetModule: 'dashboard',
    });
  }

  if (todayFocusMin < 25) {
    actions.push({
      id: 'act-focus',
      priority: 'Öncelikli',
      title: 'En Az 25 Dakikalık Odak Kilidi Başlat',
      detail: 'Bugün henüz derin odaklanma bloğu tamamlamadın. Sosyal medyayı kilitleyip tek bir işe odaklan.',
      targetModule: 'focus',
    });
  }

  if (totalProtein < proteinTarget * 0.6) {
    actions.push({
      id: 'act-protein',
      priority: 'Tavsiye',
      title: 'Protein Hedefini Yakala',
      detail: `Bugün ${totalProtein}g / ${proteinTarget}g protein aldın (${totalCal} kcal). Sonraki öğünü yüksek proteinli seç.`,
      targetModule: 'nutrition',
    });
  }

  if (actions.length === 0) {
    actions.push({
      id: 'act-workout',
      priority: 'Tavsiye',
      title: 'Ekstra Antrenman veya Mobilite Ekle',
      detail: 'Ana hedeflerin tamamlandı. Yarınki seriyi garantilemek için hafif esneme ve ağırlık kaydı yap.',
      targetModule: 'workout',
    });
  }

  return {
    score,
    verdict,
    headline,
    actions: actions.slice(0, 3),
    source: 'local',
  };
}
