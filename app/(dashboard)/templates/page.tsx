"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Users,
  BookOpen,
  Briefcase,
  ListChecks,
  Lightbulb,
  FileText,
  Loader2,
  RotateCcw,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { PencilDoodle } from "@/components/shared/doodles";

const STICKY = [
  "bg-sticky-purple",
  "bg-sticky-yellow",
  "bg-sticky-teal",
  "bg-sticky-coral",
  "bg-sticky-blue",
  "bg-sticky-pink",
];

interface Template {
  id: string;
  title: string;
  description: string;
  icon: typeof Users;
  content: object;
}

const TEMPLATES: Template[] = [
  {
    id: "meeting",
    title: "Meeting notes",
    description: "Agenda, discussion points, and action items.",
    icon: Users,
    content: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Attendees" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Agenda" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Action items" }] },
        { type: "paragraph" },
      ],
    },
  },
  {
    id: "journal",
    title: "Daily journal",
    description: "Reflect on today, wins, thoughts, and gratitude.",
    icon: BookOpen,
    content: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Today I'm grateful for" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "What's on my mind" }] },
        { type: "paragraph" },
      ],
    },
  },
  {
    id: "project-brief",
    title: "Project brief",
    description: "Goals, scope, and success criteria at a glance.",
    icon: Briefcase,
    content: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Goal" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Scope" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Success criteria" }] },
        { type: "paragraph" },
      ],
    },
  },
  {
    id: "todo",
    title: "Task list",
    description: "A simple, focused to-do list.",
    icon: ListChecks,
    content: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "To do" }] },
        { type: "paragraph" },
      ],
    },
  },
  {
    id: "idea",
    title: "Idea dump",
    description: "Capture a raw idea before it slips away.",
    icon: Lightbulb,
    content: {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "The idea" }] },
        { type: "paragraph" },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Why it matters" }] },
        { type: "paragraph" },
      ],
    },
  },
  {
    id: "blank",
    title: "Blank note",
    description: "Start from a completely empty page.",
    icon: FileText,
    content: { type: "doc", content: [{ type: "paragraph" }] },
  },
];

export default function TemplatesPage() {
  const router = useRouter();
  const [creatingId, setCreatingId] = useState<string | null>(null);
  const [createError, setCreateError] = useState<{
    template: Template;
    message: string;
  } | null>(null);

  async function handleUseTemplate(template: Template) {
    setCreatingId(template.id);
    setCreateError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          title: template.title,
          content: template.content,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message =
          data.error || "Could not create that note. Please try again.";
        setCreateError({ template, message });
        toast.error(message);
        return;
      }

      const note = await res.json();
      if (!note?.id) {
        const message = "Could not create that note. Please try again.";
        setCreateError({ template, message });
        toast.error(message);
        return;
      }
      router.push(`/notes/${note.id}`);
    } catch {
      const message =
        "Could not create that note. Check your connection and try again.";
      setCreateError({ template, message });
      toast.error(message);
    } finally {
      setCreatingId(null);
    }
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <PencilDoodle className="h-11 w-11 shrink-0 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Templates
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Start from a template instead of a blank page.
          </p>
        </div>
      </div>

      {createError && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-sticky-coral px-5 py-4">
          <p className="text-sm font-semibold text-foreground">
            {createError.message}
          </p>
          <button
            onClick={() => void handleUseTemplate(createError.template)}
            disabled={creatingId !== null}
            className="flex items-center gap-2 rounded-xl btn-glossy px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />
            Retry {createError.template.title}
          </button>
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((template, i) => {
          const isCreating = creatingId === template.id;
          return (
            <button
              key={template.id}
              onClick={() => handleUseTemplate(template)}
              disabled={creatingId !== null}
              className={`group flex flex-col items-start rounded-2xl border border-black/5 p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow disabled:pointer-events-none disabled:opacity-60 ${STICKY[i % STICKY.length]}`}
            >
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-lg bg-white/70 text-foreground">
                {isCreating ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <template.icon className="h-5 w-5" />
                )}
              </div>
              <h3 className="font-semibold text-foreground">
                {template.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {template.description}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}