import React, { useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Download,
  Film,
  LogOut,
  Moon,
  Save,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import { UserAccount } from '../../types';
import { formatShortTurkishDate, getLastNDays } from '../../utils/date';
import { exportAccountJson, parseImportedBackup } from '../../store/storage';
import { getNotificationPermission } from '../../utils/notifications';

interface StatsSettingsModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onReplaceAccount: (nextAccount: UserAccount) => void;
  onTestNotification: () => Promise<void>;
  onSignOut: () => void;
  onOpenUpgrade: () => void;
  onOpenPromo: () => void;
}

export const StatsSettingsModule: React.FC<StatsSettingsModuleProps> = ({
  user,
  onUpdateUser,
  onReplaceAccount,
  onTestNotification,
  onSignOut,
  onOpenUpgrade,
  onOpenPromo,
}) => {
  const [name, setName] = useState(user.name);
  const [calTarget, setCalTarget] = useState(String(user.settings.dailyCalorieTarget));
  const [protTarget, setProtTarget] = useState(String(user.settings.proteinTarget));
  const [carbTarget, setCarbTarget] = useState(String(user.settings.carbTarget));
  const [fatTarget, setFatTarget] = useState(String(user.settings.fatTarget));
  const [waterTarget, setWaterTarget] = useState(String(user.settings.waterTargetMl));
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const last7Days = getLastNDays(7);
  const weeklyData = last7Days.map((day) => {
    const habitDone = user.habitLogs[day]?.length ?? 0;
    const habitTotal = Math.max(1, user.habits.length);
    const water = user.waterMlByDate[day] ?? 0;
    const focusMin = user.focusSessions
      .filter((f) => f.date === day)
      .reduce((s, f) => s + f.minutes, 0);
    const score = Math.min(
      100,
      Math.round(
        (habitDone / habitTotal) * 50 +
          Math.min(1, water / Math.max(1, user.settings.waterTargetMl)) * 25 +
          Math.min(1, focusMin / 25) * 25
      )
    );
    return { day, score, habitDone, focusMin };
  });

  const avgWeeklyScore = Math.round(
    weeklyData.reduce((s, d) => s + d.score, 0) / Math.max(1, weeklyData.length)
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateUser((prev) => ({
      ...prev,
      name: name.trim() || prev.name,
      settings: {
        ...prev.settings,
        dailyCalorieTarget: Math.max(800, Number(calTarget) || 2200),
        proteinTarget: Math.max(30, Number(protTarget) || 150),
        carbTarget: Math.max(30, Number(carbTarget) || 220),
        fatTarget: Math.max(20, Number(fatTarget) || 70),
        waterTargetMl: Math.max(500, Number(waterTarget) || 2500),
      },
    }));
    setStatusMsg('Profil ve günlük hedefler kaydedildi.');
    setTimeout(() => setStatusMsg(null), 2500);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = parseImportedBackup(text);
    if (res.ok === false) {
      setStatusMsg(res.error);
    } else {
      onReplaceAccount(res.account);
      setStatusMsg('Yedek başarıyla geri yüklendi! Tüm verileriniz güncellendi.');
    }
    e.target.value = '';
  };

  const perm = getNotificationPermission();
  const permLabel =
    perm === 'granted'
      ? 'Açık (İzin Verildi)'
      : perm === 'denied'
      ? 'Tarayıcı Tarafından Engelli'
      : perm === 'default'
      ? 'İzin Bekliyor'
      : 'Desteklenmiyor';

  return (
    <div className="space-y-6">
      {/* Weekly Discipline Analysis */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BarChart3 className="h-5 w-5 text-emerald-500" />
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Haftalık Disiplin Puanı Analizi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Alışkanlık, su tüketimi ve derin odaklanma ortalaması
              </p>
            </div>
          </div>
          <div className="text-right">
            <span className="font-mono text-3xl font-extrabold text-emerald-500 tabular-nums">
              {avgWeeklyScore} / 100
            </span>
            <p className="text-xs text-slate-500">7 Günlük Ortalama</p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-7 gap-2 sm:gap-4 items-end h-40 pt-4">
          {weeklyData.map((d) => (
            <div key={d.day} className="flex flex-col items-center h-full justify-end gap-2">
              <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {d.score}
              </span>
              <div className="w-full max-w-[38px] flex-1 flex items-end rounded-lg bg-slate-100 dark:bg-slate-900 overflow-hidden">
                <div
                  className="w-full rounded-t-lg bg-emerald-500 transition-all duration-300"
                  style={{ height: `${Math.max(6, d.score)}%` }}
                />
              </div>
              <span className="text-[11px] text-slate-500 whitespace-nowrap">
                {formatShortTurkishDate(d.day)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile & Targets */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Profil & Günlük Hedefler
          </h2>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Ad Soyad
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                  Hesap E-postası
                </label>
                <input
                  type="text"
                  disabled
                  value={user.email}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Kalori (kcal)</label>
                <input
                  type="number"
                  value={calTarget}
                  onChange={(e) => setCalTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Protein (g)</label>
                <input
                  type="number"
                  value={protTarget}
                  onChange={(e) => setProtTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Karb (g)</label>
                <input
                  type="number"
                  value={carbTarget}
                  onChange={(e) => setCarbTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Yağ (g)</label>
                <input
                  type="number"
                  value={fatTarget}
                  onChange={(e) => setFatTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Su (ml)</label>
                <input
                  type="number"
                  value={waterTarget}
                  onChange={(e) => setWaterTarget(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
            >
              <Save className="h-4 w-4" />
              Ayarları Kaydet
            </button>

            {statusMsg && (
              <p className="text-xs font-semibold text-emerald-500">{statusMsg}</p>
            )}
          </form>
        </div>

        {/* Notifications, Theme & Backup */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Sistem, Bildirim ve Tema
            </h2>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Görünüm Modu</p>
                <p className="text-xs text-slate-500">Koyu veya Açık arayüz teması</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateUser((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
                    },
                  }))
                }
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold"
              >
                {user.settings.theme === 'dark' ? (
                  <>
                    <Moon className="h-4 w-4 text-sky-400" /> Koyu Mod
                  </>
                ) : (
                  <>
                    <Sun className="h-4 w-4 text-amber-500" /> Açık Mod
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">Ses Efektleri</p>
                <p className="text-xs text-slate-500">Odaklanma & postür zilleri</p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateUser((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, soundEnabled: !prev.settings.soundEnabled },
                  }))
                }
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  user.settings.soundEnabled
                    ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                    : 'border border-slate-300 dark:border-slate-700 text-slate-500'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                {user.settings.soundEnabled ? 'Açık' : 'Kapalı'}
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-800 gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  Cihaz Bildirimleri
                </p>
                <p className="text-xs text-slate-500">Durum: {permLabel}</p>
              </div>
              <button
                type="button"
                onClick={onTestNotification}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-white px-3.5 py-2 text-xs font-bold text-white dark:text-slate-950 whitespace-nowrap"
              >
                <Bell className="h-3.5 w-3.5" />
                Bildirimleri Aç / Test Et
              </button>
            </div>

            <div className="pt-2 space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">
                Veri Yedekleme & Taşıma
              </p>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportJson}
                className="hidden"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => exportAccountJson(user)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2.5 text-xs font-bold hover:border-emerald-500 transition-colors"
                >
                  <Download className="h-4 w-4 text-emerald-500" />
                  Verileri Yedekle (JSON İndir)
                </button>
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2.5 text-xs font-bold hover:border-emerald-500 transition-colors"
                >
                  <Upload className="h-4 w-4 text-sky-400" />
                  Yedekten Geri Yükle (JSON Yükle)
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenUpgrade}
                  className="text-xs font-bold text-emerald-500 hover:underline"
                >
                  Abonelik & Kod Yönetimi
                </button>
                <button
                  type="button"
                  onClick={onOpenPromo}
                  className="inline-flex items-center gap-1 text-xs font-bold text-sky-400 hover:underline"
                >
                  <Film className="h-3.5 w-3.5" />
                  YouTube Reklam Videosu
                </button>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/20"
              >
                <LogOut className="h-3.5 w-3.5" />
                Çıkış Yap
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
