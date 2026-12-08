import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  MapPin,
  Sparkles,
  TreeDeciduous,
  Upload,
  Waves,
} from 'lucide-react';
import { calculateLocalityRisk } from '../../config/riskModel';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import type { CitizenHazardType, CitizenReport } from '../../types';
import { JabalpurMap } from '../Map/JabalpurMap';

function runSimulatedAiTagger(
  hazardType: CitizenHazardType,
  localityId: string,
  hasPhoto: boolean
): { tag: string; confidence: number } {
  const loc = JABALPUR_LOCALITIES.find((l) => l.id === localityId);
  const baseConf = hasPhoto ? 93 : 84;
  switch (hazardType) {
    case 'uncovered-manhole':
      return {
        tag: `URGENT: Open Manhole Hazard (${loc?.nameEn ?? 'Jabalpur'})`,
        confidence: baseConf + 3,
      };
    case 'overflowing-nallah':
      return {
        tag: `HIGH: Overflowing Drain / Nallah (${loc?.nallahBasin ?? 'Local Drain'})`,
        confidence: baseConf + 1,
      };
    case 'waterlogged-road':
      return {
        tag: loc?.isUnderbridge
          ? 'URGENT: Deep Underbridge Waterlogging'
          : 'HIGH: Flooded Street Section',
        confidence: baseConf,
      };
    case 'fallen-tree':
      return {
        tag: 'MODERATE: Blocked Road / Fallen Tree',
        confidence: baseConf - 2,
      };
  }
}

