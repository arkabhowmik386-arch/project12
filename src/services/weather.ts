export interface DistrictCoordinates {
  district: string;
  labelOr: string;
  latitude: number;
  longitude: number;
}

export const ODISHA_DISTRICTS: DistrictCoordinates[] = [
  { district: 'Kandhamal', labelOr: 'କନ୍ଧମାଳ', latitude: 20.1431, longitude: 84.1483 },
  { district: 'Koraput', labelOr: 'କୋରାପୁଟ', latitude: 18.8135, longitude: 82.7123 },
  { district: 'Rayagada', labelOr: 'ରାୟଗଡ଼ା', latitude: 19.1712, longitude: 83.4163 },
  { district: 'Gajapati', labelOr: 'ଗଜପତି', latitude: 18.8986, longitude: 84.1552 },
  { district: 'Kalahandi', labelOr: 'କଳାହାଣ୍ଡି', latitude: 19.9137, longitude: 83.1649 },
  { district: 'Malkangiri', labelOr: 'ମାଲକାନଗିରି', latitude: 18.3476, longitude: 81.8825 },
  { district: 'Nabarangpur', labelOr: 'ନବରଙ୍ଗପୁର', latitude: 19.2312, longitude: 82.5481 },
  { district: 'Khordha', labelOr: 'ଖୋର୍ଦ୍ଧା', latitude: 20.1862, longitude: 85.6223 },
  { district: 'Cuttack', labelOr: 'କଟକ', latitude: 20.4625, longitude: 85.883 },
  { district: 'Sambalpur', labelOr: 'ସମ୍ବଲପୁର', latitude: 21.4669, longitude: 83.9812 },
  { district: 'Mayurbhanj', labelOr: 'ମୟୂରଭଞ୍ଜ', latitude: 21.9373, longitude: 86.7277 },
];

export const SPRAY_WEATHER_DISCLAIMER =
  'Favorable weather forecasts do not guarantee safe pesticide spraying or MRL compliance. Always verify the authorized product label, PHI waiting period, wind drift rules, protective equipment, and agricultural officer guidance.';

export const SPRAY_WEATHER_DISCLAIMER_OR =
  'ଅନୁକୂଳ ପାଣିପାଗ ଔଷଧ ସ୍ପ୍ରେ କିମ୍ବା MRL ସୁରକ୍ଷାର ଗ୍ୟାରେଣ୍ଟି ନୁହେଁ। ସର୍ବଦା ଔଷଧ ଲେବଲ୍, PHI ସମୟ ଏବଂ କୃଷି ଅଧିକାରୀଙ୍କ ପରାମର୍ଶ ଯାଞ୍ଚ କରନ୍ତୁ।';

export interface HourlyWeatherPoint {
  timeIso: string;
  hourLabel: string;
  tempC: number;
  rainProbPct: number;
  rainMm: number;
  windKmh: number;
}

export interface LiveWeatherReport {
  locationLabel: string;
  district: string;
  latitude: number;
  longitude: number;
  temperatureC: number;
  humidityPct: number;
  windSpeedKmh: number;
  precipitationMm: number;
  rainProbabilityPct: number;
  todayMaxC: number;
  todayMinC: number;
  todayRainSumMm: number;
  weatherCode: number;
  conditionLabel: string;
  conditionLabelOr: string;
  spraySafe: boolean;
  alertLevel: 'safe' | 'caution' | 'unsafe';
  alertEnglish: string;
  alertOdia: string;
  hourlyForecast: HourlyWeatherPoint[];
  forecastSummary: Array<{
    date: string;
    maxC: number;
    minC: number;
    rainMm: number;
    rainProbPct: number;
    windMaxKmh: number;
  }>;
  fetchedAt: string;
}

export function resolveDistrictCoords(districtName?: string): DistrictCoordinates {
  const normalized = (districtName || '').trim().toLowerCase();
  const match = ODISHA_DISTRICTS.find(
    (d) =>
      d.district.toLowerCase() === normalized ||
      normalized.includes(d.district.toLowerCase()) ||
      d.labelOr === districtName?.trim()
  );
  return match || ODISHA_DISTRICTS[0];
}

