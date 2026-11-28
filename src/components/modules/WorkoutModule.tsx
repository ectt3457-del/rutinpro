import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Dumbbell,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Scale,
  Timer,
  Trash2,
} from 'lucide-react';
import { UserAccount, WorkoutRoutine } from '../../types';
import { formatShortTurkishDate, getTodayKey } from '../../utils/date';
import { playRestEndBeep, playSuccessTap } from '../../utils/audio';
import { LockedModuleCard } from '../LockedModuleCard';

interface WorkoutModuleProps {
  user: UserAccount;
  onUpdateUser: (updater: (prev: UserAccount) => UserAccount) => void;
  onOpenUpgrade: () => void;
}

export const WorkoutModule: React.FC<WorkoutModuleProps> = ({
  user,
  onUpdateUser,
  onOpenUpgrade,
}) => {
  const hasAccess = user.isOwner || user.plan === 'pro' || user.plan === 'plus';

  const [selectedRoutineId, setSelectedRoutineId] = useState<string>(
    user.workoutRoutines[0]?.id ?? ''
  );
  const [newRoutineName, setNewRoutineName] = useState('');
  const [newRoutineFocus, setNewRoutineFocus] = useState('Tam Vücut');

  // Add Exercise inside selected routine
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10-12');
  const [exWeight, setExWeight] = useState('40');

  // Rest timer
  const [restDuration, setRestDuration] = useState(60);
  const [restLeft, setRestLeft] = useState(60);
  const [restRunning, setRestRunning] = useState(false);

  // Weight logger
  const [weightInput, setWeightInput] = useState(
    String(user.weightHistory[user.weightHistory.length - 1]?.weightKg ?? 78)
  );
  const [weightDate, setWeightDate] = useState(getTodayKey());

  useEffect(() => {
    if (!restRunning) return;
    const timer = window.setInterval(() => {
      setRestLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          playRestEndBeep(user.settings.soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restRunning, user.settings.soundEnabled]);

  if (!hasAccess) {
    return (
      <LockedModuleCard
        title="Antrenman & Fizik Gelişimi"
        requiredPlan="Pro"
        description="Kişisel antrenman programları oluşturun, set/tekrar/ağırlık hacminizi kaydedin ve vücut ağırlığı eğrinizi görselleştirin."
        highlights={[
          'Hazır İtiş / Çekiş / Bacak rutinleri ve özel program kurucu',
          'Sesli bildirimli dinlenme kronometresi (30s / 60s / 90s / 120s)',
          'Tarih bazlı vücut ağırlığı değişim grafiği',
        ]}
        onUpgradeClick={onOpenUpgrade}
      />
    );
  }

  const activeRoutine =
    user.workoutRoutines.find((r) => r.id === selectedRoutineId) ?? user.workoutRoutines[0];

  const handleCreateRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutineName.trim()) return;
    const created: WorkoutRoutine = {
      id: `rt_${Date.now()}`,
      name: newRoutineName.trim(),
      focusArea: newRoutineFocus.trim() || 'Genel',
      exercises: [],
    };
    onUpdateUser((prev) => ({
      ...prev,
      workoutRoutines: [...prev.workoutRoutines, created],
    }));
    setSelectedRoutineId(created.id);
    setNewRoutineName('');
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoutine || !exName.trim()) return;
    onUpdateUser((prev) => ({
      ...prev,
      workoutRoutines: prev.workoutRoutines.map((r) =>
        r.id === activeRoutine.id
          ? {
              ...r,
              exercises: [
                ...r.exercises,
                {
                  id: `ex_${Date.now()}`,
                  name: exName.trim(),
                  sets: Math.max(1, Number(exSets) || 3),
                  reps: exReps.trim() || '10',
                  weightKg: Math.max(0, Number(exWeight) || 0),
                  completedSets: 0,
                },
              ],
            }
          : r
      ),
    }));
    setExName('');
  };

  const incrementSet = (exerciseId: string) => {
    if (!activeRoutine) return;
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => ({
      ...prev,
      workoutRoutines: prev.workoutRoutines.map((r) =>
        r.id === activeRoutine.id
          ? {
              ...r,
              exercises: r.exercises.map((ex) =>
                ex.id === exerciseId
                  ? {
                      ...ex,
                      completedSets: ex.completedSets >= ex.sets ? 0 : ex.completedSets + 1,
                    }
                  : ex
              ),
            }
          : r
      ),
    }));
  };

  const updateExerciseWeight = (exerciseId: string, weightKg: number) => {
    if (!activeRoutine) return;
    onUpdateUser((prev) => ({
      ...prev,
      workoutRoutines: prev.workoutRoutines.map((r) =>
        r.id === activeRoutine.id
          ? {
              ...r,
              exercises: r.exercises.map((ex) =>
                ex.id === exerciseId ? { ...ex, weightKg: Math.max(0, weightKg) } : ex
              ),
            }
          : r
      ),
    }));
  };

  const removeExercise = (exerciseId: string) => {
    if (!activeRoutine) return;
    onUpdateUser((prev) => ({
      ...prev,
      workoutRoutines: prev.workoutRoutines.map((r) =>
        r.id === activeRoutine.id
          ? { ...r, exercises: r.exercises.filter((ex) => ex.id !== exerciseId) }
          : r
      ),
    }));
  };

  const completeWorkout = () => {
    if (!activeRoutine) return;
    const totalVolume = activeRoutine.exercises.reduce(
      (sum, ex) => sum + Math.max(1, ex.completedSets) * 10 * Math.max(1, ex.weightKg),
      0
    );
    playSuccessTap(user.settings.soundEnabled);
    onUpdateUser((prev) => ({
      ...prev,
      xp: prev.xp + 60,
      workoutLogs: [
        {
          id: `wlog_${Date.now()}`,
          routineName: activeRoutine.name,
          date: getTodayKey(),
          durationMin: 45,
          totalVolumeKg: totalVolume,
        },
        ...prev.workoutLogs,
      ],
      workoutRoutines: prev.workoutRoutines.map((r) =>
        r.id === activeRoutine.id
          ? { ...r, exercises: r.exercises.map((ex) => ({ ...ex, completedSets: 0 })) }
          : r
      ),
    }));
  };

  const handleLogWeight = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(weightInput);
    if (isNaN(val) || val <= 20 || val > 300) return;
    onUpdateUser((prev) => {
      const filtered = prev.weightHistory.filter((w) => w.date !== weightDate);
      const next = [...filtered, { date: weightDate, weightKg: Number(val.toFixed(1)) }].sort(
        (a, b) => a.date.localeCompare(b.date)
      );
      return { ...prev, weightHistory: next };
    });
  };

  // SVG Weight Chart geometry
  const sortedWeights = [...user.weightHistory].sort((a, b) => a.date.localeCompare(b.date));
  const chartW = 540;
  const chartH = 190;
  const padX = 36;
  const padY = 24;
  const minW =
    sortedWeights.length > 0 ? Math.min(...sortedWeights.map((w) => w.weightKg)) - 1.5 : 65;
  const maxW =
    sortedWeights.length > 0 ? Math.max(...sortedWeights.map((w) => w.weightKg)) + 1.5 : 85;
  const spanW = Math.max(1, maxW - minW);

  const chartPoints = sortedWeights.map((entry, idx) => {
    const x =
      sortedWeights.length === 1
        ? chartW / 2
        : padX + (idx / (sortedWeights.length - 1)) * (chartW - padX * 2);
    const y = padY + ((maxW - entry.weightKg) / spanW) * (chartH - padY * 2);
    return { ...entry, x, y };
  });

  const polylinePts = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPts =
    chartPoints.length > 1
      ? `${chartPoints[0].x},${chartH - padY} ${polylinePts} ${chartPoints[chartPoints.length - 1].x},${chartH - padY}`
      : '';

  const latestWeight = sortedWeights[sortedWeights.length - 1]?.weightKg;
  const firstWeight = sortedWeights[0]?.weightKg;
  const weightDelta =
    latestWeight !== undefined && firstWeight !== undefined
      ? (latestWeight - firstWeight).toFixed(1)
      : '0.0';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Routines & Exercise Tracker */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Dumbbell className="h-5 w-5 text-emerald-500" />
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Antrenman Rutinleri
                </h2>
              </div>
              {activeRoutine && (
                <button
                  onClick={completeWorkout}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Antrenmanı Tamamla (+60 XP)
                </button>
              )}
            </div>

            {/* Routine Tabs */}
            <div className="mt-4 flex flex-wrap gap-2">
              {user.workoutRoutines.map((rt) => (
                <button
                  key={rt.id}
                  onClick={() => setSelectedRoutineId(rt.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    activeRoutine?.id === rt.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {rt.name}
                </button>
              ))}
            </div>

            {/* Create Custom Routine */}
            <form onSubmit={handleCreateRoutine} className="mt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={newRoutineName}
                onChange={(e) => setNewRoutineName(e.target.value)}
                placeholder="Özel rutin adı (örn: Üst Vücut Hipertrofi)"
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
              <input
                type="text"
                value={newRoutineFocus}
                onChange={(e) => setNewRoutineFocus(e.target.value)}
                placeholder="Odak bölgesi"
                className="sm:w-36 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:border-emerald-500 transition-colors whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" /> Rutin Oluştur
              </button>
            </form>

            {/* Exercise List */}
            {activeRoutine && (
              <div className="mt-5 space-y-2.5">
                {activeRoutine.exercises.map((ex) => (
                  <div
                    key={ex.id}
                    className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0F17] p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {ex.name}
                      </p>
                      <p className="text-xs font-mono text-slate-500 mt-0.5 tabular-nums">
                        {ex.sets} set × {ex.reps} tekrar
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          value={ex.weightKg}
                          onChange={(e) => updateExerciseWeight(ex.id, Number(e.target.value))}
                          className="w-16 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111622] px-2 py-1.5 text-center font-mono text-xs font-bold tabular-nums"
                        />
                        <span className="text-xs text-slate-500">kg</span>
                      </div>

                      <button
                        type="button"
                        onClick={() => incrementSet(ex.id)}
                        className={`rounded-lg px-3 py-1.5 font-mono text-xs font-bold tabular-nums transition-colors ${
                          ex.completedSets >= ex.sets
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-emerald-500/20'
                        }`}
                      >
                        {ex.completedSets}/{ex.sets} Set
                      </button>

                      <button
                        type="button"
                        onClick={() => removeExercise(ex.id)}
                        aria-label="Egzersizi sil"
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Add Exercise Form */}
                <form
                  onSubmit={handleAddExercise}
                  className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-6 gap-2"
                >
                  <input
                    type="text"
                    value={exName}
                    onChange={(e) => setExName(e.target.value)}
                    placeholder="Egzersiz adı..."
                    className="col-span-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    value={exSets}
                    onChange={(e) => setExSets(e.target.value)}
                    placeholder="Set"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                  <input
                    type="text"
                    value={exReps}
                    onChange={(e) => setExReps(e.target.value)}
                    placeholder="Tekrar"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    value={exWeight}
                    onChange={(e) => setExWeight(e.target.value)}
                    placeholder="kg"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs tabular-nums"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-slate-900 dark:bg-white py-2 px-3 text-xs font-bold text-white dark:text-slate-950"
                  >
                    + Ekle
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Right: Rest Timer + Weight Progress Chart */}
        <div className="lg:col-span-5 space-y-6">
          {/* Rest Timer */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-sky-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Dinlenme Kronometresi
                </h2>
              </div>
              <span className="font-mono text-xs text-slate-500">Set Arası</span>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 dark:bg-[#0B0F17] border border-slate-200 dark:border-slate-800 p-4">
              <span className="font-mono text-4xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                {String(Math.floor(restLeft / 60)).padStart(2, '0')}:
                {String(restLeft % 60).padStart(2, '0')}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (restLeft === 0) setRestLeft(restDuration);
                    setRestRunning((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  {restRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {restRunning ? 'Duraklat' : 'Başlat'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRestRunning(false);
                    setRestLeft(restDuration);
                  }}
                  aria-label="Sıfırla"
                  className="rounded-xl border border-slate-300 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              {[30, 60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => {
                    setRestRunning(false);
                    setRestDuration(sec);
                    setRestLeft(sec);
                  }}
                  className={`flex-1 rounded-lg py-1.5 font-mono text-xs font-semibold transition-colors ${
                    restDuration === sec
                      ? 'bg-sky-500/20 text-sky-500 border border-sky-500/40'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sec} sn
                </button>
              ))}
            </div>
          </div>

          {/* Body Weight SVG Line Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-emerald-500" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Vücut Ağırlığı Değişim Grafiği
                </h2>
              </div>
              <span className="font-mono text-xs font-bold text-emerald-500 tabular-nums">
                {Number(weightDelta) > 0 ? `+${weightDelta}` : weightDelta} kg
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-44 overflow-visible"
                role="img"
                aria-label="Vücut ağırlığı değişim çizgi grafiği"
              >
                <defs>
                  <linearGradient id="weightGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {/* Grid lines */}
                {[0.25, 0.5, 0.75].map((t) => {
                  const y = padY + t * (chartH - padY * 2);
                  return (
                    <line
                      key={t}
                      x1={padX}
                      y1={y}
                      x2={chartW - padX}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray="4 4"
                      className="text-slate-200 dark:text-slate-800"
                    />
                  );
                })}
                {areaPts && <polygon points={areaPts} fill="url(#weightGrad)" />}
                {chartPoints.length > 1 && (
                  <polyline
                    fill="none"
                    stroke="#10B981"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePts}
                  />
                )}
                {chartPoints.map((pt) => (
                  <g key={pt.date}>
                    <circle cx={pt.x} cy={pt.y} r="5" fill="#10B981" stroke="#090C12" strokeWidth="2" />
                    <text
                      x={pt.x}
                      y={pt.y - 10}
                      textAnchor="middle"
                      className="fill-slate-700 dark:fill-slate-200 font-mono text-[11px] font-bold"
                    >
                      {pt.weightKg}
                    </text>
                    <text
                      x={pt.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      className="fill-slate-500 text-[10px]"
                    >
                      {formatShortTurkishDate(pt.date)}
                    </text>
                  </g>
                ))}
              </svg>
            </div>

            <form onSubmit={handleLogWeight} className="mt-4 flex items-center gap-2">
              <input
                type="date"
                value={weightDate}
                onChange={(e) => setWeightDate(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-2.5 py-2 font-mono text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                placeholder="kg"
                className="w-24 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3 py-2 font-mono text-xs font-bold tabular-nums"
              />
              <button
                type="submit"
                className="flex-1 rounded-lg bg-slate-900 dark:bg-white py-2 px-3 text-xs font-bold text-white dark:text-slate-950 whitespace-nowrap"
              >
                Kilo Kaydet
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
