import { calculateBatchPhiSummary, PHI_DISCLAIMER, resolveSprayPhi } from './phi';
import { fetchOpenMeteoWeather, LiveWeatherReport, resolveDistrictCoords } from './weather';
import {
  CropBatch,
  Farm,
  PesticideApplication,
  ResidueTest,
  UserProfile,
  VerifiedPesticideLabel,
} from '../types';

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message?: string;
}

export interface BrowserSpeechRecognition extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

export function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}

export function findOdiaVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSynthesisSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === 'or-in') ||
    voices.find((v) => v.lang.toLowerCase().startsWith('or')) ||
    null
  );
}

export function speakOdiaText(
  text: string,
  options?: {
    onStart?: () => void;
    onEnd?: () => void;
    onUnsupportedOrError?: (reason: string) => void;
  }
): { spoken: boolean; hasOdiaVoice: boolean } {
  if (!isSpeechSynthesisSupported()) {
    options?.onUnsupportedOrError?.('Text-to-speech is not supported in this browser.');
    return { spoken: false, hasOdiaVoice: false };
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const odiaVoice = findOdiaVoice();
    utterance.lang = odiaVoice?.lang || 'or-IN';
    if (odiaVoice) {
      utterance.voice = odiaVoice;
    }
    utterance.rate = 0.95;

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => {
      options?.onEnd?.();
      options?.onUnsupportedOrError?.(
        'Browser could not play audio for or-IN. Read the Odia response displayed below.'
      );
    };

    window.speechSynthesis.speak(utterance);
    return { spoken: true, hasOdiaVoice: Boolean(odiaVoice) };
  } catch {
    options?.onUnsupportedOrError?.('Speech synthesis failed on this device.');
    return { spoken: false, hasOdiaVoice: false };
  }
}

