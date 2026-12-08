import { useEffect } from 'react';
import { AlertsAndDirectory } from './components/Alerts/AlertsAndDirectory';
import { AssistantAndPrep } from './components/Assistant/AssistantAndPrep';
import { CitizenReportPortal } from './components/Citizen/CitizenReportPortal';
import { CommandHome } from './components/Command/CommandHome';
import { RiskEstimator } from './components/Estimator/RiskEstimator';
import { GlobalOverview } from './components/Global/GlobalOverview';
import { Navbar } from './components/Layout/Navbar';
import { SosModal } from './components/Layout/SosModal';
import { FloodSimulator } from './components/Simulator/FloodSimulator';
import { useAppStore } from './store/useAppStore';

export function App() {
  const { activeTab, darkMode, refreshWeather, language } = useAppStore();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    refreshWeather();
  }, [refreshWeather]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] dark:bg-shield-navy text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'command' && <CommandHome />}
        {activeTab === 'estimator' && <RiskEstimator />}
        {activeTab === 'simulator' && <FloodSimulator />}
        {activeTab === 'report' && <CitizenReportPortal />}
        {activeTab === 'alerts' && <AlertsAndDirectory />}
        {activeTab === 'assistant' && <AssistantAndPrep />}
        {activeTab === 'global' && <GlobalOverview />}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-shield-navy py-4 px-4 text-center text-xs text-slate-600 dark:text-slate-400">
        {language === 'hi'
          ? 'प्रोजेक्ट मानसून शील्ड • जबलपुर मानसून सुरक्षा व नागरिक सूचना पोर्टल • प्रदर्शन हेतु सिम्युलेटेड प्रोटोटाइप डेटा'
          : 'Project Monsoon Shield • Public Flood Safety & Civic Information Portal • Simulated prototype data for demonstration'}
      </footer>

      <SosModal />
    </div>
  );
}

export default App;
