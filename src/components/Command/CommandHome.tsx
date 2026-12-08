import React, { useMemo } from 'react';
import {
  Activity,
  AlertOctagon,
  Droplets,
  Filter,
  Flame,
  Waves,
  Wrench,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import { JABALPUR_EMERGENCY_CONTACTS } from '../../data/emergencyDirectory';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore, type MapFilters } from '../../store/useAppStore';
import { JabalpurMap } from '../Map/JabalpurMap';

export const CommandHome: React.FC = () => {
  const {
    language,
    darkMode,
    weather,
    hotspots,
    citizenReports,
    bargiDamRelease,
    toggleBargiDam,
    mapFilters,
    toggleMapFilter,
    selectedLocalityId,
    setSelectedLocalityId,
    setActiveTab,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const localityRisks = useMemo(() => {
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

  const highRiskCount = localityRisks.filter(
    (x) => x.risk.tier === 'red' || x.risk.tier === 'orange'
  ).length;

  const openManholeCount =
    hotspots.filter((h) => h.category === 'open-manhole').length +
    citizenReports.filter((r) => r.hazardType === 'uncovered-manhole').length;

  const activePumpCount = JABALPUR_EMERGENCY_CONTACTS.filter(
    (c) => c.category === 'pump-station'
  ).length;

  const chartData = localityRisks.slice(0, 8).map((item) => ({
    name: isHi ? item.locality.nameHi.split(' ')[0] : item.locality.nameEn.split(' ')[0],
    fullName: isHi ? item.locality.nameHi : item.locality.nameEn,
    score: item.risk.totalScore,
    tier: item.risk.tier,
  }));

  const hourlyTrend = (weather.hourlyRainMm ?? []).map((h, i) => ({
    time: h.time,
    rain: h.mm,
    runoffLoad: Math.round(h.mm * 1.45 + (bargiDamRelease ? 18 : 6) + i * 1.5),
  }));

  const filterChips: { key: keyof MapFilters; label: string; dotColor: string }[] = [
    { key: 'severe', label: t.mapFilters.severe, dotColor: 'bg-red-600' },
    { key: 'moderate', label: t.mapFilters.moderate, dotColor: 'bg-amber-500' },
    { key: 'manhole', label: t.mapFilters.manhole, dotColor: 'bg-purple-700' },
    { key: 'nallah', label: t.mapFilters.nallah, dotColor: 'bg-teal-600' },
    { key: 'citizen', label: t.mapFilters.citizen, dotColor: 'bg-cyan-600' },
    { key: 'waterways', label: t.mapFilters.waterways, dotColor: 'bg-blue-600' },
  ];

  const selectedEntry =
    localityRisks.find((x) => x.locality.id === selectedLocalityId) ?? localityRisks[0];

  const tooltipStyle = {
    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
    borderColor: darkMode ? '#1e293b' : '#cbd5e1',
    borderRadius: '10px',
    color: darkMode ? '#f8fafc' : '#0f172a',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl p-4 sm:p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>{t.kpi.totalHotspots}</span>
            <Activity className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {hotspots.length + citizenReports.length}
          </div>
          <div className="mt-1 text-xs text-teal-700 dark:text-teal-400 font-medium">
            +{citizenReports.length} {isHi ? 'नागरिक रिपोर्ट से' : 'from citizen reports'}
          </div>
        </div>

        <div className="rounded-xl p-4 sm:p-5 bg-white dark:bg-shield-surface border border-purple-200 dark:border-purple-900/60 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-semibold text-purple-900 dark:text-purple-300">
            <span>{t.kpi.openManholes}</span>
            <AlertOctagon className="w-4 h-4 text-purple-700 dark:text-purple-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-purple-800 dark:text-purple-300">
            {openManholeCount}
          </div>
          <div className="mt-1 text-xs text-purple-800/85 dark:text-purple-300/80 font-medium">
            {isHi ? 'पास न जाएं • दूर से चिह्नित करें' : 'Keep away; report from a safe distance'}
          </div>
        </div>

        <div className="rounded-xl p-4 sm:p-5 bg-white dark:bg-shield-surface border border-red-200 dark:border-red-900/60 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-semibold text-red-800 dark:text-red-400">
            <span>{t.kpi.highRiskWards}</span>
            <Flame className="w-4 h-4 text-red-700 dark:text-red-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-red-700 dark:text-red-400">
            {highRiskCount} / {JABALPUR_LOCALITIES.length}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
            {isHi ? `वर्षा: ${weather.rainfallMmHr} mm/hr` : `At ${weather.rainfallMmHr} mm/hr rain`}
          </div>
        </div>

        <div className="rounded-xl p-4 sm:p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
            <span>{t.kpi.pumpsDeployed}</span>
            <Wrench className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {activePumpCount} {isHi ? 'पंप केंद्र' : 'Stations'}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400 font-medium">
            {isHi ? 'मदन महल, रानीताल, दमोह नाका' : 'Madan Mahal, Ranital, Damoh Naka'}
          </div>
        </div>
      </div>

      {/* Bargi Dam Notice & Selected Locality Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className={`lg:col-span-2 rounded-xl p-5 border transition-colors ${
            bargiDamRelease
              ? 'bg-red-50 border-red-300 dark:bg-red-950/30 dark:border-red-800'
              : 'bg-white border-slate-200 dark:bg-shield-surface dark:border-slate-800'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl shrink-0 ${
                  bargiDamRelease
                    ? 'bg-red-700 text-white'
                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400'
                }`}
              >
                <Waves className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
                    {t.bargi.title}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                      bargiDamRelease
                        ? 'bg-red-100 text-red-900 border-red-300 dark:bg-red-900/50 dark:text-red-200 dark:border-red-700'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                    }`}
                  >
                    {bargiDamRelease ? t.bargi.active : t.bargi.standby}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                  {t.bargi.desc}
                </p>
              </div>
            </div>

            <button
              onClick={toggleBargiDam}
              className={`px-4 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                bargiDamRelease
                  ? 'bg-red-700 hover:bg-red-800 text-white'
                  : 'bg-slate-900 hover:bg-slate-800 dark:bg-teal-700 dark:hover:bg-teal-600 text-white'
              }`}
            >
              {bargiDamRelease
                ? isHi
                  ? 'सामान्य स्थिति पर लौटें'
                  : 'Return to Normal Flow'
                : isHi
                  ? 'गेट खुलने का असर देखें'
                  : 'Test Gate Release Impact'}
            </button>
          </div>
        </div>

        {/* Selected Area Snapshot */}
        <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wide text-teal-700 dark:text-teal-400">
                {isHi ? 'चुना गया क्षेत्र' : 'Selected Area'}
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                  selectedEntry.risk.tier === 'red'
                    ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-200 dark:border-red-800'
                    : selectedEntry.risk.tier === 'orange'
                      ? 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800'
                      : selectedEntry.risk.tier === 'yellow'
                        ? 'bg-yellow-50 text-yellow-900 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-800'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800'
                }`}
              >
                {selectedEntry.risk.totalScore}/100
              </span>
            </div>
            <h4 className="editorial-heading font-bold text-base mt-1 text-slate-900 dark:text-white">
              {isHi ? selectedEntry.locality.nameHi : selectedEntry.locality.nameEn}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed">
              {isHi ? selectedEntry.locality.bottleneckHi : selectedEntry.locality.bottleneckEn}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('estimator')}
              className="flex-1 py-2 px-3 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
            >
              {isHi ? 'जोखिम कारण देखें' : 'See Risk Details'}
            </button>
            <button
              onClick={() => setActiveTab('report')}
              className="py-2 px-3 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-shield-card transition-colors"
            >
              {isHi ? '+ रिपोर्ट' : '+ Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Neighborhood Map */}
      <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-teal-700 dark:text-teal-400" />
            <span className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? 'जबलपुर जलभराव व सुरक्षा मानचित्र'
                : 'Jabalpur Street Safety & Waterlogging Map'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {filterChips.map((chip) => {
              const active = mapFilters[chip.key];
              return (
                <button
                  key={chip.key}
                  onClick={() => toggleMapFilter(chip.key)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900 dark:bg-teal-700 dark:border-teal-700'
                      : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-shield-card dark:text-slate-400 dark:border-slate-700'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${chip.dotColor}`} />
                  <span>{chip.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <JabalpurMap heightClass="h-[440px] sm:h-[490px]" />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400 pt-1">
          <div className="flex items-center gap-5 flex-wrap">
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-purple-700" />
              <strong className="text-purple-800 dark:text-purple-300 font-semibold">
                {isHi
                  ? 'बैंगनी निशान = खुला मैनहोल (पास न जाएं; दूर से चिह्नित करें)'
                  : 'Purple Pulsing Dot = Open Manhole (Keep away; mark from a safe distance)'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
              {isHi ? 'हरा निशान = ऊंचा राहत शिविर' : 'Green Dot = High-Ground Relief Shelter'}
            </span>
          </div>
          <span className="text-[11px] text-slate-500">{t.simulatedBadge}</span>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? 'सबसे अधिक जोखिम वाले जबलपुर क्षेत्र (0–100)'
                : 'Areas With Highest Flood Risk (0–100 Score)'}
            </h3>
            <Droplets className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(value) => [`${value ?? 0}/100`, isHi ? 'जोखिम स्कोर' : 'Risk Score']}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName ?? ''}
                />
                <Bar
                  dataKey="score"
                  radius={[6, 6, 0, 0]}
                  onClick={(data) => {
                    const row = (data as unknown as { payload?: { fullName?: string } })?.payload;
                    const found = localityRisks.find(
                      (x) =>
                        x.locality.nameEn === row?.fullName ||
                        x.locality.nameHi === row?.fullName
                    );
                    if (found) setSelectedLocalityId(found.locality.id);
                  }}
                >
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={
                        entry.tier === 'red'
                          ? '#b91c1c'
                          : entry.tier === 'orange'
                            ? '#d97706'
                            : entry.tier === 'yellow'
                              ? '#ca8a04'
                              : '#047857'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? 'अगले 6 घंटे: बारिश और नालों पर दबाव'
                : 'Next 6 Hours: Expected Rain & Drain Load'}
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {weather.source === 'live-open-meteo'
                ? 'Open-Meteo Live'
                : isHi
                  ? 'बैकअप / डेमो डेटा'
                  : 'Cached / Demo Data'}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyTrend} margin={{ top: 8, right: 12, left: -16, bottom: 10 }}>
                <defs>
                  <linearGradient id="runoffGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0f766e" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#0f766e" stopOpacity={0.03} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="runoffLoad"
                  name={isHi ? 'जलभराव दबाव' : 'Drain Load'}
                  stroke="#0f766e"
                  fillOpacity={1}
                  fill="url(#runoffGrad)"
                  strokeWidth={2.5}
                />
                <Area
                  type="monotone"
                  dataKey="rain"
                  name={isHi ? 'बारिश (mm/hr)' : 'Rain (mm/hr)'}
                  stroke="#d97706"
                  fillOpacity={0.1}
                  fill="#d97706"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