function describeWmoWeatherCode(code: number): { en: string; or: string } {
  if (code === 0) return { en: 'Clear Sky', or: 'ସଫା ଆକାଶ' };
  if (code <= 3) return { en: 'Partly Cloudy', or: 'ଆଂଶିକ ମେଘୁଆ' };
  if (code === 45 || code === 48) return { en: 'Fog / Mist', or: 'କୁହୁଡ଼ି' };
  if (code >= 51 && code <= 67) return { en: 'Rain / Drizzle', or: 'ବର୍ଷା ସମ୍ଭାବନା' };
  if (code >= 71 && code <= 77) return { en: 'Cold Showers', or: 'ଶୀତଳ ବର୍ଷା' };
  if (code >= 80 && code <= 82) return { en: 'Rain Showers', or: 'ବର୍ଷା' };
  if (code >= 95) return { en: 'Thunderstorm', or: 'ବଜ୍ରପାତ ଓ ବର୍ଷା' };
  return { en: 'Cloudy Conditions', or: 'ମେଘୁଆ ପାଗ' };
}

/**
 * Fetches live farm weather from Open-Meteo (free, no client-side API key required)
 * and evaluates pesticide spraying suitability (rain wash-off / wind drift risks).
 */
export async function fetchOpenMeteoWeather(
  latitude: number,
  longitude: number,
  districtLabel: string
): Promise<LiveWeatherReport> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(String(latitude))}` +
    `&longitude=${encodeURIComponent(String(longitude))}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code` +
    `&hourly=temperature_2m,precipitation_probability,precipitation,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max` +
    `&timezone=Asia%2FKolkata&forecast_days=3`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Open-Meteo request failed (HTTP ${response.status}).`);
  }

  const data = (await response.json()) as Record<string, any>;
  const current = data.current || {};
  const hourly = data.hourly || {};
  const daily = data.daily || {};

  const temp = Number(current.temperature_2m ?? 0);
  const humidity = Number(current.relative_humidity_2m ?? 0);
  const wind = Number(current.wind_speed_10m ?? 0);
  const precipNow = Number(current.precipitation ?? 0);
  const weatherCode = Number(current.weather_code ?? 0);

  const rainProbMax = Array.isArray(daily.precipitation_probability_max)
    ? Number(daily.precipitation_probability_max[0] ?? 0)
    : 0;
  const rainSumToday = Array.isArray(daily.precipitation_sum)
    ? Number(daily.precipitation_sum[0] ?? 0)
    : 0;
  const windMaxToday = Array.isArray(daily.wind_speed_10m_max)
    ? Number(daily.wind_speed_10m_max[0] ?? wind)
    : wind;
  const maxC = Array.isArray(daily.temperature_2m_max)
    ? Number(daily.temperature_2m_max[0] ?? temp)
    : temp;
  const minC = Array.isArray(daily.temperature_2m_min)
    ? Number(daily.temperature_2m_min[0] ?? temp)
    : temp;

  const condition = describeWmoWeatherCode(weatherCode);

  const hasRainRisk = precipNow > 0.2 || rainProbMax >= 45 || rainSumToday >= 1.5;
  const hasHighWind = wind >= 18 || windMaxToday >= 22;
  const isStormCode = weatherCode >= 51;

  let alertLevel: LiveWeatherReport['alertLevel'] = 'safe';
  let alertEnglish =
    'Current weather conditions show low wind and low rainfall risk. Still verify product label directions before spraying.';
  let alertOdia =
    'ବର୍ତ୍ତମାନ ପାଣିପାଗ ସ୍ପ୍ରେ ପାଇଁ ସାଧାରଣ ଅଛି। ତଥାପି ଔଷଧ ସ୍ପ୍ରେ କରିବା ପୂର୍ବରୁ ଲେବଲ୍ ନିୟମ ଯାଞ୍ଚ କରନ୍ତୁ।';

  if (hasRainRisk && hasHighWind) {
    alertLevel = 'unsafe';
    alertEnglish =
      'Unsuitable spraying alert: Rainfall and strong winds are expected today. Delay spraying to prevent chemical wash-off and drift.';
    alertOdia =
      'ଆଜି ବର୍ଷା ଓ ଜୋର ପବନ ହେବାର ସମ୍ଭାବନା ଅଛି। ଔଷଧ ସ୍ପ୍ରେ କରିବା ପୂର୍ବରୁ ପାଣିପାଗ ଯାଞ୍ଚ କରନ୍ତୁ ଏବଂ ବର୍ତ୍ତମାନ ସ୍ପ୍ରେ କରନ୍ତୁ ନାହିଁ।';
  } else if (hasRainRisk || isStormCode) {
    alertLevel = 'unsafe';
    alertEnglish =
      'Rain alert: Rainfall expected today. Check weather before spraying so inputs are not washed into nearby soil or streams.';
    alertOdia =
      'ଆଜି ବର୍ଷା ହେବାର ସମ୍ଭାବନା ଅଛି। ଔଷଧ ସ୍ପ୍ରେ କରିବା ପୂର୍ବରୁ ପାଣିପାଗ ଯାଞ୍ଚ କରନ୍ତୁ।';
  } else if (hasHighWind) {
    alertLevel = 'caution';
    alertEnglish =
      'High wind caution: Strong gusts detected. Avoid foliar spraying during windy hours to prevent pesticide drift.';
    alertOdia =
      'ଆଜି ଜୋର ପବନ ବହୁଛି। ଔଷଧ ଉଡ଼ି ନ ଯିବା ପାଇଁ ପବନ ସମୟରେ ସ୍ପ୍ରେ କରନ୍ତୁ ନାହିଁ।';
  }

  const hourlyForecast: HourlyWeatherPoint[] = [];
  if (Array.isArray(hourly.time)) {
    const nowTimeStr = String(current.time || '');
    const startIdx = Math.max(
      0,
      hourly.time.findIndex((t: string) => t >= nowTimeStr)
    );
    for (let i = startIdx; i < Math.min(startIdx + 6, hourly.time.length); i++) {
      const timeIso = String(hourly.time[i]);
      hourlyForecast.push({
        timeIso,
        hourLabel: timeIso.includes('T') ? timeIso.split('T')[1].slice(0, 5) : timeIso,
        tempC: Math.round(Number(hourly.temperature_2m?.[i] ?? temp) * 10) / 10,
        rainProbPct: Math.round(Number(hourly.precipitation_probability?.[i] ?? 0)),
        rainMm: Math.round(Number(hourly.precipitation?.[i] ?? 0) * 10) / 10,
        windKmh: Math.round(Number(hourly.wind_speed_10m?.[i] ?? 0) * 10) / 10,
      });
    }
  }

  const forecastSummary = Array.isArray(daily.time)
    ? daily.time.map((date: string, i: number) => ({
        date,
        maxC: Number(daily.temperature_2m_max?.[i] ?? 0),
        minC: Number(daily.temperature_2m_min?.[i] ?? 0),
        rainMm: Number(daily.precipitation_sum?.[i] ?? 0),
        rainProbPct: Number(daily.precipitation_probability_max?.[i] ?? 0),
        windMaxKmh: Number(daily.wind_speed_10m_max?.[i] ?? 0),
      }))
    : [];

  return {
    locationLabel: districtLabel,
    district: resolveDistrictCoords(districtLabel).district,
    latitude,
    longitude,
    temperatureC: Math.round(temp * 10) / 10,
    humidityPct: Math.round(humidity),
    windSpeedKmh: Math.round(wind * 10) / 10,
    precipitationMm: Math.round(precipNow * 10) / 10,
    rainProbabilityPct: Math.round(rainProbMax),
    todayMaxC: Math.round(maxC * 10) / 10,
    todayMinC: Math.round(minC * 10) / 10,
    todayRainSumMm: Math.round(rainSumToday * 10) / 10,
    weatherCode,
    conditionLabel: condition.en,
    conditionLabelOr: condition.or,
    spraySafe: alertLevel === 'safe',
    alertLevel,
    alertEnglish,
    alertOdia,
    hourlyForecast,
    forecastSummary,
    fetchedAt: new Date().toISOString(),
  };
}
