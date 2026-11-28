import React, { useState } from 'react';
import {
  Activity,
  ArrowRight,
  Brain,
  Check,
  Download,
  Film,
  Flame,
  Lock,
  Sparkles,
  UserPlus,
  Utensils,
} from 'lucide-react';
import { UserAccount } from '../types';
import { loginAccount, quickCreateAccount, registerAccount } from '../store/storage';

interface AuthLandingProps {
  onAuthenticated: (account: UserAccount, isQuickCreate?: boolean) => void;
  onOpenInstallModal: () => void;
  onOpenPromo: () => void;
  isInstalled: boolean;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  onAuthenticated,
  onOpenInstallModal,
  onOpenPromo,
  isInstalled,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'register') {
      const res = registerAccount(name, email, password);
      if (res.ok === false) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.account);
    } else {
      const res = loginAccount(email, password);
      if (res.ok === false) {
        setError(res.error);
        return;
      }
      onAuthenticated(res.account);
    }
  };

  const handleQuickCreate = () => {
    const acc = quickCreateAccount();
    onAuthenticated(acc, true);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090C12] text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 zones */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#090C12]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 h-16">
          <a
            href="#top"
            className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            Rutin<span className="text-emerald-500">Pro</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a
              href="#ozellikler"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Modüller
            </a>
            <a
              href="#pwa"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Uygulama Kurulumu
            </a>
            <a
              href="#paketler"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Paketler
            </a>
            <a
              href="#giris"
              className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              Hesap Oluştur
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {!isInstalled && (
              <button
                onClick={onOpenInstallModal}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                Uygulamayı İndir
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Split Hero + Auth */}
      <main id="top" className="mx-auto max-w-7xl px-4 sm:px-6 py-10 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Narrative */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold tracking-wide text-emerald-600 dark:text-emerald-400">
                Alışkanlık · Fitness · Beslenme · Derin Odaklanma
              </p>
              <h1 className="mt-3 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance]">
                Günlük disiplinini ölçülebilir performansa dönüştür.
              </h1>
              <p className="mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-400 leading-relaxed">
                RutinPro; alışkanlık serilerini, makro beslenme analizini, antrenman hacmini ve telefon odak kilidini tek çatı altında toplar. Tüm veriler cihazında kalıcı olarak saklanır ve çevrimdışı çalışır.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  onClick={onOpenInstallModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-white px-5 py-3 text-sm font-bold text-white dark:text-slate-950 hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  <Download className="h-4 w-4" />
                  Uygulamayı İndir (Mobil & Masaüstü)
                </button>
                <button
                  onClick={handleQuickCreate}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#121722] px-5 py-3 text-sm font-semibold text-slate-900 dark:text-white hover:border-emerald-500 transition-colors whitespace-nowrap"
                >
                  <UserPlus className="h-4 w-4 text-emerald-500" />
                  Tek Tıkla Hızlı Başla
                </button>
                <button
                  onClick={onOpenPromo}
                  className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20 transition-colors whitespace-nowrap"
                >
                  <Film className="h-4 w-4" />
                  Reklam Videosu (YouTube)
                </button>
              </div>
            </div>

            {/* 4 Key Pillars */}
            <div id="ozellikler" className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4">
                <Flame className="h-5 w-5 text-emerald-500" />
                <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  Alışkanlık & 30 Gün Isı Haritası
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Günlük tamamlama halkası, kesintisiz seri sayacı ve anlık +250ml su takibi.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4">
                <Utensils className="h-5 w-5 text-sky-400" />
                <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  Kalori & Yerel Yemek Tarama
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Protein/karbonhidrat/yağ hedefleri ve cihaz içi görüntü analizi ile öğün tanıma.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4">
                <Activity className="h-5 w-5 text-amber-400" />
                <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  Antrenman & Kilo Grafiği
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Set/tekrar/ağırlık takibi, dinlenme kronometresi ve vücut ağırlığı değişim eğrisi.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-4">
                <Brain className="h-5 w-5 text-violet-400" />
                <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                  Odak Kilidi & Yerel AI Koç
                </h3>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Tam ekran dikkat kilidi, duruş asistanı ve verilerine göre günlük koçluk analizi.
                </p>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div id="giris" className="lg:col-span-5">
            <div className="h-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMode('register');
                      setError(null);
                    }}
                    className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                      mode === 'register'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Yeni Hesap Oluştur
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setError(null);
                    }}
                    className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                      mode === 'login'
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Giriş Yap
                  </button>
                </div>

                <h2 className="mt-6 text-xl font-bold text-slate-900 dark:text-white">
                  {mode === 'register' ? 'RutinPro Hesabını Başlat' : 'Hesabına Geri Dön'}
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Verilerin bu tarayıcıda hesabına özel olarak kalıcı şekilde saklanır.
                </p>

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {mode === 'register' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                        Ad Soyad
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Örn: Emir Yılmaz"
                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      E-posta Adresi
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="adiniz@ornek.com"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Şifre
                    </label>
                    <input
                      type="password"
                      required
                      minLength={4}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="En az 4 karakter"
                      className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#0B0F17] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>

                  {error && (
                    <p className="rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-500">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 py-3 px-4 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors"
                  >
                    <span>{mode === 'register' ? 'Kayıt Ol ve Başla' : 'Giriş Yap'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>

                <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  <span>veya anında dene</span>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <button
                  type="button"
                  onClick={handleQuickCreate}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 py-2.5 px-4 text-xs font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500 transition-colors"
                >
                  <Sparkles className="h-4 w-4 text-emerald-500" />
                  Tek Tıkla Hızlı Hesap Oluştur
                </button>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                <span className="flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5 text-emerald-500" /> Yerel Kalıcı Depolama
                </span>
                <span>JSON Yedekleme Destekli</span>
              </div>
            </div>
          </div>
        </div>

        {/* PWA & Packages Strip */}
        <section id="pwa" className="mt-14 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                Android, iOS, Windows ve Mac İçin Doğrudan Kurulum
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Uygulama mağazası beklemeden RutinPro’yu cihazına ana ekran uygulaması veya masaüstü başlatıcısı olarak kur. İnternet bağlantın kesildiğinde dahi tüm modüllerin ve kayıtların kesintisiz çalışmaya devam eder.
              </p>
            </div>
            <button
              onClick={onOpenInstallModal}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4" />
              Kurulum Adımlarını Aç
            </button>
          </div>
        </section>

        <section id="paketler" className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Standart (Ücretsiz)</h3>
            <p className="mt-1 text-xs text-slate-500">3 alışkanlık, temel kalori takibi ve günde 1 odak oturumu.</p>
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-500 font-medium">
              <Check className="h-4 w-4" /> Süresiz Ücretsiz Başlangıç
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Pro Plan (30 Gün)</h3>
            <p className="mt-1 text-xs text-slate-500">Sınırsız alışkanlık, odak kilidi, antrenman modülü ve detaylı analizler.</p>
            <div className="mt-3 flex items-center gap-2 text-xs text-emerald-500 font-medium">
              <Check className="h-4 w-4" /> Bildirimle Anlık Tek Kullanımlık Kod
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111622] p-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Plus Elite (30 Gün)</h3>
            <p className="mt-1 text-xs text-slate-500">Yemek Tara, RutinPro AI Koç, Duruş Asistanı ve Liderlik Tablosu.</p>
            <div className="mt-3 flex items-center gap-2 text-xs text-amber-500 font-medium">
              <Check className="h-4 w-4" /> Tüm Modüller Sınırsız Açık
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
