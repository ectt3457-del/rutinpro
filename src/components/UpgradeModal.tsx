import React, { useState } from 'react';
import { Check, Clock, Crown, KeyRound, Lock, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { CodePurchaseRequest, PlanTier } from '../types';
import { formatRemainingPlanTime } from '../utils/date';

interface UpgradeModalProps {
  open: boolean;
  onClose: () => void;
  currentPlan: PlanTier;
  planExpiresAt: number | null;
  isOwner: boolean;
  lastPendingCode: string | null;
  latestRequest: CodePurchaseRequest | null;
  onPurchasePlan: (plan: 'pro' | 'plus') => void;
  onResendLastCode: () => void;
  onRedeemCode: (code: string) => { ok: boolean; message: string };
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  onClose,
  currentPlan,
  planExpiresAt,
  isOwner,
  lastPendingCode,
  latestRequest,
  onPurchasePlan,
  onResendLastCode,
  onRedeemCode,
}) => {
  const [codeInput, setCodeInput] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const handleSubmitCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = onRedeemCode(codeInput);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setCodeInput('');
    }
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="my-auto w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0F141E] p-6 sm:p-8 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              Planını Yükselt
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {isOwner
                ? 'Kurucu (OWNER) hesabınızla tüm özellikler ömür boyu aktif.'
                : currentPlan === 'free'
                ? 'Pro veya Plus paketini seçtiğinde kurucuya bildirim gider; kurucu onayladığında 30 günlük kodun bildirim çubuğuna gelir.'
                : `Aktif Paket: ${currentPlan.toUpperCase()} · ${formatRemainingPlanTime(planExpiresAt)}`}
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3 Plans */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Free */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141B29] p-5">
            <div>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Başlangıç</p>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Standart (Ücretsiz)</h3>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                0 TL <span className="text-xs font-normal text-slate-500">/ süresiz</span>
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> En fazla 3 günlük alışkanlık
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Temel kalori ve su takibi
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Günde 1 odaklanma oturumu
                </li>
                <li className="flex items-center gap-2 opacity-50">
                  <Lock className="h-4 w-4 shrink-0" /> Antrenman, AI Koç ve Yemek Tara kilitli
                </li>
              </ul>
            </div>
            <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500">
              {currentPlan === 'free' && !isOwner ? 'Mevcut Planınız' : 'Temel Paket'}
            </div>
          </div>

          {/* Pro */}
          <div className="flex flex-col justify-between rounded-xl border border-emerald-500/40 bg-white dark:bg-[#141B29] p-5">
            <div>
              <p className="text-xs font-semibold text-emerald-500">Performans</p>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Pro Plan</h3>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                149 TL <span className="text-xs font-normal text-slate-500">/ 30 gün</span>
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Sınırsız alışkanlık & ısı haritası
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Sınırsız odaklanma & Uygulama Kilidi
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Antrenman & Fizik Gelişim Grafiği
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500 shrink-0" /> Detaylı Haftalık İstatistikler
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                onPurchasePlan('pro');
                setFeedback({
                  ok: true,
                  text: '30 Günlük Pro talebiniz kurucuya gönderildi! Kurucu onayladığında kodunuz bildirim çubuğuna düşecek.',
                });
              }}
              className="mt-5 w-full rounded-lg bg-emerald-500 py-2.5 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
            >
              Pro Planı Satın Al (Kod İste)
            </button>
          </div>

          {/* Plus */}
          <div className="flex flex-col justify-between rounded-xl border border-amber-400/50 bg-gradient-to-b from-amber-500/10 to-transparent dark:bg-[#141B29] p-5">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-amber-500">Tam Disiplin</p>
                <Crown className="h-4 w-4 text-amber-400" />
              </div>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">Plus (Elite) Plan</h3>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                249 TL <span className="text-xs font-normal text-slate-500">/ 30 gün</span>
              </p>
              <ul className="mt-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-amber-400 shrink-0" /> Pro Plan’daki tüm özellikler
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-amber-400 shrink-0" /> Yemek Tara (Kamera Analiz Motoru)
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-amber-400 shrink-0" /> RutinPro AI Koç & Postür Asistanı
                </li>
                <li className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-amber-400 shrink-0" /> 30 Gün Meydan Okumalar & Liderlik
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                onPurchasePlan('plus');
                setFeedback({
                  ok: true,
                  text: '30 Günlük Plus (Elite) talebiniz kurucuya gönderildi! Kurucu onayladığında kodunuz bildirim çubuğuna düşecek.',
                });
              }}
              className="mt-5 w-full rounded-lg bg-amber-400 py-2.5 px-4 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              Plus (Elite) Satın Al (Kod İste)
            </button>
          </div>
        </div>

        {/* Live Request Status Banner for Buyer */}
        {latestRequest && !isOwner && (
          <div
            className={`mt-5 rounded-xl border p-4 text-xs ${
              latestRequest.status === 'pending'
                ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                : latestRequest.status === 'approved'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0" />
                <div>
                  <p className="font-bold">
                    {latestRequest.status === 'pending' &&
                      `${latestRequest.plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan'} Talebiniz Kurucu Onayı Bekliyor`}
                    {latestRequest.status === 'approved' &&
                      `${latestRequest.plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan'} Kodunuz Onaylandı!`}
                    {latestRequest.status === 'rejected' &&
                      `${latestRequest.plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan'} Talebiniz Reddedildi`}
                  </p>
                  {latestRequest.status === 'approved' && latestRequest.generatedCode && (
                    <p className="mt-0.5 font-mono font-bold text-emerald-400">
                      Kodunuz: {latestRequest.generatedCode}
                    </p>
                  )}
                </div>
              </div>
              {latestRequest.status === 'approved' && latestRequest.generatedCode && (
                <button
                  type="button"
                  onClick={() => setCodeInput(latestRequest.generatedCode ?? '')}
                  className="rounded-lg bg-emerald-500 px-3 py-1.5 font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
                >
                  Kodu Kutuya Yapıştır
                </button>
              )}
            </div>
          </div>
        )}

        {/* Code Entry & Resend */}
        <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#141B29] p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-emerald-500" />
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Kod Gir ve Etkinleştir
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Kurucu onayından sonra bildirim çubuğuna gelen tek kullanımlık 30 günlük aktivasyon kodunu buraya yapıştırın.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={!lastPendingCode}
              onClick={() => {
                onResendLastCode();
                setFeedback({
                  ok: true,
                  text: 'Son onaylanan kod değiştirmeden bildirim çubuğuna tekrar gönderildi.',
                });
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                lastPendingCode
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-slate-200 dark:border-slate-800 text-slate-400 cursor-not-allowed opacity-50'
              }`}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Kodu Tekrar Gönder
            </button>
          </div>

          <form onSubmit={handleSubmitCode} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              placeholder="Örn: PRO-XXXX-XXXX veya PLUS-XXXX-XXXX"
              className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0B0F17] px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-white px-5 py-2.5 text-sm font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="h-4 w-4" />
              Kodu Doğrula
            </button>
          </form>

          {feedback && (
            <p
              className={`mt-3 text-xs font-medium ${
                feedback.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
