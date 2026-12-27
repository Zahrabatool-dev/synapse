"use client";

import { useEffect, useState } from "react";
import { User, Sparkles, Mic, Loader2, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PencilDoodle } from "@/components/shared/doodles";

const TONE_OPTIONS = [
  { value: "concise", label: "Concise", description: "Short, to-the-point answers" },
  { value: "balanced", label: "Balanced", description: "Clear and moderately detailed" },
  { value: "detailed", label: "Detailed", description: "Thorough, in-depth answers" },
];

const VOICE_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "ur-PK", label: "Urdu" },
  { value: "hi-IN", label: "Hindi" },
  { value: "ar-SA", label: "Arabic" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
];

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [tone, setTone] = useState("balanced");
  const [voiceLang, setVoiceLang] = useState("en-US");

  useEffect(() => {
    async function loadUser() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        setEmail(user.email ?? "");
        setName(user.user_metadata?.full_name ?? "");
        setTone(user.user_metadata?.ai_tone ?? "balanced");
        setVoiceLang(user.user_metadata?.voice_lang ?? "en-US");
      }
      setLoading(false);
    }
    loadUser();
  }, []);

  async function handleSave() {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: name,
        ai_tone: tone,
        voice_lang: voiceLang,
      },
    });
    setSaving(false);

    if (error) {
      toast.error("Couldn't save settings");
      return;
    }
    toast.success("Settings saved");
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <PencilDoodle className="h-11 w-11 shrink-0 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Settings
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage your profile and preferences.
          </p>
        </div>
      </div>

      {/* Profile Section */}
      <section className="mt-8 rounded-2xl border border-black/5 bg-background p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-purple"><User className="h-4 w-4 text-foreground" /></span>
          Profile
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary/60"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground">Email</label>
            <input
              value={email}
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground outline-none"
            />
          </div>
        </div>
      </section>

      {/* AI Preferences */}
      <section className="mt-4 rounded-2xl border border-black/5 bg-background p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-yellow"><Sparkles className="h-4 w-4 text-foreground" /></span>
          AI response style
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Applies to Chat and AI-generated content.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTone(opt.value)}
              className={`rounded-2xl border p-3 text-left shadow-sm transition ${
                tone === opt.value
                  ? "border-primary bg-sticky-purple"
                  : "border-black/5 bg-background hover:-translate-y-0.5 hover:shadow"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-sm font-semibold text-foreground"
                >
                  {opt.label}
                </span>
                {tone === opt.value && <Check className="h-4 w-4 text-foreground" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{opt.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Voice Input */}
      <section className="mt-4 rounded-2xl border border-black/5 bg-background p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-teal"><Mic className="h-4 w-4 text-foreground" /></span>
          Voice input language
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Used when recording voice notes in the editor.
        </p>

        <select
          value={voiceLang}
          onChange={(e) => setVoiceLang(e.target.value)}
          className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary/60" aria-label="Voice input language"
        >
          {VOICE_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>
      </section>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60 sm:w-auto sm:px-6"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
      </button>
    </div>
  );
}