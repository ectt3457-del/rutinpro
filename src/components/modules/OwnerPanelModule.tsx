import React, { useState } from 'react';
import { Check, Copy, Crown, Film, KeyRound, Plus, Sparkles } from 'lucide-react';
import { IssuedCode, UserAccount } from '../../types';
import { loadGlobalCodes } from '../../utils/codeSystem';

interface OwnerPanelModuleProps {
  user: UserAccount;
  onGenerateOwnerCode: (plan: 'pro' | 'plus') => IssuedCode;
  onAddBonusXp: (amount: number) => void;
  onOpenPromo: () => void;
}

export const OwnerPanelModule: React.FC<OwnerPanelModuleProps> = ({
  user,
  onGenerateOwnerCode,
  onAddBonusXp,
  onOpenPromo,
}) => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  if (!user.isOwner) return null;

  // Combine global registry & user codes cleanly without duplicates
  const globalList = loadGlobalCodes();
  const codeMap = new Map<string, IssuedCode>();
  [...user.issuedCodes, ...globalList].forEach((c) => {
    const existing = codeMap.get(c.code);
    if (!existing || c.status === 'used') {
      codeMap.set(c.code, c);
    }
  });
  const allCodes = Array.from(codeMap.values()).sort((a, b) => b.createdAt - a.createdAt);
  void refreshTick;

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-500/15 via-transparent to-transparent dark:bg-[#111622] p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400 text-slate-950">
              <Crown className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
                👑 Kurucu Kontrol Paneli
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                OWNER yetkisi aktif. Tüm kilitler ömür boyu açık; tek tıkla imzalı 30 günlük kodlar üretebilirsin.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenPromo}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-500 hover:bg-emerald-500/25 transition-colors whitespace-nowrap"
            >
              <Film className="h-4 w-4" />
              YouTube Reklam Videosu
            </button>
            <button
              type="button"
              onClick={() => onAddBonusXp(1000)}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300 transition-colors whitespace-nowrap"
            >
              <Sparkles className="h-4 w-4" />
              +1000 XP Ekle
            </button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              onGenerateOwnerCode('pro');
              setRefreshTick((t) => t + 1);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 py-3 px-4 text-sm font-bold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/25 transition-colors"
          >
            <Plus className="h-4 w-4" />
            30 Günlük Pro Kodu Üret
          </button>
          <button
            type="button"
            onClick={() => {
              onGenerateOwnerCode('plus');
              setRefreshTick((t) => t + 1);
            }}
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-400/20 py-3 px-4 text-sm font-bold text-amber-700 dark:text-amber-300 hover:bg-amber-400/30 transition-colors"
          >
            <KeyRound className="h-4 w-4" />
            30 Günlük Plus Kodu Üret
          </button>
        </div>
      </div>

      {/* Generated Codes Registry */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Üretilen Tüm Aktivasyon Kodları
          </h3>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Toplam {allCodes.length} kod
          </span>
        </div>

        {allCodes.length === 0 ? (
          <p className="mt-6 text-center text-sm text-slate-500 py-6">
            Henüz üretilmiş bir kod bulunmuyor. Yukarıdaki butonlarla anında kod üretebilirsiniz.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <th className="py-2.5 pr-4 font-semibold">Kod</th>
                  <th className="py-2.5 px-3 font-semibold">Paket</th>
                  <th className="py-2.5 px-3 font-semibold">Durum</th>
                  <th className="py-2.5 px-3 font-semibold">Üretim Tarihi</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {allCodes.map((item) => (
                  <tr key={item.code}>
                    <td className="py-3 pr-4 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                      {item.code}
                    </td>
                    <td className="py-3 px-3 font-semibold">
                      {item.plan === 'plus' ? (
                        <span className="text-amber-500">Plus (Elite)</span>
                      ) : (
                        <span className="text-emerald-500">Pro Plan</span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      {item.status === 'active' ? (
                        <span className="font-semibold text-emerald-500">Aktif</span>
                      ) : (
                        <span className="font-semibold text-slate-400">
                          Kullanıldı {item.usedByEmail ? `(${item.usedByEmail})` : ''}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-slate-500 tabular-nums">
                      {new Date(item.createdAt).toLocaleString('tr-TR', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleCopy(item.code)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium hover:border-emerald-500"
                      >
                        {copiedCode === item.code ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" /> Kopyalandı
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Kopyala
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
