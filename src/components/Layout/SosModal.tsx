import React from 'react';
import { Ambulance, PhoneCall, ShieldAlert, X } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

export const SosModal: React.FC = () => {
  const { sosModalOpen, setSosModalOpen, language, setActiveTab } = useAppStore();

  if (!sosModalOpen) return null;

  const isHi = language === 'hi';

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-red-50 dark:bg-red-950/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-red-700 dark:text-red-400" />
            <div>
              <h2 className="editorial-heading font-bold text-base text-slate-900 dark:text-white">
                {isHi ? 'आपातकालीन सहायता — जबलपुर' : 'Emergency Help — Jabalpur'}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {isHi
                  ? 'तत्काल बचाव या चिकित्सा सहायता के लिए कॉल करें'
                  : 'Call immediately if someone is trapped or injured'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setSosModalOpen(false)}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-3">
          <a
            href="tel:112"
            className="flex items-center justify-between p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 hover:border-red-400 transition-colors"
          >
            <div className="flex items-center gap-3">
              <PhoneCall className="w-5 h-5 text-red-700 dark:text-red-400" />
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {isHi ? 'डायल 112 — पुलिस व बाढ़ बचाव' : 'Dial 112 — Police & Flood Rescue'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {isHi ? 'फंसे वाहन, अंडरब्रिज व घर से निकासी' : 'Trapped vehicles, underbridges & flood rescue'}
                </div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg bg-red-700 text-white font-bold text-sm">
              112
            </span>
          </a>

          <a
            href="tel:108"
            className="flex items-center justify-between p-4 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 hover:border-amber-400 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Ambulance className="w-5 h-5 text-amber-700 dark:text-amber-400" />
              <div>
                <div className="font-bold text-sm text-slate-900 dark:text-white">
                  {isHi ? 'डायल 108 — एम्बुलेंस सेवा' : 'Dial 108 — Emergency Ambulance'}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  {isHi ? 'मेडिकल कॉलेज व विक्टोरिया अस्पताल' : 'NSCB Medical College & Victoria Hospital'}
                </div>
              </div>
            </div>
            <span className="px-3 py-1 rounded-lg bg-amber-700 text-white font-bold text-sm">
              108
            </span>
          </a>

          <a
            href="tel:07612620111"
            className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-shield-card border border-slate-200 dark:border-slate-700 hover:border-teal-500 transition-colors"
          >
            <div>
              <div className="font-bold text-sm text-slate-900 dark:text-white">
                {isHi ? 'नगर निगम (JMC) बाढ़ नियंत्रण कक्ष' : 'JMC Flood Control Room'}
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400">
                {isHi ? 'पानी निकालने के पंप व खुले मैनहोल सूचना' : 'Water pumps & open manhole barricading'}
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-teal-700 text-white font-semibold text-xs">
              0761-2620111
            </span>
          </a>

          <div className="p-3.5 rounded-xl bg-purple-50 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800 text-xs text-purple-950 dark:text-purple-200 leading-relaxed">
            <strong>{isHi ? 'सुरक्षा नियम:' : 'Safety Reminder:'}</strong>{' '}
            {isHi
              ? 'खुले मैनहोल के पास न जाएं; सुरक्षित दूरी से चिह्नित करें। पानी भरे अंडरब्रिज व बिजली के खंभों से दूर रहें।'
              : 'Do not approach open manholes; mark from a safe distance. Stay away from flooded underbridges and electric poles.'}
          </div>

          <button
            onClick={() => {
              setSosModalOpen(false);
              setActiveTab('alerts');
            }}
            className="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            {isHi
              ? 'सभी 16 JMC जोन व राहत शिविर देखें →'
              : 'See All JMC Zones 1–16 & Relief Shelters →'}
          </button>
        </div>
      </div>
    </div>
  );
};
