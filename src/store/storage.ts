import { UserAccount } from '../types';
import { getTodayKey, toDateKey } from '../utils/date';

const ACCOUNTS_KEY = 'rutinpro_accounts_v1';
const SESSION_KEY = 'rutinpro_active_email_v1';

export function createDefaultUserData(
  name: string,
  email: string,
  password: string
): UserAccount {
  const today = getTodayKey();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = toDateKey(yesterdayDate);

  const twoDaysAgoDate = new Date();
  twoDaysAgoDate.setDate(twoDaysAgoDate.getDate() - 2);
  const twoDaysAgo = toDateKey(twoDaysAgoDate);

  const d5 = new Date();
  d5.setDate(d5.getDate() - 5);
  const d10 = new Date();
  d10.setDate(d10.getDate() - 10);

  return {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim() || 'Sporcu',
    email: email.trim().toLowerCase(),
    password,
    createdAt: Date.now(),
    xp: 120,
    plan: 'free',
    planExpiresAt: null,
    isOwner: false,
    habits: [
      {
        id: 'hab-1',
        title: 'Sabah 500ml su ve esneme',
        category: 'Sağlık',
        targetTime: '07:30',
        createdAt: today,
      },
      {
        id: 'hab-2',
        title: '25 dk kesintisiz derin çalışma',
        category: 'Üretkenlik',
        targetTime: '10:00',
        createdAt: today,
      },
    ],
    habitLogs: {
      [twoDaysAgo]: ['hab-1', 'hab-2'],
      [yesterday]: ['hab-1', 'hab-2'],
      [today]: ['hab-1'],
    },
    waterMlByDate: {
      [today]: 750,
    },
    mealsByDate: {
      [today]: [
        {
          id: 'meal-init-1',
          name: 'Haşlanmış Yumurta (3 adet) & Tam Buğday Ekmek',
          mealType: 'Kahvaltı',
          calories: 380,
          protein: 24,
          carbs: 28,
          fat: 18,
          createdAt: '08:15',
        },
      ],
    },
    workoutRoutines: [
      {
        id: 'rt-push',
        name: 'İtiş Günü (Göğüs / Omuz / Triceps)',
        focusArea: 'Üst Vücut Güç',
        exercises: [
          { id: 'ex-1', name: 'Bench Press', sets: 4, reps: '8-10', weightKg: 70, completedSets: 0 },
          { id: 'ex-2', name: 'Overhead Dumbbell Press', sets: 3, reps: '10-12', weightKg: 20, completedSets: 0 },
          { id: 'ex-3', name: 'Incline Dumbbell Fly', sets: 3, reps: '12', weightKg: 14, completedSets: 0 },
          { id: 'ex-4', name: 'Triceps Rope Pushdown', sets: 3, reps: '12-15', weightKg: 25, completedSets: 0 },
        ],
      },
      {
        id: 'rt-pull',
        name: 'Çekiş Günü (Sırt / Biceps)',
        focusArea: 'Sırt & Postür',
        exercises: [
          { id: 'ex-5', name: 'Barfiks / Lat Pulldown', sets: 4, reps: '8-12', weightKg: 55, completedSets: 0 },
          { id: 'ex-6', name: 'Barbell Row', sets: 4, reps: '8-10', weightKg: 60, completedSets: 0 },
          { id: 'ex-7', name: 'Face Pull (Postür)', sets: 3, reps: '15', weightKg: 18, completedSets: 0 },
          { id: 'ex-8', name: 'Dumbbell Hammer Curl', sets: 3, reps: '12', weightKg: 14, completedSets: 0 },
        ],
      },
      {
        id: 'rt-legs',
        name: 'Bacak & Core Dayanıklılık',
        focusArea: 'Alt Vücut',
        exercises: [
          { id: 'ex-9', name: 'Barbell Squat', sets: 4, reps: '6-8', weightKg: 85, completedSets: 0 },
          { id: 'ex-10', name: 'Romanian Deadlift', sets: 3, reps: '10', weightKg: 70, completedSets: 0 },
          { id: 'ex-11', name: 'Walking Lunge', sets: 3, reps: '12/bacak', weightKg: 16, completedSets: 0 },
          { id: 'ex-12', name: 'Plank', sets: 3, reps: '60 sn', weightKg: 0, completedSets: 0 },
        ],
      },
    ],
    workoutLogs: [
      {
        id: 'wlog-1',
        routineName: 'İtiş Günü (Göğüs / Omuz / Triceps)',
        date: yesterday,
        durationMin: 48,
        totalVolumeKg: 4120,
      },
    ],
    weightHistory: [
      { date: toDateKey(d10), weightKg: 79.4 },
      { date: toDateKey(d5), weightKg: 78.8 },
      { date: yesterday, weightKg: 78.3 },
    ],
    focusSessions: [],
    blockedApps: [
      { id: 'app-ig', name: 'Instagram', category: 'Sosyal Medya', blocked: true },
      { id: 'app-tt', name: 'TikTok', category: 'Kısa Video', blocked: true },
      { id: 'app-yt', name: 'YouTube Shorts', category: 'Video', blocked: true },
      { id: 'app-x', name: 'X (Twitter)', category: 'Akış', blocked: false },
      { id: 'app-wp', name: 'WhatsApp Web', category: 'Mesajlaşma', blocked: false },
    ],
    challenges: [
      {
        id: 'chl-water',
        title: '30 Gün Günde 2.5L Su Disiplini',
        description: 'Her gün en az 2500 ml su içerek metabolik enerjiyi zirvede tut.',
        targetDays: 30,
        completedDates: [twoDaysAgo, yesterday],
        rewardXp: 500,
      },
      {
        id: 'chl-sugar',
        title: '30 Gün Şekersiz & Temiz Beslenme',
        description: 'Rafine şeker ve paketli atıştırmalıklardan uzak dur.',
        targetDays: 30,
        completedDates: [yesterday],
        rewardXp: 650,
      },
      {
        id: 'chl-focus',
        title: '30 Gün Derin Odaklanma Serisi',
        description: 'Her gün telefon kilidi açık en az 1 odak oturumu tamamla.',
        targetDays: 30,
        completedDates: [twoDaysAgo],
        rewardXp: 600,
      },
    ],
    postureChecksByDate: {},
    coachHistory: [],
    lastPendingCode: null,
    issuedCodes: [],
    settings: {
      theme: 'dark',
      soundEnabled: true,
      notificationsEnabled: false,
      dailyCalorieTarget: 2200,
      proteinTarget: 150,
      carbTarget: 220,
      fatTarget: 70,
      waterTargetMl: 2500,
      postureIntervalMin: 20,
    },
  };
}

