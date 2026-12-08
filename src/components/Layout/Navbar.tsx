import React from 'react';
import {
  AlertTriangle,
  Bot,
  CloudRain,
  Globe,
  Languages,
  MapPinPlus,
  Moon,
  PhoneCall,
  Radio,
  Shield,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import type { ActiveTab } from '../../types';

export const Navbar: React.FC = () => {
  const {
    language,
    setLanguage,
    darkMode,
    toggleDarkMode,
    activeTab,
    setActiveTab,
    alerts,
    sirenMuted,
    setSirenMuted,
    setSosModalOpen,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const latestAlert = alerts[0];
  const showAlertBanner =
    latestAlert && (latestAlert.tier === 'red' || latestAlert.tier === 'orange') && !sirenMuted;

  const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'command', label: t.nav.command, icon: <Shield className="w-4 h-4" /> },
    { id: 'estimator', label: t.nav.estimator, icon: <CloudRain className="w-4 h-4" /> },
    { id: 'simulator', label: t.nav.simulator, icon: <Sliders className="w-4 h-4" /> },
    { id: 'report', label: t.nav.report, icon: <MapPinPlus className="w-4 h-4" /> },
    { id: 'alerts', label: t.nav.alerts, icon: <Radio className="w-4 h-4" /> },
    { id: 'assistant', label: t.nav.assistant, icon: <Bot className="w-4 h-4" /> },
    { id: 'global', label: t.nav.global, icon: <Globe className="w-4 h-4" /> },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-shield-navy/95 backdrop-blur">
      {/* Public Advisory Strip */}
      {showAlertBanner && (
        <div
          className={`px-4 py-2 text-xs border-b flex items-center justify-between gap-3 ${
            latestAlert.tier === 'red'
              ? 'bg-red-50 border-red-200 text-red-950 dark:bg-red-950/60 dark:border-red-900 dark:text-red-100'
              : 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-950/50 dark:border-amber-900 dark:text-amber-100'
          }`}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <AlertTriangle
                className={`w-4 h-4 shrink-0 ${
                  latestAlert.tier === 'red' ? 'text-red-600' : 'text-amber-600'
                }`}
              />
              <span className="truncate font-semibold">
                {language === 'hi' ? latestAlert.titleHi : latestAlert.titleEn}
              </span>
              <span className="hidden md:inline truncate text-slate-600 dark:text-slate-300">
                — {language === 'hi' ? latestAlert.diversionHi : latestAlert.diversionEn}
              </span>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <button
                onClick={() => setActiveTab('alerts')}
                className="font-semibold underline underline-offset-2 hover:opacity-75"
              >
                {language === 'hi' ? 'विवरण देखें' : 'Read Notice'}
              </button>
              <button
                onClick={() => setSirenMuted(true)}
                aria-label="Dismiss public advisory"
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10"
                title={language === 'hi' ? 'सूचना बंद करें' : 'Dismiss notice'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Masthead */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="editorial-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                {t.appName}
              </h1>
              <span className="hidden lg:inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                {t.simulatedBadge}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 truncate">
              {t.subtitle}
            </p>
          </div>
        </div>

        {/* Utility Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-shield-surface text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-shield-card transition-colors"
            title="Switch English / Hindi"
          >
            <Languages className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{language === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>

          <button
            onClick={toggleDarkMode}
            className="p-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-shield-surface text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-shield-card transition-colors"
            aria-label="Toggle Color Theme"
            title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {darkMode ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-700" />
            )}
          </button>

          <button
            onClick={() => setSosModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold bg-red-700 hover:bg-red-800 text-white shadow-sm transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{t.emergency112}</span>
          </button>
        </div>
      </div>

      {/* Clean Editorial Tab Bar */}
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto pb-2.5 no-scrollbar">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors border ${
                active
                  ? 'bg-teal-700 text-white border-teal-700 shadow-sm'
                  : 'bg-transparent text-slate-700 dark:text-slate-300 border-transparent hover:bg-slate-100 dark:hover:bg-shield-surface hover:border-slate-200 dark:hover:border-slate-700'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </header>
  );
};
