import React, { useRef, useState } from 'react';
import { Camera, Crown, Lock, Plus, ScanLine, Trash2, Upload, Utensils } from 'lucide-react';
import { MealEntry, MealType, UserAccount } from '../../types';
import { getTodayKey } from '../../utils/date';
import { analyzeFoodImageLocally, ScannedFoodResult } from '../../utils/foodAnalyzer';
import { playSuccessTap } from '../../utils/audio';

interface NutritionModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onOpenUpgrade: () => void;
}

const MEAL_TYPES: MealType[] = ['Kahvaltı', 'Öğle', 'Akşam', 'Ara Öğün'];

const QUICK_PRESETS = [
  { name: 'Izgara Tavuk Göğsü (180g) & Pilav', calories: 480, protein: 44, carbs: 46, fat: 10 },
  { name: 'Yulaf Ezmesi (60g) & Süt & Muz', calories: 365, protein: 14, carbs: 60, fat: 7 },
  { name: 'Mercimek Çorbası & Tam Buğday Ekmek', calories: 270, protein: 12, carbs: 42, fat: 5 },
  { name: 'Süzme Yoğurt (200g) & Çiğ Badem (20g)', calories: 245, protein: 18, carbs: 10, fat: 14 },
];

export const NutritionModule: React.FC<NutritionModuleProps> = ({
  user,
  onUpdateUser,
  onOpenUpgrade,
}) => {
  const today = getTodayKey();
  const meals = user.mealsByDate[today] ?? [];
  const hasPlus = user.isOwner || user.plan === 'plus';

  const totalCal = meals.reduce((s, m) => s + m.calories, 0);
  const totalProtein = meals.reduce((s, m) => s + m.protein, 0);
  const totalCarbs = meals.reduce((s, m) => s + m.carbs, 0);
  const totalFat = meals.reduce((s, m) => s + m.fat, 0);

  const [name, setName] = useState('');
  const [mealType, setMealType] = useState<MealType>('Öğle');
  const [calories, setCalories] = useState('420');
  const [protein, setProtein] = useState('32');
  const [carbs, setCarbs] = useState('40');
  const [fat, setFat] = useState('12');

  // Food Scan state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const [scanPreviewUrl, setScanPreviewUrl] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scanResult, setScanResult] = useState<ScannedFoodResult | null>(null);

  const addMeal = (entry: Omit<MealEntry, 'id' | 'createdAt'>) => {
    playSuccessTap(user.settings.soundEnabled);
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const full: MealEntry = {
      ...entry,
      id: `meal_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      createdAt: timeStr,
    };
    onUpdateUser((prev) => ({
      ...prev,
      xp: prev.xp + 15,
      mealsByDate: {
        ...prev.mealsByDate,
        [today]: [full, ...(prev.mealsByDate[today] ?? [])],
      },
    }));
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addMeal({
      name: name.trim(),
      mealType,
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
      carbs: Math.max(0, Number(carbs) || 0),
      fat: Math.max(0, Number(fat) || 0),
    });
    setName('');
  };

  const deleteMeal = (id: string) => {
    onUpdateUser((prev) => ({
      ...prev,
      mealsByDate: {
        ...prev.mealsByDate,
        [today]: (prev.mealsByDate[today] ?? []).filter((m) => m.id !== id),
      },
    }));
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (scanPreviewUrl) URL.revokeObjectURL(scanPreviewUrl);
    const preview = URL.createObjectURL(file);
    setScanPreviewUrl(preview);
    setScanning(true);
    setScanResult(null);
    const result = await analyzeFoodImageLocally(file);
    setScanResult(result);
    setScanning(false);
    e.target.value = '';
  };

  const macroBars = [
    {
      label: 'Kalori',
      val: totalCal,
      target: user.settings.dailyCalorieTarget,
      unit: 'kcal',
      color: 'bg-emerald-500',
    },
    {
      label: 'Protein',
      val: totalProtein,
      target: user.settings.proteinTarget,
      unit: 'g',
      color: 'bg-sky-400',
    },
    {
      label: 'Karbonhidrat',
      val: totalCarbs,
      target: user.settings.carbTarget,
      unit: 'g',
      color: 'bg-amber-400',
    },
    {
      label: 'Yağ',
      val: totalFat,
      target: user.settings.fatTarget,
      unit: 'g',
      color: 'bg-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Macro Progress Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {macroBars.map((m) => {
          const pct = Math.min(100, Math.round((m.val / Math.max(1, m.target)) * 100));
          return (
            <div
              key={m.label}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
                <span>{m.label}</span>
                <span className="font-mono tabular-nums">%{pct}</span>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {m.val}{' '}
                <span className="text-xs font-normal text-slate-500">
                  / {m.target} {m.unit}
                </span>
              </p>
              <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${m.color}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Food Scan & Manual Entry */}
        <div className="lg:col-span-5 space-y-6">
          {/* Yemek Tara (Food Scan) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <ScanLine className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Yemek Tara (Food Scan)
                </h2>
              </div>
              {!hasPlus && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-500">
                  <Crown className="h-3.5 w-3.5" /> Plus
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Cihaz içi yerel görüntü işleme motoru tabak renk ve porsiyon profilinden kalori & makro tahmini yapar.
            </p>

            {!hasPlus ? (
              <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
                <Lock className="h-6 w-6 text-amber-500 mx-auto" />
                <p className="mt-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Kamera ve dosya yüklemeli Yemek Tara özelliği Plus (Elite) plan ile açılır.
                </p>
                <button
                  onClick={onOpenUpgrade}
                  className="mt-3 rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors"
                >
                  Plus Plana Yükselt
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileSelected}
                  className="hidden"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileSelected}
                  className="hidden"
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-2.5 px-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    <Camera className="h-4 w-4" />
                    Kamera ile Çek
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 py-2.5 px-3 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-emerald-500 transition-colors"
                  >
                    <Upload className="h-4 w-4" />
                    Fotoğraf Yükle
                  </button>
                </div>

                {scanPreviewUrl && (
                  <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950">
                    <img
                      src={scanPreviewUrl}
                      alt="Taranan öğün önizlemesi"
                      className="h-44 w-full object-cover"
                    />
                  </div>
                )}

                {scanning && (
                  <p className="text-xs font-medium text-emerald-500">
                    Yerel renk spektrumu ve porsiyon yoğunluğu analiz ediliyor...
                  </p>
                )}

                {scanResult && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {scanResult.name}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                          {scanResult.analysisNote}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums shrink-0">
                        %{scanResult.confidence} güven
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs tabular-nums">
                      <div className="rounded-lg bg-white/70 dark:bg-slate-900/80 p-2">
                        <p className="text-slate-500 text-[10px]">Kalori</p>
                        <p className="font-bold text-slate-900 dark:text-white">{scanResult.calories}</p>
                      </div>
                      <div className="rounded-lg bg-white/70 dark:bg-slate-900/80 p-2">
                        <p className="text-slate-500 text-[10px]">Protein</p>
                        <p className="font-bold text-sky-400">{scanResult.protein}g</p>
                      </div>
                      <div className="rounded-lg bg-white/70 dark:bg-slate-900/80 p-2">
                        <p className="text-slate-500 text-[10px]">Karb</p>
                        <p className="font-bold text-amber-400">{scanResult.carbs}g</p>
                      </div>
                      <div className="rounded-lg bg-white/70 dark:bg-slate-900/80 p-2">
                        <p className="text-slate-500 text-[10px]">Yağ</p>
                        <p className="font-bold text-rose-400">{scanResult.fat}g</p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        addMeal({
                          name: scanResult.name,
                          mealType,
                          calories: scanResult.calories,
                          protein: scanResult.protein,
                          carbs: scanResult.carbs,
                          fat: scanResult.fat,
                          scanned: true,
                        });
                        setScanResult(null);
                      }}
                      className="w-full rounded-lg bg-emerald-500 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                    >
                      Bugünkü Öğünlere Ekle (+15 XP)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Manual Meal Form */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Manuel Öğün Ekle
            </h2>
            <form onSubmit={handleManualAdd} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Yemek adı..."
                  className="sm:col-span-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                />
                <select
                  value={mealType}
                  onChange={(e) => setMealType(e.target.value as MealType)}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 text-xs font-medium"
                >
                  {MEAL_TYPES.map((mt) => (
                    <option key={mt} value={mt}>
                      {mt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Kalori</label>
                  <input
                    type="number"
                    min={0}
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Prot (g)</label>
                  <input
                    type="number"
                    min={0}
                    value={protein}
                    onChange={(e) => setProtein(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Karb (g)</label>
                  <input
                    type="number"
                    min={0}
                    value={carbs}
                    onChange={(e) => setCarbs(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">Yağ (g)</label>
                  <input
                    type="number"
                    min={0}
                    value={fat}
                    onChange={(e) => setFat(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-900 dark:bg-white py-2.5 text-xs font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity"
              >
                <Plus className="h-4 w-4" />
                Öğünü Kaydet
              </button>
            </form>
          </div>
        </div>

        {/* Right: Quick Presets & Today's Meals Log */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Hızlı Öğün Şablonları
            </h2>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  type="button"
                  onClick={() =>
                    addMeal({
                      name: preset.name,
                      mealType,
                      calories: preset.calories,
                      protein: preset.protein,
                      carbs: preset.carbs,
                      fat: preset.fat,
                    })
                  }
                  className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-left hover:border-emerald-500 transition-colors"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {preset.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 mt-0.5 tabular-nums">
                      {preset.calories} kcal · {preset.protein}g P
                    </p>
                  </div>
                  <Plus className="h-4 w-4 text-emerald-500 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Bugünkü Öğün Kayıtları
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {meals.length} öğün
              </span>
            </div>

            {meals.length === 0 ? (
              <div className="py-10 text-center">
                <Utensils className="h-8 w-8 text-slate-400 mx-auto" />
                <p className="mt-2 text-sm text-slate-500">Bugün henüz öğün eklenmedi.</p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                {meals.map((meal) => (
                  <div key={meal.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {meal.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        {meal.mealType} · {meal.createdAt}
                        {meal.scanned ? ' · Kamera Taraması' : ''} · P:{meal.protein}g K:{meal.carbs}g Y:{meal.fat}g
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono text-sm font-bold text-emerald-500 tabular-nums">
                        {meal.calories} kcal
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteMeal(meal.id)}
                        aria-label="Öğünü sil"
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
