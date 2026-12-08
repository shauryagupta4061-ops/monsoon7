import type { CitizenReport, Language, Locality } from '../types';
import { calculateLocalityRisk } from '../config/riskModel';

interface BotContext {
  language: Language;
  rainfallMmHr: number;
  bargiDamRelease: boolean;
  localities: Locality[];
  citizenReports: CitizenReport[];
}

export interface BotReply {
  text: string;
  usedLiveAI: boolean;
  safetyBanner: boolean;
}

const EMERGENCY_TRIGGERS = [
  'trapped',
  'drowning',
  'shock',
  'electric',
  'electrocution',
  'medical',
  'ambulance',
  'rescue',
  'stuck in car',
  'डूब',
  'फंस',
  'करंट',
  'बिजली',
  'एम्बुलेंस',
  'बचाव',
  'अस्पताल',
];

function containsEmergencySignal(q: string): boolean {
  const lower = q.toLowerCase();
  return EMERGENCY_TRIGGERS.some((t) => lower.includes(t));
}

export async function generateAssistantReply(
  query: string,
  ctx: BotContext
): Promise<BotReply> {
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
  const safetyBanner = containsEmergencySignal(query);

  if (apiKey && apiKey.trim().length > 10) {
    try {
      const topHighRisk = ctx.localities
        .map((loc) => ({
          name: loc.nameEn,
          risk: calculateLocalityRisk(
            loc,
            ctx.rainfallMmHr,
            ctx.citizenReports,
            ctx.bargiDamRelease
          ),
        }))
        .sort((a, b) => b.risk.totalScore - a.risk.totalScore)
        .slice(0, 5)
        .map((x) => `${x.name}: ${x.risk.totalScore}/100 (${x.risk.tier.toUpperCase()})`)
        .join('; ');

      const systemContext = `You are "Monsoon Shield AI", a bilingual (English & Hindi) civic safety and flood resilience assistant for Jabalpur, Madhya Pradesh.
Current live telemetry: Rainfall=${ctx.rainfallMmHr} mm/hr, Bargi Dam Gates Open=${ctx.bargiDamRelease ? 'YES' : 'NO'}. Top risk zones: ${topHighRisk}.
Key helplines: Dial 112 (Emergency/Police/SDRF), 108 (Ambulance), 0761-2620111 (JMC Smart City ICCC Flood Control).
Rules:
1. Respond in ${ctx.language === 'hi' ? 'clear Hindi (Devanagari)' : 'clear concise English'}.
2. If the user describes life-threatening danger, trapping, electrocution, or medical emergency, instruct them to call 112 / 108 IMMEDIATELY at the top.
3. For open manholes, warn: "Do not approach; mark from a safe distance."
4. Ground advice in real Jabalpur landmarks (Madan Mahal Underbridge, Omti Nallah, Moti Nallah, Gwarighat, Wright Town). Keep under 130 words.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          apiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [{ text: `${systemContext}\n\nCitizen Question: ${query}` }],
              },
            ],
          }),
        }
      );

      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === 'string' && text.trim().length > 0) {
          return { text: text.trim(), usedLiveAI: true, safetyBanner };
        }
      }
    } catch {
      // Seamless fallback to local Jabalpur Knowledge-Base Engine
    }
  }

  return {
    text: runLocalJabalpurKB(query, ctx),
    usedLiveAI: false,
    safetyBanner,
  };
}

function runLocalJabalpurKB(query: string, ctx: BotContext): string {
  const q = query.toLowerCase();
  const isHindi =
    ctx.language === 'hi' || /[\u0900-\u097F]/.test(query);

  if (containsEmergencySignal(query)) {
    return isHindi
      ? '🚨 आपातकालीन सुरक्षा चेतावनी: कृपया तुरंत **112** (पुलिस/SDRF बचाव) या **108** (एम्बुलेंस) पर कॉल करें। बिजली के खंभों, पानी में डूबे तारों या तेज बहाव से दूर रहें और ऊंचे सुरक्षित स्थान पर जाएं। JMC बाढ़ नियंत्रण कक्ष: **0761-2620111**।'
      : '🚨 EMERGENCY SAFETY ACTION: Please call **112** (Police/SDRF Rescue) or **108** (Ambulance) immediately. Stay away from electric poles, submerged wires, and fast-moving water, and move to higher ground. JMC Flood Control Room: **0761-2620111**.';
  }

  // Open manhole queries
  if (
    q.includes('manhole') ||
    q.includes('chamber') ||
    q.includes('मैनहोल') ||
    q.includes('चेंबर') ||
    q.includes('ढक्कन')
  ) {
    return isHindi
      ? '⚠️ **खुला मैनहोल / टूटा चेंबर प्रोटोकॉल:**\n1. **पास न जाएं; सुरक्षित दूरी (कम से कम 2–3 मीटर) से ही चिह्नित करें।**\n2. यदि संभव हो तो दूर से डंडा, ट्रैफिक कोन या चमकदार कपड़ा संकेत के रूप में रखें।\n3. तुरंत **"नागरिक रिपोर्ट (Report)"** टैब में पिन डालें और JMC ICCC (**0761-2620111**) या **112** पर सूचित करें।'
      : '⚠️ **Open Manhole / Chamber Safety Protocol:**\n1. **Do not approach; mark from a safe distance** (stay at least 2–3 meters back, especially in ankle-deep water).\n2. Place a visible branch/cone only if safe without stepping into water.\n3. Log exact GPS coordinates in the **Citizen Report** tab immediately and alert JMC ICCC (**0761-2620111**) or **112**.';
  }

  // Omti Nallah / Moti Nallah / driving safety
  if (
    q.includes('omti') ||
    q.includes('moti') ||
    q.includes('nallah') ||
    q.includes('drive') ||
    q.includes('underbridge') ||
    q.includes('madan mahal') ||
    q.includes('ओमती') ||
    q.includes('नाला') ||
    q.includes('अंडरब्रिज') ||
    q.includes('मदन महल')
  ) {
    const madan = ctx.localities.find((l) => l.id === 'madan-mahal-underbridge');
    const omti = ctx.localities.find((l) => l.id === 'omti-naudra-bridge');
    const madanScore = madan
      ? calculateLocalityRisk(madan, ctx.rainfallMmHr, ctx.citizenReports, ctx.bargiDamRelease).totalScore
      : 72;
    const omtiScore = omti
      ? calculateLocalityRisk(omti, ctx.rainfallMmHr, ctx.citizenReports, ctx.bargiDamRelease).totalScore
      : 68;

    return isHindi
      ? `🚗 **ओमती नाला व अंडरब्रिज यात्रा सलाह (वर्तमान बारिश: ${ctx.rainfallMmHr} mm/hr):**\n• **नौदरा ब्रिज / ओमती नाला जोखिम:** ${omtiScore}/100 — पुलिया के पास नाले का ओवरफ्लो और खुले चेंबर का खतरा रहता है।\n• **मदन महल अंडरब्रिज जोखिम:** ${madanScore}/100 — घुटनों से ऊपर पानी भरने पर दोपहिया व कार न ले जाएं।\n✅ **सुरक्षित वैकल्पिक मार्ग:** शास्त्री ब्रिज -> तीन पत्ती चौक -> छोटी लाइन फ्लाईओवर या सिविल लाइंस रिज रोड।`
      : `🚗 **Omti Nallah & Underbridge Travel Advisory (Current Rain: ${ctx.rainfallMmHr} mm/hr):**\n• **Naudra Bridge / Omti Nallah Risk:** ${omtiScore}/100 — Avoid driving parallel to Omti/Moti Nallah embankments during heavy squalls.\n• **Madan Mahal Underbridge Risk:** ${madanScore}/100 — Never enter if water reaches axle/knee height (15+ cm).\n✅ **Safe Diversion:** Use Shastri Bridge -> Teen Patti Chowk -> Chhoti Line Flyover or Civil Lines Ridge Road.`;
  }

  // Bargi Dam / Gwarighat / Narmada queries
  if (
    q.includes('bargi') ||
    q.includes('dam') ||
    q.includes('gwarighat') ||
    q.includes('narmada') ||
    q.includes('tilwara') ||
    q.includes('बरगी') ||
    q.includes('ग्वारीघाट') ||
    q.includes('नर्मदा')
  ) {
    return isHindi
      ? `🌊 **बरगी बांध एवं नर्मदा घाट स्थिति:**\nवर्तमान स्थिति: ${
          ctx.bargiDamRelease
            ? '🔴 **बरगी बांध गेट खुले हैं (बैकवाटर सक्रिय)** — ग्वारीघाट, तिलवारा, लम्हेटा और भेड़ाघाट के निचले क्षेत्रों में जलस्तर तेजी से बढ़ सकता है।'
            : '🟢 **सामान्य नियंत्रण** — फिर भी भारी बारिश में घाट की निचली सीढ़ियों से दूर रहें।'
        }\n🏠 **निकासी केंद्र:** पोलीपाथर शासकीय स्कूल व त्रिपुरी सुंदरी भवन (गढ़ा)। आपात सहायता: **112**।`
      : `🌊 **Bargi Dam & Narmada Ghat Status:**\nCurrent Mode: ${
          ctx.bargiDamRelease
            ? '🔴 **BARGI GATES OPEN (Backwater Active)** — Rapid level rise expected at Gwarighat, Tilwara, Lamheta & Bhedaghat.'
            : '🟢 **Normal Regulation** — Still avoid lower ghat steps during heavy upstream rain.'
        }\n🏠 **High-Ground Shelter:** Polipathar Govt. School & Tripuri Bhavan (Garha). Emergency: **112**.`;
  }

  // Street / house waterlogged queries
  if (
    q.includes('street') ||
    q.includes('house') ||
    q.includes('home') ||
    q.includes('waterlog') ||
    q.includes('पानी') ||
    q.includes('घर') ||
    q.includes('जलभराव') ||
    q.includes('सड़क')
  ) {
    return isHindi
      ? '🏠 **घर के सामने / सड़क पर जलभराव होने पर तुरंत करें:**\n1. **बिजली सुरक्षा:** यदि पानी आंगन या ग्राउंड फ्लोर में प्रवेश कर रहा है तो मुख्य **MCB/बिजली स्विच बंद** करें।\n2. **बाहर न निकलें:** घुटनों से गहरे पानी में न चलें—छिपे खुले मैनहोल खतरनाक हैं।\n3. **पंप सहायता:** JMC डिवॉटरिंग पंप मांगने के लिए **0761-2620111** पर कॉल करें या **नागरिक रिपोर्ट** दर्ज करें।\n4. **आपात स्थिति में:** **112** या **108** पर कॉल करें; नजदीकी राहत केंद्र के लिए **अलर्ट व डायरेक्टरी** देखें।'
      : '🏠 **If your street or house entrance is waterlogged:**\n1. **Electrical Safety:** Switch off your ground-floor **MCB / main power** immediately if water nears outlets.\n2. **Do Not Wade:** Avoid walking through >15 cm murky water due to dislodged manhole covers and currents.\n3. **Request Dewatering Pump:** Report your exact pin in the **Citizen Report** tab or call JMC Flood Control (**0761-2620111**).\n4. **Emergency / Evacuation:** Call **112** (Rescue) or **108** (Medical) and check **Alerts & Directory** for the nearest High-Ground Shelter.';
  }

  // Locality lookup in query
  const matchedLocality = ctx.localities.find(
    (l) => q.includes(l.nameEn.toLowerCase()) || q.includes(l.nameHi)
  );
  if (matchedLocality) {
    const risk = calculateLocalityRisk(
      matchedLocality,
      ctx.rainfallMmHr,
      ctx.citizenReports,
      ctx.bargiDamRelease
    );
    return isHindi
      ? `📍 **${matchedLocality.nameHi} (JMC जोन ${matchedLocality.jmcZone}, वार्ड ${matchedLocality.wardNumber}):**\n• **जोखिम स्कोर:** ${risk.totalScore}/100 (${risk.tier.toUpperCase()})\n• **मुख्य कारण:** ${matchedLocality.bottleneckHi}\n• **वैकल्पिक मार्ग:** ${matchedLocality.diversionHi}`
      : `📍 **${matchedLocality.nameEn} (JMC Zone ${matchedLocality.jmcZone}, Ward ${matchedLocality.wardNumber}):**\n• **Live Risk Score:** ${risk.totalScore}/100 (${risk.tier.toUpperCase()})\n• **Bottleneck:** ${matchedLocality.bottleneckEn}\n• **Safe Diversion:** ${matchedLocality.diversionEn}`;
  }

  // Default helpful summary
  const redZones = ctx.localities
    .map((l) => ({
      loc: l,
      score: calculateLocalityRisk(l, ctx.rainfallMmHr, ctx.citizenReports, ctx.bargiDamRelease).totalScore,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return isHindi
    ? `🛡️ **मानसून शील्ड जबलपुर सहायक (वर्तमान बारिश: ${ctx.rainfallMmHr} mm/hr):**\nअभी सर्वाधिक जोखिम वाले क्षेत्र: ${redZones
        .map((r) => `${r.loc.nameHi} (${r.score})`)
        .join(', ')}।\nआप मुझसे किसी भी क्षेत्र (जैसे *राइट टाउन, ओमती नाला, बरगी बांध, खुला मैनहोल*) या जलभराव सुरक्षा के बारे में पूछ सकते हैं। आपातकाल में **112** डायल करें।`
    : `🛡️ **Monsoon Shield Jabalpur Assistant (Current Rain: ${ctx.rainfallMmHr} mm/hr):**\nHighest risk zones right now: ${redZones
        .map((r) => `${r.loc.nameEn} (${r.score}/100)`)
        .join(', ')}.\nAsk me about any Jabalpur locality, **open manhole safety**, **Omti Nallah**, or **Bargi Dam** alerts. For emergencies, always dial **112** or **108**.`;
}