export function stopSpeaking() {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function describeSpeechError(errorCode: string): { odia: string; english: string; permissionDenied: boolean } {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        permissionDenied: true,
        english:
          'Microphone permission was denied or blocked by your browser. Allow microphone access in site settings, or type your command below.',
        odia:
          'ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ବନ୍ଦ ଅଛି। ଦୟାକରି ବ୍ରାଉଜର୍ ସେଟିଂରେ ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ଦିଅନ୍ତୁ କିମ୍ବା ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      };
    case 'audio-capture':
      return {
        permissionDenied: false,
        english: 'No microphone hardware was detected. Connect a microphone or use the text box below.',
        odia: 'କୌଣସି ମାଇକ୍ରୋଫୋନ୍ ମିଳିଲା ନାହିଁ। ଦୟାକରି ତଳେ ଲେଖି ପ୍ରଶ୍ନ କରନ୍ତୁ।',
      };
    case 'language-not-supported':
      return {
        permissionDenied: false,
        english:
          'Odia (or-IN) speech recognition is not supported on this browser/OS. Please type in Odia or English below.',
        odia: 'ଏହି ବ୍ରାଉଜରରେ ଓଡ଼ିଆ (or-IN) ଭଏସ୍ ଇନପୁଟ୍ ସମର୍ଥିତ ନୁହେଁ। ଦୟାକରି ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      };
    case 'no-speech':
      return {
        permissionDenied: false,
        english: 'No voice detected. Tap the microphone again and speak clearly, or type a command below.',
        odia: 'କୌଣସି ସ୍ୱର ଶୁଣାଗଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      };
    case 'network':
      return {
        permissionDenied: false,
        english:
          'Speech recognition service needs an internet connection. Check your network or use the text input below.',
        odia: 'ଭଏସ୍ ଚିହ୍ନିବା ପାଇଁ ଇଣ୍ଟରନେଟ୍ ଆବଶ୍ୟକ। ତଳେ ଟାଇପ୍ କରି ମଧ୍ୟ ପ୍ରଶ୍ନ ପଚାରିପାରିବେ।',
      };
    default:
      return {
        permissionDenied: false,
        english: `Speech recognition paused (${errorCode}). You can use the text fallback input below anytime.`,
        odia: 'ଭଏସ୍ ଗ୍ରହଣ ବନ୍ଦ ହେଲା। ଆପଣ ତଳେ ଟାଇପ୍ କରି ପ୍ରଶ୍ନ ପଚାରିପାରିବେ।',
      };
  }
}

export type AssistantIntent =
  | 'spray_records'
  | 'harvest_phi'
  | 'weather_alert'
  | 'crop_passport'
  | 'restricted_advice'
  | 'unknown';

export interface AssistantAction {
  label: string;
  labelOr: string;
  icon: string;
  type: 'navigate_passport' | 'scroll_sprays' | 'scroll_phi' | 'scroll_weather' | 'open_farms';
  param?: string;
}

export interface AssistantHighlight {
  label: string;
  value: string;
  tone?: 'primary' | 'safe' | 'warning' | 'neutral';
}

export interface AssistantReply {
  intent: AssistantIntent;
  recognizedQuery: string;
  odiaText: string;
  englishText: string;
  verificationRequired?: boolean;
  disclaimer?: string;
  weatherSnapshot?: LiveWeatherReport;
  highlights: AssistantHighlight[];
  actions: AssistantAction[];
  autoNavigateTo?: { path: string; param?: string };
}

export interface AssistantQueryContext {
  profile: UserProfile | null;
  farms: Farm[];
  batches: CropBatch[];
  pesticides: PesticideApplication[];
  verifiedLabels: VerifiedPesticideLabel[];
  tests: ResidueTest[];
  savedWeatherCoord?: { latitude: number; longitude: number; district: string } | null;
}

const CROP_SYNONYMS: Array<{ canonical: string; labelOr: string; keywords: string[] }> = [
  { canonical: 'ginger', labelOr: 'ଅଦା', keywords: ['ginger', 'ada', 'ଅଦା'] },
  { canonical: 'turmeric', labelOr: 'ହଳଦୀ', keywords: ['turmeric', 'haldi', 'curcuma', 'ହଳଦୀ', 'ହଲଦୀ'] },
  { canonical: 'coffee', labelOr: 'କଫି', keywords: ['coffee', 'arabica', 'କଫି'] },
  { canonical: 'chilli', labelOr: 'ଲଙ୍କା', keywords: ['chilli', 'chili', 'pepper', 'ଲଙ୍କା'] },
  { canonical: 'okra', labelOr: 'ଭେଣ୍ଡି', keywords: ['okra', 'bhindi', 'ଭେଣ୍ଡି'] },
  { canonical: 'tomato', labelOr: 'ଟମାଟୋ', keywords: ['tomato', 'ଟମାଟୋ'] },
  { canonical: 'brinjal', labelOr: 'ବାଇଗଣ', keywords: ['brinjal', 'eggplant', 'ବାଇଗଣ'] },
  { canonical: 'mango', labelOr: 'ଆମ୍ବ', keywords: ['mango', 'ଆମ୍ବ'] },
  { canonical: 'black pepper', labelOr: 'ଗୋଲମରିଚ', keywords: ['pepper', 'ଗୋଲମରିଚ'] },
];

function detectRequestedCrop(queryLower: string) {
  return CROP_SYNONYMS.find((c) => c.keywords.some((kw) => queryLower.includes(kw))) || null;
}

function formatOdiaDateShort(isoDate: string): string {
  return isoDate.split('T')[0];
}

/**
 * Interprets spoken or typed Odia/English farmer commands using ONLY real saved crop,
 * farm, spray, PHI label, passport, and live Open-Meteo weather data.
 * Never invents pesticide advice, unverified PHI values, or MRL guarantees.
 */
export async function processOdiaAssistantQuery(
  rawQuery: string,
  ctx: AssistantQueryContext
): Promise<AssistantReply> {
  const query = rawQuery.trim();
  const qLower = query.toLowerCase();

  // 1. Refuse pesticide recommendation or MRL compliance guarantee requests explicitly
  const asksPesticideAdvice =
    /(recommend|suggest|which\s+pesticide|which\s+chemical|which\s+medicine|what\s+to\s+spray|cure\s+pest|guarantee\s+mrl)/i.test(
      qLower
    ) ||
    qLower.includes('କେଉଁ ଔଷଧ') ||
    qLower.includes('କଣ ପକାଇବି') ||
    qLower.includes('କେଉଁ କୀଟନାଶକ');

  if (asksPesticideAdvice) {
    return {
      intent: 'restricted_advice',
      recognizedQuery: query,
      odiaText:
        'ମୁଁ କୌଣସି କୀଟନାଶକ ସୁପାରିଶ କିମ୍ବା MRL ପାସ୍ ଗ୍ୟାରେଣ୍ଟି ଦେଇପାରିବି ନାହିଁ। ଦୟାକରି ଯାଞ୍ଚ କରାଯାଇଥିବା ଲେବଲ୍, କୃଷି ଅଧିକାରୀ ଏବଂ NABL ଲାବ୍ ରିପୋର୍ଟ ଯାଞ୍ଚ କରନ୍ତୁ।',
      englishText:
        'I cannot recommend specific pesticides or guarantee MRL compliance. Please consult an authorized agricultural officer, a verified pesticide label, and NABL laboratory residue testing.',
      verificationRequired: true,
      disclaimer: PHI_DISCLAIMER,
      highlights: [
        { label: 'Policy', value: 'Verification Required — No Unverified Advice', tone: 'warning' },
      ],
      actions: [
        { label: 'View PHI Tracker', labelOr: 'PHI ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
      ],
    };
  }

  // 2. "Show today's weather alert" / Odia weather query
  const asksWeather =
    /(weather|rain|wind|forecast|storm|temperature|climate|alert)/i.test(qLower) ||
    qLower.includes('ପାଣିପାଗ') ||
    qLower.includes('ବର୍ଷା') ||
    qLower.includes('ପବନ') ||
    qLower.includes('ସତର୍କ') ||
    qLower.includes('panipaga');

  if (asksWeather) {
    const primaryFarm = ctx.farms[0];
    const targetDistrict =
      ctx.savedWeatherCoord?.district || primaryFarm?.district || ctx.profile?.district || 'Kandhamal';
    const fallbackCoords = resolveDistrictCoords(targetDistrict);
    const lat = ctx.savedWeatherCoord?.latitude ?? primaryFarm?.centroid?.[0] ?? fallbackCoords.latitude;
    const lon = ctx.savedWeatherCoord?.longitude ?? primaryFarm?.centroid?.[1] ?? fallbackCoords.longitude;

    try {
      const weather = await fetchOpenMeteoWeather(lat, lon, targetDistrict);
      const odiaSummary = `ଆଜି ${fallbackCoords.labelOr} (${weather.district}) ରେ ତାପମାତ୍ରା ${weather.temperatureC}°C, ପବନ ବେଗ ${weather.windSpeedKmh} km/h ଏବଂ ବର୍ଷା ସମ୍ଭାବନା ${weather.rainProbabilityPct}% ଅଛି। ${weather.alertOdia}`;
      const englishSummary = `Live weather in ${weather.district}: ${weather.temperatureC}°C (${weather.conditionLabel}), wind ${weather.windSpeedKmh} km/h, rain chance ${weather.rainProbabilityPct}%. ${weather.alertEnglish}`;

      return {
        intent: 'weather_alert',
        recognizedQuery: query,
        odiaText: odiaSummary,
        englishText: englishSummary,
        weatherSnapshot: weather,
        highlights: [
          { label: 'District', value: `${weather.district} (${weather.conditionLabel})`, tone: 'primary' },
          { label: 'Temperature', value: `${weather.temperatureC}°C`, tone: 'neutral' },
          { label: 'Wind Speed', value: `${weather.windSpeedKmh} km/h`, tone: weather.windSpeedKmh >= 18 ? 'warning' : 'safe' },
          { label: 'Rain Chance', value: `${weather.rainProbabilityPct}% (${weather.todayRainSumMm} mm)`, tone: weather.spraySafe ? 'safe' : 'warning' },
        ],
        actions: [
          { label: 'View Weather Panel', labelOr: 'ପାଣିପାଗ ପ୍ୟାନେଲ୍ ଦେଖନ୍ତୁ', icon: 'partly_cloudy_day', type: 'scroll_weather' },
          { label: 'Check Farms & Location', labelOr: 'ଫାର୍ମ ଦେଖନ୍ତୁ', icon: 'map', type: 'open_farms' },
        ],
      };
    } catch {
      return {
        intent: 'weather_alert',
        recognizedQuery: query,
        odiaText:
          'ଆଜିର ପାଣିପାଗ ତଥ୍ୟ ଆଣିବାରେ ଅସୁବିଧା ହେଲା। ଦୟାକରି ଇଣ୍ଟରନେଟ୍ ଯାଞ୍ଚ କରି ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ କିମ୍ବା ଔଷଧ ସ୍ପ୍ରେ ପୂର୍ବରୁ ପାଣିପାଗ ଯାଞ୍ଚ କରନ୍ତୁ।',
        englishText:
          'Live Open-Meteo weather could not be retrieved right now. Verification is required before spraying; please check connectivity and retry.',
        verificationRequired: true,
        highlights: [{ label: 'Weather Status', value: 'Unavailable — Retry Required', tone: 'warning' }],
        actions: [],
      };
    }
  }

  // 3. "Open my crop passport"
  const asksPassport =
    /(passport|qr|pass|certificate|traceability)/i.test(qLower) ||
    qLower.includes('ପାସପୋର୍ଟ') ||
    qLower.includes('କ୍ୟୁଆର') ||
    qLower.includes('ପ୍ରମାଣପତ୍ର');

  if (asksPassport) {
    const requestedCrop = detectRequestedCrop(qLower);
    const matchingBatch = requestedCrop
      ? ctx.batches.find(
          (b) =>
            b.cropName.toLowerCase().includes(requestedCrop.canonical) ||
            requestedCrop.keywords.some((kw) => b.cropName.toLowerCase().includes(kw))
        ) || ctx.batches[0]
      : ctx.batches[0];

    if (!matchingBatch) {
      return {
        intent: 'crop_passport',
        recognizedQuery: query,
        odiaText:
          'ଆପଣଙ୍କ ଖାତାରେ କୌଣସି ଫସଲ ବ୍ୟାଚ୍ କିମ୍ବା କ୍ରପ୍ ପାସପୋର୍ଟ ମିଳିଲା ନାହିଁ। ଦୟାକରି ପ୍ରଥମେ ଫସଲ ବ୍ୟାଚ୍ ତିଆରି କରନ୍ତୁ।',
        englishText:
          'No crop batches or passports were found in your saved records. Verification/batch creation is required before opening a crop passport.',
        verificationRequired: true,
        highlights: [{ label: 'Crop Passports', value: '0 Saved Batches', tone: 'warning' }],
        actions: [
          { label: 'Go to Crop Passports', labelOr: 'ପାସପୋର୍ଟ ପେଜ୍', icon: 'qr_code_2', type: 'navigate_passport' },
        ],
      };
    }

    const publicId = matchingBatch.publicPassportId || matchingBatch.batchId;
    const lab = ctx.tests.find(
      (t) => t.batchId === matchingBatch.batchId || t.id === matchingBatch.testReportId
    );
    const odiaLabText = lab
      ? `ଲାବ୍ ରିପୋର୍ଟ ସ୍ଥିତି: ${lab.overallStatus.replace(/_/g, ' ')}।`
      : 'ଲାବ୍ ରିପୋର୍ଟ ଏପର୍ଯ୍ୟନ୍ତ ଯୋଡ଼ା ଯାଇନାହିଁ।';

    return {
      intent: 'crop_passport',
      recognizedQuery: query,
      odiaText: `ଆପଣଙ୍କର "${matchingBatch.cropName}" (${matchingBatch.batchId}) କ୍ରପ୍ ପାସପୋର୍ଟ ମିଳିଛି। ${odiaLabText} ବର୍ତ୍ତମାନ ପାସପୋର୍ଟ ଖୋଲାଯାଉଛି।`,
      englishText: `Found crop passport for "${matchingBatch.cropName}" (Batch ${matchingBatch.batchId}, Public ID ${publicId}). Opening your public QR passport.`,
      highlights: [
        { label: 'Crop Batch', value: matchingBatch.batchId, tone: 'primary' },
        { label: 'Public QR ID', value: publicId, tone: 'safe' },
        { label: 'Status', value: matchingBatch.status.replace(/_/g, ' '), tone: 'neutral' },
      ],
      actions: [
        {
          label: `Open Passport (${matchingBatch.batchId})`,
          labelOr: 'ପାସପୋର୍ଟ ଖୋଲନ୍ତୁ',
          icon: 'qr_code_2',
          type: 'navigate_passport',
          param: publicId,
        },
      ],
      autoNavigateTo: { path: 'passport', param: publicId },
    };
  }

  // 4. "When can I harvest my ginger?" / Crop Harvest & PHI Status
  const requestedCrop = detectRequestedCrop(qLower);
  const asksHarvestPhi =
    /(harvest|when\s+can\s+i|phi|waiting|safe\s+to\s+pick|days\s+left)/i.test(qLower) ||
    qLower.includes('ଅମଳ') ||
    qLower.includes('କେବେ') ||
    qLower.includes('ଦିନ') ||
    Boolean(requestedCrop);

  if (asksHarvestPhi) {
    // Match crop batch first, then fallback to sprays for that crop
    const matchingBatches = requestedCrop
      ? ctx.batches.filter(
          (b) =>
            b.cropName.toLowerCase().includes(requestedCrop.canonical) ||
            requestedCrop.keywords.some((kw) => b.cropName.toLowerCase().includes(kw))
        )
      : ctx.batches;

    if (matchingBatches.length > 0) {
      const targetBatch = matchingBatches[0];
      const phi = calculateBatchPhiSummary(targetBatch, ctx.pesticides, ctx.verifiedLabels);

      if (phi.phiStatus === 'Needs Verification') {
        return {
          intent: 'harvest_phi',
          recognizedQuery: query,
          odiaText: `${targetBatch.cropName} (${targetBatch.batchId}) ପାଇଁ ଯାଞ୍ଚ କରାଯାଇଥିବା PHI ତଥ୍ୟ ମିଳିଲା ନାହିଁ। ଅମଳ ତାରିଖ ପୂର୍ବରୁ କୀଟନାଶକ ଲେବଲ୍ ଏବଂ PHI ଯାଞ୍ଚ ଆବଶ୍ୟକ।`,
          englishText: `No verified pesticide label PHI data is available for "${targetBatch.cropName}" (${targetBatch.batchId}). PHI verification is required before determining earliest harvest.`,
          verificationRequired: true,
          disclaimer: PHI_DISCLAIMER,
          highlights: [
            { label: 'Batch', value: targetBatch.batchId, tone: 'primary' },
            { label: 'PHI Status', value: 'Needs Verification', tone: 'warning' },
            { label: 'Logged Harvest Date', value: targetBatch.harvestDate, tone: 'neutral' },
          ],
          actions: [
            { label: 'Open PHI Tracker', labelOr: 'PHI ଟ୍ରାକର୍ ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
            {
              label: 'Open Crop Passport',
              labelOr: 'ପାସପୋର୍ଟ ଦେଖନ୍ତୁ',
              icon: 'qr_code_2',
              type: 'navigate_passport',
              param: targetBatch.publicPassportId || targetBatch.batchId,
            },
          ],
        };
      }

      if (phi.phiStatus === 'Waiting Period') {
        return {
          intent: 'harvest_phi',
          recognizedQuery: query,
          odiaText: `${targetBatch.cropName} (${targetBatch.batchId}) ଏବେ ଅପେକ୍ଷା ସମୟ (Waiting Period) ରେ ଅଛି। ଆହୁରି ${phi.remainingDays} ଦିନ ବାକି ଅଛି। ସର୍ବନିମ୍ନ ଅମଳ ତାରିଖ: ${phi.earliestHarvestDate}। ମନେରଖନ୍ତୁ, PHI ସମାପ୍ତି MRL ପାସ୍ ଗ୍ୟାରେଣ୍ଟି ନୁହେଁ।`,
          englishText: `${targetBatch.cropName} (${targetBatch.batchId}) is currently in PHI Waiting Period: ${phi.remainingDays} day(s) remaining. Earliest calculated harvest date is ${phi.earliestHarvestDate}. Completing PHI does not guarantee MRL compliance.`,
          disclaimer: PHI_DISCLAIMER,
          highlights: [
            { label: 'Batch', value: targetBatch.batchId, tone: 'primary' },
            { label: 'PHI Status', value: `Waiting Period (${phi.remainingDays}d left)`, tone: 'warning' },
            { label: 'Earliest Harvest', value: phi.earliestHarvestDate || 'Pending', tone: 'neutral' },
          ],
          actions: [
            { label: 'Open PHI Tracker', labelOr: 'PHI ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
            {
              label: 'View Crop Passport',
              labelOr: 'ପାସପୋର୍ଟ ଦେଖନ୍ତୁ',
              icon: 'qr_code_2',
              type: 'navigate_passport',
              param: targetBatch.publicPassportId || targetBatch.batchId,
            },
          ],
        };
      }

      // Harvest Date Reached
      return {
        intent: 'harvest_phi',
        recognizedQuery: query,
        odiaText: `${targetBatch.cropName} (${targetBatch.batchId}) ପାଇଁ ଅମଳ ତାରିଖ ପହଞ୍ଚିଛି (${phi.earliestHarvestDate || targetBatch.harvestDate})। ତଥାପି, PHI ସମାପ୍ତି MRL ପରୀକ୍ଷା ଗ୍ୟାରେଣ୍ଟି ଦିଏ ନାହିଁ; ରପ୍ତାନି ପୂର୍ବରୁ ଲାବ୍ ପରୀକ୍ଷା ଆବଶ୍ୟକ।`,
        englishText: `Harvest Date Reached for ${targetBatch.cropName} (${targetBatch.batchId}). Earliest verified PHI date: ${phi.earliestHarvestDate || targetBatch.harvestDate}. Note: PHI completion does not guarantee MRL compliance.`,
        disclaimer: PHI_DISCLAIMER,
        highlights: [
          { label: 'Batch', value: targetBatch.batchId, tone: 'primary' },
          { label: 'PHI Status', value: 'Harvest Date Reached', tone: 'safe' },
          { label: 'Earliest Verified Date', value: phi.earliestHarvestDate || targetBatch.harvestDate, tone: 'safe' },
        ],
        actions: [
          { label: 'Open PHI Tracker', labelOr: 'PHI ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
          {
            label: 'Open Crop Passport',
            labelOr: 'ପାସପୋର୍ଟ ଦେଖନ୍ତୁ',
            icon: 'qr_code_2',
            type: 'navigate_passport',
            param: targetBatch.publicPassportId || targetBatch.batchId,
          },
        ],
      };
    }

    // No batch matched -> check unlinked spray records for requested crop
    const matchingSprays = requestedCrop
      ? ctx.pesticides.filter(
          (p) =>
            p.cropName.toLowerCase().includes(requestedCrop.canonical) ||
            requestedCrop.keywords.some((kw) => p.cropName.toLowerCase().includes(kw))
        )
      : ctx.pesticides;

    if (matchingSprays.length > 0) {
      const latest = resolveSprayPhi(matchingSprays[0], ctx.verifiedLabels);
      return {
        intent: 'harvest_phi',
        recognizedQuery: query,
        odiaText: `${latest.spray.cropName} ରେ ${latest.spray.productName} ସ୍ପ୍ରେ ରେକର୍ଡ ମିଳିଛି। ବର୍ତ୍ତମାନ PHI ସ୍ଥିତି: ${
          latest.phiStatus === 'Harvest Date Reached'
            ? 'ଅମଳ ତାରିଖ ପହଞ୍ଚିଛି'
            : latest.phiStatus === 'Waiting Period'
              ? `ଅପେକ୍ଷା ସମୟ (${latest.remainingDays} ଦିନ ବାକି)`
              : 'ଯାଞ୍ଚ ଆବଶ୍ୟକ (Needs Verification)'
        }।`,
        englishText: `Found spray log for ${latest.spray.cropName} (${latest.spray.productName}). Current PHI status: ${latest.phiStatus}${
          latest.earliestHarvestDate ? ` • Earliest Harvest: ${latest.earliestHarvestDate}` : ''
        }.`,
        verificationRequired: latest.phiStatus === 'Needs Verification',
        disclaimer: PHI_DISCLAIMER,
        highlights: [
          { label: 'Crop', value: latest.spray.cropName, tone: 'primary' },
          { label: 'PHI Status', value: latest.phiStatus, tone: latest.phiStatus === 'Harvest Date Reached' ? 'safe' : 'warning' },
          { label: 'Earliest Harvest', value: latest.earliestHarvestDate || 'Needs Verification', tone: 'neutral' },
        ],
        actions: [
          { label: 'View Spray History', labelOr: 'ସ୍ପ୍ରେ ଇତିହାସ', icon: 'list_alt', type: 'scroll_sprays' },
          { label: 'View PHI Tracker', labelOr: 'PHI ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
        ],
      };
    }

    const cropTitleOr = requestedCrop ? requestedCrop.labelOr : 'ଏହି ଫସଲ';
    const cropTitleEn = requestedCrop ? requestedCrop.canonical : 'this crop';
    return {
      intent: 'harvest_phi',
      recognizedQuery: query,
      odiaText: `ଆପଣଙ୍କ ସେଭ୍ ତଥ୍ୟରେ ${cropTitleOr} (${cropTitleEn}) ପାଇଁ କୌଣସି ଫସଲ ବ୍ୟାଚ୍ କିମ୍ବା ସ୍ପ୍ରେ ରେକର୍ଡ ମିଳିଲା ନାହିଁ। ଅମଳ ସମୟ ଜାଣିବା ପାଇଁ ଦୟାକରି ଫସଲ ତଥ୍ୟ ଓ PHI ଯାଞ୍ଚ କରନ୍ତୁ।`,
      englishText: `No saved crop batch or spray records were found for ${cropTitleEn}. Verification and saved batch records are required before calculating harvest timing.`,
      verificationRequired: true,
      disclaimer: PHI_DISCLAIMER,
      highlights: [{ label: 'Saved Match', value: `No ${cropTitleEn} record found`, tone: 'warning' }],
      actions: [
        { label: 'Manage Farms & Batches', labelOr: 'ଫାର୍ମ ଦେଖନ୍ତୁ', icon: 'agriculture', type: 'open_farms' },
      ],
    };
  }

  // 5. "Show my spray records"
  const asksSprays =
    /(spray|pesticide|chemical|record|history|log|applications)/i.test(qLower) ||
    qLower.includes('ସ୍ପ୍ରେ') ||
    qLower.includes('ଔଷଧ') ||
    qLower.includes('କୀଟନାଶକ') ||
    qLower.includes('ଇତିହାସ') ||
    qLower.includes('ରେକର୍ଡ');

  if (asksSprays) {
    if (ctx.pesticides.length === 0) {
      return {
        intent: 'spray_records',
        recognizedQuery: query,
        odiaText: 'ଆପଣଙ୍କ ଖାତାରେ ଏପର୍ଯ୍ୟନ୍ତ କୌଣସି ଔଷଧ ସ୍ପ୍ରେ ରେକର୍ଡ ସେଭ୍ ହୋଇନାହିଁ। ନୂଆ ସ୍ପ୍ରେ ରେକର୍ଡ ଯୋଡ଼ନ୍ତୁ।',
        englishText: 'You have 0 pesticide spray records saved yet. Use "Record New Spray" below to log an application.',
        highlights: [{ label: 'Total Spray Records', value: '0 Saved', tone: 'neutral' }],
        actions: [
          { label: 'View Spray Table', labelOr: 'ସ୍ପ୍ରେ ତାଲିକା', icon: 'list_alt', type: 'scroll_sprays' },
        ],
      };
    }

    const latest = resolveSprayPhi(ctx.pesticides[0], ctx.verifiedLabels);
    const waitingCount = ctx.pesticides.filter(
      (s) => resolveSprayPhi(s, ctx.verifiedLabels).phiStatus === 'Waiting Period'
    ).length;

    return {
      intent: 'spray_records',
      recognizedQuery: query,
      odiaText: `ଆପଣଙ୍କର ମୋଟ ${ctx.pesticides.length} ଗୋଟି ସ୍ପ୍ରେ ରେକର୍ଡ ଅଛି। ଶେଷ ସ୍ପ୍ରେ ${formatOdiaDateShort(
        latest.spray.applicationDate
      )} ତାରିଖରେ ${latest.spray.cropName} ଫସଲରେ "${latest.spray.productName}" (${latest.spray.dosage}) ହୋଇଥିଲା।`,
      englishText: `You have ${ctx.pesticides.length} saved spray record(s). Latest: ${latest.spray.productName} (${latest.spray.dosage}) applied on ${latest.spray.cropName} on ${latest.spray.applicationDate}.`,
      highlights: [
        { label: 'Total Records', value: `${ctx.pesticides.length} Saved`, tone: 'primary' },
        { label: 'Latest Spray', value: `${latest.spray.productName} (${latest.spray.applicationDate})`, tone: 'neutral' },
        { label: 'Active Waiting Period', value: `${waitingCount} Application(s)`, tone: waitingCount > 0 ? 'warning' : 'safe' },
      ],
      actions: [
        { label: 'Jump to Spray Records', labelOr: 'ସ୍ପ୍ରେ ଇତିହାସ ଦେଖନ୍ତୁ', icon: 'list_alt', type: 'scroll_sprays' },
        { label: 'Open PHI Tracker', labelOr: 'PHI ଦେଖନ୍ତୁ', icon: 'event_available', type: 'scroll_phi' },
      ],
    };
  }

  // 6. Unrecognized / General Help
  return {
    intent: 'unknown',
    recognizedQuery: query,
    odiaText:
      'ମୁଁ ଆପଣଙ୍କ ପ୍ରଶ୍ନଟି ଠିକ୍ ଭାବରେ ବୁଝିପାରିଲି ନାହିଁ କିମ୍ବା ଏଥିପାଇଁ ଯାଞ୍ଚ ଆବଶ୍ୟକ। ଆପଣ ସ୍ପ୍ରେ ରେକର୍ଡ, ଅଦା/ହଳଦୀ ଅମଳ (PHI), ଆଜିର ପାଣିପାଗ ସତର୍କତା, କିମ୍ବା କ୍ରପ୍ ପାସପୋର୍ଟ ଖୋଲିବା ବିଷୟରେ ପଚାରିପାରିବେ।',
    englishText:
      'Verification or a clearer command is needed. Try asking: "Show my spray records", "When can I harvest my ginger?", "Show today\'s weather alert", or "Open my crop passport".',
    verificationRequired: true,
    highlights: [
      { label: 'Saved Farms', value: String(ctx.farms.length), tone: 'neutral' },
      { label: 'Saved Batches', value: String(ctx.batches.length), tone: 'neutral' },
      { label: 'Spray Records', value: String(ctx.pesticides.length), tone: 'neutral' },
    ],
    actions: [
      { label: 'View Spray Records', labelOr: 'ସ୍ପ୍ରେ ଇତିହାସ', icon: 'list_alt', type: 'scroll_sprays' },
      { label: 'Open Crop Passport', labelOr: 'ପାସପୋର୍ଟ', icon: 'qr_code_2', type: 'navigate_passport', param: ctx.batches[0]?.publicPassportId || ctx.batches[0]?.batchId },
    ],
  };
}
