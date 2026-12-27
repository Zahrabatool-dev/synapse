"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResultItem {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultItem;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

interface WindowWithSpeechRecognition {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface VoiceError {
  code: string;
  message: string;
}

export function voiceErrorMessage(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was blocked. Allow microphone access for this site in your browser settings, then try again.";
    case "no-speech":
      return "No speech was heard. Please try again and speak a little closer to the microphone.";
    case "network":
      return "The browser speech service could not be reached. Check your connection and try again.";
    case "audio-capture":
      return "No working microphone was found. Connect a microphone and try again.";
    case "language-not-supported":
      return "Voice typing is not supported for the selected language in this browser.";
    case "aborted":
      return "Voice typing was stopped before anything was heard.";
    case "unsupported":
      return "Voice typing is not supported in this browser. Please try Chrome or Edge.";
    default:
      return "Voice typing stopped because of an error. Please try again.";
  }
}

export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<VoiceError | null>(null);
  const [isSupported] = useState(
    () =>
      typeof window !== "undefined" &&
      ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)
  );
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalTranscriptRef = useRef("");

  const startRecording = useCallback(
    (
      onFinalChunk: (text: string) => void,
      lang: string = "en-US",
      onError?: (error: VoiceError) => void
    ) => {
      const reportError = (code: string) => {
        const voiceError = { code, message: voiceErrorMessage(code) };
        setError(voiceError);
        setIsRecording(false);
        setInterimText("");
        onError?.(voiceError);
      };

      if (!isSupported) {
        reportError("unsupported");
        return;
      }

      const speechWindow = window as unknown as WindowWithSpeechRecognition;
      const SpeechRecognitionCtor =
        speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition;
      if (!SpeechRecognitionCtor) {
        reportError("unsupported");
        return;
      }

      // Stop any previous session first so two recognizers never overlap.
      try {
        recognitionRef.current?.abort();
      } catch {
        // Already stopped, nothing to clean up.
      }

      const recognition = new SpeechRecognitionCtor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = lang;

      finalTranscriptRef.current = "";
      setError(null);
      setInterimText("");

      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0]?.transcript ?? "";
          if (result.isFinal) {
            finalTranscriptRef.current += text + " ";
            onFinalChunk(finalTranscriptRef.current.trim());
          } else {
            interim += text;
          }
        }
        setInterimText(interim);
      };

      recognition.onerror = (event) => {
        // "aborted" usually follows our own stop or abort call. Only
        // surface it when nothing at all was captured.
        if (event.error === "aborted" && finalTranscriptRef.current.trim()) {
          setIsRecording(false);
          setInterimText("");
          return;
        }
        reportError(event.error || "unknown");
      };

      recognition.onend = () => {
        setIsRecording(false);
        setInterimText("");
        if (recognitionRef.current === recognition) {
          recognitionRef.current = null;
        }
      };

      try {
        recognition.start();
      } catch {
        reportError("unknown");
        return;
      }
      recognitionRef.current = recognition;
      setIsRecording(true);
    },
    [isSupported]
  );

  const stopRecording = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Already stopped.
    }
    setIsRecording(false);
    setInterimText("");
  }, []);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Already stopped.
      }
    };
  }, []);

  return {
    isRecording,
    interimText,
    isSupported,
    error,
    clearError,
    startRecording,
    stopRecording,
  };
}
