/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  Brain,
  Crown,
  Download,
  Flame,
  LayoutDashboard,
  Lock,
  Menu,
  Settings,
  Timer,
  Trophy,
  Utensils,
  X,
} from 'lucide-react';
import {
  CodePurchaseRequest,
  IssuedCode,
  ModuleId,
  TopNotificationBanner,
  UserAccount,
} from './types';
import {
  enforcePlanExpiration,
  getActiveSessionEmail,
  loadAccounts,
  persistUserAccount,
  setActiveSessionEmail,
} from './store/storage';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  approvePurchaseRequest,
  createPurchaseRequest,
  generateSignedCode,
  loadCodeRequests,
  rejectPurchaseRequest,
  syncCodeRequestsWithServer,
  verifyAndRedeemCode,
} from './utils/codeSystem';
import {
  getNotificationPermission,
  requestNotificationPermission,
  sendBrowserNotification,
} from './utils/notifications';
import { playPostureChime } from './utils/audio';
import { formatRemainingPlanTime } from './utils/date';
import { AuthLanding } from './components/AuthLanding';
import { InstallModal } from './components/InstallModal';
import { UpgradeModal } from './components/UpgradeModal';
import {
  NotificationPermissionPrompt,
  OfflineIndicator,
  TopNotificationBar,
} from './components/NotificationBanners';
import { HabitsDashboard } from './components/modules/HabitsDashboard';
import { NutritionModule } from './components/modules/NutritionModule';
import { WorkoutModule } from './components/modules/WorkoutModule';
import { FocusModule } from './components/modules/FocusModule';
import { CoachPostureModule } from './components/modules/CoachPostureModule';
import { ChallengesLeaderboardModule } from './components/modules/ChallengesLeaderboardModule';
import { StatsSettingsModule } from './components/modules/StatsSettingsModule';
import { OwnerPanelModule } from './components/modules/OwnerPanelModule';
import { PromoVideoStudio } from './components/PromoVideoStudio';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.FC<{ className?: string }>;
  requiredPlan?: 'pro' | 'plus';
}

