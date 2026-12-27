/*
  Synapse logo: a purple sticky note with a folded corner and a small
  lightbulb, matching the doodle illustration style.
*/

export function SynapseLogo({ size = 30 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <path
        d="M8 6a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v26l-10 12H12a4 4 0 0 1-4-4V6Z"
        fill="#6c2bd9"
      />
      <path d="M40 32H32a2 2 0 0 1-2-2V20l10 12Z" fill="#b197fc" />
      <path
        d="M24 12a6.5 6.5 0 0 1 3.7 11.8c-.8.6-1.2 1.3-1.2 2.2h-5c0-.9-.4-1.6-1.2-2.2A6.5 6.5 0 0 1 24 12Z"
        fill="#ffe066"
      />
      <path
        d="M21.8 29.5h4.4M22.6 32.5h2.8"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
