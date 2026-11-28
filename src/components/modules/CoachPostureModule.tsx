import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Eye,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Send,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { ModuleId, UserAccount } from '../../types';
import {
  askLiveAiCoach,
  buildUserStatsSnapshot,
  DailyCoachBriefing,
  fetchAiCoachStatus,
  fetchLiveAiBriefing,
  generateLocalCoachBriefing,
  verifyAiCoachConnection,
} from '../../utils/aiCoach';
import { getTodayKey } from '../../utils/date';
import { playPostureChime } from '../../utils/audio';
import { LockedModuleCard } from '../LockedModuleCard';

interface CoachPostureModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onNavigate: (mod: ModuleId) => void;
  onNotify: (title: string, message: string) => void;
  onOpenUpgrade: () => void;
}

const QUICK_QUESTIONS = [
  'Bugünkü tüm istatistiklerimi analiz et',
  'Neden odaklanamıyorum?',
  'Akşam beslenme ve makro önerisi ver',
  'Haftalık gelişimime göre ne yapmalıyım?',
];

export const CoachPostureModule: React.FC<CoachPostureModuleProps> = ({
  user,
  onUpdateUser,
  onNavigate,
  onNotify,
  onOpenUpgrade,
}) => {
  const hasPlus = user.isOwner || user.plan === 'plus';
  const today = getTodayKey();
  const postureCountToday = user.postureChecksByDate[today] ?? 0;

  const [question, setQuestion] = useState('');
  const [postureIntervalMin, setPostureIntervalMin] = useState(
    user.settings.postureIntervalMin || 20
  );
  const [postureSecondsLeft, setPostureSecondsLeft] = useState(
    (user.settings.postureIntervalMin || 20) * 60
  );
  const [postureActive, setPostureActive] = useState(false);

  // Live Gemini API Coach state
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [apiVerified, setApiVerified] = useState<boolean>(false);
  const [verifying, setVerifying] = useState(false);
  const [apiFeedback, setApiFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [liveBriefing, setLiveBriefing] = useState<DailyCoachBriefing | null>(null);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState<string | null>(null);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [showStatsPreview, setShowStatsPreview] = useState(false);

  useEffect(() => {
    if (!hasPlus) return;
    let cancelled = false;
    fetchAiCoachStatus()
      .then((st) => {
        if (cancelled) return;
        setApiConfigured(st.configured);
      })
      .catch(() => {
        if (!cancelled) setApiConfigured(false);
      });
    return () => {
      cancelled = true;
    };
  }, [hasPlus]);

  useEffect(() => {
    if (!postureActive) return;
    const id = window.setInterval(() => {
      setPostureSecondsLeft((prev) => {
        if (prev <= 1) {
          playPostureChime(user.settings.soundEnabled);
          onNotify(
            'Duruş (Postür) Kontrolü Zamanı',
            'Omuzlarını geriye çek, başını dikleştir, ekrandan en az 50 cm uzaklaş ve derin bir nefes al.'
          );
          onUpdateUser((u) => ({
            ...u,
            xp: u.xp + 10,
            postureChecksByDate: {
              ...u.postureChecksByDate,
              [getTodayKey()]: (u.postureChecksByDate[getTodayKey()] ?? 0) + 1,
            },
          }));
          return postureIntervalMin * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [postureActive, postureIntervalMin, user.settings.soundEnabled, onNotify, onUpdateUser]);

  if (!hasPlus) {
    return (
      <LockedModuleCard
        title="RutinPro AI Koç & Duruş Asistanı"
        requiredPlan="Plus (Elite)"
        description="Canlı istatistiklerini okuyan Gemini AI Koç ve aralıklı sesli/görsel uyarı veren Postür Asistanı."
        highlights={[
          'Alışkanlık, su, kalori, antrenman ve odaklanma verilerine dayalı Gemini AI analizi',
          'Kişisel istatistiklerine göre anında yanıt veren AI koç sohbeti',
          'Ayarlanabilir aralıklı sesli & bildirimli Duruş (Postür) Kontrolü sayacı',
        ]}
        onUpgradeClick={onOpenUpgrade}
      />
    );
  }

  const statsSnapshot = buildUserStatsSnapshot(user);
  const displayedBriefing = liveBriefing ?? generateLocalCoachBriefing(user);

  const handleVerifyAndFetch = async () => {
    setVerifying(true);
    setApiFeedback(null);
    const res = await verifyAiCoachConnection();
    setVerifying(false);
    if (!res.ok) {
      setApiVerified(false);
      setApiFeedback({ ok: false, text: res.message });
      return;
    }
    setApiConfigured(true);
    setApiVerified(true);
    setApiFeedback({ ok: true, text: res.message });
    await handleFetchLiveBriefing();
  };

  const handleFetchLiveBriefing = async () => {
    setBriefingLoading(true);
    setBriefingError(null);
    const res = await fetchLiveAiBriefing(user);
    setBriefingLoading(false);
    if (res.ok === false) {
      setBriefingError(res.error);
      return;
    }
    setApiVerified(true);
    setLiveBriefing(res.briefing);
  };

  const askCoach = async (rawQ: string) => {
    const clean = rawQ.trim();
    if (!clean || chatLoading) return;
    setChatError(null);
    setChatLoading(true);

    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
      2,
      '0'
    )}`;

    const res = await askLiveAiCoach(user, clean);
    setChatLoading(false);

    if (res.ok === false) {
      setChatError(res.error);
      return;
    }

    setApiVerified(true);
    onUpdateUser((prev) => ({
      ...prev,
      coachHistory: [
        ...prev.coachHistory,
        { id: `u_${Date.now()}`, role: 'user' as const, text: clean, timestamp: ts },
        { id: `c_${Date.now() + 1}`, role: 'coach' as const, text: res.answer, timestamp: ts },
      ].slice(-20),
    }));
    setQuestion('');
  };

  const handleIntervalChange = (mins: number) => {
    setPostureIntervalMin(mins);
    setPostureSecondsLeft(mins * 60);
    onUpdateUser((prev) => ({
      ...prev,
      settings: { ...prev.settings, postureIntervalMin: mins },
    }));
  };

  const triggerManualPostureCheck = () => {
    playPostureChime(user.settings.soundEnabled);
    onNotify(
      'Duruş Kontrolü Tamamlandı',
      'Harika! Sırtın dik, omuzların rahat ve boynun hizalı. +10 XP eklendi.'
    );
    onUpdateUser((prev) => ({
      ...prev,
      xp: prev.xp + 10,
      postureChecksByDate: {
        ...prev.postureChecksByDate,
        [today]: (prev.postureChecksByDate[today] ?? 0) + 1,
      },
    }));
  };

  const pMin = String(Math.floor(postureSecondsLeft / 60)).padStart(2, '0');
  const pSec = String(postureSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      {/* API Status & Live Stats Access Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                apiVerified || apiConfigured
                  ? 'bg-emerald-500/15 text-emerald-500'
                  : 'bg-amber-500/15 text-amber-500'
              }`}
            >
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Gemini AI Koç Bağlantısı & İstatistik Erişimi
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                {apiConfigured
                  ? 'Sunucu tarafında GEMINI_API_KEY algılandı. AI Koç tüm canlı alışkanlık, kalori, antrenman, su ve odak istatistiklerini doğrudan okuyabilir.'
                  : 'GEMINI_API_KEY henüz ayarlanmamış görünüyor. AI Studio’da Settings > Secrets veya Vercel’de Environment Variables kısmına GEMINI_API_KEY ekleyip doğrulayın.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowStatsPreview((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-500 whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5" />
              {showStatsPreview ? 'İstatistikleri Gizle' : 'AI’nın Gördüğü Veriler'}
            </button>
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyAndFetch}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              {verifying ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              {verifying ? 'Test Ediliyor...' : 'API Bağlantısını Test Et'}
            </button>
          </div>
        </div>

        {apiFeedback && (
          <div
            className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
              apiFeedback.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-300'
            }`}
          >
            {apiFeedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{apiFeedback.text}</span>
          </div>
        )}

        {showStatsPreview && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800 text-xs">
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F17] p-3 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Alışkanlık & Seri</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {statsSnapshot.aliskanliklar.bugunTamamlanan}/{statsSnapshot.aliskanliklar.toplam} ·{' '}
                {statsSnapshot.aliskanliklar.seriGun} gün
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F17] p-3 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Su & Kalori</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {statsSnapshot.suTuketimi.bugunMl} ml · {statsSnapshot.beslenme.bugunKalori} kcal
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F17] p-3 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Odak & Antrenman</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {statsSnapshot.odaklanma.bugunDakika} dk · {statsSnapshot.antrenmanVeFizik.toplamAntrenmanSayisi} idman
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#0B0F17] p-3 border border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Kilo & Haftalık Puan</p>
              <p className="font-mono font-bold text-slate-900 dark:text-white mt-1 tabular-nums">
                {statsSnapshot.antrenmanVeFizik.guncelKiloKg ?? '-'} kg ·{' '}
                {statsSnapshot.haftalikDisiplinPuaniOrtalamasi}/100
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: AI Coach Analysis & Chat */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
                  <Brain className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    RutinPro AI Koç Değerlendirmesi
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {displayedBriefing.source === 'gemini'
                      ? 'Canlı Gemini AI analizi (tüm istatistikler okundu)'
                      : 'Yerel hızlı özet · Canlı analiz için AI Değerlendirmesi Al butonuna basın'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={briefingLoading}
                  onClick={handleFetchLiveBriefing}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 whitespace-nowrap disabled:opacity-60"
                >
                  {briefingLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {briefingLoading ? 'Analiz Ediliyor...' : 'Canlı AI Analizi Al'}
                </button>
                <div className="text-right">
                  <span className="font-mono text-2xl font-extrabold text-emerald-500 tabular-nums">
                    {displayedBriefing.score}/100
                  </span>
                  <p className="text-[11px] text-slate-500">Günlük Tempo</p>
                </div>
              </div>
            </div>

            {briefingError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{briefingError}</span>
              </div>
            )}

            <div className="mt-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-4">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {displayedBriefing.headline}
              </p>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {displayedBriefing.verdict}
              </p>
            </div>

            <h3 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Öncelikli Aksiyon Planın
            </h3>
            <div className="mt-3 space-y-2.5">
              {displayedBriefing.actions.map((act) => (
                <div
                  key={act.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-500">{act.priority}</p>
                    <p className="text-sm font-bold text-slate-900 dark:text-white mt-0.5">
                      {act.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {act.detail}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(act.targetModule)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 dark:bg-white px-3 py-2 text-xs font-bold text-white dark:text-slate-950 shrink-0 whitespace-nowrap"
                  >
                    Git <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Coach Q&A */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              AI Koça Danış (İstatistiklerinle Yanıtlar)
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={chatLoading}
                  onClick={() => askCoach(q)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-emerald-500 transition-colors disabled:opacity-50"
                >
                  {q}
                </button>
              ))}
            </div>

            {user.coachHistory.length > 0 && (
              <div className="mt-4 space-y-3 max-h-60 overflow-y-auto pr-1">
                {user.coachHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-xl p-3 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'ml-8 bg-emerald-500/15 text-slate-900 dark:text-emerald-100 border border-emerald-500/20'
                        : 'mr-8 bg-slate-100 dark:bg-[#0B0F17] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p className="font-semibold mb-1 text-[11px] opacity-70">
                      {msg.role === 'user' ? 'Sen' : 'RutinPro AI Koç'} · {msg.timestamp}
                    </p>
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                ))}
              </div>
            )}

            {chatError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{chatError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                askCoach(question);
              }}
              className="mt-4 flex gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                disabled={chatLoading}
                placeholder="Koça bugünkü istatistiklerin hakkında soru sor..."
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-60"
              >
                {chatLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                {chatLoading ? 'Yazıyor...' : 'Sor'}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Posture Assistant */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <UserCheck className="h-5 w-5 text-sky-400" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Duruş (Postür) Asistanı
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-sky-400 tabular-nums">
                Bugün: {postureCountToday} kontrol
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Masa başında kambur durmayı önlemek için belirlediğin aralıkta sesli ve görsel uyarı al.
            </p>

            <div className="my-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-6 text-center">
              <p className="text-xs font-medium text-slate-500">Sonraki Duruş Uyarısı</p>
              <p className="mt-2 font-mono text-5xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {pMin}:{pSec}
              </p>

              <div className="mt-5 flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setPostureActive((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400 transition-colors"
                >
                  {postureActive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {postureActive ? 'Asistanı Durdur' : 'Takibi Başlat'}
                </button>
                <button
                  type="button"
                  onClick={triggerManualPostureCheck}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold hover:border-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  Dik Oturdum (+10 XP)
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mb-2">
                Hatırlatma Aralığı
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[15, 20, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleIntervalChange(m)}
                    className={`rounded-lg py-2 font-mono text-xs font-semibold transition-colors ${
                      postureIntervalMin === m
                        ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                        : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {m} dk
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
              <p className="font-bold text-slate-900 dark:text-white">3 Adımlı Hızlı Postür Kontrolü</p>
              <p>1. Kulak hizanı omuzlarının tam üzerine getir.</p>
              <p>2. Kürek kemiklerini hafifçe birbirine yaklaştır.</p>
              <p>3. Ayak tabanlarını yere tam bas ve ekranı göz hizasına al.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