const BASE_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Genel Bakış & Alışkanlık', shortLabel: 'Alışkanlık', icon: LayoutDashboard },
  { id: 'nutrition', label: 'Kalori & Beslenme', shortLabel: 'Beslenme', icon: Utensils },
  { id: 'workout', label: 'Antrenman & Fizik', shortLabel: 'Antrenman', icon: Activity, requiredPlan: 'pro' },
  { id: 'focus', label: 'Derin Odaklanma', shortLabel: 'Odak', icon: Timer },
  { id: 'coach', label: 'AI Koç & Postür', shortLabel: 'AI Koç', icon: Brain, requiredPlan: 'plus' },
  { id: 'challenges', label: 'Meydan Okuma & Liderlik', shortLabel: 'Liderlik', icon: Trophy, requiredPlan: 'plus' },
  { id: 'settings', label: 'İstatistik & Ayarlar', shortLabel: 'Ayarlar', icon: Settings },
];

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() => {
    const activeEmail = getActiveSessionEmail();
    if (!activeEmail) return null;
    const accounts = loadAccounts();
    const found = accounts[activeEmail.toLowerCase()];
    if (!found) return null;
    const { updated } = enforcePlanExpiration(found);
    if (updated !== found) {
      persistUserAccount(updated);
    }
    return updated;
  });

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [banner, setBanner] = useState<TopNotificationBanner | null>(null);
  const [showNotifPrompt, setShowNotifPrompt] = useState(false);
  const [codeRequests, setCodeRequests] = useState<CodePurchaseRequest[]>(() => loadCodeRequests());
  const notifiedOwnerReqIdsRef = useRef<Set<string>>(new Set());
  const notifiedBuyerReqIdsRef = useRef<Set<string>>(new Set());

  const { canNativeInstall, isInstalled, platform, installNative } = usePWAInstall();

  // Sync dark/light mode class on <html>
  useEffect(() => {
    const theme = user?.settings.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [user?.settings.theme]);

  // Ask notification permission like a mobile game once signed in
  useEffect(() => {
    if (!user) return;
    const perm = getNotificationPermission();
    const dismissed = sessionStorage.getItem('rutinpro_notif_prompt_seen');
    if (perm === 'default' && !dismissed) {
      const timer = window.setTimeout(() => setShowNotifPrompt(true), 700);
      return () => window.clearTimeout(timer);
    }
  }, [user]);

  // Check 30-day expiration periodically
  useEffect(() => {
    if (!user) return;
    const check = () => {
      setUser((prev) => {
        if (!prev) return null;
        const { updated, expiredNow } = enforcePlanExpiration(prev);
        if (expiredNow) {
          persistUserAccount(updated);
          setBanner({
            id: `exp_${Date.now()}`,
            title: 'Abonelik Süreniz Doldu',
            message: '30 günlük paket süreniz sona erdiği için hesabınız Standart (Ücretsiz) plana döndü.',
            tone: 'warning',
          });
        }
        return updated;
      });
    };
    const interval = window.setInterval(check, 60000);
    return () => window.clearInterval(interval);
  }, [user?.id]);

  const showNotification = useCallback(
    (
      title: string,
      message: string,
      options?: {
        code?: string;
        tone?: TopNotificationBanner['tone'];
        actionRequest?: CodePurchaseRequest;
      }
    ) => {
      setBanner({
        id: `notif_${Date.now()}`,
        title,
        message,
        code: options?.code,
        tone: options?.tone ?? 'info',
        actionRequest: options?.actionRequest,
      });
      sendBrowserNotification(title, options?.code ? `${message} Kod: ${options.code}` : message);
    },
    []
  );

  const handleUpdateUser = useCallback((updater: (prev: UserAccount) => UserAccount) => {
    setUser((prev) => {
      if (!prev) return null;
      const next = updater(prev);
      persistUserAccount(next);
      return next;
    });
  }, []);

  // Sync code purchase requests across tabs & server and trigger Owner / Buyer notifications
  useEffect(() => {
    if (!user) return;

    const processRequests = (list: CodePurchaseRequest[]) => {
      setCodeRequests(list);

      if (user.isOwner) {
        const nextPending = list.find(
          (r) => r.status === 'pending' && !notifiedOwnerReqIdsRef.current.has(r.id)
        );
        if (nextPending) {
          notifiedOwnerReqIdsRef.current.add(nextPending.id);
          const planLabel = nextPending.plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan';
          playPostureChime(user.settings.soundEnabled);
          showNotification(
            `${nextPending.requesterName} ${planLabel} aldı — Kod üretilsin mi?`,
            `${nextPending.requesterEmail} hesabına 30 günlük ${planLabel} aktivasyon kodu oluşturup göndermek istiyor musunuz?`,
            { tone: 'gold', actionRequest: nextPending }
          );
        }
      } else {
        const myEmail = user.email.toLowerCase();
        const resolved = list.find(
          (r) =>
            r.requesterEmail.toLowerCase() === myEmail &&
            r.status !== 'pending' &&
            !notifiedBuyerReqIdsRef.current.has(`${r.id}_${r.status}`)
        );
        if (resolved) {
          notifiedBuyerReqIdsRef.current.add(`${resolved.id}_${resolved.status}`);
          if (resolved.status === 'approved' && resolved.generatedCode) {
            playPostureChime(user.settings.soundEnabled);
            handleUpdateUser((prev) => ({
              ...prev,
              lastPendingCode: resolved.generatedCode,
            }));
            showNotification(
              resolved.plan === 'plus'
                ? 'Kurucu Onayladı! Plus (Elite) Kodun Hazır'
                : 'Kurucu Onayladı! Pro Plan Kodun Hazır',
              'Kurucu talebini onayladı. Tek kullanımlık 30 günlük kodunu "Kod Gir" kutusuna yapıştırabilirsin.',
              { code: resolved.generatedCode, tone: resolved.plan === 'plus' ? 'gold' : 'success' }
            );
          } else if (resolved.status === 'rejected') {
            showNotification(
              'Kod Talebi Reddedildi',
              'Kurucu bu satın alma talebini onaylamadı.',
              { tone: 'warning' }
            );
          }
        }
      }
    };

    syncCodeRequestsWithServer().then(processRequests);

    const interval = window.setInterval(() => {
      syncCodeRequestsWithServer().then(processRequests);
    }, 5000);

    const onStorage = (e: StorageEvent) => {
      if (e.key === 'rutinpro_code_requests_v1') {
        processRequests(loadCodeRequests());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener('storage', onStorage);
    };
  }, [user?.id, user?.isOwner, user?.email, user?.settings.soundEnabled, showNotification, handleUpdateUser]);

  const handleReplaceAccount = useCallback((nextAccount: UserAccount) => {
    const { updated } = enforcePlanExpiration(nextAccount);
    persistUserAccount(updated);
    setActiveSessionEmail(updated.email);
    setUser(updated);
  }, []);

  const handleAllowNotifications = async () => {
    sessionStorage.setItem('rutinpro_notif_prompt_seen', '1');
    setShowNotifPrompt(false);
    const result = await requestNotificationPermission();
    if (result === 'granted') {
      handleUpdateUser((prev) => ({
        ...prev,
        settings: { ...prev.settings, notificationsEnabled: true },
      }));
      showNotification(
        'Bildirimler Aktif!',
        'RutinPro aktivasyon kodlarını ve hatırlatıcıları artık doğrudan bildirim çubuğundan alacaksın.',
        { tone: 'success' }
      );
    }
  };

  const handleTestNotification = async () => {
    const res = await requestNotificationPermission();
    if (res === 'granted') {
      handleUpdateUser((prev) => ({
        ...prev,
        settings: { ...prev.settings, notificationsEnabled: true },
      }));
      showNotification(
        'RutinPro Test Bildirimi',
        'Bildirim kanalınız sorunsuz çalışıyor!',
        { tone: 'success' }
      );
    } else {
      showNotification(
        'Tarayıcı Bildirimleri Kapalı',
        'Cihaz bildirim izni engellendi. Ekran üstü bildirim çubuğu aktif olarak kullanılmaya devam edecek.',
        { tone: 'warning' }
      );
    }
  };

  const handlePurchasePlan = async (plan: 'pro' | 'plus') => {
    if (!user) return;
    if (user.isOwner) {
      const entry = generateSignedCode(plan, 'owner');
      handleUpdateUser((prev) => ({
        ...prev,
        lastPendingCode: entry.code,
        issuedCodes: [entry, ...prev.issuedCodes],
      }));
      showNotification(
        `30 Günlük ${plan === 'plus' ? 'Plus' : 'Pro'} Kodu Üretildi`,
        'Kurucu hesabınız için kod doğrudan oluşturuldu.',
        { code: entry.code, tone: plan === 'plus' ? 'gold' : 'success' }
      );
      return;
    }

    const req = await createPurchaseRequest(user.name, user.email, plan);
    setCodeRequests(loadCodeRequests());
    const planLabel = plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan';
    showNotification(
      `${planLabel} Talebin Kurucuya İletildi`,
      'Kurucuya bildirim gönderildi. Kurucu onaylayıp kodu ürettiğinde bildirim çubuğuna otomatik olarak düşecektir.',
      { tone: 'info' }
    );
    void req;
  };

  const handleApproveCodeRequest = async (requestId: string) => {
    const { request, issuedCode } = await approvePurchaseRequest(requestId);
    setCodeRequests(loadCodeRequests());
    if (!request || !issuedCode) return;

    handleUpdateUser((prev) => ({
      ...prev,
      issuedCodes: [issuedCode, ...prev.issuedCodes],
    }));
    showNotification(
      `Kod Üretildi ve ${request.requesterName} Kullanıcısına Gönderildi`,
      `${request.requesterEmail} için 30 günlük ${request.plan === 'plus' ? 'Plus (Elite)' : 'Pro Plan'} kodu oluşturuldu.`,
      { code: issuedCode.code, tone: request.plan === 'plus' ? 'gold' : 'success' }
    );
  };

  const handleRejectCodeRequest = async (requestId: string) => {
    await rejectPurchaseRequest(requestId);
    setCodeRequests(loadCodeRequests());
    setBanner((prev) => (prev?.actionRequest?.id === requestId ? null : prev));
    showNotification(
      'Kod Talebi Reddedildi',
      'Satın alma talebi reddedildi ve kod üretilmedi.',
      { tone: 'warning' }
    );
  };

  const handleResendLastCode = () => {
    if (!user?.lastPendingCode) return;
    showNotification(
      'Son Üretilen Kod Tekrar Gönderildi',
      'Yeni kod üretilmedi; aynı aktivasyon kodunuz aşağıda ve bildirim çubuğunda paylaşıldı.',
      { code: user.lastPendingCode, tone: 'info' }
    );
  };

  const handleRedeemCode = (rawCode: string): { ok: boolean; message: string } => {
    if (!user) return { ok: false, message: 'Oturum bulunamadı.' };
    const result = verifyAndRedeemCode(rawCode, user.email, user.issuedCodes);
    if (!result.ok || !result.kind) {
      return { ok: false, message: result.message };
    }

    if (result.kind === 'owner') {
      handleUpdateUser((prev) => ({
        ...prev,
        isOwner: true,
        plan: 'plus',
        planExpiresAt: null,
        lastPendingCode: null,
      }));
      showNotification(
        '👑 OWNER (Kurucu) Yetkisi Tanımlandı',
        'Ömür boyu tüm özellikler ve Kurucu Kontrol Paneli hesabınıza açıldı!',
        { tone: 'gold' }
      );
      return { ok: true, message: result.message };
    }

    const planKind = result.kind;
    const expiresAt = Date.now() + THIRTY_DAYS_MS;
    handleUpdateUser((prev) => ({
      ...prev,
      plan: planKind,
      planExpiresAt: expiresAt,
      lastPendingCode:
        prev.lastPendingCode === result.normalizedCode ? null : prev.lastPendingCode,
      issuedCodes: prev.issuedCodes.map((c) =>
        c.code === result.normalizedCode
          ? { ...c, status: 'used', usedAt: Date.now(), usedByEmail: prev.email }
          : c
      ),
    }));
    showNotification(
      planKind === 'plus' ? 'Plus (Elite) Plan Aktif!' : 'Pro Plan Aktif!',
      '30 günlük süreniz başlatıldı. Tüm ilgili modüllerin kilidi açıldı.',
      { tone: 'success' }
    );
    return { ok: true, message: result.message };
  };

  const handleGenerateOwnerCode = (plan: 'pro' | 'plus'): IssuedCode => {
    const entry = generateSignedCode(plan, 'owner');
    handleUpdateUser((prev) => ({
      ...prev,
      issuedCodes: [entry, ...prev.issuedCodes],
    }));
    showNotification(
      `Yeni 30 Günlük ${plan === 'plus' ? 'Plus' : 'Pro'} Kodu Üretildi`,
      'Kurucu panelinden oluşturulan tek kullanımlık imzalı kod hazır.',
      { code: entry.code, tone: plan === 'plus' ? 'gold' : 'success' }
    );
    return entry;
  };

  const handleAddBonusXp = (amount: number) => {
    handleUpdateUser((prev) => ({
      ...prev,
      xp: prev.xp + amount,
    }));
    showNotification(
      `+${amount} XP Eklendi`,
      'Kurucu yetkisiyle hesabınıza deneyim puanı tanımlandı.',
      { tone: 'gold' }
    );
  };

  const handleSignOut = () => {
    setActiveSessionEmail(null);
    setUser(null);
    setActiveModule('dashboard');
  };

  const handleInstallClick = async () => {
    if (canNativeInstall) {
      const accepted = await installNative();
      if (accepted) return;
    }
    setInstallModalOpen(true);
  };

  if (!user) {
    return (
      <>
        <TopNotificationBar banner={banner} onDismiss={() => setBanner(null)} />
        <OfflineIndicator />
        <AuthLanding
          onAuthenticated={(acc, isQuick) => {
            setUser(acc);
            if (isQuick) {
              showNotification(
                'Hızlı Hesap Oluşturuldu!',
                `Giriş bilgilerin: ${acc.email} / Şifre: ${acc.password}`,
                { tone: 'success' }
              );
            }
          }}
          onOpenInstallModal={handleInstallClick}
          onOpenPromo={() => setPromoOpen(true)}
          isInstalled={isInstalled}
        />
        <InstallModal
          open={installModalOpen}
          onClose={() => setInstallModalOpen(false)}
          platform={platform}
          canNativeInstall={canNativeInstall}
          isInstalled={isInstalled}
          onNativeInstall={installNative}
        />
        <PromoVideoStudio open={promoOpen} onClose={() => setPromoOpen(false)} />
      </>
    );
  }

  const navItems: NavItem[] = user.isOwner
    ? [
        ...BASE_NAV_ITEMS,
        { id: 'owner', label: 'Kurucu Kontrol Paneli', shortLabel: 'Kurucu', icon: Crown },
      ]
    : BASE_NAV_ITEMS;

  const isModuleLocked = (item: NavItem): boolean => {
    if (user.isOwner) return false;
    if (!item.requiredPlan) return false;
    if (item.requiredPlan === 'pro') return user.plan === 'free';
    if (item.requiredPlan === 'plus') return user.plan !== 'plus';
    return false;
  };

  const pendingOwnerRequestsCount = user.isOwner
    ? codeRequests.filter((r) => r.status === 'pending').length
    : 0;
  const latestBuyerRequest = !user.isOwner
    ? codeRequests.find((r) => r.requesterEmail.toLowerCase() === user.email.toLowerCase()) ?? null
    : null;

  const currentNav = navItems.find((n) => n.id === activeModule) ?? navItems[0];
  const level = Math.floor(user.xp / 250) + 1;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090C12] text-slate-900 dark:text-slate-100 flex">
      <TopNotificationBar
        banner={banner}
        onDismiss={() => setBanner(null)}
        onApproveRequest={handleApproveCodeRequest}
        onRejectRequest={handleRejectCodeRequest}
      />
      <OfflineIndicator />

      <NotificationPermissionPrompt
        open={showNotifPrompt}
        onAllow={handleAllowNotifications}
        onLater={() => {
          sessionStorage.setItem('rutinpro_notif_prompt_seen', '1');
          setShowNotifPrompt(false);
        }}
      />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0D111A]">
        <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200 dark:border-slate-800/80">
          <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            Rutin<span className="text-emerald-500">Pro</span>
          </span>
          {user.isOwner && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[11px] font-extrabold text-amber-400 whitespace-nowrap">
              👑 OWNER
            </span>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            const locked = isModuleLocked(item);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveModule(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      item.id === 'owner' ? 'text-amber-400' : ''
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'owner' && pendingOwnerRequestsCount > 0 ? (
                  <span className="font-mono text-[11px] font-bold text-amber-400 tabular-nums shrink-0">
                    {pendingOwnerRequestsCount}
                  </span>
                ) : (
                  locked && <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/80 space-y-2.5">
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#131926] py-2.5 px-3 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500 transition-colors"
            >
              <Download className="h-4 w-4 text-emerald-500" />
              Uygulamayı İndir
            </button>
          )}
          <button
            type="button"
            onClick={() => setUpgradeModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 px-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
          >
            <Crown className="h-4 w-4" />
            {user.isOwner
              ? 'Kurucu Yetkisi Aktif'
              : user.plan === 'free'
              ? 'Planını Yükselt / Kod Gir'
              : `${user.plan.toUpperCase()} · Kod / Plan`}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 pb-20 lg:pb-8">
        {/* Top Bar Contract: clean 3-zone header */}
        <header className="sticky top-0 z-30 h-14 sm:h-16 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#090C12]/85 backdrop-blur-md">
          <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Menüyü aç"
                className="lg:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Menu className="h-5 w-5" />
              </button>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                {currentNav.label}
              </h1>
            </div>

            <div className="hidden md:flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                Sv. {level} · {user.xp} XP
              </span>
              <span aria-hidden="true">·</span>
              {user.isOwner ? (
                <span className="font-bold text-amber-400">👑 OWNER</span>
              ) : user.plan === 'free' ? (
                <span>Standart Plan</span>
              ) : (
                <span className="font-semibold text-emerald-500 tabular-nums">
                  {user.plan.toUpperCase()} · {formatRemainingPlanTime(user.planExpiresAt)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:border-emerald-500 whitespace-nowrap shrink-0"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-500" />
                  Uygulamayı İndir
                </button>
              )}
              <button
                type="button"
                onClick={() => setUpgradeModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Crown className="h-3.5 w-3.5" />
                {user.isOwner ? '👑 OWNER' : 'Planını Yükselt'}
              </button>
            </div>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 py-6">
          {activeModule === 'dashboard' && (
            <HabitsDashboard
              user={user}
              onUpdateUser={handleUpdateUser}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'nutrition' && (
            <NutritionModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'workout' && (
            <WorkoutModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'focus' && (
            <FocusModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onNotify={(t, m) => showNotification(t, m, { tone: 'success' })}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'coach' && (
            <CoachPostureModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onNavigate={(m) => setActiveModule(m)}
              onNotify={(t, m) => showNotification(t, m, { tone: 'info' })}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'challenges' && (
            <ChallengesLeaderboardModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
            />
          )}
          {activeModule === 'settings' && (
            <StatsSettingsModule
              user={user}
              onUpdateUser={handleUpdateUser}
              onReplaceAccount={handleReplaceAccount}
              onTestNotification={handleTestNotification}
              onSignOut={handleSignOut}
              onOpenUpgrade={() => setUpgradeModalOpen(true)}
              onOpenPromo={() => setPromoOpen(true)}
            />
          )}
          {activeModule === 'owner' && user.isOwner && (
            <OwnerPanelModule
              user={user}
              codeRequests={codeRequests}
              onApproveRequest={handleApproveCodeRequest}
              onRejectRequest={handleRejectCodeRequest}
              onGenerateOwnerCode={handleGenerateOwnerCode}
              onAddBonusXp={handleAddBonusXp}
              onOpenPromo={() => setPromoOpen(true)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Compact 16 height, <= 15% cap) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0D111A]/95 backdrop-blur-md">
        <div className="grid grid-cols-5 h-full">
          {[
            { id: 'dashboard' as ModuleId, label: 'Alışkanlık', icon: Flame },
            { id: 'nutrition' as ModuleId, label: 'Beslenme', icon: Utensils },
            { id: 'workout' as ModuleId, label: 'Antrenman', icon: Activity },
            { id: 'focus' as ModuleId, label: 'Odak', icon: Timer },
            { id: 'settings' as ModuleId, label: 'Ayarlar', icon: Settings },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeModule === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveModule(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                  active ? 'text-emerald-500' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Mobile Full Drawer for all 7+1 modules */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[80] flex bg-black/60 backdrop-blur-sm">
          <div className="w-72 max-w-[85%] bg-white dark:bg-[#0D111A] h-full p-5 flex flex-col justify-between border-r border-slate-200 dark:border-slate-800">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  Rutin<span className="text-emerald-500">Pro</span>
                </span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Menüyü kapat"
                  className="p-2 rounded-lg text-slate-500"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-4 space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  const locked = isModuleLocked(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveModule(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                        active
                          ? 'bg-emerald-500/15 text-emerald-500 font-semibold'
                          : 'text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </span>
                      {locked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
              {!isInstalled && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleInstallClick();
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 py-2.5 text-xs font-bold"
                >
                  <Download className="h-4 w-4 text-emerald-500" />
                  Uygulamayı İndir
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setUpgradeModalOpen(true);
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 text-xs font-bold text-slate-950"
              >
                <Crown className="h-4 w-4" />
                Planını Yükselt / Kod Gir
              </button>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Modals */}
      <InstallModal
        open={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        platform={platform}
        canNativeInstall={canNativeInstall}
        isInstalled={isInstalled}
        onNativeInstall={installNative}
      />

      <UpgradeModal
        open={upgradeModalOpen}
        onClose={() => setUpgradeModalOpen(false)}
        currentPlan={user.plan}
        planExpiresAt={user.planExpiresAt}
        isOwner={user.isOwner}
        lastPendingCode={user.lastPendingCode}
        latestRequest={latestBuyerRequest}
        onPurchasePlan={handlePurchasePlan}
        onResendLastCode={handleResendLastCode}
        onRedeemCode={handleRedeemCode}
      />

      <PromoVideoStudio open={promoOpen} onClose={() => setPromoOpen(false)} />
    </div>
  );
}
