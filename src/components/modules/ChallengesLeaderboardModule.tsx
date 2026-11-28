import React from 'react';
import { Award, CheckCircle2, Flame, Medal, Trophy } from 'lucide-react';
import { UserAccount } from '../../types';
import { getTodayKey } from '../../utils/date';
import { playSuccessTap } from '../../utils/audio';
import { LockedModuleCard } from '../LockedModuleCard';

interface ChallengesLeaderboardModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onOpenUpgrade: () => void;
}

const RIVAL_PROFILES = [
  { id: 'rv-1', name: 'Kaan Demir', title: 'Maraton & Odak', baseXp: 1840 },
  { id: 'rv-2', name: 'Selin Kaya', title: 'Sabah Rutini Uzmanı', baseXp: 1420 },
  { id: 'rv-3', name: 'Mert Arslan', title: 'Hipertrofi & Makro', baseXp: 960 },
  { id: 'rv-4', name: 'Zeynep Aksoy', title: 'Derin Çalışma', baseXp: 640 },
  { id: 'rv-5', name: 'Barış Yılmaz', title: 'Yeni Başlayan', baseXp: 280 },
];

export const ChallengesLeaderboardModule: React.FC<ChallengesLeaderboardModuleProps> = ({
  user,
  onUpdateUser,
  onOpenUpgrade,
}) => {
  const hasPlus = user.isOwner || user.plan === 'plus';
  const today = getTodayKey();

  if (!hasPlus) {
    return (
      <LockedModuleCard
        title="Meydan Okumalar & Liderlik Tablosu"
        requiredPlan="Plus (Elite)"
        description="XP ve seviye sisteminde rekabet et, haftalık liderlik tablosunda yüksel ve 30 günlük disiplin meydan okumalarını tamamla."
        highlights={[
          'Her alışkanlık, su hedefi, antrenman ve odak bloğunda XP kazanımı',
          'Haftalık canlı sıralama ve seviye rozetleri',
          '30 Günlük Disiplin Meydan Okumaları ve ödül XP’leri',
        ]}
        onUpgradeClick={onOpenUpgrade}
      />
    );
  }

  const level = Math.floor(user.xp / 250) + 1;
  const xpIntoLevel = user.xp % 250;
  const levelPct = Math.round((xpIntoLevel / 250) * 100);

  const leaderboard = [
    ...RIVAL_PROFILES.map((r) => ({ ...r, isSelf: false })),
    {
      id: user.id,
      name: `${user.name} (Sen)`,
      title: user.isOwner ? 'Kurucu (OWNER)' : `Seviye ${level} Üye`,
      baseXp: user.xp,
      isSelf: true,
    },
  ].sort((a, b) => b.baseXp - a.baseXp);

  const toggleChallengeToday = (challengeId: string) => {
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => {
      let earned = 0;
      const nextChallenges = prev.challenges.map((ch) => {
        if (ch.id !== challengeId) return ch;
        if (ch.completedDates.includes(today)) return ch;
        const nextDates = [...ch.completedDates, today];
        earned = 35 + (nextDates.length === ch.targetDays ? ch.rewardXp : 0);
        return { ...ch, completedDates: nextDates };
      });
      return {
        ...prev,
        xp: prev.xp + earned,
        challenges: nextChallenges,
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Level Banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-400">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-semibold text-amber-500">Seviye & Deneyim Sistemi</p>
              <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                Seviye {level} · {user.xp} XP
              </h2>
            </div>
          </div>
          <div className="sm:w-72">
            <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
              <span>Sonraki Seviye</span>
              <span className="font-mono tabular-nums">{xpIntoLevel} / 250 XP</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-400 transition-all duration-300"
                style={{ width: `${levelPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 30-Day Challenges */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center gap-2.5">
            <Flame className="h-5 w-5 text-emerald-500" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              30 Günlük Disiplin Meydan Okumaları
            </h2>
          </div>

          <div className="mt-5 space-y-4">
            {user.challenges.map((ch) => {
              const doneToday = ch.completedDates.includes(today);
              const progress = ch.completedDates.length;
              const pct = Math.min(100, Math.round((progress / ch.targetDays) * 100));

              return (
                <div
                  key={ch.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {ch.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {ch.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={doneToday}
                      onClick={() => toggleChallengeToday(ch.id)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                        doneToday
                          ? 'bg-emerald-500/15 text-emerald-500 cursor-default'
                          : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                      }`}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      {doneToday ? 'Bugün Tamamlandı' : 'Bugünü İşaretle (+35 XP)'}
                    </button>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-xs font-mono text-slate-500 mb-1 tabular-nums">
                      <span>
                        {progress} / {ch.targetDays} Gün
                      </span>
                      <span>Ödül: +{ch.rewardXp} XP</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Weekly Leaderboard */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Haftalık Liderlik Tablosu
            </h2>
          </div>

          <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
            {leaderboard.map((row, idx) => (
              <div
                key={row.id}
                className={`py-3 px-3 rounded-xl flex items-center justify-between gap-3 ${
                  row.isSelf ? 'bg-emerald-500/10 border border-emerald-500/30 my-1' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-sm font-bold w-6 text-center tabular-nums text-slate-500">
                    {idx === 0 ? (
                      <Medal className="h-4 w-4 text-amber-400 mx-auto" />
                    ) : (
                      `#${idx + 1}`
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm font-bold truncate ${
                        row.isSelf
                          ? 'text-emerald-600 dark:text-emerald-300'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {row.name}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{row.title}</p>
                  </div>
                </div>
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-white tabular-nums shrink-0">
                  {row.baseXp} XP
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
