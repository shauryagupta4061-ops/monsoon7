import React, { useEffect, useMemo } from 'react';
import {
  AlertOctagon,
  GitCompare,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sliders,
  Waves,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { simulateRunoffDepth } from '../../config/riskModel';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';

export const FloodSimulator: React.FC = () => {
  const {
    language,
    darkMode,
    simulation,
    updateSimulation,
    bargiDamRelease,
    toggleBargiDam,
    selectedLocalityId,
    setSelectedLocalityId,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  useEffect(() => {
    if (!simulation.isPlaying) return;
    const timer = window.setInterval(() => {
      useAppStore.setState((state) => {
        const nextHour =
          state.simulation.currentHour >= state.simulation.durationHrs
            ? 1
            : state.simulation.currentHour + 1;
        return {
          simulation: {
            ...state.simulation,
            currentHour: nextHour,
          },
        };
      });
    }, 900);
    return () => window.clearInterval(timer);
  }, [simulation.isPlaying, simulation.durationHrs]);

  const activeResults = useMemo(() => {
    return JABALPUR_LOCALITIES.map((loc) => ({
      locality: loc,
      sim: simulateRunoffDepth(
        loc,
        simulation.rainfallMmHr,
        simulation.currentHour,
        simulation.blockedDrainPct,
        bargiDamRelease
      ),
    })).sort((a, b) => b.sim.depthCm - a.sim.depthCm);
  }, [
    simulation.rainfallMmHr,
    simulation.currentHour,
    simulation.blockedDrainPct,
    bargiDamRelease,
  ]);

  const comparisonSummary = useMemo(() => {
    const clearAll = JABALPUR_LOCALITIES.map((loc) =>
      simulateRunoffDepth(
        loc,
        simulation.rainfallMmHr,
        simulation.currentHour,
        0,
        bargiDamRelease
      )
    );
    const chokedAll = JABALPUR_LOCALITIES.map((loc) =>
      simulateRunoffDepth(
        loc,
        simulation.rainfallMmHr,
        simulation.currentHour,
        50,
        bargiDamRelease
      )
    );
    return {
      clearImpassable: clearAll.filter((r) => r.roadImpassable).length,
      chokedImpassable: chokedAll.filter((r) => r.roadImpassable).length,
      clearSubmergedManholes: clearAll.reduce((acc, r) => acc + r.submergedManholes, 0),
      chokedSubmergedManholes: chokedAll.reduce((acc, r) => acc + r.submergedManholes, 0),
      clearAvgDepth: Number(
        (clearAll.reduce((a, r) => a + r.depthCm, 0) / clearAll.length).toFixed(1)
      ),
      chokedAvgDepth: Number(
        (chokedAll.reduce((a, r) => a + r.depthCm, 0) / chokedAll.length).toFixed(1)
      ),
    };
  }, [simulation.rainfallMmHr, simulation.currentHour, bargiDamRelease]);

  const selectedLocality =
    JABALPUR_LOCALITIES.find((l) => l.id === selectedLocalityId) ?? JABALPUR_LOCALITIES[0];

  const hourlyProgression = useMemo(() => {
    const points = [];
    for (let hr = 1; hr <= simulation.durationHrs; hr++) {
      const current = simulateRunoffDepth(
        selectedLocality,
        simulation.rainfallMmHr,
        hr,
        simulation.blockedDrainPct,
        bargiDamRelease
      );
      const clear0 = simulateRunoffDepth(
        selectedLocality,
        simulation.rainfallMmHr,
        hr,
        0,
        bargiDamRelease
      );
      const choked50 = simulateRunoffDepth(
        selectedLocality,
        simulation.rainfallMmHr,
        hr,
        50,
        bargiDamRelease
      );
      points.push({
        hour: `Hr ${hr}`,
        currentDepth: current.depthCm,
        clearDepth: clear0.depthCm,
        chokedDepth: choked50.depthCm,
      });
    }
    return points;
  }, [
    selectedLocality,
    simulation.rainfallMmHr,
    simulation.durationHrs,
    simulation.blockedDrainPct,
    bargiDamRelease,
  ]);

  const impassableCount = activeResults.filter((r) => r.sim.roadImpassable).length;
  const totalSubmergedManholes = activeResults.reduce(
    (acc, r) => acc + r.sim.submergedManholes,
    0
  );

  const depthBadge = (band: 'none' | 'ankle' | 'knee' | 'waist') => {
    switch (band) {
      case 'waist':
        return {
          label: isHi ? 'कमर तक (>40 सेमी)' : 'Waist (>40 cm)',
          cls: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/60 dark:text-red-200 dark:border-red-800',
        };
      case 'knee':
        return {
          label: isHi ? 'घुटने तक (15–40 सेमी)' : 'Knee (15–40 cm)',
          cls: 'bg-amber-50 text-amber-900 border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800',
        };
      case 'ankle':
        return {
          label: isHi ? 'टखने तक (5–15 सेमी)' : 'Ankle (5–15 cm)',
          cls: 'bg-yellow-50 text-yellow-900 border-yellow-200 dark:bg-yellow-950/40 dark:text-yellow-200 dark:border-yellow-800',
        };
      default:
        return {
          label: isHi ? 'न्यूनतम (<5 सेमी)' : 'Clear (<5 cm)',
          cls: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800',
        };
    }
  };

  return (
    <div className="space-y-6">
      {/* Control Card */}
      <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <div>
              <h2 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
                {isHi
                  ? 'बारिश व जल निकासी सिम्युलेटर'
                  : 'Rainfall & Drainage Impact Simulator'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {isHi
                  ? 'देखें कि तेज बारिश या जाम नालियों से सड़कों पर पानी कितनी तेजी से भरता है'
                  : 'Test how rain speed and blocked drains change street water depth over time'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => updateSimulation({ compareMode: !simulation.compareMode })}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                simulation.compareMode
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white dark:bg-shield-card text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="w-4 h-4" />
              <span>
                {simulation.compareMode ? t.simulator.exitCompare : t.simulator.compareBtn}
              </span>
            </button>

            <button
              onClick={toggleBargiDam}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                bargiDamRelease
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white dark:bg-shield-card text-slate-800 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:bg-slate-50'
              }`}
            >
              <Waves className="w-4 h-4" />
              <span>
                {bargiDamRelease
                  ? isHi
                    ? 'बरगी गेट: खुले'
                    : 'Bargi Gates: OPEN'
                  : isHi
                    ? 'बरगी गेट: सामान्य'
                    : 'Bargi Gates: Normal'}
              </span>
            </button>
          </div>
        </div>

        {/* Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-700 dark:text-slate-200">{t.simulator.rainfall}</span>
              <span className="text-teal-700 dark:text-teal-400 font-bold">
                {simulation.rainfallMmHr} mm/hr
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={120}
              step={5}
              value={simulation.rainfallMmHr}
              onChange={(e) => updateSimulation({ rainfallMmHr: Number(e.target.value) })}
              className="w-full accent-teal-700"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>0</span>
              <span>60</span>
              <span>120 mm/hr</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-700 dark:text-slate-200">{t.simulator.duration}</span>
              <span className="text-amber-700 dark:text-amber-400 font-bold">
                {simulation.durationHrs} hrs
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={24}
              step={1}
              value={simulation.durationHrs}
              onChange={(e) => {
                const dur = Number(e.target.value);
                updateSimulation({
                  durationHrs: dur,
                  currentHour: Math.min(simulation.currentHour, dur),
                });
              }}
              className="w-full accent-amber-600"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>1 hr</span>
              <span>12 hrs</span>
              <span>24 hrs</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between text-xs font-semibold mb-2">
              <span className="text-slate-700 dark:text-slate-200">{t.simulator.blocked}</span>
              <span className="text-purple-700 dark:text-purple-400 font-bold">
                {simulation.blockedDrainPct}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={80}
              step={5}
              value={simulation.blockedDrainPct}
              onChange={(e) => updateSimulation({ blockedDrainPct: Number(e.target.value) })}
              className="w-full accent-purple-700"
            />
            <div className="flex justify-between text-[11px] text-slate-500 mt-1">
              <span>0% Clean</span>
              <span>40%</span>
              <span>80% Blocked</span>
            </div>
          </div>
        </div>

        {/* Timeline Scrubber */}
        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-shield-navy/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => updateSimulation({ isPlaying: !simulation.isPlaying })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold"
            >
              {simulation.isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{simulation.isPlaying ? (isHi ? 'रोकें' : 'Pause') : isHi ? 'चलाएं' : 'Play'}</span>
            </button>
            <button
              onClick={() => updateSimulation({ currentHour: 1, isPlaying: false })}
              className="p-1.5 rounded-lg bg-white dark:bg-shield-card border border-slate-300 dark:border-slate-700 hover:bg-slate-100"
              title="Reset hour"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {isHi ? `घंटा ${simulation.currentHour}` : `Hour ${simulation.currentHour}`} /{' '}
              {simulation.durationHrs}
            </span>
            <input
              type="range"
              min={1}
              max={simulation.durationHrs}
              value={simulation.currentHour}
              onChange={(e) =>
                updateSimulation({ currentHour: Number(e.target.value), isPlaying: false })
              }
              className="w-full accent-teal-700"
            />
          </div>

          <div className="flex items-center gap-2 text-xs shrink-0">
            <span className="px-2.5 py-1 rounded-lg bg-red-50 text-red-800 border border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800 font-semibold">
              {impassableCount} {t.simulator.impassable}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800 font-semibold">
              {totalSubmergedManholes} {t.simulator.submergedManholes}
            </span>
          </div>
        </div>
      </div>

      {/* 1-Click Comparison */}
      {simulation.compareMode && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl p-4 bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
            <div className="text-xs font-bold uppercase text-emerald-900 dark:text-emerald-300">
              {isHi ? 'साफ नालियां (0% जाम)' : 'Clean Drains (0% Blocked)'}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-emerald-200/70 dark:border-emerald-900">
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {comparisonSummary.clearAvgDepth} cm
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'औसत पानी' : 'Avg Depth'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-emerald-200/70 dark:border-emerald-900">
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {comparisonSummary.clearImpassable}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'बंद सड़कें' : 'Closed Roads'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-emerald-200/70 dark:border-emerald-900">
                <div className="text-lg font-bold text-emerald-700 dark:text-emerald-400">
                  {comparisonSummary.clearSubmergedManholes}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'छिपे मैनहोल' : 'Hidden Manholes'}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl p-4 bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-800">
            <div className="text-xs font-bold uppercase text-red-900 dark:text-red-300">
              {isHi ? 'जाम नालियां (50% जाम)' : 'Blocked Drains (50% Choked)'}
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 text-center">
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-red-200/70 dark:border-red-900">
                <div className="text-lg font-bold text-red-700 dark:text-red-400">
                  {comparisonSummary.chokedAvgDepth} cm
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'औसत पानी' : 'Avg Depth'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-red-200/70 dark:border-red-900">
                <div className="text-lg font-bold text-red-700 dark:text-red-400">
                  {comparisonSummary.chokedImpassable}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'बंद सड़कें' : 'Closed Roads'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-shield-surface border border-red-200/70 dark:border-red-900">
                <div className="text-lg font-bold text-red-700 dark:text-red-400">
                  {comparisonSummary.chokedSubmergedManholes}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? 'छिपे मैनहोल' : 'Hidden Manholes'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chart + Locality Depth Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
                {isHi ? 'घंटे के अनुसार पानी की गहराई' : 'Water Depth Over Time'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isHi ? selectedLocality.nameHi : selectedLocality.nameEn}
              </p>
            </div>
            <select
              value={selectedLocality.id}
              onChange={(e) => setSelectedLocalityId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
            >
              {JABALPUR_LOCALITIES.map((l) => (
                <option key={l.id} value={l.id}>
                  {isHi ? l.nameHi : l.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={hourlyProgression} margin={{ top: 10, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="hour" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="cm" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                    borderColor: darkMode ? '#1e293b' : '#cbd5e1',
                    borderRadius: '10px',
                    color: darkMode ? '#f8fafc' : '#0f172a',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
                <Line
                  type="monotone"
                  dataKey="currentDepth"
                  name={isHi ? `वर्तमान (${simulation.blockedDrainPct}% जाम)` : `Current (${simulation.blockedDrainPct}% Blocked)`}
                  stroke="#0f766e"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                {simulation.compareMode && (
                  <>
                    <Line
                      type="monotone"
                      dataKey="clearDepth"
                      name={isHi ? '0% साफ नाली' : '0% Clean Drains'}
                      stroke="#059669"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="chokedDepth"
                      name={isHi ? '50% जाम नाली' : '50% Blocked Drains'}
                      stroke="#b91c1c"
                      strokeDasharray="5 4"
                      strokeWidth={2}
                    />
                  </>
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-3">
            <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? `घंटा ${simulation.currentHour}: सड़कों पर अनुमानित पानी`
                : `Hour ${simulation.currentHour}: Expected Street Water Depth`}
            </h3>
          </div>

          <div className="max-h-[340px] overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
            {activeResults.map(({ locality, sim }) => {
              const badge = depthBadge(sim.depthBand);
              return (
                <div
                  key={locality.id}
                  onClick={() => setSelectedLocalityId(locality.id)}
                  className={`cursor-pointer p-3.5 rounded-xl border transition-colors ${
                    sim.roadImpassable
                      ? 'bg-red-50/70 dark:bg-red-950/25 border-red-300 dark:border-red-800'
                      : 'bg-slate-50/80 dark:bg-shield-card/70 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-xs text-slate-900 dark:text-white">
                      {isHi ? locality.nameHi : locality.nameEn}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${badge.cls}`}
                    >
                      {sim.depthCm} cm • {badge.label}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
                    {sim.roadImpassable && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-700 text-white font-semibold">
                        <ShieldAlert className="w-3 h-3" />
                        {t.simulator.impassable}
                      </span>
                    )}
                    {sim.submergedManholes > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-700 text-white font-semibold">
                        <AlertOctagon className="w-3 h-3" />
                        {sim.submergedManholes} {isHi ? 'छिपे मैनहोल' : 'Hidden Manholes'}
                      </span>
                    )}
                    <span className="text-slate-600 dark:text-slate-400">
                      {isHi ? 'अतिरिक्त पानी:' : 'Overflow:'} {sim.excessMmHr} mm/hr
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
