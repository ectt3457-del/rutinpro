import React from 'react';
import { Crown, Lock } from 'lucide-react';

interface LockedModuleCardProps {
  title: string;
  requiredPlan: 'Pro' | 'Plus (Elite)';
  description: string;
  highlights: string[];
  onUpgradeClick: () => void;
}

export const LockedModuleCard: React.FC<LockedModuleCardProps> = ({
  title,
  requiredPlan,
  description,
  highlights,
  onUpgradeClick,
}) => {
  return (
    <div className="mx-auto max-w-2xl py-8">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
          {requiredPlan === 'Pro' ? <Lock className="h-7 w-7" /> : <Crown className="h-7 w-7" />}
        </div>
        <p className="mt-4 text-xs font-semibold text-amber-500">
          {requiredPlan} Plan Özelliği
        </p>
        <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          {description}
        </p>

        <ul className="mt-6 space-y-2 text-left max-w-md mx-auto text-sm text-slate-700 dark:text-slate-300">
          {highlights.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 px-3.5 py-2 border border-slate-200/70 dark:border-slate-800"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <button
          onClick={onUpgradeClick}
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
        >
          Planını Yükselt ve Kilidi Aç
        </button>
      </div>
    </div>
  );
};
