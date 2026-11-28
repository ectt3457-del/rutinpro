import React, { useEffect, useRef, useState } from 'react';
import {
  Lock,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  ShieldAlert,
  Volume2,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { getTodayKey } from '../../utils/date';
import { playFocusCompleteChime } from '../../utils/audio';

interface FocusModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onNotify: (title: string, message: string) => void;
  onOpenUpgrade: () => void;
}

const PRESETS = [
  { label: 'Pomodoro 25', minutes: 25 },
  { label: 'Derin Blok 50', minutes: 50 },
  { label: 'Sprint 90', minutes: 90 },
];

export const FocusModule: React.FC<FocusModuleProps> = ({
  user,
  onUpdateUser,
  onNotify,
  onOpenUpgrade,
}) => {
  const today = getTodayKey();
  const todaySessions = user.focusSessions.filter((s) => s.date === today);
  const isFreeLimited = !user.isOwner && user.plan === 'free';
  const freeQuotaReached = isFreeLimited && todaySessions.length >= 1;

  const [selectedMin, setSelectedMin] = useState(25);
  const [customMin, setCustomMin] = useState('45');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [sessionLabel, setSessionLabel] = useState('Derin Odaklanma');
  const [isFocusLockOpen, setIsFocusLockOpen] = useState(false);
  const [newAppName, setNewAppName] = useState('');

  const lockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          playFocusCompleteChime(user.settings.soundEnabled);
          onNotify(
            'Odak Oturumu Tamamlandı!',
            `${selectedMin} dakikalık "${sessionLabel}" oturumu başarıyla bitti. +40 XP kazandın.`
          );
          const now = new Date();
          const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
            now.getMinutes()
          ).padStart(2, '0')}`;
          onUpdateUser((u) => ({
            ...u,
            xp: u.xp + 40,
            focusSessions: [
              {
                id: `foc_${Date.now()}`,
                date: getTodayKey(),
                minutes: selectedMin,
                label: sessionLabel,
                completedAt: timeStr,
              },
              ...u.focusSessions,
            ],
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, selectedMin, sessionLabel, user.settings.soundEnabled, onNotify, onUpdateUser]);

  const applyDuration = (minutes: number) => {
    const safe = Math.max(1, Math.min(180, minutes));
    setRunning(false);
    setSelectedMin(safe);
    setSecondsLeft(safe * 60);
  };

  const handleStart = () => {
    if (freeQuotaReached) {
      onOpenUpgrade();
      return;
    }
    if (secondsLeft === 0) setSecondsLeft(selectedMin * 60);
    setRunning(true);
  };

  const enterFocusLock = () => {
    if (isFreeLimited) {
      onOpenUpgrade();
      return;
    }
    setIsFocusLockOpen(true);
    if (!running) handleStart();
    if (lockRef.current?.requestFullscreen) {
      lockRef.current.requestFullscreen().catch(() => {});
    }
  };

  const exitFocusLock = () => {
    setIsFocusLockOpen(false);
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const toggleBlockedApp = (id: string) => {
    if (isFreeLimited) {
      onOpenUpgrade();
      return;
    }
    onUpdateUser((prev) => ({
      ...prev,
      blockedApps: prev.blockedApps.map((app) =>
        app.id === id ? { ...app, blocked: !app.blocked } : app
      ),
    }));
  };

  const addBlockedApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isFreeLimited) {
      onOpenUpgrade();
      return;
    }
    if (!newAppName.trim()) return;
    onUpdateUser((prev) => ({
      ...prev,
      blockedApps: [
        ...prev.blockedApps,
        { id: `app_${Date.now()}`, name: newAppName.trim(), category: 'Özel', blocked: true },
      ],
    }));
    setNewAppName('');
  };

  const totalFocusMinutesToday = todaySessions.reduce((s, f) => s + f.minutes, 0);
  const progressPct = Math.round(((selectedMin * 60 - secondsLeft) / (selectedMin * 60)) * 100);
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Timer & Focus Lock */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Derin Odaklanma Sayacı
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {isFreeLimited
                    ? `Standart Plan: Bugün ${todaySessions.length}/1 oturum hakkı kullanıldı`
                    : `Bugün toplam ${totalFocusMinutesToday} dk odaklanıldı · Sınırsız oturum`}
                </p>
              </div>
              <button
                type="button"
                onClick={enterFocusLock}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-emerald-500 px-4 py-2 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Odak Kilidi Modu
              </button>
            </div>

            {/* Duration Presets */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.minutes}
                  type="button"
                  onClick={() => applyDuration(p.minutes)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedMin === p.minutes
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
              <div className="flex items-center gap-1.5 ml-auto">
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-1.5 font-mono text-xs tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => applyDuration(Number(customMin) || 25)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold hover:border-emerald-500"
                >
                  Uygula (dk)
                </button>
              </div>
            </div>

            {/* Big Clock */}
            <div className="my-8 flex flex-col items-center justify-center">
              <input
                type="text"
                value={sessionLabel}
                onChange={(e) => setSessionLabel(e.target.value)}
                className="mb-3 text-center bg-transparent text-sm font-semibold text-slate-500 dark:text-slate-400 focus:text-slate-900 dark:focus:text-white focus:outline-none border-b border-transparent focus:border-emerald-500 px-2 py-0.5"
              />
              <div className="font-mono text-6xl sm:text-7xl font-extrabold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {mins}:{secs}
              </div>
              <div className="mt-5 h-2 w-full max-w-sm overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {freeQuotaReached && (
              <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-center text-xs text-amber-600 dark:text-amber-300">
                Standart planda günlük 1 odaklanma oturumu sınırına ulaştın. Sınırsız oturum ve Odak Kilidi için Pro/Plus plana geçebilirsin.
              </div>
            )}

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={running ? () => setRunning(false) : handleStart}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-7 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Duraklat' : freeQuotaReached ? 'Sınırı Kaldır' : 'Oturumu Başlat'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(selectedMin * 60);
                }}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <RotateCcw className="h-4 w-4" />
                Sıfırla
              </button>
              <button
                type="button"
                onClick={() => playFocusCompleteChime(true)}
                title="Bitiş zilini önizle"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-3 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-emerald-500"
              >
                <Volume2 className="h-4 w-4" />
                Zil Testi
              </button>
            </div>
          </div>
        </div>

        {/* Blocked Apps Shield */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Uzak Durulacak Uygulamalar
                </h2>
              </div>
              {isFreeLimited && <Lock className="h-4 w-4 text-amber-500" />}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Odak Kilidi aktifken bu uygulamalar kalkan listesine alınır.
            </p>

            <div className="mt-4 space-y-2">
              {user.blockedApps.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => toggleBlockedApp(app.id)}
                  className={`w-full flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                    app.blocked
                      ? 'border-rose-500/30 bg-rose-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {app.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{app.category}</p>
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      app.blocked ? 'text-rose-500' : 'text-slate-400'
                    }`}
                  >
                    {app.blocked ? 'Kilitli' : 'Serbest'}
                  </span>
                </button>
              ))}
            </div>

            <form onSubmit={addBlockedApp} className="mt-4 flex gap-2">
              <input
                type="text"
                value={newAppName}
                onChange={(e) => setNewAppName(e.target.value)}
                placeholder="Uygulama/Site ekle..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-white px-3.5 py-2 text-xs font-bold text-white dark:text-slate-950"
              >
                <Plus className="h-3.5 w-3.5" /> Ekle
              </button>
            </form>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Son Odak Oturumları
            </h3>
            {user.focusSessions.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Henüz tamamlanmış oturum yok. İlk odak bloğunu başlat!
              </p>
            ) : (
              <div className="mt-3 space-y-2 max-h-44 overflow-y-auto">
                {user.focusSessions.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {s.label}
                    </span>
                    <span className="font-mono text-emerald-500 tabular-nums shrink-0">
                      {s.minutes} dk · {s.completedAt}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Focus Lock Overlay */}
      {isFocusLockOpen && (
        <div
          ref={lockRef}
          className="fixed inset-0 z-[110] flex flex-col items-center justify-between bg-[#06080D] text-white p-6 sm:p-10"
        >
          <div className="w-full max-w-3xl flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-400">
              <ShieldAlert className="h-5 w-5" />
              <span className="text-sm font-bold">Odak Kilidi Aktif</span>
            </div>
            <button
              onClick={exitFocusLock}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800"
            >
              <Minimize2 className="h-4 w-4" />
              Kilitten Çık
            </button>
          </div>

          <div className="text-center">
            <p className="text-sm font-medium text-slate-400">{sessionLabel}</p>
            <div className="mt-4 font-mono text-7xl sm:text-9xl font-extrabold tracking-tight tabular-nums">
              {mins}:{secs}
            </div>
            <div className="mt-8 flex items-center justify-center gap-4">
              <button
                onClick={() => setRunning((v) => !v)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950"
              >
                {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {running ? 'Duraklat' : 'Devam Et'}
              </button>
            </div>
          </div>

          <div className="w-full max-w-xl rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-center">
            <p className="text-xs text-slate-400">
              Uzak durulan uygulamalar:{' '}
              <span className="text-rose-400 font-semibold">
                {user.blockedApps
                  .filter((a) => a.blocked)
                  .map((a) => a.name)
                  .join(', ') || 'Yok'}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
