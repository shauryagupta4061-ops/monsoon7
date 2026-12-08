import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Copy,
  MessageSquare,
  PhoneCall,
  Radio,
  Search,
  Send,
  Shield,
  Smartphone,
} from 'lucide-react';
import {
  JABALPUR_EMERGENCY_CONTACTS,
  RELIEF_SHELTERS,
} from '../../data/emergencyDirectory';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import type { EmergencyContact, RiskTier } from '../../types';

export const AlertsAndDirectory: React.FC = () => {
  const { language, alerts, addAlertBroadcast } = useAppStore();
  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const [tier, setTier] = useState<RiskTier>('red');
  const [selectedAreas, setSelectedAreas] = useState<string[]>([
    'Madan Mahal Underbridge',
    'Wright Town',
  ]);
  const [customMsgEn, setCustomMsgEn] = useState(
    'Severe waterlogging at Madan Mahal Underbridge & Wright Town. Underpass closed; avoid submerged manholes and call 112 for help.'
  );
  const [customMsgHi, setCustomMsgHi] = useState(
    'चेतावनी: मदन महल अंडरब्रिज और राइट टाउन में भारी जलभराव। अंडरब्रिज बंद है; खुले मैनहोल से बचें व सहायता हेतु 112 डायल करें।'
  );
  const [diversionEn, setDiversionEn] = useState(
    'Use Shastri Bridge -> Teen Patti Chowk -> Chhoti Line Flyover.'
  );
  const [diversionHi, setDiversionHi] = useState(
    'शास्त्री ब्रिज -> तीन पत्ती चौक -> छोटी लाइन फ्लाईओवर से डायवर्ट करें।'
  );

  const [dirSearch, setDirSearch] = useState('');
  const [dirCategory, setDirCategory] = useState<
    'all' | EmergencyContact['category']
  >('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const latestAlert = alerts[0];

  const handleBroadcast = (e: React.FormEvent) => {
    e.preventDefault();
    const tierTitles: Record<RiskTier, { en: string; hi: string }> = {
      green: {
        en: 'GREEN NOTICE: Normal Monsoon Conditions — Jabalpur',
        hi: 'ग्रीन सूचना: सामान्य मानसून स्थिति — जबलपुर',
      },
      yellow: {
        en: `YELLOW WATCH: Slow Drainage — ${selectedAreas.join(', ')}`,
        hi: `येलो वॉच: धीमी जल निकासी — ${selectedAreas.join(', ')}`,
      },
      orange: {
        en: `ORANGE WARNING: Heavy Waterlogging — ${selectedAreas.join(', ')}`,
        hi: `ऑरेंज चेतावनी: भारी जलभराव — ${selectedAreas.join(', ')}`,
      },
      red: {
        en: `RED EMERGENCY: Severe Flooding & Road Closure — ${selectedAreas.join(', ')}`,
        hi: `रेड इमरजेंसी: गंभीर जलभराव व मार्ग बंद — ${selectedAreas.join(', ')}`,
      },
    };

    addAlertBroadcast({
      tier,
      titleEn: tierTitles[tier].en,
      titleHi: tierTitles[tier].hi,
      messageEn: customMsgEn,
      messageHi: customMsgHi,
      areas: selectedAreas.length > 0 ? selectedAreas : ['Jabalpur City'],
      diversionEn,
      diversionHi,
      channels: ['Web Siren', 'SMS', 'WhatsApp'],
    });
  };

  const filteredContacts = useMemo(() => {
    const q = dirSearch.toLowerCase().trim();
    return JABALPUR_EMERGENCY_CONTACTS.filter((c) => {
      if (dirCategory !== 'all' && c.category !== dirCategory) return false;
      if (!q) return true;
      return (
        c.nameEn.toLowerCase().includes(q) ||
        c.nameHi.includes(q) ||
        c.locationEn.toLowerCase().includes(q) ||
        c.phone.includes(q) ||
        (c.zone ? `zone ${c.zone}`.includes(q) : false)
      );
    });
  }, [dirSearch, dirCategory]);

  const copyPhone = (id: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const toggleArea = (name: string) => {
    setSelectedAreas((prev) =>
      prev.includes(name) ? prev.filter((a) => a !== name) : [...prev, name].slice(0, 4)
    );
  };

  const tierColors: Record<RiskTier, string> = {
    green: 'bg-emerald-700 text-white border-emerald-700',
    yellow: 'bg-yellow-500 text-slate-950 border-yellow-500',
    orange: 'bg-amber-600 text-white border-amber-600',
    red: 'bg-red-700 text-white border-red-700',
  };

  return (
    <div className="space-y-6">
      {/* Warning Composer & Citizen Previews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleBroadcast}
          className="lg:col-span-7 rounded-xl p-5 sm:p-6 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Radio className="w-5 h-5 text-red-700 dark:text-red-400" />
              <h2 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
                {t.alerts.compose}
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {isHi ? 'प्रशासन डेमो पैनल' : 'Public Warning Demo'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {(['green', 'yellow', 'orange', 'red'] as RiskTier[]).map((lvl) => (
              <button
                type="button"
                key={lvl}
                onClick={() => setTier(lvl)}
                className={`py-2 rounded-lg text-xs font-bold uppercase border transition-colors ${
                  tier === lvl
                    ? tierColors[lvl]
                    : 'bg-slate-50 dark:bg-shield-card border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div>
            <div className="text-xs font-semibold mb-1.5 text-slate-700 dark:text-slate-200">
              {isHi ? 'प्रभावित क्षेत्र चुनें:' : 'Areas Covered:'}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {JABALPUR_LOCALITIES.slice(0, 8).map((loc) => {
                const active = selectedAreas.includes(loc.nameEn);
                return (
                  <button
                    type="button"
                    key={loc.id}
                    onClick={() => toggleArea(loc.nameEn)}
                    className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-teal-700 text-white border-teal-700'
                        : 'bg-slate-50 dark:bg-shield-card border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {isHi ? loc.nameHi : loc.nameEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                English Message
              </label>
              <textarea
                rows={3}
                value={customMsgEn}
                onChange={(e) => setCustomMsgEn(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                हिन्दी संदेश
              </label>
              <textarea
                rows={3}
                value={customMsgHi}
                onChange={(e) => setCustomMsgHi(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              value={diversionEn}
              onChange={(e) => setDiversionEn(e.target.value)}
              placeholder="Alternate route (English)"
              className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
            />
            <input
              value={diversionHi}
              onChange={(e) => setDiversionHi(e.target.value)}
              placeholder="वैकल्पिक मार्ग (हिन्दी)"
              className="px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
            />
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors"
          >
            <Send className="w-4 h-4" />
            <span>{t.alerts.broadcast}</span>
          </button>
        </form>

        {/* Citizen Message Previews */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-xl p-4 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                {t.alerts.smsPreview}
              </span>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${tierColors[latestAlert.tier]}`}
              >
                {latestAlert.tier}
              </span>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 text-xs leading-relaxed text-slate-800 dark:text-slate-200">
              <strong>[JABALPUR CIVIC ALERT]</strong>{' '}
              {isHi ? latestAlert.messageHi : latestAlert.messageEn}
              <br />
              <span className="text-teal-700 dark:text-teal-400 font-medium">
                {isHi ? 'वैकल्पिक मार्ग:' : 'Safer Route:'}{' '}
                {isHi ? latestAlert.diversionHi : latestAlert.diversionEn}
              </span>{' '}
              • Emergency: 112
            </div>
          </div>

          <div className="rounded-xl p-4 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <span className="inline-flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4" />
                {t.alerts.waPreview}
              </span>
              <span className="text-[11px] text-slate-500">
                {new Date(latestAlert.timestamp).toLocaleTimeString()}
              </span>
            </div>
            <div className="p-3.5 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800 text-xs space-y-1.5">
              <div className="font-bold text-emerald-950 dark:text-emerald-200">
                {isHi ? latestAlert.titleHi : latestAlert.titleEn}
              </div>
              <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                {isHi ? latestAlert.messageHi : latestAlert.messageEn}
              </p>
              <div className="text-emerald-900 dark:text-emerald-300 font-semibold">
                → {isHi ? latestAlert.diversionHi : latestAlert.diversionEn}
              </div>
            </div>
          </div>

          <div className="rounded-xl p-4 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold mb-2 flex items-center gap-1.5 text-slate-800 dark:text-slate-200">
              <BellRing className="w-4 h-4 text-amber-600" />
              <span>
                {isHi ? `पिछली चेतावनियां (${alerts.length})` : `Recent Warnings (${alerts.length})`}
              </span>
            </div>
            <div className="max-h-32 overflow-y-auto space-y-1.5 text-xs">
              {alerts.map((al) => (
                <div
                  key={al.id}
                  className="p-2.5 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200/70 dark:border-slate-700 flex items-center justify-between gap-2"
                >
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {isHi ? al.titleHi : al.titleEn}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${tierColors[al.tier]}`}
                  >
                    {al.tier}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Safe High-Ground Shelters */}
      <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-3.5">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
          <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
            {t.alerts.shelters}
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {RELIEF_SHELTERS.map((sh) => {
            const pct = Math.round((sh.occupied / sh.capacity) * 100);
            return (
              <div
                key={sh.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 space-y-2.5"
              >
                <div className="font-bold text-xs text-slate-900 dark:text-white leading-snug">
                  {isHi ? sh.nameHi : sh.nameEn}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-400">
                  {isHi ? sh.localityHi : sh.localityEn} • {sh.elevationM}m high
                </div>
                <div>
                  <div className="flex justify-between text-[11px] font-semibold mb-1 text-slate-700 dark:text-slate-300">
                    <span>{isHi ? 'स्थान भरा' : 'Spaces Used'}</span>
                    <span>
                      {sh.occupied}/{sh.capacity} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(isHi ? sh.facilitiesHi : sh.facilitiesEn).map((f) => (
                    <span
                      key={f}
                      className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-[10px]"
                    >
                      {f}
                    </span>
                  ))}
                </div>
                <a
                  href={`tel:${sh.contact}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  {sh.contact}
                </a>
              </div>
            );
          })}
        </div>
      </div>

      {/* Searchable Emergency Directory */}
      <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
            {t.alerts.directory}
          </h3>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              value={dirSearch}
              onChange={(e) => setDirSearch(e.target.value)}
              placeholder={
                isHi
                  ? 'जोन, अस्पताल, पंप या नंबर खोजें...'
                  : 'Search Zone 1–16, hospital, pump...'
              }
              className="w-full pl-9 pr-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-teal-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', labelEn: 'All Numbers', labelHi: 'सभी नंबर' },
            { id: 'helpline', labelEn: '112 / 108 & Control Rooms', labelHi: '112 / 108 व नियंत्रण कक्ष' },
            { id: 'jmc-zone', labelEn: 'JMC Zones 1–16', labelHi: 'JMC जोन 1–16' },
            { id: 'rescue-hospital', labelEn: 'Rescue & Hospitals', labelHi: 'बचाव व अस्पताल' },
            { id: 'pump-station', labelEn: 'Water Pumps', labelHi: 'पानी के पंप' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setDirCategory(cat.id as typeof dirCategory)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                dirCategory === cat.id
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-slate-50 dark:bg-shield-card text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
              }`}
            >
              {isHi ? cat.labelHi : cat.labelEn}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
          {filteredContacts.map((c) => (
            <div
              key={c.id}
              className="p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 flex flex-col justify-between gap-2.5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="font-bold text-xs text-slate-900 dark:text-white">
                    {isHi ? c.nameHi : c.nameEn}
                  </div>
                  {c.statusEn && (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800 text-[10px] font-semibold shrink-0">
                      {isHi ? c.statusHi : c.statusEn}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1">
                  {isHi ? c.roleHi : c.roleEn}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {isHi ? c.locationHi : c.locationEn}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <a
                  href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}
                  className="flex-1 py-1.5 px-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>{c.phone}</span>
                </a>
                <button
                  onClick={() => copyPhone(c.id, c.phone)}
                  className="p-1.5 rounded-lg bg-white dark:bg-shield-surface border border-slate-300 dark:border-slate-600 hover:bg-slate-100 text-xs"
                  title="Copy number"
                >
                  {copiedId === c.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
