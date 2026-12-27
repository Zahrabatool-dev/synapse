"use client";

import { useState } from "react";
import { Mic, MicOff, Square, Sparkles, Loader2, X } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { useVoiceRecorder } from "@/lib/hooks/use-voice-recorder";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export function VoiceButton({ editor }: { editor: Editor | null }) {
  const {
    isRecording,
    interimText,
    isSupported,
    error: voiceError,
    clearError,
    startRecording,
    stopRecording,
  } = useVoiceRecorder();
  const [lastTranscript, setLastTranscript] = useState("");
  const [isCleaningUp, setIsCleaningUp] = useState(false);
  const [showPrimer, setShowPrimer] = useState(false);
  const [hasAskedBefore, setHasAskedBefore] = useState(false);
  const [showUnsupported, setShowUnsupported] = useState(false);

  async function beginRecording() {
    if (!editor) return;
    setLastTranscript("");
    clearError();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const lang = user?.user_metadata?.voice_lang || "en-US";
    startRecording(
      (finalText) => {
        setLastTranscript(finalText);
      },
      lang,
      (recognitionError) => {
        toast.error(recognitionError.message);
      }
    );
  }

  function handleToggle() {
    if (!isSupported) {
      setShowUnsupported((shown) => !shown);
      toast.error(
        "Voice typing is not supported in this browser. Please try Chrome or Edge."
      );
      return;
    }
    if (isRecording) {
      stopRecording();
      return;
    }

    if (!hasAskedBefore) {
      setShowPrimer(true);
      return;
    }

    void beginRecording();
  }

  function confirmPrimer() {
    setShowPrimer(false);
    setHasAskedBefore(true);
    void beginRecording();
  }

  function insertTranscript() {
    if (!editor || !lastTranscript) return;
    editor.chain().focus().insertContent(lastTranscript + " ").run();
    setLastTranscript("");
  }

  async function cleanUpWithAI() {
    if (!lastTranscript) return;
    setIsCleaningUp(true);

    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      setIsCleaningUp(false);
      toast.error("You appear to be signed out, so cleanup is unavailable.");
      return;
    }

    try {
      const res = await fetch("/api/ai/voice-cleanup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ text: lastTranscript }),
      });

      if (!res.ok) throw new Error("Cleanup failed");
      const { cleaned } = await res.json();

      editor?.chain().focus().insertContent(cleaned + " ").run();
      setLastTranscript("");
      toast.success("Cleaned up and added");
    } catch {
      toast.error("Could not clean up, inserting as-is.");
      insertTranscript();
    } finally {
      setIsCleaningUp(false);
    }
  }

  return (
    <div className="relative inline-block">
      <button
        onClick={handleToggle}
        className={`flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
          isRecording
            ? "bg-sticky-coral text-destructive"
            : "text-muted-foreground hover:bg-sticky-teal hover:text-foreground"
        }`}
        title={
          !isSupported
            ? "Voice typing is not supported in this browser"
            : isRecording
              ? "Stop recording"
              : "Record voice note"
        }
        aria-label={
          !isSupported
            ? "Voice typing is not supported in this browser"
            : isRecording
              ? "Stop recording"
              : "Record voice note"
        }
      >
        {isRecording ? (
          <div className="relative flex h-3.5 w-3.5 items-center justify-center">
            <span className="absolute h-3.5 w-3.5 animate-ping rounded-full bg-destructive/50" />
            <Square className="h-3 w-3 fill-current" />
          </div>
        ) : isSupported ? (
          <Mic className="h-4 w-4" />
        ) : (
          <MicOff className="h-4 w-4" />
        )}
      </button>

      {showUnsupported && !isSupported && (
        <div className="absolute left-0 top-10 z-20 w-72 rounded-2xl border border-black/5 bg-background p-4 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <h4 className="text-sm font-semibold text-foreground">
              Voice typing is not available here
            </h4>
            <button
              onClick={() => setShowUnsupported(false)}
              aria-label="Close"
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            This browser does not support speech recognition. Please open
            Synapse in Chrome or Edge to use voice typing.
          </p>
        </div>
      )}

      {showPrimer && (
        <div className="absolute left-0 top-10 z-20 w-72 rounded-2xl border border-black/5 bg-background p-4 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sticky-teal">
              <Mic className="h-4 w-4 text-foreground" />
            </div>
            <button
              onClick={() => setShowPrimer(false)}
              aria-label="Close"
              className="rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <h4 className="mt-2.5 text-sm font-semibold text-foreground">
            Speak your note
          </h4>
          <p className="mt-1 text-xs text-muted-foreground">
            Your browser turns your speech into text and will ask for
            microphone access next. Please note this honestly: in Chrome,
            your audio is sent to Google&apos;s speech service for
            transcription. It is not processed only on your device.
            Synapse itself only receives the text, and only saves it if you
            choose to add it to the note. If you choose Clean up with AI,
            that text is also sent to Google Gemini.
          </p>
          <button
            onClick={confirmPrimer}
            className="mt-3 w-full rounded-xl btn-glossy py-2 text-xs font-bold text-white"
          >
            Continue
          </button>
        </div>
      )}

      {voiceError && !isRecording && (
        <div
          role="alert"
          className="absolute left-0 top-10 z-20 w-80 rounded-2xl border border-black/5 bg-sticky-coral p-3 shadow-lg"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-foreground">
              {voiceError.message}
            </p>
            <button
              onClick={clearError}
              aria-label="Dismiss voice error"
              className="shrink-0 rounded-full p-1 text-muted-foreground hover:bg-white/60 hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {lastTranscript && (
            <>
              <p className="mt-2 text-xs text-muted-foreground">
                The words heard so far are kept here, so you can still add
                them to the note.
              </p>
              <p className="mt-2 rounded-xl bg-background p-2 text-sm text-foreground">
                {lastTranscript}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  onClick={() => void cleanUpWithAI()}
                  disabled={isCleaningUp}
                  className="flex items-center gap-1.5 rounded-lg btn-glossy px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-60"
                >
                  {isCleaningUp ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  Clean up with AI
                </button>
                <button
                  onClick={insertTranscript}
                  className="rounded-lg border border-black/5 bg-background px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
                >
                  Insert as-is
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {(isRecording || lastTranscript) && !voiceError && (
        <div className="absolute left-0 top-10 z-20 w-80 rounded-2xl border border-black/5 bg-background p-3 shadow-lg">
          <p className="min-h-[3em] text-sm text-foreground">
            {lastTranscript}
            <span className="text-muted-foreground">{interimText}</span>
            {isRecording && !lastTranscript && !interimText && (
              <span className="text-muted-foreground">Listening...</span>
            )}
          </p>
          {!isRecording && lastTranscript && (
            <div className="mt-2 flex gap-2">
              <button
                onClick={() => void cleanUpWithAI()}
                disabled={isCleaningUp}
                className="flex items-center gap-1.5 rounded-lg btn-glossy px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {isCleaningUp ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                Clean up with AI
              </button>
              <button
                onClick={insertTranscript}
                className="rounded-lg border border-black/5 bg-background px-2.5 py-1.5 text-xs font-bold text-foreground shadow-sm hover:bg-muted"
              >
                Insert as-is
              </button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
