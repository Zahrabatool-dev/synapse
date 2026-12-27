"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  AVATAR_CHANGED_EVENT,
  DEFAULT_AVATAR_ID,
  getAvatarChoice,
  getStoredAvatar,
  isAvatarId,
  type AvatarId,
} from "@/lib/avatar";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

interface ProfileAvatarProps {
  /** Controlled avatar id. When omitted, the stored choice is used. */
  avatarId?: AvatarId;
  /** Diameter in pixels. */
  size?: number;
  className?: string;
}

function subscribeToAvatarChanges(onChange: () => void) {
  window.addEventListener(AVATAR_CHANGED_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(AVATAR_CHANGED_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function AvatarDoodle({ id }: { id: AvatarId }) {
  const base = {
    viewBox: "0 0 64 64",
    fill: "none",
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    className: "h-[72%] w-[72%]",
  };

  switch (id) {
    case "pencil":
      return (
        <svg {...base}>
          <path
            d="M43 9l12 12L25 51l-14 4 4-14L43 9Z"
            fill="#b197fc"
            stroke="#6c2bd9"
            strokeWidth="3"
          />
          <path d="M38 14l12 12M15 41l8 8" stroke="#6c2bd9" strokeWidth="3" />
          <path d="M11 58c6 2 12 2 18 0" stroke="#0e9594" strokeWidth="3.5" />
        </svg>
      );
    case "notebook":
      return (
        <svg {...base}>
          <rect
            x="16"
            y="8"
            width="34"
            height="48"
            rx="5"
            fill="#ffffff"
            stroke="#3b82c4"
            strokeWidth="3"
          />
          <path d="M16 16h34" stroke="#3b82c4" strokeWidth="3" />
          <path
            d="M24 28h18M24 37h18M24 46h11"
            stroke="#6c2bd9"
            strokeWidth="3.5"
          />
          <path d="M24 8v8M34 8v8M44 8v8" stroke="#f0654a" strokeWidth="3.5" />
        </svg>
      );
    case "star":
      return (
        <svg {...base}>
          <path
            d="M32 7l7.2 16.4L57 25.6l-13.2 12 3.7 17.4L32 46.2 16.5 55l3.7-17.4L7 25.6l17.8-2.2L32 7Z"
            fill="#ffe066"
            stroke="#e8a100"
            strokeWidth="3"
          />
          <circle cx="27" cy="32" r="2.2" fill="#6c2bd9" stroke="none" />
          <circle cx="37" cy="32" r="2.2" fill="#6c2bd9" stroke="none" />
          <path d="M27 39c3 3 7 3 10 0" stroke="#b97d00" strokeWidth="3" />
        </svg>
      );
    case "rocket":
      return (
        <svg {...base}>
          <path
            d="M32 5c9 7 13 17 12 30l-12 8-12-8C19 22 23 12 32 5Z"
            fill="#ffffff"
            stroke="#0e9594"
            strokeWidth="3"
          />
          <circle cx="32" cy="24" r="6" fill="#e1eefc" stroke="#3b82c4" strokeWidth="3" />
          <path
            d="M20 34c-5 3-8 8-9 14 5-1 9-3 12-6M44 34c5 3 8 8 9 14-5-1-9-3-12-6"
            fill="#ffc9bb"
            stroke="#f0654a"
            strokeWidth="3"
          />
          <path
            d="M27 46c1 5 3 9 5 12 2-3 4-7 5-12"
            fill="#ffe066"
            stroke="#e8a100"
            strokeWidth="3"
          />
        </svg>
      );
    case "flower":
      return (
        <svg {...base}>
          <circle cx="32" cy="18" r="9" fill="#f8bbd9" stroke="#d6336c" strokeWidth="3" />
          <circle cx="18" cy="30" r="9" fill="#f8bbd9" stroke="#d6336c" strokeWidth="3" />
          <circle cx="46" cy="30" r="9" fill="#f8bbd9" stroke="#d6336c" strokeWidth="3" />
          <circle cx="24" cy="43" r="9" fill="#f8bbd9" stroke="#d6336c" strokeWidth="3" />
          <circle cx="40" cy="43" r="9" fill="#f8bbd9" stroke="#d6336c" strokeWidth="3" />
          <circle cx="32" cy="32" r="8" fill="#ffe066" stroke="#e8a100" strokeWidth="3" />
          <path d="M32 51v8M32 55c-5 0-8-3-9-7 5 0 8 2 9 7Z" stroke="#0e9594" strokeWidth="3" />
        </svg>
      );
    case "bulb":
    default:
      return (
        <svg {...base}>
          <path
            d="M32 9a15 15 0 0 1 8.6 27.2c-1.7 1.4-2.6 3-2.6 5.3H26c0-2.3-.9-3.9-2.6-5.3A15 15 0 0 1 32 9Z"
            fill="#ffe066"
            stroke="#e8a100"
            strokeWidth="3"
          />
          <path d="M27 48h10M28.5 53h7" stroke="#6c2bd9" strokeWidth="3.5" />
          <path
            d="M32 2v4M11 11l3 3M53 11l-3 3M6 29h4M54 29h4"
            stroke="#f0654a"
            strokeWidth="3.5"
          />
          <path d="M28 33c1.5-4 6.5-4 8 0" stroke="#b97d00" strokeWidth="3" />
        </svg>
      );
  }
}

/**
 * Round doodle avatar. Shows the stored choice (Supabase user_metadata,
 * then the local cache) and updates immediately when the choice changes.
 * It never falls back to initials.
 */
export function ProfileAvatar({
  avatarId,
  size = 36,
  className,
}: ProfileAvatarProps) {
  const cachedId = useSyncExternalStore(
    subscribeToAvatarChanges,
    () => getStoredAvatar(),
    () => DEFAULT_AVATAR_ID
  );
  const [authId, setAuthId] = useState<AvatarId | null>(null);

  useEffect(() => {
    let active = true;

    supabase.auth.getUser().then(({ data }) => {
      if (active && data.user) {
        setAuthId(getStoredAvatar(data.user));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setAuthId(session?.user ? getStoredAvatar(session.user) : null);
    });

    function handleAvatarChanged(event: Event) {
      const detail = (event as CustomEvent<{ avatarId?: unknown }>).detail;
      if (isAvatarId(detail?.avatarId)) {
        setAuthId(detail.avatarId);
      }
    }
    window.addEventListener(AVATAR_CHANGED_EVENT, handleAvatarChanged);

    return () => {
      active = false;
      subscription.unsubscribe();
      window.removeEventListener(AVATAR_CHANGED_EVENT, handleAvatarChanged);
    };
  }, []);

  const resolvedId = avatarId ?? authId ?? cachedId ?? DEFAULT_AVATAR_ID;
  const choice = getAvatarChoice(resolvedId);

  return (
    <span
      role="img"
      aria-label={`${choice.label} avatar`}
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border",
        className
      )}
      style={{ width: size, height: size, backgroundColor: choice.bg }}
    >
      <AvatarDoodle id={choice.id} />
    </span>
  );
}
