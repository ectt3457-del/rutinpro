import React, { useState } from 'react';
import { Bell, Check, Copy, WifiOff, X } from 'lucide-react';
import { TopNotificationBanner } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface TopNotificationBarProps {
  banner: TopNotificationBanner | null;
  onDismiss: () => void;
  onApproveRequest?: (requestId: string) => void;
  onRejectRequest?: (requestId: string) => void;
}

export const TopNotificationBar: React.FC<TopNotificationBarProps> = ({
  banner,
  onDismiss,
  onApproveRequest,
  onRejectRequest,
}) => {
  const [copied, setCopied] = useState(false);

  if (!banner) return null;

  const toneStyles = {
    info: 'bg-slate-900 border-slate-700 text-slate-100',
    success: 'bg-emerald-950 border-emerald-500/40 text-emerald-50',
    warning: 'bg-amber-950 border-amber-500/40 text-amber-50',
    gold: 'bg-amber-950 border-amber-400/50 text-amber-50',
  }[banner.tone];

  const handleCopy = () => {
    if (!banner.code) return;
    navigator.clipboard?.writeText(banner.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-24px)] max-w-xl animate-in fade-in slide-in-from-top-3 duration-200">
      <div className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 shadow-2xl ${toneStyles}`}>
        <div className="flex items-start gap-3 min-w-0">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
            <Bell className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight">{banner.title}</p>
            <p className="mt-1 text-xs opacity-85 leading-relaxed">{banner.message}</p>
            {banner.code && (
              <div className="mt-2 flex items-center gap-2">
                <code className="rounded-md bg-black/40 px-2.5 py-1 font-mono text-sm font-bold tracking-wider text-emerald-300 tabular-nums">
                  {banner.code}
                </code>
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-md bg-white/15 px-2.5 py-1 text-xs font-medium hover:bg-white/25 transition-colors whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Kopyalandı' : 'Kodu Kopyala'}
                </button>
              </div>
            )}
            {banner.actionRequest && banner.actionRequest.status === 'pending' && (
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApproveRequest?.(banner.actionRequest!.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
                >
                  <Check className="h-3.5 w-3.5" />
                  Evet, Kod Üret ve Gönder
                </button>
                <button
                  type="button"
                  onClick={() => onRejectRequest?.(banner.actionRequest!.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500/30 transition-colors whitespace-nowrap"
                >
                  <X className="h-3.5 w-3.5" />
                  Reddet
                </button>
              </div>
            )}
          </div>
        </div>
        <button
          onClick={onDismiss}
          aria-label="Bildirimi kapat"
          className="rounded-lg p-1.5 opacity-70 hover:opacity-100 hover:bg-white/10 transition-colors shrink-0"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};

interface NotificationPermissionPromptProps {
  open: boolean;
  onAllow: () => void;
  onLater: () => void;
}

export const NotificationPermissionPrompt: React.FC<NotificationPermissionPromptProps> = ({
  open,
  onAllow,
  onLater,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
          <Bell className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-xl font-bold text-slate-900 dark:text-white">
          Bildirimleri Aç ve Hiçbir Kodu Kaçırma
        </h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          RutinPro; satın aldığın 30 günlük Pro/Plus aktivasyon kodlarını, odaklanma bitiş zillerini ve duruş hatırlatıcılarını doğrudan cihazının üst bildirim çubuğuna gönderir.
        </p>
        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            onClick={onLater}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Daha Sonra
          </button>
          <button
            onClick={onAllow}
            className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
          >
            Bildirimlere İzin Ver
          </button>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-950/95 px-3 py-2 text-xs font-medium text-amber-100 shadow-lg">
      <WifiOff className="h-3.5 w-3.5 text-amber-400" />
      <span>Çevrimdışı Mod — Verileriniz cihazda yerel olarak korunuyor.</span>
    </div>
  );
};
