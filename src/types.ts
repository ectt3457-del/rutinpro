export type PlanTier = 'free' | 'pro' | 'plus';

export type ModuleId =
  | 'dashboard'
  | 'nutrition'
  | 'workout'
  | 'focus'
  | 'coach'
  | 'challenges'
  | 'settings'
  | 'owner';

export type HabitCategory = 'Sağlık' | 'Fitness' | 'Zihin' | 'Üretkenlik';

export interface Habit {
  id: string;
  title: string;
  category: HabitCategory;
  targetTime: string;
  createdAt: string;
}

export type MealType = 'Kahvaltı' | 'Öğle' | 'Akşam' | 'Ara Öğün';

export interface MealEntry {
  id: string;
  name: string;
  mealType: MealType;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  createdAt: string;
  scanned?: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  weightKg: number;
  completedSets: number;
}

export interface WorkoutRoutine {
  id: string;
  name: string;
  focusArea: string;
  exercises: WorkoutExercise[];
}

export interface WorkoutLog {
  id: string;
  routineName: string;
  date: string;
  durationMin: number;
  totalVolumeKg: number;
}

export interface WeightEntry {
  date: string;
  weightKg: number;
}

export interface FocusSession {
  id: string;
  date: string;
  minutes: number;
  label: string;
  completedAt: string;
}

export interface BlockedApp {
  id: string;
  name: string;
  category: string;
  blocked: boolean;
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  targetDays: number;
  completedDates: string[];
  rewardXp: number;
}

export interface IssuedCode {
  code: string;
  plan: 'pro' | 'plus';
  signature: string;
  createdAt: number;
  usedAt: number | null;
  usedByEmail: string | null;
  status: 'active' | 'used';
  source: 'checkout' | 'owner';
}

export interface UserSettings {
  theme: 'dark' | 'light';
  soundEnabled: boolean;
  notificationsEnabled: boolean;
  dailyCalorieTarget: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
  waterTargetMl: number;
  postureIntervalMin: number;
}

export interface CoachMessage {
  id: string;
  role: 'coach' | 'user';
  text: string;
  timestamp: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  password: string;
  createdAt: number;
  xp: number;
  plan: PlanTier;
  planExpiresAt: number | null;
  isOwner: boolean;
  habits: Habit[];
  habitLogs: Record<string, string[]>;
  waterMlByDate: Record<string, number>;
  mealsByDate: Record<string, MealEntry[]>;
  workoutRoutines: WorkoutRoutine[];
  workoutLogs: WorkoutLog[];
  weightHistory: WeightEntry[];
  focusSessions: FocusSession[];
  blockedApps: BlockedApp[];
  challenges: ChallengeItem[];
  postureChecksByDate: Record<string, number>;
  coachHistory: CoachMessage[];
  lastPendingCode: string | null;
  issuedCodes: IssuedCode[];
  settings: UserSettings;
}

export interface CodePurchaseRequest {
  id: string;
  requesterName: string;
  requesterEmail: string;
  plan: 'pro' | 'plus';
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  resolvedAt: number | null;
  generatedCode: string | null;
}

export interface TopNotificationBanner {
  id: string;
  title: string;
  message: string;
  code?: string;
  tone: 'info' | 'success' | 'warning' | 'gold';
  actionRequest?: CodePurchaseRequest;
}
