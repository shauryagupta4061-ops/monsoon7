# Assumptions & Prototype Boundaries (`ASSUMPTIONS.md`)

All design decisions below were made autonomously for **Project Monsoon Shield** to deliver a zero-config, offline-resilient, hackathon-ready frontend platform:

1. **Pure Frontend / Zero-Backend Architecture:**
   - No Express/Node server, database, or Firebase authentication is required.
   - Citizen hazard reports, preparedness checklist progress, language preference, theme, and cached Open-Meteo weather data persist in `localStorage`.
   - Pre-seeded Jabalpur datasets live in `src/data/` so `npm install && npm run dev` works immediately on any machine.

2. **Simulated Prototype Data Disclaimer:**
   - All locality blocked-drain percentages, open manhole chamber counts/depths, dewatering pump deployments, shelter occupancy numbers, and JMC Zone 1–16 contact numbers (`0761-2401001`–`0761-2401016`) are realistic simulated prototype values for demonstration, clearly labeled in the UI.
   - National/state emergency numbers (`112`, `108`) are standard public emergency helplines.

3. **Geographic Grounding (`23.1815° N, 79.9864° E`):**
   - Coordinates for all 23 Jabalpur localities/ghat corridors and the 5 primary waterways (Omti Nallah, Moti Nallah, Khandari Nallah, Pariyat River, Narmada Ghats) are placed at realistic map positions within Jabalpur Municipal Corporation limits using OpenStreetMap tiles (no API key required).

4. **Transparent Risk & Runoff Formulas (`src/config/riskModel.ts`):**
   - The 0–100 Civic Risk Score strictly follows:
     `Risk = 35% Rainfall Load + 25% Drainage Stress + 20% Low-Lying Terrain Index + 10% Historic Incidents + 10% Recent Citizen Reports`, plus a `+12` Bargi Dam gate release modifier for backwater-sensitive areas.
   - The Flood Simulation Engine computes street ponding depth from `excess = max(0, rainfall * runoff_coeff - effective_drain_capacity)` scaled by terrain pooling and duration. This is a deterministic educational/civic-planning model rather than a full 2D hydrodynamic HEC-RAS mesh.

5. **Weather & AI Graceful Degradation:**
   - **Open-Meteo API** (`https://api.open-meteo.com/v1/forecast`) is queried live on load and refresh; if offline or blocked, the app falls back to the latest `localStorage` cache or the built-in Jabalpur monsoon squall profile (`42.5 mm/hr`).
   - **Chatbot AI:** Uses `VITE_GEMINI_API_KEY` when provided; otherwise routes deterministically to the built-in bilingual Jabalpur Knowledge-Base Engine (`src/utils/chatbotEngine.ts`) with automatic `112`/`108` safety guardrails.
   - **Voice Input:** Uses the browser's native Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) and degrades gracefully with a clear notice in unsupported browsers.

6. **React & Leaflet Compatibility:**
   - Leaflet (`1.9.4`) is integrated directly via a React ref/lifecycle component (`src/components/Map/JabalpurMap.tsx`) rather than `react-leaflet` to guarantee zero React StrictMode context errors and full support for pulsing CSS hazard markers.
