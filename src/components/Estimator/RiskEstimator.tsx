import React, { useMemo } from 'react';
import {
  AlertCircle,
  CloudRain,
  Navigation,
  RefreshCw,
  ShieldCheck,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calculateLocalityRisk } from '../../config/riskModel';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

export const RiskEstimator: React.FC = () => {
  const {
    language,
    darkMode,
    weather,
    isLoadingWeather,
    refreshWeather,
    applyWeatherPreset,
    citizenReports,
    bargiDamRelease,
    selectedLocalityId,
    setSelectedLocalityId,
    triggerAutoAlertForTier,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const evaluated = useMemo(() => {
    return JABALPUR_LOCALITIES.map((loc) => ({
      locality: loc,
      risk: calculateLocalityRisk(
        loc,
        weather.rainfallMmHr,
        citizenReports,
        bargiDamRelease
      ),
    })).sort((a, b) => b.risk.totalScore - a.risk.totalScore);
  }, [weather.rainfallMmHr, citizenReports, bargiDamRelease]);

  const selected =
    evaluated.find((e) => e.locality.id === selectedLocalityId) ?? evaluated[0];

  const breakdownChart = [
    {
      name: isHi ? 'बारिश (35%)' : 'Rainfall (35%)',
      value: selected.risk.rainfallComponent,
      max: 35,
      color: '#0f766e',
    },
    {
      name: isHi ? 'नाली जाम (25%)' : 'Blocked Drains (25%)',
      value: selected.risk.drainageComponent,
      max: 25,
      color: '#7e22ce',
    },
    {
      name: isHi ? 'निचली जमीन (20%)' : 'Low Ground (20%)',
      value: selected.risk.terrainComponent,
      max: 20,
      color: '#d97706',
    },
    {
      name: isHi ? 'पिछला रिकॉर्ड (10%)' : 'Past Flooding (10%)',
      value: selected.risk.historicComponent,
      max: 10,
      color: '#2563eb',
    },
    {
      name: isHi ? 'नागरिक रिपोर्ट (10%)' : 'Citizen Reports (10%)',
      value: selected.risk.citizenComponent,
      max: 10,
      color: '#b91c1c',
    },
  ];

  const handlePreset = (mm: number, label: string) => {
    applyWeatherPreset(mm, label);
    if (mm >= 55) {
      const topNames = evaluated.slice(0, 3).map((x) => x.locality.nameEn);
      triggerAutoAlertForTier(mm >= 90 ? 'red' : 'orange', topNames);
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Weather & Quick Presets */}
      <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <CloudRain className="w-5 h-5 text-teal-700 dark:text-teal-400" />
              <h2 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
                {isHi
                  ? 'जबलपुर क्षेत्र-वार वर्षा जोखिम जांच'
                  : 'Jabalpur Neighborhood Rain Risk Check'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
                {weather.source === 'live-open-meteo'
                  ? 'Live Open-Meteo'
                  : weather.source === 'cached'
                    ? 'Saved Forecast'
                    : weather.source === 'preset'
                      ? `Test Scenario: ${weather.presetLabel}`
                      : 'Offline Backup'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {isHi ? weather.conditionHi : weather.conditionEn} •{' '}
              <span className="text-slate-500">
                {isHi ? 'अपडेट:' : 'Updated:'} {new Date(weather.updatedAt).toLocaleTimeString()}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <CloudRain className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi ? 'बारिश' : 'Rainfall'}
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {weather.rainfallMmHr} mm/hr
                </div>
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Thermometer className="w-4 h-4 text-amber-600" />
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi ? 'तापमान / नमी' : 'Temp / Humidity'}
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {weather.temperatureC}°C • {weather.humidityPct}%
                </div>
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 flex items-center gap-2">
              <Wind className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isHi ? 'हवा' : 'Wind'}
                </div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {weather.windKmh} km/h
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Scenario Buttons */}
        <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-2">
          <button
            onClick={() => refreshWeather()}
            disabled={isLoadingWeather}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-700 hover:bg-teal-800 text-white disabled:opacity-60 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingWeather ? 'animate-spin' : ''}`} />
            <span>{t.presets.live}</span>
          </button>

          <button
            onClick={() => handlePreset(25, 'Moderate Rain')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-yellow-50 text-yellow-900 border border-yellow-200 hover:bg-yellow-100 dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-800"
          >
            {t.presets.moderate}
          </button>
          <button
            onClick={() => handlePreset(55, 'Heavy Rain')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800"
          >
            {t.presets.heavy}
          </button>
          <button
            onClick={() => handlePreset(95, 'Cloudburst')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-red-50 text-red-900 border border-red-200 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-200 dark:border-red-800"
          >
            {t.presets.cloudburst}
          </button>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Localities List */}
        <div className="lg:col-span-7 rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between mb-3">
            <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? `सभी ${JABALPUR_LOCALITIES.length} जबलपुर क्षेत्र — जोखिम सूची`
                : `All ${JABALPUR_LOCALITIES.length} Jabalpur Areas — Risk Ranking`}
            </h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {isHi ? 'विवरण देखने के लिए चुनें' : 'Select any area to inspect'}
            </span>
          </div>

          <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
            {evaluated.map(({ locality, risk }) => {
              const isSelected = locality.id === selected.locality.id;
              const tierBadge =
                risk.tier === 'red'
                  ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800'
                  : risk.tier === 'orange'
                    ? 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
                    : risk.tier === 'yellow'
                      ? 'bg-yellow-50 text-yellow-900 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-800'
                      : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800';

              return (
                <button
                  key={locality.id}
                  onClick={() => setSelectedLocalityId(locality.id)}
                  className={`w-full text-left py-3 px-3 rounded-lg flex items-center justify-between gap-3 transition-colors ${
                    isSelected
                      ? 'bg-teal-50/80 dark:bg-teal-950/30 border border-teal-300 dark:border-teal-700'
                      : 'hover:bg-slate-50 dark:hover:bg-shield-card/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {isHi ? locality.nameHi : locality.nameEn}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        Zone {locality.jmcZone} • Ward {locality.wardNumber}
                      </span>
                      {risk.citizenReportCount > 0 && (
                        <span className="text-[11px] px-2 py-0.5 rounded bg-teal-50 text-teal-800 border border-teal-200 dark:bg-teal-950/50 dark:text-teal-300 dark:border-teal-800 font-semibold">
                          +{risk.citizenReportCount} {isHi ? 'रिपोर्ट' : 'Reports'}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {locality.nallahBasin} • {isHi ? 'नाली जाम:' : 'Drains blocked:'}{' '}
                      {locality.baseBlockedDrainPct}% • {isHi ? 'खुले मैनहोल:' : 'Open manholes:'}{' '}
                      {locality.openChambersCount}
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold border shrink-0 ${tierBadge}`}
                  >
                    {risk.totalScore}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="lg:col-span-5 rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                {t.whyHighRisk}
              </span>
              <h3 className="editorial-heading text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                {isHi ? selected.locality.nameHi : selected.locality.nameEn}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                JMC Zone {selected.locality.jmcZone} • Ward {selected.locality.wardNumber} •{' '}
                {selected.locality.nallahBasin}
              </p>
            </div>
            <div
              className={`px-3.5 py-2 rounded-xl text-center border shrink-0 ${
                selected.risk.tier === 'red'
                  ? 'bg-red-50 text-red-900 border-red-200 dark:bg-red-950/60 dark:text-red-100 dark:border-red-800'
                  : selected.risk.tier === 'orange'
                    ? 'bg-amber-50 text-amber-950 border-amber-200 dark:bg-amber-950/50 dark:text-amber-100 dark:border-amber-800'
                    : selected.risk.tier === 'yellow'
                      ? 'bg-yellow-50 text-yellow-950 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-100 dark:border-yellow-800'
                      : 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-100 dark:border-emerald-800'
              }`}
            >
              <div className="text-2xl font-bold leading-none">{selected.risk.totalScore}</div>
              <div className="text-[10px] font-bold uppercase mt-1">{selected.risk.tier}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            <div className="font-bold text-slate-900 dark:text-white mb-1">
              {t.riskFormulaTitle}:
            </div>
            <span className="text-slate-600 dark:text-slate-300">
              35% Rainfall + 25% Drainage Stress + 20% Low Ground + 10% Past Incidents + 10% Citizen Reports
            </span>
            {selected.risk.bargiBonusApplied && (
              <div className="mt-1.5 text-red-700 dark:text-red-400 font-semibold">
                +12 {isHi ? 'बरगी बांध पानी छोड़ने का अतिरिक्त प्रभाव' : 'Bargi Dam water release impact added'}
              </div>
            )}
          </div>

          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={breakdownChart}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis type="number" domain={[0, 35]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={130}
                  tick={{ fontSize: 11, fill: '#475569' }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                    borderColor: darkMode ? '#1e293b' : '#cbd5e1',
                    borderRadius: '10px',
                    color: darkMode ? '#f8fafc' : '#0f172a',
                    fontSize: '12px',
                  }}
                  formatter={(value, _name, props) => [
                    `${value ?? 0} / ${(props?.payload as { max?: number } | undefined)?.max ?? 35} pts`,
                    isHi ? 'योगदान' : 'Points',
                  ]}
                />
                <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                  {breakdownChart.map((b, i) => (
                    <Cell key={i} fill={b.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5 text-xs">
            <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-amber-950 dark:text-amber-200">
                  {isHi ? 'मुख्य समस्या कारण' : 'Main Local Bottleneck'}
                </div>
                <p className="text-amber-900 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                  {isHi ? selected.locality.bottleneckHi : selected.locality.bottleneckEn}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 flex items-start gap-2.5">
              <Navigation className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold text-emerald-950 dark:text-emerald-200">
                  {isHi ? 'सुरक्षित वैकल्पिक रास्ता' : 'Safer Alternate Route'}
                </div>
                <p className="text-emerald-900 dark:text-emerald-300/90 mt-0.5 leading-relaxed">
                  {isHi ? selected.locality.diversionHi : selected.locality.diversionEn}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
                {isHi ? 'खुला पारदर्शी सूत्र' : 'Transparent civic scoring'}
              </span>
              <span>
                {isHi ? 'नागरिक रिपोर्ट:' : 'Citizen reports:'}{' '}
                <strong>{selected.risk.citizenReportCount}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
