/*
  Original hand-drawn style doodles for Synapse.
  Simple rounded strokes in the sticky-note palette, used on the landing
  page, auth pages and empty states. Decorative only, aria-hidden.
*/

interface DoodleProps {
  className?: string;
}

const base = {
  fill: "none",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function BulbDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <path
        d="M32 10a15 15 0 0 1 8.6 27.2c-1.7 1.4-2.6 3-2.6 5.3H26c0-2.3-.9-3.9-2.6-5.3A15 15 0 0 1 32 10Z"
        fill="#ffe066"
        stroke="#e8a100"
        strokeWidth="2.5"
      />
      <path d="M27 48h10M28.5 53h7" stroke="#6c2bd9" strokeWidth="3" />
      <path
        d="M32 3v4M12 12l3 3M52 12l-3 3M7 30h4M53 30h4"
        stroke="#f0654a"
        strokeWidth="3"
      />
      <path
        d="M28 34c1.5-4 6.5-4 8 0"
        stroke="#b97d00"
        strokeWidth="2.5"
      />
    </svg>
  );
}

export function PencilDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <path
        d="M44 8l12 12L24 52l-14 4 4-14L44 8Z"
        fill="#b197fc"
        stroke="#6c2bd9"
        strokeWidth="2.5"
      />
      <path d="M39 13l12 12" stroke="#6c2bd9" strokeWidth="2.5" />
      <path d="M14 42l8 8" stroke="#6c2bd9" strokeWidth="2.5" />
      <path d="M10 56c6 2 12 2 18 0" stroke="#0e9594" strokeWidth="3" />
    </svg>
  );
}

export function ChatDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <path
        d="M10 12h44a4 4 0 0 1 4 4v26a4 4 0 0 1-4 4H28l-12 10v-10h-6a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z"
        fill="#e1eefc"
        stroke="#3b82c4"
        strokeWidth="2.5"
      />
      <circle cx="20" cy="29" r="3" fill="#f0654a" stroke="none" />
      <circle cx="32" cy="29" r="3" fill="#e8a100" stroke="none" />
      <circle cx="44" cy="29" r="3" fill="#0e9594" stroke="none" />
    </svg>
  );
}

export function CardsDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <rect
        x="14"
        y="10"
        width="36"
        height="44"
        rx="5"
        transform="rotate(-7 32 32)"
        fill="#ffe3dc"
        stroke="#f0654a"
        strokeWidth="2.5"
      />
      <rect
        x="16"
        y="12"
        width="36"
        height="44"
        rx="5"
        transform="rotate(5 34 34)"
        fill="#fff3bf"
        stroke="#e8a100"
        strokeWidth="2.5"
      />
      <path
        d="M26 28h18M26 37h12"
        stroke="#b97d00"
        strokeWidth="3"
      />
      <path
        d="M27 46l4 4 7-8"
        stroke="#0e9594"
        strokeWidth="3"
      />
    </svg>
  );
}

export function GraphDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <path
        d="M18 16c8 8 14 12 14 16M46 14c-6 8-10 12-14 18M32 32l-12 16M32 32l14 14"
        stroke="#b197fc"
        strokeWidth="2.5"
        strokeDasharray="1 6"
      />
      <circle cx="16" cy="14" r="7" fill="#ffe066" stroke="#e8a100" strokeWidth="2.5" />
      <circle cx="48" cy="12" r="6" fill="#99e9e2" stroke="#0e9594" strokeWidth="2.5" />
      <circle cx="32" cy="34" r="8" fill="#b197fc" stroke="#6c2bd9" strokeWidth="2.5" />
      <circle cx="18" cy="52" r="6" fill="#ffc9bb" stroke="#f0654a" strokeWidth="2.5" />
      <circle cx="48" cy="50" r="6" fill="#a5d8ff" stroke="#3b82c4" strokeWidth="2.5" />
    </svg>
  );
}

export function VoiceDoodle({ className = "h-10 w-10" }: DoodleProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...base}>
      <rect
        x="26"
        y="8"
        width="12"
        height="26"
        rx="6"
        fill="#99e9e2"
        stroke="#0e9594"
        strokeWidth="2.5"
      />
      <path
        d="M18 28a14 14 0 0 0 28 0M32 42v10M24 56h16"
        stroke="#0e9594"
        strokeWidth="3"
      />
      <path
        d="M12 20c-2 4-2 8 0 12M52 20c2 4 2 8 0 12"
        stroke="#f0654a"
        strokeWidth="3"
      />
    </svg>
  );
}

export function StarDoodle({ className = "h-5 w-5" }: DoodleProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} {...base}>
      <path
        d="M12 3l2.4 5.6L20 9.4l-4.2 4 1.2 5.8L12 16.3l-5 2.9 1.2-5.8L4 9.4l5.6-.8L12 3Z"
        fill="#ffe066"
        stroke="#e8a100"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function SquiggleDoodle({ className = "h-4 w-24" }: DoodleProps) {
  return (
    <svg viewBox="0 0 96 16" className={className} {...base} preserveAspectRatio="none">
      <path
        d="M2 10c8-7 14-7 22 0s14 7 22 0 14-7 22 0 14 7 26 0"
        stroke="#f0654a"
        strokeWidth="3.5"
      />
    </svg>
  );
}

export function EmptyNotesDoodle({ className = "h-24 w-24" }: DoodleProps) {
  return (
    <svg viewBox="0 0 120 120" className={className} {...base}>
      <rect
        x="28"
        y="26"
        width="58"
        height="72"
        rx="6"
        transform="rotate(-5 57 62)"
        fill="#ede7fc"
        stroke="#b197fc"
        strokeWidth="3"
      />
      <rect
        x="36"
        y="22"
        width="58"
        height="72"
        rx="6"
        transform="rotate(4 65 58)"
        fill="#fff3bf"
        stroke="#e8a100"
        strokeWidth="3"
      />
      <path d="M50 46h32M50 60h24" stroke="#d9a400" strokeWidth="4" />
      <circle cx="66" cy="80" r="4" fill="#f0654a" stroke="none" />
      <path
        d="M92 24l1.8 4.2L98 30l-4.2 1.8L92 36l-1.8-4.2L86 30l4.2-1.8L92 24Z"
        fill="#ffe066"
        stroke="#e8a100"
        strokeWidth="2"
      />
      <path d="M18 92c6 4 12 4 18 0" stroke="#0e9594" strokeWidth="3.5" />
      <path
        d="M96 66c5 1 8 5 8 10"
        stroke="#f0654a"
        strokeWidth="3.5"
      />
    </svg>
  );
}
