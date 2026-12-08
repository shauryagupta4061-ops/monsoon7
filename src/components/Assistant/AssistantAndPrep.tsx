import React, { useMemo, useRef, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  CheckSquare,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Sparkles,
  Square,
  XCircle,
} from 'lucide-react';
import { JABALPUR_LOCALITIES } from '../../data/jabalpurLocalities';
import { TRANSLATIONS } from '../../i18n/translations';
import { useAppStore } from '../../store/useAppStore';
import { generateAssistantReply } from '../../utils/chatbotEngine';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export const AssistantAndPrep: React.FC = () => {
  const {
    language,
    weather,
    bargiDamRelease,
    citizenReports,
    chatMessages,
    addChatMessage,
    clearChat,
    checklist,
    toggleChecklistItem,
    resetChecklist,
  } = useAppStore();

  const t = TRANSLATIONS[language];
  const isHi = language === 'hi';

  const [input, setInput] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [prepPhase, setPrepPhase] = useState<'before' | 'during' | 'after'>('before');
  const [flippedCards, setFlippedCards] = useState<Record<string, boolean>>({});
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const quickReplies = [
    'My street is waterlogged',
    'मेरे घर के सामने पानी भर गया है, क्या करूं?',
    'What to do if I see an open manhole?',
    'Is it safe to drive near Omti Nallah?',
    'Bargi Dam gate release status?',
  ];

  const toggleFlipCard = (id: string) => {
    setFlippedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCardKeyDown = (e: React.KeyboardEvent<HTMLDivElement>, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleFlipCard(id);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend ?? input).trim();
    if (!query || isThinking) return;

    if (!textToSend) setInput('');
    addChatMessage({ sender: 'user', text: query });
    setIsThinking(true);

    const reply = await generateAssistantReply(query, {
      language,
      rainfallMmHr: weather.rainfallMmHr,
      bargiDamRelease,
      localities: JABALPUR_LOCALITIES,
      citizenReports,
    });

    addChatMessage({
      sender: 'bot',
      text: reply.text,
      usedLiveAI: reply.usedLiveAI,
      safetyBanner: reply.safetyBanner,
    });
    setIsThinking(false);
  };

  const toggleVoiceInput = () => {
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!SpeechRec) {
      addChatMessage({
        sender: 'bot',
        text: isHi
          ? 'आपके ब्राउज़र में बोलकर लिखने की सुविधा उपलब्ध नहीं है — कृपया नीचे टाइप करें या सुझाव चुनें।'
          : 'Voice input is not supported in this browser — please type below or tap one of the quick questions.',
      });
      return;
    }

    const rec = new SpeechRec();
    rec.lang = isHi ? 'hi-IN' : 'en-IN';
    rec.interimResults = false;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) {
        setInput(transcript);
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const readinessScore = useMemo(() => {
    const totalWeight = checklist.reduce((s, i) => s + i.weight, 0);
    const doneWeight = checklist
      .filter((i) => i.checked)
      .reduce((s, i) => s + i.weight, 0);
    return Math.round((doneWeight / totalWeight) * 100);
  }, [checklist]);

  const phaseItems = checklist.filter((i) => i.phase === prepPhase);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bilingual Safety Assistant */}
        <div className="lg:col-span-7 rounded-xl bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col h-[580px]">
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-400 border border-teal-200 dark:border-teal-800">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <h2 className="editorial-heading text-base font-bold text-slate-900 dark:text-white">
                  {t.assistant.title}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {isHi
                    ? 'ऑफ़लाइन जबलपुर गाइड + वैकल्पिक AI • आपातकाल में 112/108 सलाह'
                    : 'Offline Jabalpur safety guide + optional AI • 112/108 emergency guardrails'}
                </p>
              </div>
            </div>

            <button
              onClick={clearChat}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-shield-card text-xs text-slate-600 dark:text-slate-300"
              title="Start new conversation"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FAFAF9] dark:bg-shield-navy/40">
            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-teal-700 text-white rounded-br-sm'
                      : msg.safetyBanner
                        ? 'bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-950 dark:text-red-100 rounded-bl-sm'
                        : 'bg-white dark:bg-shield-card border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                  }`}
                >
                  {msg.safetyBanner && (
                    <div className="flex items-center gap-1.5 font-bold text-red-700 dark:text-red-400 mb-1">
                      <ShieldAlert className="w-4 h-4" />
                      <span>{isHi ? 'तुरंत 112 या 108 पर कॉल करें' : 'CALL 112 OR 108 IMMEDIATELY'}</span>
                    </div>
                  )}
                  {msg.text}
                  {msg.sender === 'bot' && (
                    <div className="mt-1.5 flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                      <Sparkles className="w-3 h-3" />
                      <span>
                        {msg.usedLiveAI ? 'Live AI' : 'Jabalpur Safety Guide'} •{' '}
                        {new Date(msg.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            ))}
            {isThinking && (
              <div className="text-xs text-slate-500 italic">
                {isHi ? 'जवाब तैयार किया जा रहा है...' : 'Checking local safety guide...'}
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar bg-white dark:bg-shield-surface">
            {quickReplies.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                className="px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap bg-slate-100 dark:bg-shield-card border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-slate-800 dark:text-slate-200 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 bg-white dark:bg-shield-surface rounded-b-xl"
          >
            <button
              type="button"
              onClick={toggleVoiceInput}
              className={`p-2.5 rounded-lg border transition-colors ${
                isListening
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-slate-50 dark:bg-shield-card border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
              }`}
              title={t.assistant.voiceBtn}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isListening ? t.assistant.listening : t.assistant.placeholder}
              className="flex-1 px-3.5 py-2.5 rounded-lg text-xs bg-slate-50 dark:bg-shield-card border border-slate-300 dark:border-slate-700 focus:outline-none focus:border-teal-600"
            />

            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="px-4 py-2.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* Household Monsoon Checklist */}
        <div className="lg:col-span-5 rounded-xl p-5 sm:p-6 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
                  {t.assistant.prepTitle}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {isHi
                    ? 'जबलपुर परिवारों के लिए सरल सुरक्षा कदम'
                    : 'Simple steps to keep your household safe'}
                </p>
              </div>
              <button
                onClick={resetChecklist}
                className="text-xs font-medium text-slate-500 hover:text-teal-700"
              >
                {isHi ? 'रीसेट' : 'Reset'}
              </button>
            </div>

            <div className="p-4 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {t.assistant.readiness}
                </span>
                <span className="text-xl font-bold text-teal-800 dark:text-teal-300">
                  {readinessScore}%
                </span>
              </div>
              <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    readinessScore >= 75
                      ? 'bg-emerald-600'
                      : readinessScore >= 45
                        ? 'bg-amber-500'
                        : 'bg-red-600'
                  }`}
                  style={{ width: `${readinessScore}%` }}
                />
              </div>
              <p className="text-xs text-slate-700 dark:text-slate-300 mt-2">
                {readinessScore >= 75
                  ? isHi
                    ? 'बढ़िया! आपका परिवार मानसून की स्थिति के लिए अच्छी तरह तैयार है।'
                    : 'Great job — your household is well-prepared for heavy monsoon rain.'
                  : isHi
                    ? 'स्कोर 75% से ऊपर करने के लिए नीचे दिए गए कदम पूरे करें।'
                    : 'Check off the remaining steps below to raise readiness above 75%.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'before', en: 'Before Rain', hi: 'बारिश से पहले' },
                  { id: 'during', en: 'During Flood', hi: 'जलभराव के समय' },
                  { id: 'after', en: 'After Rain', hi: 'पानी उतरने पर' },
                ] as const
              ).map((p) => (
                <button
                  key={p.id}
                  onClick={() => setPrepPhase(p.id)}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    prepPhase === p.id
                      ? 'bg-teal-700 text-white border-teal-700'
                      : 'bg-slate-50 dark:bg-shield-card text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {isHi ? p.hi : p.en}
                </button>
              ))}
            </div>

            <div className="space-y-2.5">
              {phaseItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => toggleChecklistItem(item.id)}
                  className={`w-full text-left p-3.5 rounded-xl border flex items-start gap-3 transition-colors ${
                    item.checked
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800'
                      : 'bg-slate-50 dark:bg-shield-card border-slate-200 dark:border-slate-700 hover:border-teal-600'
                  }`}
                >
                  {item.checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 text-xs leading-relaxed">
                    <span
                      className={
                        item.checked
                          ? 'line-through text-slate-500 dark:text-slate-400'
                          : 'font-medium text-slate-800 dark:text-slate-100'
                      }
                    >
                      {isHi ? item.textHi : item.textEn}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-teal-700 dark:text-teal-400 shrink-0">
                    +{item.weight}%
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-shield-navy/60 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {isHi
              ? 'याद रखें: पानी भरे मदन महल अंडरब्रिज में वाहन न ले जाएं। किसी भी आपात स्थिति में 112 पर कॉल करें।'
              : 'Reminder: Never drive through a flooded Madan Mahal Underbridge. Call 112 in an emergency.'}
          </div>
        </div>
      </div>

      {/* 4 Interactive Do's & Don'ts Flip Cards */}
      <section className="rounded-xl p-5 sm:p-6 bg-white dark:bg-shield-surface border border-slate-200 dark:border-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.04)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="editorial-heading text-lg font-bold text-slate-900 dark:text-white">
              {t.doDont.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {t.doDont.subtitle}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {t.doDont.cards.map((card) => {
            const isFlipped = Boolean(flippedCards[card.id]);
            return (
              <div
                key={card.id}
                role="button"
                tabIndex={0}
                aria-pressed={isFlipped}
                aria-label={`${card.topic}: ${isFlipped ? t.doDont.dontLabel : t.doDont.doLabel}`}
                onClick={() => toggleFlipCard(card.id)}
                onKeyDown={(e) => handleCardKeyDown(e, card.id)}
                className="flip-card h-44 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded-xl"
              >
                <div className={`flip-card-inner ${isFlipped ? 'is-flipped' : ''}`}>
                  {/* Front: DO */}
                  <div className="flip-card-face rounded-xl p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-700 text-white">
                        <CheckCircle2 className="w-3 h-3" />
                        {t.doDont.doLabel}
                      </span>
                      <RefreshCw className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                        {card.topic}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {card.doText}
                      </p>
                    </div>
                    <div className="text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
                      {t.doDont.flipHint}
                    </div>
                  </div>

                  {/* Back: DON'T */}
                  <div className="flip-card-face flip-card-back rounded-xl p-4 bg-red-50/80 dark:bg-red-950/35 border border-red-200 dark:border-red-800 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-700 text-white">
                        <XCircle className="w-3 h-3" />
                        {t.doDont.dontLabel}
                      </span>
                      <RefreshCw className="w-3.5 h-3.5 text-red-700 dark:text-red-400" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mb-1">
                        {card.topic}
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                        {card.dontText}
                      </p>
                    </div>
                    <div className="text-[10px] font-medium text-red-800 dark:text-red-300">
                      {t.doDont.flipHint}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
