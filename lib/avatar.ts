/*
  Profile avatar choices for Synapse.

  The chosen avatar id is stored in Supabase user_metadata.avatar_id by the
  Settings picker, and cached in localStorage so the avatar can render
  immediately on the next visit. setStoredAvatar writes the cache and
  broadcasts a window event so every avatar on screen updates at once.
*/

export type AvatarId =
  | "bulb"
  | "pencil"
  | "notebook"
  | "star"
  | "rocket"
  | "flower";

export interface AvatarChoice {
  id: AvatarId;
  label: string;
  /** Sticky-note background color for the round avatar. */
  bg: string;
}

export const AVATAR_CHOICES: AvatarChoice[] = [
  { id: "bulb", label: "Lightbulb", bg: "#fff3bf" },
  { id: "pencil", label: "Pencil", bg: "#ede7fc" },
  { id: "notebook", label: "Notebook", bg: "#e1eefc" },
  { id: "star", label: "Star", bg: "#ffe3dc" },
  { id: "rocket", label: "Rocket", bg: "#d9f2ec" },
  { id: "flower", label: "Flower", bg: "#fce4f1" },
];

export const DEFAULT_AVATAR_ID: AvatarId = "bulb";

export const AVATAR_STORAGE_KEY = "synapse-avatar-id";

export const AVATAR_CHANGED_EVENT = "synapse-avatar-changed";

export function isAvatarId(value: unknown): value is AvatarId {
  return AVATAR_CHOICES.some((choice) => choice.id === value);
}

export function getAvatarChoice(id: AvatarId): AvatarChoice {
  return (
    AVATAR_CHOICES.find((choice) => choice.id === id) ?? AVATAR_CHOICES[0]
  );
}

interface AvatarUser {
  user_metadata?: Record<string, unknown> | null;
}

/**
 * Read the current avatar id. The Supabase user_metadata value wins when a
 * user is passed in, then the localStorage cache, then the default bulb.
 */
export function getStoredAvatar(user?: AvatarUser | null): AvatarId {
  const fromMetadata = user?.user_metadata?.avatar_id;
  if (isAvatarId(fromMetadata)) {
    return fromMetadata;
  }

  if (typeof window !== "undefined") {
    try {
      const cached = window.localStorage.getItem(AVATAR_STORAGE_KEY);
      if (isAvatarId(cached)) {
        return cached;
      }
    } catch {
      // Storage can be unavailable in some browser modes. Use the default.
    }
  }

  return DEFAULT_AVATAR_ID;
}

/**
 * Cache the chosen avatar id and notify listeners. The Settings picker is
 * responsible for also saving avatar_id to Supabase user_metadata.
 */
export function setStoredAvatar(id: AvatarId): AvatarId {
  const next = isAvatarId(id) ? id : DEFAULT_AVATAR_ID;

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(AVATAR_STORAGE_KEY, next);
    } catch {
      // The event below still updates avatars for this session.
    }
    window.dispatchEvent(
      new CustomEvent<{ avatarId: AvatarId }>(AVATAR_CHANGED_EVENT, {
        detail: { avatarId: next },
      })
    );
  }

  return next;
}