const SAMPLE_SVG_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180">
      <rect width="320" height="180" fill="#1e293b"/>
      <rect y="110" width="320" height="70" fill="#0f172a"/>
      <ellipse cx="160" cy="140" rx="52" ry="18" fill="#0f766e" opacity="0.45"/>
      <ellipse cx="160" cy="140" rx="26" ry="10" fill="#020617" stroke="#9333ea" stroke-width="4"/>
      <text x="16" y="34" fill="#f8fafc" font-family="sans-serif" font-size="14" font-weight="bold">Jabalpur Field Photo (Demo)</text>
      <text x="16" y="56" fill="#d8b4fe" font-family="sans-serif" font-size="12">Open Storm Manhole Flagged</text>
    </svg>`
  );

export const CitizenReportPortal: React.FC = () => {
  const {
    language,
    weather,
    bargiDamRelease,
    citizenReports,
    addCitizenReport,
    setActiveTab,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const [hazardType, setHazardType] = useState<CitizenHazardType>('uncovered-manhole');
  const [localityId, setLocalityId] = useState<string>(JABALPUR_LOCALITIES[0].id);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number }>({
    lat: JABALPUR_LOCALITIES[0].lat,
    lng: JABALPUR_LOCALITIES[0].lng,
  });
  const [notes, setNotes] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>(undefined);
  const [lastSubmitted, setLastSubmitted] = useState<CitizenReport | null>(null);

  const aiPreview = useMemo(
    () => runSimulatedAiTagger(hazardType, localityId, Boolean(photoDataUrl)),
    [hazardType, localityId, photoDataUrl]
  );

  const selectedLocality =
    JABALPUR_LOCALITIES.find((l) => l.id === localityId) ?? JABALPUR_LOCALITIES[0];

  const liveRiskAfterPreview = useMemo(() => {
    return calculateLocalityRisk(
      selectedLocality,
      weather.rainfallMmHr,
      citizenReports,
      bargiDamRelease
    );
  }, [selectedLocality, weather.rainfallMmHr, citizenReports, bargiDamRelease]);

  const handleLocalitySelect = (newId: string) => {
    setLocalityId(newId);
    const found = JABALPUR_LOCALITIES.find((l) => l.id === newId);
    if (found) {
      setPickedCoords({ lat: found.lat, lng: found.lng });
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addCitizenReport({
      hazardType,
      localityId,
      lat: pickedCoords.lat,
      lng: pickedCoords.lng,
      notes:
        notes.trim() ||
        (isHi
          ? `${selectedLocality.nameHi} के पास नागरिक द्वारा चिह्नित खतरा`
          : `Public report near ${selectedLocality.nameEn}`),
      photoDataUrl,
      aiSeverityTag: aiPreview.tag,
      aiConfidence: aiPreview.confidence,
    });
    setLastSubmitted(created);
    setNotes('');
  };

  const hazardOptions: {
    id: CitizenHazardType;
    labelEn: string;
    labelHi: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'uncovered-manhole',
      labelEn: 'Open Manhole',
      labelHi: 'खुला मैनहोल',
      icon: <AlertTriangle className="w-4 h-4 text-purple-700" />,
    },
    {
      id: 'overflowing-nallah',
      labelEn: 'Overflowing Nallah',
      labelHi: 'उफनता नाला',
      icon: <Waves className="w-4 h-4 text-teal-700" />,
    },
    {
      id: 'waterlogged-road',
      labelEn: 'Flooded Street',
      labelHi: 'जलभराव वाली सड़क',
      icon: <MapPin className="w-4 h-4 text-red-700" />,
    },
    {
      id: 'fallen-tree',
      labelEn: 'Fallen Tree / Wire',
      labelHi: 'गिरा पेड़ / तार',
      icon: <TreeDeciduous className="w-4 h-4 text-amber-700" />,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Guided Public Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 rounded-xl p-5 sm:p-6 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-5"
      >
        <div>
          <h2 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
            {t.reportForm.title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
            {t.reportForm.subtitle}
          </p>
        </div>

        {hazardType === 'uncovered-manhole' && (
          <div className="p-3.5 rounded-lg bg-purple-50 dark:bg-purple-950/35 border border-purple-200 dark:border-purple-800 text-xs text-purple-950 dark:text-purple-200 font-medium leading-relaxed">
            <strong>{isHi ? 'सुरक्षा निर्देश:' : 'Safety Warning:'}</strong>{' '}
            {isHi
              ? 'खुले मैनहोल के पास न जाएं; सुरक्षित दूरी (2–3 मीटर दूर) से ही रिपोर्ट दर्ज करें।'
              : 'Do not approach open drainage chambers; mark the spot from a safe distance.'}
          </div>
        )}

        {/* Step 1 */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            1. {t.reportForm.hazardType}
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            {hazardOptions.map((opt) => (
              <button
                type="button"
                key={opt.id}
                onClick={() => setHazardType(opt.id)}
                className={`p-3 rounded-xl border text-left flex items-center gap-2 text-xs font-semibold transition-colors ${
                  hazardType === opt.id
                    ? 'bg-teal-50 border-teal-600 text-teal-950 dark:bg-teal-950/40 dark:border-teal-500 dark:text-teal-200'
                    : 'bg-slate-50 dark:bg-shield-card border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-100'
                }`}
              >
                {opt.icon}
                <span>{isHi ? opt.labelHi : opt.labelEn}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Step 2 */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            2. {t.reportForm.locality}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <select
              value={localityId}
              onChange={(e) => handleLocalitySelect(e.target.value)}
              className="px-3 py-2.5 rounded-lg text-xs font-medium bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700"
            >
              {JABALPUR_LOCALITIES.map((l) => (
                <option key={l.id} value={l.id}>
                  {isHi ? l.nameHi : l.nameEn} (Zone {l.jmcZone})
                </option>
              ))}
            </select>

            <div className="px-3 py-2.5 rounded-lg text-xs bg-slate-50 dark:bg-shield-navy/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-slate-500">{isHi ? 'स्थान पिन:' : 'Map Pin:'}</span>
              <span className="font-mono font-semibold text-teal-700 dark:text-teal-400">
                {pickedCoords.lat.toFixed(4)}, {pickedCoords.lng.toFixed(4)}
              </span>
            </div>
          </div>
        </div>

        {/* Step 3 */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            3. {t.reportForm.photo}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100">
              <Upload className="w-3.5 h-3.5 text-teal-700 dark:text-teal-400" />
              <span>{isHi ? 'फोटो चुनें' : 'Choose Photo'}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => setPhotoDataUrl(SAMPLE_SVG_DATA_URL)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 dark:bg-shield-card text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-200/70"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{t.reportForm.samplePhoto}</span>
            </button>
          </div>

          {photoDataUrl && (
            <img
              src={photoDataUrl}
              alt="Hazard preview"
              className="w-full max-h-36 object-cover rounded-lg border border-slate-200 dark:border-slate-700"
            />
          )}

          <div className="p-3 rounded-lg bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-teal-700 dark:text-teal-400 shrink-0" />
              <span className="font-semibold text-teal-950 dark:text-teal-200">
                {aiPreview.tag}
              </span>
            </div>
            <span className="px-2 py-0.5 rounded bg-teal-700 text-white text-[10px] font-bold shrink-0">
              {aiPreview.confidence}% AI
            </span>
          </div>
        </div>

        {/* Step 4 */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
            4. {t.reportForm.notes}
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              isHi
                ? 'उदा. समदड़िया मॉल के पीछे गली में मैनहोल का ढक्कन टूटा है...'
                : 'e.g., Broken manhole cover near Samdariya Mall side lane...'
            }
            className="w-full px-3 py-2.5 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-teal-600"
          />
        </div>

        <button
          type="submit"
          className="w-full py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold transition-colors"
        >
          {t.reportForm.submit}
        </button>

        {lastSubmitted && (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300 dark:border-emerald-800 space-y-1.5">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-300 font-bold text-xs">
              <CheckCircle2 className="w-4 h-4" />
              <span>{t.reportForm.successTitle}</span>
            </div>
            <div className="text-xs text-slate-800 dark:text-slate-200">
              {isHi ? 'ट्रैकिंग नंबर:' : 'Reference ID:'}{' '}
              <strong className="font-mono">{lastSubmitted.trackingId}</strong> •{' '}
              {isHi ? 'नया क्षेत्र जोखिम स्कोर:' : 'Updated Area Risk Score:'}{' '}
              <strong>{liveRiskAfterPreview.totalScore}/100</strong>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('command')}
              className="text-xs font-semibold text-teal-700 dark:text-teal-400 underline"
            >
              {isHi ? 'सुरक्षा मानचित्र पर देखें →' : 'See Your Pin on the Safety Map →'}
            </button>
          </div>
        )}
      </form>

      {/* Map Picker & Recent Public Reports */}
      <div className="lg:col-span-6 space-y-5">
        <div className="rounded-xl p-4 sm:p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {isHi
                ? 'स्थान चुनने के लिए मानचित्र पर टैप करें'
                : 'Tap Anywhere on the Map to Place Your Pin'}
            </span>
            <span className="text-[11px] font-mono text-teal-700 dark:text-teal-400">
              {pickedCoords.lat.toFixed(4)}, {pickedCoords.lng.toFixed(4)}
            </span>
          </div>
          <JabalpurMap
            heightClass="h-[260px]"
            pickMode
            pickedCoords={pickedCoords}
            onPickLocation={(lat, lng) => setPickedCoords({ lat, lng })}
          />
        </div>

        <div className="rounded-xl p-5 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
              {isHi
                ? `ताजा जन रिपोर्ट (${citizenReports.length})`
                : `Recent Public Reports (${citizenReports.length})`}
            </h3>
            <span className="text-[11px] text-slate-500">
              {isHi ? 'ब्राउज़र में सुरक्षित' : 'Saved locally'}
            </span>
          </div>

          <div className="max-h-[260px] overflow-y-auto space-y-2.5 pr-1">
            {citizenReports.map((rep) => {
              const loc = JABALPUR_LOCALITIES.find((l) => l.id === rep.localityId);
              return (
                <div
                  key={rep.id}
                  className="p-3.5 rounded-lg bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">
                      {rep.trackingId} • {rep.hazardType.replace('-', ' ').toUpperCase()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800">
                      {rep.status}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white">
                    {loc ? (isHi ? loc.nameHi : loc.nameEn) : rep.localityId}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {rep.notes}
                  </p>
                  <div className="text-[11px] font-medium text-purple-800 dark:text-purple-300">
                    {rep.aiSeverityTag} ({rep.aiConfidence}%)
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
