"use client";

import { PencilDoodle } from "@/components/shared/doodles";

const TEMPLATES = ["Meeting notes", "Daily journal", "Project brief", "Reading list"];

export function TemplatesPreviewCard() {
  return (
    <div className="flex h-full min-h-[200px] flex-col overflow-hidden sticky-card rounded-2xl border border-black/5 bg-sticky-teal p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
        <PencilDoodle className="h-7 w-7" />
        <span>Templates</span>
      </div>

      <div className="flex flex-1 flex-col justify-center gap-2">
        {TEMPLATES.map((template) => (
          <div
            key={template}
            className="cursor-default rounded-lg border border-black/5 bg-white/85 px-3.5 py-2.5 text-sm font-medium text-foreground shadow-sm transition-all hover:translate-x-1"
          >
            {template}
          </div>
        ))}
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        Start from a template, not a blank page.
      </p>
    </div>
  );
}