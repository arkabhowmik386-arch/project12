import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AssistantAction,
  AssistantReply,
  BrowserSpeechRecognition,
  describeSpeechError,
  findOdiaVoice,
  getSpeechRecognitionCtor,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  processOdiaAssistantQuery,
  speakOdiaText,
  stopSpeaking,
} from '../services/odiaAssistant';
import {
  CropBatch,
  Farm,
  PesticideApplication,
  ResidueTest,
  UserProfile,
  VerifiedPesticideLabel,
} from '../types';

interface OdiaVoiceAssistantProps {
  profile: UserProfile | null;
  farms: Farm[];
  batches: CropBatch[];
  pesticides: PesticideApplication[];
  verifiedLabels: VerifiedPesticideLabel[];
  tests: ResidueTest[];
  savedWeatherCoord?: { latitude: number; longitude: number; district: string } | null;
  lang: 'en' | 'or';
  externalListenTrigger?: number;
  onNavigate: (path: string, param?: string) => void;
  onScrollToSprays: () => void;
  onScrollToPhi: () => void;
  onScrollToWeather?: () => void;
}

type MicPermissionState = 'prompt' | 'granted' | 'denied' | 'unsupported';

const QUICK_COMMANDS: Array<{ query: string; labelEn: string; labelOr: string; icon: string }> = [
  {
    query: 'Show my spray records',
    labelEn: 'Show my spray records',
    labelOr: 'ମୋର ସ୍ପ୍ରେ ରେକର୍ଡ ଦେଖାଅ',
    icon: 'water_drop',
  },
  {
    query: 'When can I harvest my ginger?',
    labelEn: 'When can I harvest my ginger?',
    labelOr: 'ଅଦା କେବେ ଅମଳ କରିବି?',
    icon: 'event_available',
  },
  {
    query: "Show today's weather alert",
    labelEn: "Show today's weather alert",
    labelOr: 'ଆଜିର ପାଣିପାଗ ସତର୍କତା ଦେଖାଅ',
    icon: 'rainy',
  },
  {
    query: 'Open my crop passport',
    labelEn: 'Open my crop passport',
    labelOr: 'ମୋର କ୍ରପ୍ ପାସପୋର୍ଟ ଖୋଲ',
    icon: 'qr_code_2',
  },
];

