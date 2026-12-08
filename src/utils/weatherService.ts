import type { WeatherState } from '../types';

const WEATHER_CACHE_KEY = 'monsoon_shield_jabalpur_weather_v1';

export const OFFLINE_FALLBACK_WEATHER: WeatherState = {
  source: 'offline-fallback',
  rainfallMmHr: 42.5,
  temperatureC: 26.4,
  humidityPct: 89,
  windKmh: 18.2,
  conditionEn: 'Active Monsoon Squall (Simulated Jabalpur Fallback)',
  conditionHi: 'सक्रिय मानसून वर्षा (सिम्युलेटेड जबलपुर बैकअप डेटा)',
  updatedAt: new Date().toISOString(),
  hourlyRainMm: [
    { time: 'Now', mm: 42.5 },
    { time: '+1h', mm: 48.0 },
    { time: '+2h', mm: 36.2 },
    { time: '+3h', mm: 24.8 },
    { time: '+4h', mm: 18.5 },
    { time: '+5h', mm: 14.0 },
  ],
};

export async function fetchJabalpurWeather(): Promise<WeatherState> {
  const url =
    'https://api.open-meteo.com/v1/forecast?latitude=23.1815&longitude=79.9864&current=temperature_2m,relative_humidity_2m,precipitation,rain,wind_speed_10m&hourly=precipitation,rain&forecast_days=1&timezone=Asia%2FKolkata';

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5500);
    const res = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timeoutId);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    const current = data.current ?? {};
    const liveRain = Number(current.rain ?? current.precipitation ?? 0);
    const temp = Number(current.temperature_2m ?? 27.5);
    const humidity = Number(current.relative_humidity_2m ?? 82);
    const wind = Number(current.wind_speed_10m ?? 12);

    const hourlyTimes: string[] = data.hourly?.time ?? [];
    const hourlyRain: number[] = data.hourly?.rain ?? data.hourly?.precipitation ?? [];
    const currentHourIndex = Math.max(0, new Date().getHours());
    const slicedHourly = hourlyTimes
      .slice(currentHourIndex, currentHourIndex + 6)
      .map((iso, idx) => ({
        time: iso.slice(11, 16) || `+${idx}h`,
        mm: Number((hourlyRain[currentHourIndex + idx] ?? 0).toFixed(1)),
      }));

    const conditionEn =
      liveRain >= 50
        ? 'Heavy Cloudburst Alert'
        : liveRain >= 15
          ? 'Moderate-Heavy Monsoon Rain'
          : liveRain > 0.5
            ? 'Light Monsoon Showers'
            : 'Overcast / Pre-Rain Humidity (Live Jabalpur)';

    const conditionHi =
      liveRain >= 50
        ? 'अति भारी बारिश चेतावनी'
        : liveRain >= 15
          ? 'मध्यम से तेज मानसूनी बारिश'
          : liveRain > 0.5
            ? 'हल्की मानसूनी बौछारें'
            : 'बादल छाए / नमीयुक्त मौसम (लाइव जबलपुर)';

    const weather: WeatherState = {
      source: 'live-open-meteo',
      rainfallMmHr: Number(liveRain.toFixed(1)),
      temperatureC: Number(temp.toFixed(1)),
      humidityPct: Math.round(humidity),
      windKmh: Number(wind.toFixed(1)),
      conditionEn,
      conditionHi,
      updatedAt: new Date().toISOString(),
      hourlyRainMm:
        slicedHourly.length > 0 ? slicedHourly : OFFLINE_FALLBACK_WEATHER.hourlyRainMm,
    };

    try {
      localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(weather));
    } catch {
      // ignore storage quota errors
    }

    return weather;
  } catch {
    try {
      const cachedRaw = localStorage.getItem(WEATHER_CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as WeatherState;
        return { ...parsed, source: 'cached' };
      }
    } catch {
      // ignore cache parse errors
    }
    return { ...OFFLINE_FALLBACK_WEATHER, updatedAt: new Date().toISOString() };
  }
}
