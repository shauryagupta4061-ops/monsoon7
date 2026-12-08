import React, { useMemo } from 'react';
import {
  Activity,
  AlertOctagon,
  ArrowUpRight,
  CloudRain,
  Globe,
  LocateFixed,
  Radio,
  ShieldCheck,
  Sun,
  Waves,
  Wrench,
} from 'lucide-react';
import { calculateLocalityRisk } from '../../config/riskModel';
import {
  JABALPUR_EMERGENCY_CONTACTS,
  RELIEF_SHELTERS,
} from '../../data/emergencyDirectory';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { JABALPUR_WATERWAYS } from '../../data/waterwaysAndHotspots';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

export const GlobalOverview: React.FC = () => {
  const {
    language,
    weather,
    hotspots,
    citizenReports,
    bargiDamRelease,
    alerts,
    checklist,
    setActiveTab,
    globalCompactFilter,
    setGlobalCompactFilter,
    userGeo,
    requestUserCoordinates,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const localityRisks = useMemo(
    () =>
      JABALPUR_LOCALITIES.map((loc) => ({
        loc,
        risk: calculateLocalityRisk(
          loc,
          weather.rainfallMmHr,
          citizenReports,
          bargiDamRelease
        ),
      })).sort((a, b) => b.risk.totalScore - a.risk.totalScore),
    [weather.rainfallMmHr, citizenReports, bargiDamRelease]
  );

  const highRiskCount = localityRisks.filter(
    (x) => x.risk.tier === 'red' || x.risk.tier === 'orange'
  ).length;
  const openChambers =
    hotspots.filter((h) => h.category === 'open-manhole').length +
    citizenReports.filter((r) => r.hazardType === 'uncovered-manhole').length;
  const pumpCount = JABALPUR_EMERGENCY_CONTACTS.filter(
    (c) => c.category === 'pump-station'
  ).length;

  const readinessPct = useMemo(() => {
    const total = checklist.reduce((s, i) => s + i.weight, 0);
    const done = checklist
      .filter((i) => i.checked)
      .reduce((s, i) => s + i.weight, 0);
    return Math.round((done / total) * 100);
  }, [checklist]);

  const topWard = localityRisks[0];
  const latestAlert = alerts[0];
  const topShelter = RELIEF_SHELTERS[0];

  const statPills = [
    {
      label: t.global.statPills.nodes,
      value: `${JABALPUR_LOCALITIES.length}`,
      tone: 'text-slate-900 dark:text-white',
    },
    {
      label: t.global.statPills.rainfall,
      value: `${weather.rainfallMmHr} mm/h`,
      tone: 'text-teal-700 dark:text-teal-400',
    },
    {
      label: t.global.statPills.highRisk,
      value: `${highRiskCount}`,
      tone: highRiskCount > 0 ? 'text-red-700 dark:text-red-400' : 'text-emerald-700',
    },
    {
      label: t.global.statPills.chambers,
      value: `${openChambers}`,
      tone: 'text-purple-700 dark:text-purple-400',
    },
    {
      label: t.global.statPills.pumps,
      value: `${pumpCount}`,
      tone: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: t.global.statPills.readiness,
      value: `${readinessPct}%`,
      tone: 'text-teal-700 dark:text-teal-400',
    },
  ];

  const subsystems = [
    {
      name: isHi ? 'मौसम अपडेट (Open-Meteo)' : 'Weather Feed (Open-Meteo)',
      badge:
        weather.source === 'live-open-meteo'
          ? 'LIVE'
          : weather.source === 'preset'
            ? 'PRESET'
            : 'CACHED',
      badgeCls:
        weather.source === 'live-open-meteo'
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
          : 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    },
    {
      name: isHi ? 'बरगी बांध गेट स्थिति' : 'Bargi Dam Gates',
      badge: bargiDamRelease ? (isHi ? 'खुले' : 'OPEN') : isHi ? 'सामान्य' : 'NORMAL',
      badgeCls: bargiDamRelease
        ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
        : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    },
    {
      name: isHi ? 'नागरिक रिपोर्ट पिन' : 'Citizen Reports',
      badge: `${citizenReports.length} ${isHi ? 'सक्रिय' : 'ACTIVE'}`,
      badgeCls:
        'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    },
    {
      name: isHi ? 'सार्वजनिक चेतावनी स्तर' : 'Public Warning Tier',
      badge: latestAlert ? latestAlert.tier.toUpperCase() : 'GREEN',
      badgeCls:
        latestAlert?.tier === 'red'
          ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
          : latestAlert?.tier === 'orange'
            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    },
  ];

  const visibleWaterways = JABALPUR_WATERWAYS.filter((w) =>
    globalCompactFilter === 'alerts' ? bargiDamRelease && w.bargiAffected : true
  );

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Globe className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="editorial-heading text-base font-bold text-slate-900 dark:text-white leading-tight">
                {t.global.title}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800">
                {t.global.elNinoBadge}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t.global.subtitle}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg bg-slate-100 dark:bg-shield-card p-0.5 text-xs font-semibold border border-slate-200 dark:border-slate-700">
          <button
            onClick={() => setGlobalCompactFilter('all')}
            className={`px-3 py-1 rounded-md transition-colors ${
              globalCompactFilter === 'all'
                ? 'bg-white dark:bg-teal-700 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {isHi ? 'सभी' : 'All'}
          </button>
          <button
            onClick={() => setGlobalCompactFilter('alerts')}
            className={`px-3 py-1 rounded-md transition-colors ${
              globalCompactFilter === 'alerts'
                ? 'bg-red-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            {isHi ? 'केवल उफान' : 'Surge Only'}
          </button>
        </div>
      </div>

      {/* Compact Jabalpur Weather + Use My Coordinates Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl px-4 py-3 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Sun className="w-4 h-4 text-amber-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {t.global.jabalpurWeatherTitle}
              </div>
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                {t.global.jabalpurWeatherSummary}
              </div>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
            23.18°N, 79.99°E
          </span>
        </div>

        <div className="rounded-xl px-4 py-3 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              {t.global.coordsLabel}
              {userGeo.lat !== null && userGeo.lng !== null && (
                <span className="ml-1.5 font-mono text-teal-700 dark:text-teal-400">
                  ({userGeo.lat}, {userGeo.lng})
                </span>
              )}
            </div>
            <div className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
              {isHi ? userGeo.statusLabelHi : userGeo.statusLabelEn}
            </div>
          </div>
          <button
            type="button"
            onClick={requestUserCoordinates}
            disabled={userGeo.status === 'loading'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white disabled:opacity-60 shrink-0 transition-colors"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            <span>
              {userGeo.status === 'loading' ? t.global.locating : t.global.useMyCoords}
            </span>
          </button>
        </div>
      </div>

      {/* Compact Stat Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {statPills.map((pill) => (
          <div
            key={pill.label}
            className="rounded-xl px-3.5 py-2.5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2"
          >
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
              {pill.label}
            </span>
            <span className={`text-sm font-bold shrink-0 ${pill.tone}`}>
              {pill.value}
            </span>
          </div>
        ))}
      </div>

      {/* Mini Status Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl p-4 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <Activity className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t.global.subsystemsTitle}</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {subsystems.map((sys) => (
              <div
                key={sys.name}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-slate-700 dark:text-slate-300 truncate">
                  {sys.name}
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${sys.badgeCls}`}
                >
                  {sys.badge}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl p-4 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
            <Waves className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
            <span>{t.global.basinsTitle}</span>
          </div>
          {visibleWaterways.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-500">
              {isHi
                ? 'अभी कोई नदी/नाला उफान चेतावनी नहीं है।'
                : 'No active river surge alerts right now.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleWaterways.map((w) => {
                const surging = bargiDamRelease && w.bargiAffected;
                return (
                  <div
                    key={w.id}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-700 dark:text-slate-300 truncate">
                      {isHi ? w.nameHi : w.nameEn}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
                        surging
                          ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
                          : w.type === 'nallah'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                      }`}
                    >
                      {surging
                        ? isHi
                          ? 'उफान'
                          : 'RISING'
                        : w.type === 'nallah'
                          ? isHi
                            ? 'निगरानी'
                            : 'WATCH'
                          : isHi
                            ? 'सामान्य'
                            : 'STEADY'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Brief One-Line Cards */}
      <div className="space-y-2">
        <div className="text-xs font-bold uppercase tracking-wide text-slate-600 dark:text-slate-400 px-0.5">
          {t.global.briefCardsTitle}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl px-3.5 py-2.5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <AlertOctagon className="w-4 h-4 text-red-600 shrink-0" />
              <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                {isHi ? topWard.loc.nameHi : topWard.loc.nameEn} —{' '}
                <strong className="text-red-700 dark:text-red-400">
                  {topWard.risk.totalScore}/100
                </strong>
              </span>
            </div>
            <button
              onClick={() => setActiveTab('estimator')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0 hover:underline"
            >
              <span>{t.global.openView}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl px-3.5 py-2.5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <Radio className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                {latestAlert
                  ? isHi
                    ? latestAlert.titleHi
                    : latestAlert.titleEn
                  : isHi
                    ? 'कोई सक्रिय चेतावनी नहीं'
                    : 'No active warning'}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('alerts')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0 hover:underline"
            >
              <span>{t.global.openView}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl px-3.5 py-2.5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <CloudRain className="w-4 h-4 text-teal-700 shrink-0" />
              <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                {isHi ? weather.conditionHi : weather.conditionEn}
              </span>
            </div>
            <button
              onClick={() => setActiveTab('command')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0 hover:underline"
            >
              <span>{t.global.openView}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl px-3.5 py-2.5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              {readinessPct >= 70 ? (
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <Wrench className="w-4 h-4 text-teal-700 shrink-0" />
              )}
              <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                {isHi ? topShelter.nameHi : topShelter.nameEn} ({topShelter.occupied}/
                {topShelter.capacity})
              </span>
            </div>
            <button
              onClick={() => setActiveTab('assistant')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-teal-700 dark:text-teal-400 shrink-0 hover:underline"
            >
              <span>{t.global.openView}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
