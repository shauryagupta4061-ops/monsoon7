# Project Monsoon Shield

**Civic Command & Citizen Resilience Platform** for **Project 04: Disaster Management & Urban Resilience**  
Grounded in **Jabalpur, Madhya Pradesh (`23.1815° N, 79.9864° E`)** — *Simulated prototype data for demonstration*.

---

## Architecture Overview

```mermaid
flowchart TD
    UI[React 18 + Tailwind CSS + Lucide UI] --> Store[Zustand Global Store + localStorage]
    Store --> Map[Leaflet + OpenStreetMap Hotspot Map]
    Store --> Risk[Transparent 0-100 Risk Engine\nsrc/config/riskModel.ts]
    Store --> Sim[Flood & Drainage Runoff Simulator\nexcess = rain * coeff - drain_cap]
    Store --> Portal[Citizen Hazard Portal\nLive Pin + AI Severity Tagger]
    Store --> Alerts[Multi-Tier Alert Broadcaster\nSMS / WhatsApp / Web Siren]
    Store --> Bot[Bilingual EN/HI Assistant\nLocal Jabalpur KB + Optional Gemini]
    Weather[Open-Meteo Live Weather API\nlat=23.1815, lon=79.9864] --> Store
    Weather -->|Offline / Timeout| Fallback[localStorage Cache & Prototype Fallback]
    Portal -->|Dynamic +10% Weight| Risk
```

## Key Hackathon Deliverables

1. **Command Home & Waterlogging Hotspot Map (`Leaflet + OpenStreetMap`)**
   - Filterable Severe Waterlogging (Red), Moderate/Slow Drainage (Amber), Pulsing Open Hazardous Chambers (Purple with *"Do not approach; mark from a safe distance"*), Choked Nallah Bottlenecks (Cyan), and High-Ground Relief Shelters (Green).
   - Waterways overlay: Omti Nallah, Moti Nallah, Khandari Nallah, Pariyat River, and Narmada River backwater ghats (Gwarighat, Tilwara, Lamheta, Bhedaghat).
   - **Bargi Dam Gate Release Awareness** toggle & Recharts locality/hourly load analytics.
2. **Rainfall-Based Risk Estimator (`Open-Meteo API + Transparent Formula`)**
   - Live Jabalpur precipitation via Open-Meteo with `localStorage` caching and offline fallback + 1-click scenarios (*Moderate 25mm/hr*, *Heavy 55mm/hr*, *Extreme Cloudburst 95mm/hr*).
   - Transparent 0–100 Risk Score in `src/config/riskModel.ts` with **"Why is this area high risk?"** visual breakdown.
3. **Interactive Flood-Risk & Drainage Simulation Engine**
   - Rainfall Intensity (`0–120 mm/hr`), Duration (`1–24 hrs`), Blocked Drain % (`0–80%`), Bargi Dam Toggle, and Play/Pause Timeline Scrubber.
   - Depth bands (*None <5cm / Ankle 5–15cm / Knee 15–40cm / Waist >40cm*), impassable road detection, submerged manholes, and 1-click **Compare: Drains Clear (0%) vs. Choked (50%)**.
4. **Citizen Hazard Reporting Portal**
   - Guided mobile-friendly reporting with click-to-pin map, photo upload/sample demo photo, simulated AI severity auto-tagger, Tracking ID (`JMS-2026-XXXX`), live map pin insertion, and dynamic locality Risk Score feedback.
5. **Simulated Early Warning System & Jabalpur Emergency Directory**
   - Multi-tier Green/Yellow/Orange/Red bilingual broadcaster with Web Siren ticker, SMS & WhatsApp previews, and safe diversion routes.
   - Searchable contacts with 1-click Call/Copy for `112`, `108`, JMC Smart City ICCC, DEOC, JMC Zones 1–16, SDRF/NDRF, NSCB Medical College, Victoria Hospital, Dewatering Pumps, and Relief Shelters.
6. **Bilingual EN / हिं Environmental Assistant & Preparedness Hub**
   - Interactive chat (with optional `VITE_GEMINI_API_KEY` + automatic offline Jabalpur Knowledge-Base), Web Speech API voice input, and `112`/`108` safety guardrails.
   - Before / During / After Monsoon checklist saved in `localStorage` with a live **Household Readiness Score**.

---

## Local Setup

```bash
npm install
npm run dev
```

To enable optional live Gemini responses in the AI Assistant, copy `.env.example` to `.env` and set `VITE_GEMINI_API_KEY`. Without a key, the built-in Jabalpur Knowledge-Base Engine responds offline automatically.
