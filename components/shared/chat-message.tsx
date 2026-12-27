import type { ReactNode } from "react";
import Link from "next/link";
import { Sparkles, FileText } from "lucide-react";
import type { ChatMessage as ChatMessageType } from "@/lib/hooks/use-chat";

/**
 * Small, safe Markdown renderer for model replies.
 *
 * It builds React elements only, never raw HTML, so anything the model
 * outputs (including literal <script> or <img onerror>) is shown as
 * plain text. Supported: headings, bold, italic, strikethrough, inline
 * code, fenced code blocks, bullet and numbered lists, blockquotes,
 * horizontal rules and links. Links are only rendered for http, https,
 * mailto and same-site paths; anything else stays as plain text.
 */

const INLINE_PATTERN =
  /(`[^`\n]+`)|(\*\*[^*\n]+\*\*)|(__[^_\n]+__)|(~~[^~\n]+~~)|(\*[^*\n]+\*)|(_[^_\n]+_)|\[([^\]\n]+)\]\(([^)\s]+)\)/g;

function isSafeHref(href: string): boolean {
  return (
    href.startsWith("https://") ||
    href.startsWith("http://") ||
    href.startsWith("mailto:") ||
    (href.startsWith("/") && !href.startsWith("//"))
  );
}

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  INLINE_PATTERN.lastIndex = 0;

  while ((match = INLINE_PATTERN.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const key = `${keyPrefix}-${match.index}`;
    const [whole, code, boldStars, boldUnderscores, strike, italicStar, italicUnderscore, linkText, linkHref] =
      match;

    if (code) {
      nodes.push(
        <code
          key={key}
          className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]"
        >
          {code.slice(1, -1)}
        </code>
      );
    } else if (boldStars || boldUnderscores) {
      const inner = whole.slice(2, -2);
      nodes.push(
        <strong key={key} className="font-semibold">
          {renderInline(inner, key)}
        </strong>
      );
    } else if (strike) {
      nodes.push(<s key={key}>{renderInline(whole.slice(2, -2), key)}</s>);
    } else if (italicStar || italicUnderscore) {
      nodes.push(<em key={key}>{renderInline(whole.slice(1, -1), key)}</em>);
    } else if (linkText && linkHref && isSafeHref(linkHref)) {
      const external = linkHref.startsWith("http");
      nodes.push(
        <a
          key={key}
          href={linkHref}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="font-medium text-primary underline underline-offset-2 hover:opacity-80"
        >
          {linkText}
        </a>
      );
    } else {
      // Unsafe or unrecognised markup stays visible as plain text.
      nodes.push(whole);
    }
    lastIndex = match.index + whole.length;
  }

  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

function renderBlocks(text: string): ReactNode[] {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();
    const key = `block-${i}`;

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block.
    if (trimmed.startsWith("```")) {
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence (or end of text)
      blocks.push(
        <pre
          key={key}
          className="overflow-x-auto rounded-xl bg-muted p-3 font-mono text-xs leading-relaxed"
        >
          {codeLines.join("\n")}
        </pre>
      );
      continue;
    }

    // Heading.
    const heading = trimmed.match(/^(#{1,4})\s+(.*)$/);
    if (heading) {
      const level = heading[1].length;
      const className =
        level === 1
          ? "text-base font-bold"
          : level === 2
            ? "text-[15px] font-bold"
            : "text-sm font-bold";
      blocks.push(
        <p key={key} className={className}>
          {renderInline(heading[2], key)}
        </p>
      );
      i += 1;
      continue;
    }

    // Horizontal rule.
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={key} className="border-border" />);
      i += 1;
      continue;
    }

    // Blockquote.
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={key}
          className="border-l-2 border-primary/40 pl-3 text-muted-foreground"
        >
          {renderInline(quoteLines.join(" "), key)}
        </blockquote>
      );
      continue;
    }

    // Bullet list.
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ul key={key} className="list-disc space-y-1 pl-5">
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list.
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ""));
        i += 1;
      }
      blocks.push(
        <ol key={key} className="list-decimal space-y-1 pl-5">
          {items.map((item, index) => (
            <li key={`${key}-${index}`}>{renderInline(item, `${key}-${index}`)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph: gather until a blank line or another block starts.
    const paragraph: string[] = [trimmed];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (
        !next ||
        next.startsWith("```") ||
        /^#{1,4}\s+/.test(next) ||
        next.startsWith(">") ||
        /^[-*+]\s+/.test(next) ||
        /^\d+[.)]\s+/.test(next)
      ) {
        break;
      }
      paragraph.push(next);
      i += 1;
    }
    blocks.push(<p key={key}>{renderInline(paragraph.join(" "), key)}</p>);
  }

  return blocks;
}

export function ChatMessage({
  message,
  onRetry,
}: {
  message: ChatMessageType;
  onRetry?: (message: ChatMessageType) => void;
}) {
  const isUser = message.role === "user";
  const failed = message.status === "failed";

  return (
    <div
      className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"} animate-in fade-in slide-in-from-bottom-2 duration-300`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
          isUser ? "bg-primary text-white" : "bg-sticky-purple text-foreground"
        }`}
      >
        {isUser ? (
          <span className="text-[10px] font-bold">You</span>
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
      </div>

      <div className={`flex max-w-[75%] flex-col gap-2 ${isUser ? "items-end" : "items-start"}`}>
        <div
          className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
            isUser
              ? "rounded-tr-sm bg-primary text-white shadow-sm"
              : "rounded-tl-sm border border-black/5 bg-background text-foreground shadow-sm"
          } ${failed ? "opacity-70" : ""}`}
        >
          {isUser ? (
            <span className="whitespace-pre-wrap break-words">{message.text}</span>
          ) : (
            <div className="space-y-2 break-words">{renderBlocks(message.text)}</div>
          )}
        </div>

        {failed && (
          <div className="flex items-center gap-2 text-xs text-destructive">
            <span>This message did not send.</span>
            {onRetry && (
              <button
                type="button"
                onClick={() => onRetry(message)}
                className="rounded-full border border-destructive/40 bg-background px-2.5 py-1 font-semibold text-destructive transition hover:bg-destructive/10"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {message.sources.map((source) => (
              <Link
                key={source.id}
                href={`/notes/${source.id}`}
                className="flex items-center gap-1.5 rounded-full border border-black/5 bg-sticky-yellow px-2.5 py-1 text-xs font-medium text-foreground shadow-sm transition hover:-translate-y-0.5"
              >
                <FileText className="h-3 w-3" />
                {source.title}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
