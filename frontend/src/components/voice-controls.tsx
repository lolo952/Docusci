import { Mic, Square, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";

type RecognitionResultEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
};
type RecognitionInstance = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: RecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionConstructor = new () => RecognitionInstance;

function getRecognition(): RecognitionConstructor | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
}

const micErrors: Record<string, string> = {
  "not-allowed": "Accès au microphone refusé. Autorisez-le dans les réglages du navigateur.",
  "service-not-allowed": "La dictée n’est pas autorisée dans ce navigateur.",
  "audio-capture": "Aucun microphone n’a été détecté.",
  network: "La dictée nécessite une connexion réseau. Réessayez.",
  "no-speech": "Aucune parole détectée. Réessayez en parlant plus près du micro.",
  "language-not-supported": "Le français n’est pas pris en charge pour la dictée ici.",
};

export function DictationButton({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (text: string) => void;
  disabled?: boolean;
}) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<RecognitionInstance | null>(null);
  const baseRef = useRef("");

  useEffect(() => () => recognitionRef.current?.stop(), []);

  const toggle = () => {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const Recognition = getRecognition();
    if (!Recognition) {
      toast.error("La dictée vocale n’est pas disponible dans ce navigateur. Essayez Chrome, Edge ou Safari.");
      return;
    }
    if (typeof window !== "undefined" && !window.isSecureContext) {
      toast.error("La dictée nécessite une page sécurisée (https).");
      return;
    }
    const recognition = new Recognition();
    recognition.lang = "fr-FR";
    recognition.interimResults = true;
    recognition.continuous = false;
    baseRef.current = value.trim() ? `${value.trimEnd()} ` : "";
    recognition.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i]?.[0]?.transcript ?? "";
      }
      onChange(baseRef.current + transcript.trimStart());
    };
    recognition.onerror = (event) => {
      if (event.error !== "aborted") {
        toast.error(micErrors[event.error] ?? "La dictée a été interrompue. Réessayez.");
      }
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
    };
    try {
      recognition.start();
      recognitionRef.current = recognition;
      setListening(true);
    } catch {
      toast.error("Le microphone n’a pas pu démarrer. Réessayez.");
    }
  };

  return (
    <Button
      type="button"
      variant={listening ? "destructive" : "ghost"}
      size="icon-sm"
      onClick={toggle}
      disabled={disabled && !listening}
      aria-pressed={listening}
      aria-label={listening ? "Arrêter la dictée" : "Dicter la question"}
      title={listening ? "Arrêter la dictée" : "Dicter la question"}
    >
      {listening ? <Square className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
    </Button>
  );
}

export function speechText(markdown: string) {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[S\d+\]/g, "")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[*_`#>|~]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

let activeStop: (() => void) | null = null;

export function ListenButton({ text }: { text: string }) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(
    () => () => {
      if (speaking) window.speechSynthesis?.cancel();
    },
    [speaking],
  );

  const toggle = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.error("La lecture à voix haute n’est pas disponible dans ce navigateur.");
      return;
    }
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      return;
    }
    const content = speechText(text);
    if (!content) return;
    activeStop?.();
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = "fr-FR";
    const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith("fr"));
    if (voice) utterance.voice = voice;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = (event) => {
      setSpeaking(false);
      if (event.error !== "interrupted" && event.error !== "canceled") {
        toast.error("La lecture de la réponse a échoué.");
      }
    };
    activeStop = () => setSpeaking(false);
    setSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="mt-1 h-7 gap-1.5 px-2 text-xs text-muted-foreground"
      onClick={toggle}
      aria-pressed={speaking}
    >
      {speaking ? <Square className="size-3.5" aria-hidden="true" /> : <Volume2 className="size-3.5" aria-hidden="true" />}
      {speaking ? "Arrêter" : "Écouter"}
    </Button>
  );
}