export function loadAccounts(): Record<string, UserAccount> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, UserAccount>) : {};
  } catch {
    return {};
  }
}

export function saveAccounts(accounts: Record<string, UserAccount>): void {
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore storage errors
  }
}

export function getActiveSessionEmail(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function setActiveSessionEmail(email: string | null): void {
  try {
    if (email) {
      localStorage.setItem(SESSION_KEY, email.toLowerCase());
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function enforcePlanExpiration(account: UserAccount): {
  updated: UserAccount;
  expiredNow: boolean;
} {
  if (account.isOwner) {
    if (account.plan !== 'plus' || account.planExpiresAt !== null) {
      return {
        updated: { ...account, plan: 'plus', planExpiresAt: null },
        expiredNow: false,
      };
    }
    return { updated: account, expiredNow: false };
  }
  if (account.plan !== 'free' && account.planExpiresAt !== null && Date.now() >= account.planExpiresAt) {
    return {
      updated: {
        ...account,
        plan: 'free',
        planExpiresAt: null,
      },
      expiredNow: true,
    };
  }
  return { updated: account, expiredNow: false };
}

export function registerAccount(
  name: string,
  email: string,
  password: string
): { ok: true; account: UserAccount } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { ok: false, error: 'Lütfen geçerli bir e-posta adresi girin.' };
  }
  if (password.length < 4) {
    return { ok: false, error: 'Şifreniz en az 4 karakter olmalıdır.' };
  }
  const accounts = loadAccounts();
  if (accounts[cleanEmail]) {
    return { ok: false, error: 'Bu e-posta adresi ile zaten kayıtlı bir hesap var.' };
  }
  const newAcc = createDefaultUserData(name, cleanEmail, password);
  accounts[cleanEmail] = newAcc;
  saveAccounts(accounts);
  setActiveSessionEmail(cleanEmail);
  return { ok: true, account: newAcc };
}

export function loginAccount(
  email: string,
  password: string
): { ok: true; account: UserAccount } | { ok: false; error: string } {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  const existing = accounts[cleanEmail];
  if (!existing) {
    return { ok: false, error: 'Bu e-posta adresine ait hesap bulunamadı.' };
  }
  if (existing.password !== password) {
    return { ok: false, error: 'Hatalı şifre girdiniz. Lütfen tekrar deneyin.' };
  }
  const { updated } = enforcePlanExpiration(existing);
  accounts[cleanEmail] = updated;
  saveAccounts(accounts);
  setActiveSessionEmail(cleanEmail);
  return { ok: true, account: updated };
}

export function quickCreateAccount(): UserAccount {
  const rand = Math.floor(1000 + Math.random() * 9000);
  const email = `sporcu${rand}@rutinpro.app`;
  const pass = `rp${rand}`;
  const accounts = loadAccounts();
  const newAcc = createDefaultUserData(`Sporcu #${rand}`, email, pass);
  accounts[email] = newAcc;
  saveAccounts(accounts);
  setActiveSessionEmail(email);
  return newAcc;
}

export function persistUserAccount(account: UserAccount): void {
  const accounts = loadAccounts();
  accounts[account.email.toLowerCase()] = account;
  saveAccounts(accounts);
}

export function exportAccountJson(account: UserAccount): void {
  const payload = {
    app: 'RutinPro',
    version: 1,
    exportedAt: new Date().toISOString(),
    account,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rutinpro-yedek-${getTodayKey()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseImportedBackup(rawJson: string): {
  ok: true;
  account: UserAccount;
} | { ok: false; error: string } {
  try {
    const parsed = JSON.parse(rawJson);
    const candidate = parsed?.account ?? parsed;
    if (
      !candidate ||
      typeof candidate.email !== 'string' ||
      !Array.isArray(candidate.habits) ||
      typeof candidate.settings !== 'object'
    ) {
      return { ok: false, error: 'Geçersiz RutinPro yedek dosyası formatı.' };
    }
    return { ok: true, account: candidate as UserAccount };
  } catch {
    return { ok: false, error: 'JSON dosyası okunamadı. Dosyanın bozuk olmadığından emin olun.' };
  }
}
