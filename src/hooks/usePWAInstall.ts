import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type DevicePlatform = 'ios' | 'android' | 'windows' | 'mac' | 'other';

export function detectPlatform(): DevicePlatform {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|ipod/.test(ua)) return 'ios';
  if (/android/.test(ua)) return 'android';
  if (/macintosh|mac os x/.test(ua)) return 'mac';
  if (/windows|win32|win64/.test(ua)) return 'windows';
  return 'other';
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [platform, setPlatform] = useState<DevicePlatform>('other');

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);
    setPlatform(detectPlatform());

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installNative = async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    canNativeInstall: !!deferredPrompt,
    isInstalled,
    platform,
    isIOS: platform === 'ios',
    installNative,
  };
}

export function downloadDesktopLauncher(target: 'windows' | 'mac' | 'universal'): void {
  const appUrl = window.location.origin;
  let content = '';
  let filename = '';
  let mime = 'text/plain;charset=utf-8';

  if (target === 'windows') {
    content = `[InternetShortcut]\r\nURL=${appUrl}\r\nIconIndex=0\r\n`;
    filename = 'RutinPro-Baslatici.url';
  } else if (target === 'mac') {
    content = `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n<dict>\n  <key>URL</key>\n  <string>${appUrl}</string>\n</dict>\n</plist>\n`;
    filename = 'RutinPro-Baslatici.webloc';
  } else {
    mime = 'text/html;charset=utf-8';
    filename = 'RutinPro-Uygulama.html';
    content = `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <title>RutinPro Başlatıcı</title>
  <meta http-equiv="refresh" content="0; url=${appUrl}" />
  <style>
    body { background:#090C12; color:#F8FAFC; font-family:system-ui,sans-serif; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; }
    a { color:#10B981; font-weight:600; }
  </style>
</head>
<body>
  <p>RutinPro başlatılıyor... Yönlendirme olmazsa <a href="${appUrl}">buraya tıklayın</a>.</p>
</body>
</html>`;
  }

  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
