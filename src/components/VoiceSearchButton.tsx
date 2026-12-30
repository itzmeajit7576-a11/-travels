import { Mic, MicOff } from 'lucide-react';
import { useRef, useState } from 'react';
import type { Language } from '../types';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface VoiceSearchButtonProps {
  language: Language;
  onResult: (transcript: string) => void;
  onUnsupported?: (msg: string) => void;
  className?: string;
  ariaLabel?: string;
}

export function VoiceSearchButton({
  language,
  onResult,
  onUnsupported,
  className = '',
  ariaLabel = 'Voice search',
}: VoiceSearchButtonProps) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const handleToggle = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      onUnsupported?.('Voice search is not supported in this browser. Try Chrome or Edge.');
      return;
    }

    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const recognition = new SpeechRec();
    recognition.lang = language === 'hi' ? 'hi-IN' : language === 'kn' ? 'kn-IN' : 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onResult(transcript);
      }
      setListening(false);
    };

    recognition.onerror = () => {
      setListening(false);
      onUnsupported?.('Could not capture voice input. Please allow microphone access and retry.');
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={ariaLabel}
      title={listening ? 'Stop listening' : ariaLabel}
      className={`inline-flex items-center justify-center rounded-lg transition-colors cursor-pointer shrink-0 ${
        listening
          ? 'bg-[#FF9F43] text-white'
          : 'text-slate-500 hover:text-[#102A43] hover:bg-slate-100'
      } ${className}`}
    >
      {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
    </button>
  );
}
