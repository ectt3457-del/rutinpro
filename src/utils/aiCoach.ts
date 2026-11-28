import { UserAccount } from '../types';
import { calculateHabitStreak, getTodayKey } from './date';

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
}

export function generateDailyCoachBriefing(user: UserAccount): DailyCoachBriefing {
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

  const todayWorkouts = user.workoutLogs.filter((w) => w.date === today).length;
  const streak = calculateHabitStreak(user.habitLogs, totalHabits);

  const score = Math.min(
    100,
    Math.round(
      habitPct * 0.35 +
        waterPct * 0.2 +
        Math.min(100, (todayFocusMin / 50) * 100) * 0.25 +
        (meals.length > 0 ? 10 : 0) +
        (todayWorkouts > 0 ? 10 : 0)
    )
  );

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
      detail: `Şu ana kadar ${waterMl} ml içtin. Hidrasyon düşüşü odaklanmayı ve metabolik performansı doğrudan %20 düşürür.`,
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
  };
}

export function answerCoachQuestion(user: UserAccount, question: string): string {
  const q = question.toLowerCase();
  const today = getTodayKey();
  const doneHabits = user.habitLogs[today]?.length ?? 0;
  const totalHabits = user.habits.length;
  const waterMl = user.waterMlByDate[today] ?? 0;
  const meals = user.mealsByDate[today] ?? [];
  const calories = meals.reduce((s, m) => s + m.calories, 0);
  const protein = meals.reduce((s, m) => s + m.protein, 0);
  const focusMin = user.focusSessions
    .filter((f) => f.date === today)
    .reduce((s, f) => s + f.minutes, 0);

  if (q.includes('durum') || q.includes('analiz') || q.includes('bugün')) {
    return `Bugünkü net tablon: ${doneHabits}/${totalHabits} alışkanlık tamamlandı, ${waterMl} ml su içildi, ${calories} kcal (${protein}g protein) alındı ve ${focusMin} dakika derin odaklanma yapıldı. ${
      doneHabits < totalHabits
        ? 'Önceliğin kalan alışkanlıkları 1 saat içinde bitirmek olmalı.'
        : 'Alışkanlıklarını bitirmişsin, şimdi odak veya antrenman hacmini artırabilirsin.'
    }`;
  }

  if (q.includes('odak') || q.includes('dikkat') || q.includes('telefon')) {
    return `Odaklanamıyorsan karar yorgunluğu yaşıyorsundur. Bugün ${focusMin} dk odaklandın. Hemen "Derin Odaklanma" sekmesine geç, Instagram ve TikTok'u kilitle, 25 dakikalık tek bir blok aç ve bitene kadar yerinden kalkma. Su seviyen ${waterMl} ml olduğu için masana 1 bardak su al.`;
  }

  if (q.includes('beslen') || q.includes('akşam') || q.includes('kalori') || q.includes('yemek')) {
    const remCal = Math.max(0, user.settings.dailyCalorieTarget - calories);
    const remProt = Math.max(0, user.settings.proteinTarget - protein);
    return `Bugün şu ana kadar ${calories} kcal ve ${protein}g protein aldın. Kalan bütçen yaklaşık ${remCal} kcal ve ${remProt}g protein. Akşam öğününde 180g ızgara tavuk veya somon yanında bol yeşil salata tercih ederek makro dengeni kusursuz kapatabilirsin.`;
  }

  if (q.includes('motivasyon') || q.includes('yorgun') || q.includes('isteksiz')) {
    return `Motivasyon geçicidir, sistem kalıcıdır. Şu an Seviye ${Math.floor(user.xp / 250) + 1} (${user.xp} XP) konumundasın. Büyük hedefleri düşünmeyi bırak; sadece 5 dakika kuralını uygula: tek bir alışkanlığı işaretle ya da +250 ml su iç. İvme hareketle başlar.`;
  }

  return `Verilerine göre (${doneHabits}/${totalHabits} alışkanlık, ${waterMl} ml su, ${focusMin} dk odak) en yüksek etkiyi yaratacak hamle: sıradaki 25 dakikayı tek bir önceliğe ayırıp tamamlandı işaretini basmak. Hangi modülde ilerlemek istediğini seç ve hemen başla.`;
}
