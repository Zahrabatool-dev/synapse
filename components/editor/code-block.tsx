"use client";

import { NodeViewWrapper, NodeViewContent, type ReactNodeViewProps } from "@tiptap/react";

const LANGUAGES = [
  "javascript",
  "typescript",
  "python",
  "html",
  "css",
  "json",
  "bash",
  "sql",
  "plaintext",
];

export function CodeBlockView({ node, updateAttributes }: ReactNodeViewProps) {
  const language = node.attrs.language || "plaintext";

  return (
    <NodeViewWrapper className="code-block-wrapper">
      <div className="flex items-center justify-between rounded-t-2xl border border-b-0 border-black/5 bg-muted px-3 py-1.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sticky-coral" />
          <span className="h-2.5 w-2.5 rounded-full bg-sticky-yellow" />
          <span className="h-2.5 w-2.5 rounded-full bg-sticky-teal" />
        </div>
        <select
  contentEditable={false}
  value={language}
  onChange={(e) => updateAttributes({ language: e.target.value })}
  aria-label="Code language"
  className="cursor-pointer rounded-lg border border-black/5 bg-background px-2 py-0.5 text-xs font-medium text-foreground outline-none"
>
  {LANGUAGES.map((lang) => (
    <option
      key={lang}
      value={lang}
      style={{ backgroundColor: "#FFFFFF", color: "#26233A" }}
    >
      {lang}
    </option>
  ))}
</select>
      </div>
      <pre className="!mt-0 rounded-b-2xl rounded-t-none border border-black/5">
        <NodeViewContent as={"code" as "div"} />
      </pre>
    </NodeViewWrapper>
  );
}