export const OdiaVoiceAssistant: React.FC<OdiaVoiceAssistantProps> = ({
  profile,
  farms,
  batches,
  pesticides,
  verifiedLabels,
  tests,
  savedWeatherCoord,
  lang,
  externalListenTrigger,
  onNavigate,
  onScrollToSprays,
  onScrollToPhi,
  onScrollToWeather,
}) => {
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const autoNavTimerRef = useRef<number | null>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  const [textInput, setTextInput] = useState('');
  const [recognizedText, setRecognizedText] = useState('');
  const [interimText, setInterimText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);

  const [micPermission, setMicPermission] = useState<MicPermissionState>('prompt');
  const [micStatusMessage, setMicStatusMessage] = useState<{
    odia: string;
    english: string;
    tone: 'info' | 'warning' | 'error';
  } | null>(null);
  const [ttsNotice, setTtsNotice] = useState<string | null>(null);
  const [hasOdiaTtsVoice, setHasOdiaTtsVoice] = useState<boolean>(false);

  const [reply, setReply] = useState<AssistantReply | null>(null);
  const [pendingNavCountdown, setPendingNavCountdown] = useState<number | null>(null);

  const speechRecSupported = isSpeechRecognitionSupported();
  const speechSynthSupported = isSpeechSynthesisSupported();

  // Monitor Odia voice pack availability & browser microphone permissions cleanly
  useEffect(() => {
    const updateVoices = () => {
      setHasOdiaTtsVoice(Boolean(findOdiaVoice()));
    };
    updateVoices();
    if (speechSynthSupported && typeof window.speechSynthesis.addEventListener === 'function') {
      window.speechSynthesis.addEventListener('voiceschanged', updateVoices);
    }

    if (!speechRecSupported) {
      setMicPermission('unsupported');
    } else if (typeof window !== 'undefined' && !window.isSecureContext) {
      setMicPermission('unsupported');
      setMicStatusMessage({
        tone: 'warning',
        english: 'Voice microphone requires HTTPS or localhost. Use text input below.',
        odia: 'ମାଇକ୍ରୋଫୋନ୍ ବ୍ୟବହାର ପାଇଁ ସୁରକ୍ଷିତ (HTTPS/localhost) ସଂଯୋଗ ଆବଶ୍ୟକ। ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      });
    } else if (navigator.permissions && typeof navigator.permissions.query === 'function') {
      navigator.permissions
        .query({ name: 'microphone' as PermissionName })
        .then((permStatus) => {
          if (permStatus.state === 'granted' || permStatus.state === 'denied' || permStatus.state === 'prompt') {
            setMicPermission(permStatus.state);
          }
          permStatus.onchange = () => {
            if (permStatus.state === 'granted' || permStatus.state === 'denied' || permStatus.state === 'prompt') {
              setMicPermission(permStatus.state);
              if (permStatus.state === 'granted') {
                setMicStatusMessage(null);
              }
            }
          };
        })
        .catch(() => {
          // Browsers like Safari/Firefox throw on microphone Permissions API query; handle on start
        });
    }

    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
      if (autoNavTimerRef.current) {
        window.clearInterval(autoNavTimerRef.current);
      }
      stopSpeaking();
      if (speechSynthSupported && typeof window.speechSynthesis.removeEventListener === 'function') {
        window.speechSynthesis.removeEventListener('voiceschanged', updateVoices);
      }
    };
  }, [speechRecSupported, speechSynthSupported]);

  const cancelAutoNavigation = useCallback(() => {
    if (autoNavTimerRef.current) {
      window.clearInterval(autoNavTimerRef.current);
      autoNavTimerRef.current = null;
    }
    setPendingNavCountdown(null);
  }, []);

  const executeAssistantCommand = useCallback(
    async (query: string) => {
      const cleaned = query.trim();
      if (!cleaned) return;

      cancelAutoNavigation();
      stopSpeaking();
      setIsProcessing(true);
      setTtsNotice(null);
      setRecognizedText(cleaned);
      setInterimText('');

      const computedReply = await processOdiaAssistantQuery(cleaned, {
        profile,
        farms,
        batches,
        pesticides,
        verifiedLabels,
        tests,
        savedWeatherCoord,
      });

      setReply(computedReply);
      setIsProcessing(false);

      if (voiceOutputEnabled) {
        if (!speechSynthSupported) {
          setTtsNotice('Browser text-to-speech unavailable — reading Odia response on screen.');
        } else {
          const speakRes = speakOdiaText(computedReply.odiaText, {
            onStart: () => setIsSpeaking(true),
            onEnd: () => setIsSpeaking(false),
            onUnsupportedOrError: (reason) => {
              setIsSpeaking(false);
              setTtsNotice(reason);
            },
          });
          if (speakRes.spoken && !speakRes.hasOdiaVoice) {
            setTtsNotice(
              'No dedicated Odia (or-IN) voice pack detected on this OS — attempted or-IN fallback and displaying full Odia text below.'
            );
          }
        }
      }

      // If user requested opening their crop passport, start a brief cancelable countdown
      if (computedReply.autoNavigateTo) {
        const target = computedReply.autoNavigateTo;
        let seconds = 3;
        setPendingNavCountdown(seconds);
        autoNavTimerRef.current = window.setInterval(() => {
          seconds -= 1;
          if (seconds <= 0) {
            cancelAutoNavigation();
            onNavigate(target.path, target.param);
          } else {
            setPendingNavCountdown(seconds);
          }
        }, 1000);
      }
    },
    [
      batches,
      cancelAutoNavigation,
      farms,
      onNavigate,
      pesticides,
      profile,
      savedWeatherCoord,
      speechSynthSupported,
      tests,
      verifiedLabels,
      voiceOutputEnabled,
    ]
  );

  const startVoiceListening = useCallback(async () => {
    cancelAutoNavigation();
    stopSpeaking();
    setMicStatusMessage(null);

    if (!speechRecSupported) {
      setMicPermission('unsupported');
      setMicStatusMessage({
        tone: 'warning',
        english:
          'This browser does not support Web Speech Recognition for Odia (or-IN). Please type your question in the text box below.',
        odia: 'ଏହି ବ୍ରାଉଜରରେ ଓଡ଼ିଆ (or-IN) ଭଏସ୍ ଇନପୁଟ୍ ଉପଲବ୍ଧ ନାହିଁ। ଦୟାକରି ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      });
      textInputRef.current?.focus();
      return;
    }

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setMicPermission('unsupported');
      setMicStatusMessage({
        tone: 'warning',
        english: 'Microphone access requires HTTPS or localhost. Use the text fallback box below.',
        odia: 'ମାଇକ୍ରୋଫୋନ୍ ବ୍ୟବହାର ପାଇଁ HTTPS କିମ୍ବା localhost ଆବଶ୍ୟକ। ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      });
      textInputRef.current?.focus();
      return;
    }

    // Explicitly request mic stream first when getUserMedia is available so permission errors are surfaced clearly
    if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
        setMicPermission('granted');
      } catch (err) {
        const errName = err instanceof Error ? err.name : '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          const info = describeSpeechError('not-allowed');
          setMicPermission('denied');
          setMicStatusMessage({ tone: 'error', odia: info.odia, english: info.english });
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          const info = describeSpeechError('audio-capture');
          setMicStatusMessage({ tone: 'warning', odia: info.odia, english: info.english });
        } else {
          const info = describeSpeechError('not-allowed');
          setMicPermission('denied');
          setMicStatusMessage({ tone: 'error', odia: info.odia, english: info.english });
        }
        textInputRef.current?.focus();
        return;
      }
    }

    const RecognitionCtor = getSpeechRecognitionCtor();
    if (!RecognitionCtor) return;

    try {
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    } catch {
      // ignore
    }

    const recognition = new RecognitionCtor();
    recognition.lang = 'or-IN';
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let latestTranscript = '';

    recognition.onstart = () => {
      setIsListening(true);
      setInterimText('');
      setMicStatusMessage({
        tone: 'info',
        odia: 'ଓଡ଼ିଆରେ କୁହନ୍ତୁ (or-IN)... ଶୁଣାଯାଉଛି।',
        english: 'Listening in Odia (or-IN)... Speak now.',
      });
    };

    recognition.onresult = (event) => {
      let combined = '';
      let isFinal = false;
      for (let i = 0; i < event.results.length; i++) {
        combined += event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) isFinal = true;
      }
      latestTranscript = combined.trim();
      setInterimText(latestTranscript);
      setRecognizedText(latestTranscript);

      if (isFinal && latestTranscript) {
        setTextInput(latestTranscript);
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      const errInfo = describeSpeechError(event.error || 'unknown');
      if (errInfo.permissionDenied) {
        setMicPermission('denied');
      }
      setMicStatusMessage({
        tone: errInfo.permissionDenied ? 'error' : 'warning',
        odia: errInfo.odia,
        english: errInfo.english,
      });
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      if (latestTranscript) {
        setMicStatusMessage(null);
        void executeAssistantCommand(latestTranscript);
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setMicStatusMessage({
        tone: 'warning',
        english: 'Could not start speech recognition. Please use the text input below.',
        odia: 'ଭଏସ୍ ଆରମ୍ଭ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ତଳେ ଟାଇପ୍ କରନ୍ତୁ।',
      });
    }
  }, [cancelAutoNavigation, executeAssistantCommand, speechRecSupported]);

  const stopVoiceListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        setIsListening(false);
      }
    }
  }, []);

  // Respond to top Helpline "ଓଡ଼ିଆରେ କୁହନ୍ତୁ" button clicks
  const prevTriggerRef = useRef(externalListenTrigger || 0);
  useEffect(() => {
    if (externalListenTrigger && externalListenTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = externalListenTrigger;
      const el = document.getElementById('odia-voice-assistant');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      void startVoiceListening();
    }
  }, [externalListenTrigger, startVoiceListening]);

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    void executeAssistantCommand(textInput);
  };

  const handleActionClick = (action: AssistantAction) => {
    cancelAutoNavigation();
    if (action.type === 'navigate_passport') {
      onNavigate('passport', action.param);
    } else if (action.type === 'open_farms') {
      onNavigate('farms');
    } else if (action.type === 'scroll_sprays') {
      onScrollToSprays();
    } else if (action.type === 'scroll_phi') {
      onScrollToPhi();
    } else if (action.type === 'scroll_weather') {
      onScrollToWeather?.();
    }
  };

  return (
    <section
      id="odia-voice-assistant"
      className="bg-surface-container-lowest rounded-3xl p-5 sm:p-7 shadow-sm border border-outline-variant/30 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-surface-container">
        <div className="flex items-start gap-3">
          <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center flex-shrink-0 shadow-sm">
            <span className="material-symbols-outlined text-[26px]">record_voice_over</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h3 className="font-headline font-bold text-lg sm:text-xl text-primary">
                Odia Voice Assistant / ଓଡ଼ିଆ ଭଏସ୍ ସହାୟକ
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-secondary-fixed text-on-secondary-fixed">
                or-IN
              </span>
            </div>
            <p className="font-body text-xs text-on-surface-variant">
              {lang === 'or'
                ? 'ଆପଣଙ୍କର ସେଭ୍ ହୋଇଥିବା ସ୍ପ୍ରେ, PHI ଅମଳ ତାରିଖ, ପାଣିପାଗ ସତର୍କତା ଏବଂ କ୍ରପ୍ ପାସପୋର୍ଟ ବିଷୟରେ ପଚାରନ୍ତୁ।'
                : 'Ask in Odia or English about your saved spray records, PHI harvest readiness, live weather alerts, or crop passport.'}
            </p>
          </div>
        </div>

        {/* Status Pills & Audio Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 ${
              micPermission === 'granted'
                ? 'bg-secondary-fixed text-on-secondary-fixed'
                : micPermission === 'denied'
                  ? 'bg-error-container text-error'
                  : 'bg-surface-container text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">
              {micPermission === 'granted' ? 'mic' : micPermission === 'denied' ? 'mic_off' : 'help'}
            </span>
            <span>
              {micPermission === 'granted'
                ? 'Mic Ready'
                : micPermission === 'denied'
                  ? 'Mic Blocked'
                  : micPermission === 'unsupported'
                    ? 'Text Fallback Active'
                    : 'Mic Prompt Ready'}
            </span>
          </span>

          <button
            type="button"
            onClick={() => {
              if (voiceOutputEnabled) stopSpeaking();
              setVoiceOutputEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              voiceOutputEnabled
                ? 'bg-surface-container-low border-primary/30 text-primary'
                : 'bg-surface-container border-outline-variant/30 text-on-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">
              {voiceOutputEnabled ? 'volume_up' : 'volume_off'}
            </span>
            <span>{voiceOutputEnabled ? 'Odia Voice: ON' : 'Voice Muted'}</span>
          </button>
        </div>
      </div>

      {/* Main Controls: Large Microphone CTA + Text Input Fallback */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Mic Control Tile */}
        <div className="lg:col-span-4 flex flex-col justify-between p-4 rounded-2xl bg-surface-container-low/80 border border-outline-variant/20 gap-3">
          <button
            type="button"
            onClick={isListening ? stopVoiceListening : () => void startVoiceListening()}
            disabled={isProcessing}
            className={`w-full min-h-[60px] px-4 py-3 rounded-2xl font-headline font-bold text-sm flex items-center justify-center gap-2.5 shadow-md transition-all ${
              isListening
                ? 'bg-error text-white animate-pulse'
                : 'bg-primary text-on-primary hover:bg-primary-container'
            } disabled:opacity-60`}
          >
            <span className="material-symbols-outlined text-[24px]">
              {isListening ? 'stop_circle' : 'mic'}
            </span>
            <span>
              {isListening ? 'ଶୁଣାଯାଉଛି... (Tap to Stop)' : 'ଓଡ଼ିଆରେ କହନ୍ତୁ / Speak Odia'}
            </span>
          </button>

          <div className="text-[11px] text-on-surface-variant leading-snug">
            {hasOdiaTtsVoice ? (
              <span className="text-secondary font-semibold">
                Odia (or-IN) speech output ready on this device.
              </span>
            ) : (
              <span>
                Uses browser speech recognition (<span className="font-mono">or-IN</span>) with text input fallback below.
              </span>
            )}
          </div>
        </div>

        {/* Text Input Fallback + Ask Button */}
        <div className="lg:col-span-8 flex flex-col justify-between p-4 rounded-2xl bg-surface-container-low/80 border border-outline-variant/20 gap-3">
          <form onSubmit={handleTextSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <input
              ref={textInputRef}
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder="Type Odia or English command (e.g. When can I harvest my ginger?)"
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-surface-container-lowest text-sm text-on-surface border border-outline-variant/30 focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <button
              type="submit"
              disabled={isProcessing || !textInput.trim()}
              className="min-h-[48px] px-6 rounded-xl bg-primary text-on-primary hover:bg-primary-container disabled:opacity-50 font-label text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">
                {isProcessing ? 'progress_activity' : 'send'}
              </span>
              <span>{isProcessing ? 'Checking...' : 'Ask / ପଚାରନ୍ତୁ'}</span>
            </button>
          </form>

          {/* Large Farmer-Friendly Quick Command Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-outline">Try:</span>
            {QUICK_COMMANDS.map((cmd) => (
              <button
                key={cmd.query}
                type="button"
                disabled={isProcessing}
                onClick={() => {
                  setTextInput(cmd.query);
                  void executeAssistantCommand(cmd.query);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container-lowest hover:bg-secondary-container text-primary text-xs font-semibold border border-outline-variant/30 transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]">{cmd.icon}</span>
                <span>{lang === 'or' ? cmd.labelOr : cmd.labelEn}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Microphone Permission / Status Alert */}
      {micStatusMessage && (
        <div
          className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
            micStatusMessage.tone === 'error'
              ? 'bg-error-container/70 border-error/30 text-error'
              : micStatusMessage.tone === 'warning'
                ? 'bg-tertiary-fixed/50 border-tertiary/30 text-on-tertiary-fixed'
                : 'bg-secondary-fixed/50 border-secondary/30 text-on-secondary-fixed'
          }`}
        >
          <span className="material-symbols-outlined text-[18px] mt-0.5">
            {micStatusMessage.tone === 'error'
              ? 'mic_off'
              : micStatusMessage.tone === 'warning'
                ? 'warning'
                : 'graphic_eq'}
          </span>
          <div>
            <p className="font-bold">{micStatusMessage.odia}</p>
            <p className="mt-0.5 opacity-90">{micStatusMessage.english}</p>
          </div>
        </div>
      )}

      {/* Recognized Speech & Assistant Response Display */}
      {(recognizedText || interimText || reply) && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-1">
          {/* Recognized Speech Box */}
          <div className="md:col-span-4 p-4 rounded-2xl bg-surface-container-low border border-outline-variant/20 space-y-2">
            <span className="font-label text-[10px] uppercase font-bold text-outline tracking-wider block">
              Recognized Speech / Query
            </span>
            <p className="font-body text-sm font-bold text-primary leading-relaxed">
              {interimText || recognizedText || '—'}
            </p>
            {isListening && (
              <span className="inline-flex items-center gap-1 text-[11px] text-tertiary font-semibold">
                <span className="w-2 h-2 rounded-full bg-tertiary animate-ping" />
                Capturing or-IN speech...
              </span>
            )}
          </div>

          {/* Assistant Response Box */}
          <div className="md:col-span-8 p-4 sm:p-5 rounded-2xl bg-secondary-container/35 border border-secondary/30 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-label text-[10px] uppercase font-bold text-secondary tracking-wider flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px]">assistant</span>
                Assistant Response (ଓଡ଼ିଆ ଉତ୍ତର)
              </span>

              {reply && (
                <div className="flex items-center gap-2">
                  {isSpeaking ? (
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setIsSpeaking(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-error text-white text-[11px] font-bold"
                    >
                      <span className="material-symbols-outlined text-[14px]">stop</span>
                      <span>Stop Audio</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTtsNotice(null);
                        speakOdiaText(reply.odiaText, {
                          onStart: () => setIsSpeaking(true),
                          onEnd: () => setIsSpeaking(false),
                          onUnsupportedOrError: (reason) => {
                            setIsSpeaking(false);
                            setTtsNotice(reason);
                          },
                        });
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container-lowest text-primary border border-outline-variant/30 text-[11px] font-bold hover:bg-surface-container"
                    >
                      <span className="material-symbols-outlined text-[14px]">volume_up</span>
                      <span>Speak Odia</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {isProcessing ? (
              <div className="text-xs text-on-surface-variant flex items-center gap-2 py-2">
                <span className="material-symbols-outlined text-[18px] animate-spin text-primary">
                  progress_activity
                </span>
                <span>Checking your saved farm, crop batch, PHI, and live weather data...</span>
              </div>
            ) : reply ? (
              <div className="space-y-3">
                <p className="font-body text-sm sm:text-base font-bold text-primary leading-relaxed">
                  {reply.odiaText}
                </p>
                <p className="font-body text-xs text-on-surface-variant leading-relaxed">
                  {reply.englishText}
                </p>

                {ttsNotice && (
                  <p className="text-[11px] text-on-surface-variant italic">{ttsNotice}</p>
                )}

                {reply.highlights.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                    {reply.highlights.map((h) => (
                      <div
                        key={h.label}
                        className={`p-2.5 rounded-xl border text-xs ${
                          h.tone === 'warning'
                            ? 'bg-tertiary-fixed/50 border-tertiary/30 text-on-tertiary-fixed'
                            : h.tone === 'safe'
                              ? 'bg-secondary-fixed/60 border-secondary/30 text-on-secondary-fixed'
                              : 'bg-surface-container-lowest border-outline-variant/20 text-on-surface'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-bold opacity-75 block">{h.label}</span>
                        <span className="font-bold">{h.value}</span>
                      </div>
                    ))}
                  </div>
                )}

                {reply.weatherSnapshot && (
                  <div className="text-[11px] text-on-surface-variant">
                    Live Open-Meteo data updated at{' '}
                    <span className="font-mono font-bold">
                      {new Date(reply.weatherSnapshot.fetchedAt).toLocaleTimeString()}
                    </span>
                  </div>
                )}

                {(reply.verificationRequired || reply.disclaimer) && (
                  <div className="p-2.5 rounded-xl bg-tertiary-fixed/40 border border-tertiary/30 text-[11px] text-on-tertiary-fixed">
                    <strong>Note:</strong> {reply.disclaimer || 'Verification is required from authorized records.'}
                  </div>
                )}

                {pendingNavCountdown !== null && (
                  <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/30 text-xs text-primary font-semibold flex items-center justify-between gap-2">
                    <span>Opening Crop Passport in {pendingNavCountdown}s...</span>
                    <button
                      type="button"
                      onClick={cancelAutoNavigation}
                      className="px-2.5 py-1 rounded-lg bg-surface-container-lowest text-primary border border-primary/20 text-[11px] font-bold"
                    >
                      Stay Here
                    </button>
                  </div>
                )}

                {reply.actions.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {reply.actions.map((act) => (
                      <button
                        key={act.label}
                        type="button"
                        onClick={() => handleActionClick(act)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-xs font-bold shadow-xs transition-colors min-h-[38px]"
                      >
                        <span className="material-symbols-outlined text-[16px]">{act.icon}</span>
                        <span>{lang === 'or' ? act.labelOr : act.label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
};
