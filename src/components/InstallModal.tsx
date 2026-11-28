import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { DevicePlatform, downloadDesktopLauncher } from '../hooks/usePWAInstall';

interface InstallModalProps {
  open: boolean;
  onClose: () => void;
  platform: DevicePlatform;
  canNativeInstall: boolean;
  isInstalled: boolean;
  onNativeInstall: () => Promise<boolean>;
}

export const InstallModal: React.FC<InstallModalProps> = ({
  open,
  onClose,
  platform,
  canNativeInstall,
  isInstalled,
  onNativeInstall,
}) => {
  const [activeTab, setActiveTab] = useState<'ios' | 'android' | 'desktop'>(
    platform === 'ios' ? 'ios' : platform === 'android' ? 'android' : 'desktop'
  );
  const [downloadedLabel, setDownloadedLabel] = useState<string | null>(null);

  if (!open) return null;

  const handleLauncherDownload = (target: 'windows' | 'mac' | 'universal', label: string) => {
    downloadDesktopLauncher(target);
    setDownloadedLabel(label);
    setTimeout(() => setDownloadedLabel(null), 2500);
  };

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center bg-black/65 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              RutinPro’yu Cihazına Kur
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Çevrimdışı çalışan yerel uygulama deneyimi için telefonuna veya bilgisayarına yükle.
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

        {isInstalled ? (
          <div className="mt-5 flex items-center gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
            <span>RutinPro şu anda cihazınızda kurulu uygulama (PWA) modunda çalışıyor.</span>
          </div>
        ) : (
          canNativeInstall && (
            <div className="mt-5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Tarayıcınız Tek Tıkla Kurulumu Destekliyor
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Doğrudan ana ekrana veya masaüstüne uygulama olarak kurun.
                  </p>
                </div>
                <button
                  onClick={async () => {
                    const accepted = await onNativeInstall();
                    if (accepted) onClose();
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="h-4 w-4" />
                  Şimdi Kur
                </button>
              </div>
            </div>
          )
        )}

        <div className="mt-5 flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
          <button
            onClick={() => setActiveTab('ios')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'ios'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            iPhone / iPad
          </button>
          <button
            onClick={() => setActiveTab('android')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'android'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Android
          </button>
          <button
            onClick={() => setActiveTab('desktop')}
            className={`flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2 px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'desktop'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            Windows / Mac
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm text-slate-700 dark:text-slate-300">
          {activeTab === 'ios' && (
            <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  1
                </span>
                <p>
                  Sayfayı <strong>Safari</strong> tarayıcısında açın ve alt menüdeki{' '}
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-white">
                    <Share className="h-3.5 w-3.5" /> Paylaş
                  </span>{' '}
                  simgesine dokunun.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  2
                </span>
                <p>
                  Açılan menüden aşağı kaydırıp <strong>Ana Ekrana Ekle</strong> seçeneğine dokunun.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  3
                </span>
                <p>
                  Sağ üstten <strong>Ekle</strong> butonuna basın; RutinPro ana ekranınıza tam ekran uygulama olarak yerleşir.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'android' && (
            <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  1
                </span>
                <p>
                  Chrome sağ üst köşedeki <strong>üç nokta (⋮)</strong> menüsüne dokunun.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  2
                </span>
                <p>
                  <strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong> seçeneğini seçin.
                </p>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-xs font-bold text-emerald-500">
                  3
                </span>
                <p>
                  Onaylayın; RutinPro uygulama çekmecenize yerel Android uygulaması gibi kurulur.
                </p>
              </div>
            </div>
          )}

          {activeTab === 'desktop' && (
            <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 p-4">
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Chrome veya Edge adres çubuğunun sağındaki <strong>Uygulamayı Yükle</strong> simgesine tıklayabilir ya da tek tıkla masaüstü kısayol başlatıcısını indirebilirsiniz.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => handleLauncherDownload('windows', 'Windows Başlatıcı (.url)')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-white hover:border-emerald-500 transition-colors whitespace-nowrap"
                >
                  <Laptop className="h-4 w-4 text-emerald-500" />
                  Windows (.url)
                </button>
                <button
                  onClick={() => handleLauncherDownload('mac', 'macOS Başlatıcı (.webloc)')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2.5 text-xs font-semibold text-slate-900 dark:text-white hover:border-emerald-500 transition-colors whitespace-nowrap"
                >
                  <Monitor className="h-4 w-4 text-emerald-500" />
                  Mac (.webloc)
                </button>
                <button
                  onClick={() => handleLauncherDownload('universal', 'Evrensel Başlatıcı (.html)')}
                  className="flex items-center justify-center gap-2 rounded-lg bg-slate-900 dark:bg-emerald-500 px-3 py-2.5 text-xs font-semibold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  Masaüstü Başlatıcı İndir
                </button>
              </div>
              {downloadedLabel && (
                <p className="text-xs font-medium text-emerald-500">
                  {downloadedLabel} indirildi. Masaüstünüze taşıyarak doğrudan başlatabilirsiniz.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
