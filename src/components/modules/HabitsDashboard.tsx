import React, { useRef, useState } from 'react';
import {
  Check,
  Droplets,
  Edit3,
  Flame,
  Lock,
  Minus,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Habit, HabitCategory, UserAccount } from '../../types';
import {
  calculateHabitStreak,
  formatShortTurkishDate,
  getLastNDays,
  getTodayKey,
} from '../../utils/date';
import { playSuccessTap } from '../../utils/audio';

interface HabitsDashboardProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onOpenUpgrade: () => void;
}

const CATEGORIES: HabitCategory[] = ['Sağlık', 'Fitness', 'Zihin', 'Üretkenlik'];

export const HabitsDashboard: React.FC<HabitsDashboardProps> = ({
  user,
  onUpdateUser,
  onOpenUpgrade,
}) => {
  const today = getTodayKey();
  const completedToday = user.habitLogs[today] ?? [];
  const totalHabits = user.habits.length;
  const pct = totalHabits > 0 ? Math.round((completedToday.length / totalHabits) * 100) : 0;
  const streak = calculateHabitStreak(user.habitLogs, totalHabits);
  const waterMl = user.waterMlByDate[today] ?? 0;
  const waterTarget = user.settings.waterTargetMl || 2500;
  const waterPct = Math.min(100, Math.round((waterMl / waterTarget) * 100));

  const isFreeLimited = !user.isOwner && user.plan === 'free';
  const canAddMoreHabits = !isFreeLimited || user.habits.length < 3;

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<HabitCategory>('Sağlık');
  const [newTime, setNewTime] = useState('08:00');
  const [formFeedback, setFormFeedback] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<HabitCategory>('Sağlık');
  const [editTime, setEditTime] = useState('08:00');
  const [hoveredDay, setHoveredDay] = useState<{ date: string; count: number } | null>(null);

  const last30Days = getLastNDays(30);

  const handleToggleHabit = (habitId: string) => {
    const isDone = completedToday.includes(habitId);
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => {
      const currentList = prev.habitLogs[today] ?? [];
      const nextList = isDone
        ? currentList.filter((id) => id !== habitId)
        : [...currentList, habitId];
      return {
        ...prev,
        xp: Math.max(0, prev.xp + (isDone ? -25 : 25)),
        habitLogs: {
          ...prev.habitLogs,
          [today]: nextList,
        },
      };
    });
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canAddMoreHabits) {
      setFormFeedback('Standart planda en fazla 3 alışkanlık ekleyebilirsin. Sınırsız ekleme için planını yükselt veya mevcut bir alışkanlığı sil.');
      onOpenUpgrade();
      return;
    }
    const clean = newTitle.trim();
    if (!clean) {
      setFormFeedback('Lütfen eklemek istediğin alışkanlığın adını yaz.');
      inputRef.current?.focus();
      return;
    }
    const item: Habit = {
      id: `hab_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      title: clean,
      category: newCategory,
      targetTime: newTime,
      createdAt: today,
    };
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => ({
      ...prev,
      habits: [...prev.habits, item],
    }));
    setNewTitle('');
    setFormFeedback(null);
  };

  const startEdit = (habit: Habit) => {
    setEditingId(habit.id);
    setEditTitle(habit.title);
    setEditCategory(habit.category);
    setEditTime(habit.targetTime);
  };

  const saveEdit = (habitId: string) => {
    if (!editTitle.trim()) return;
    onUpdateUser((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? { ...h, title: editTitle.trim(), category: editCategory, targetTime: editTime }
          : h
      ),
    }));
    setEditingId(null);
  };

  const deleteHabit = (habitId: string) => {
    onUpdateUser((prev) => {
      const nextLogs: Record<string, string[]> = {};
      for (const [k, ids] of Object.entries(prev.habitLogs)) {
        nextLogs[k] = ids.filter((id) => id !== habitId);
      }
      return {
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
        habitLogs: nextLogs,
      };
    });
  };

  const adjustWater = (deltaMl: number) => {
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => {
      const prevMl = prev.waterMlByDate[today] ?? 0;
      const nextMl = Math.max(0, prevMl + deltaMl);
      let bonusXp = 0;
      if (prevMl < waterTarget && nextMl >= waterTarget) bonusXp = 30;
      else if (prevMl >= waterTarget && nextMl < waterTarget) bonusXp = -30;
      return {
        ...prev,
        xp: Math.max(0, prev.xp + bonusXp),
        waterMlByDate: {
          ...prev.waterMlByDate,
          [today]: nextMl,
        },
      };
    });
  };

  const ringRadius = 46;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (pct / 100) * ringCircumference;

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Daily Completion Ring */}
        <div className="flex items-center gap-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
          <div className="relative h-28 w-28 shrink-0 flex items-center justify-center">
            <svg className="h-28 w-28 -rotate-90" viewBox="0 0 112 112">
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="currentColor"
                strokeWidth="10"
                fill="none"
                className="text-slate-200 dark:text-slate-800"
              />
              <circle
                cx="56"
                cy="56"
                r={ringRadius}
                stroke="currentColor"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="text-emerald-500 transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                %{pct}
              </span>
            </div>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bugünkü İlerleme
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums">
              {completedToday.length} / {totalHabits} Tamamlandı
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Her alışkanlık +25 XP kazandırır.
            </p>
          </div>
        </div>

        {/* Streak */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Kesintisiz Seri (Streak)
            </span>
            <Flame className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-mono text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {streak}
            </span>
            <span className="text-sm font-medium text-slate-500">gün üst üste</span>
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Zinciri korumak için günde en az 1 alışkanlığı işaretle.
          </p>
        </div>

        {/* Water Tracker */}
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Günlük Su Tüketimi
            </span>
            <Droplets className="h-5 w-5 text-sky-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {waterMl} <span className="text-xs font-normal text-slate-500">/ {waterTarget} ml</span>
            </span>
            <span className="font-mono text-xs font-semibold text-sky-400 tabular-nums">
              %{waterPct}
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-400 transition-all duration-300"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={() => adjustWater(-250)}
              aria-label="250 ml azalt"
              className="flex h-9 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <Minus className="h-4 w-4" />
            </button>
            <button
              onClick={() => adjustWater(250)}
              className="flex-1 flex h-9 items-center justify-center gap-1.5 rounded-lg bg-sky-500/15 border border-sky-500/30 text-xs font-bold text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 transition-colors whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              +250 ml Su Ekle
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Habits List + 30-Day Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Habit List & CRUD */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Günlük Alışkanlıklar
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isFreeLimited
                  ? `Standart Plan: ${user.habits.length}/3 alışkanlık kullanılıyor`
                  : `Sınırsız alışkanlık aktif · ${user.habits.length} kayıt`}
              </p>
            </div>
            {isFreeLimited && user.habits.length >= 3 && (
              <button
                onClick={onOpenUpgrade}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 px-3 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/25 whitespace-nowrap"
              >
                <Lock className="h-3.5 w-3.5" />
                Sınırsız Aç
              </button>
            )}
          </div>

          {/* Add Form */}
          <form onSubmit={handleAddHabit} className="mt-4 space-y-2">
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                ref={inputRef}
                type="text"
                value={newTitle}
                onChange={(e) => {
                  setNewTitle(e.target.value);
                  if (formFeedback) setFormFeedback(null);
                }}
                placeholder={
                  canAddMoreHabits
                    ? 'Yeni alışkanlık ekle (örn: 10.000 adım yürüyüş)...'
                    : 'Standart planda 3/3 limitine ulaşıldı — Sınırsız için yükseltin'
                }
                disabled={!canAddMoreHabits}
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none disabled:opacity-60"
              />
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as HabitCategory)}
                  disabled={!canAddMoreHabits}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  disabled={!canAddMoreHabits}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2.5 font-mono text-xs text-slate-800 dark:text-slate-200 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  {canAddMoreHabits ? 'Ekle' : 'Limiti Aç'}
                </button>
              </div>
            </div>
            {formFeedback && (
              <p className="text-xs font-medium text-amber-500">{formFeedback}</p>
            )}
          </form>

          {/* Habits List */}
          <div className="mt-5 divide-y divide-slate-100 dark:divide-slate-800/80">
            {user.habits.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Henüz alışkanlık eklenmedi. Yukarıdan ilk alışkanlığını ekleyebilirsin.
              </p>
            ) : (
              user.habits.map((habit) => {
                const done = completedToday.includes(habit.id);
                const isEditing = editingId === habit.id;

                if (isEditing) {
                  return (
                    <div key={habit.id} className="py-3 flex flex-col sm:flex-row gap-2 items-center">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="flex-1 w-full rounded-lg border border-emerald-500 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none"
                      />
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as HabitCategory)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        type="time"
                        value={editTime}
                        onChange={(e) => setEditTime(e.target.value)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2 py-2 font-mono text-xs"
                      />
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => saveEdit(habit.id)}
                          className="rounded-lg bg-emerald-500 p-2 text-slate-950"
                          aria-label="Kaydet"
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="rounded-lg bg-slate-200 dark:bg-slate-800 p-2 text-slate-600 dark:text-slate-300"
                          aria-label="İptal"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={habit.id}
                    className="py-3.5 flex items-center justify-between gap-3 group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleHabit(habit.id)}
                      className="flex items-center gap-3.5 flex-1 text-left min-w-0 min-h-[44px]"
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                          done
                            ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                            : 'border-slate-300 dark:border-slate-700 bg-transparent hover:border-emerald-500'
                        }`}
                      >
                        {done && <Check className="h-4 w-4 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold truncate ${
                            done
                              ? 'line-through text-slate-400 dark:text-slate-500'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {habit.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {habit.category} · {habit.targetTime}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startEdit(habit)}
                        aria-label="Düzenle"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.id)}
                        aria-label="Sil"
                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 30-Day Activity Heatmap */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Son 30 Günlük Isı Haritası
              </h2>
              <span className="text-xs font-mono text-slate-500 tabular-nums">30 Gün</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Günlük tamamlama yoğunluğuna göre renk şiddeti artar.
            </p>

            <div className="mt-5 grid grid-cols-6 sm:grid-cols-10 gap-2">
              {last30Days.map((dateKey) => {
                const count = user.habitLogs[dateKey]?.length ?? 0;
                const ratio = totalHabits > 0 ? count / totalHabits : 0;
                let cellClass = 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-800';
                if (count > 0 && ratio < 0.4) {
                  cellClass = 'bg-emerald-500/25 border-emerald-500/30';
                } else if (ratio >= 0.4 && ratio < 0.8) {
                  cellClass = 'bg-emerald-500/55 border-emerald-500/50';
                } else if (ratio >= 0.8) {
                  cellClass = 'bg-emerald-500 border-emerald-400';
                }
                const isToday = dateKey === today;

                return (
                  <button
                    key={dateKey}
                    type="button"
                    onMouseEnter={() => setHoveredDay({ date: dateKey, count })}
                    onFocus={() => setHoveredDay({ date: dateKey, count })}
                    className={`aspect-square rounded-lg border transition-transform hover:scale-105 ${cellClass} ${
                      isToday ? 'ring-2 ring-slate-900 dark:ring-white ring-offset-2 ring-offset-white dark:ring-offset-[#111622]' : ''
                    }`}
                    title={`${formatShortTurkishDate(dateKey)}: ${count} alışkanlık`}
                  />
                );
              })}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span>
              {hoveredDay
                ? `${formatShortTurkishDate(hoveredDay.date)}: ${hoveredDay.count} alışkanlık tamamlandı`
                : 'Detay için bir gün kutusunun üzerine gelin.'}
            </span>
            <div className="flex items-center gap-1">
              <span>Az</span>
              <span className="h-3 w-3 rounded bg-slate-200 dark:bg-slate-800" />
              <span className="h-3 w-3 rounded bg-emerald-500/30" />
              <span className="h-3 w-3 rounded bg-emerald-500/60" />
              <span className="h-3 w-3 rounded bg-emerald-500" />
              <span>Çok</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
