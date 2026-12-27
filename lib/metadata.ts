import type { Metadata } from "next";

export const SITE_NAME = "Synapse";
export const SITE_DESCRIPTION =
  "Friendly AI notes that write, link and talk through your ideas with you.";
export const SITE_URL = "https://synapse-theta-umber.vercel.app";

/**
 * Small helper so public pages get consistent titles and social cards.
 * Note: client components cannot export metadata in Next.js, so the
 * signed-in dashboard pages (chat, search, settings and friends) rely on
 * the root layout title template instead of per-page exports.
 */
export function pageMetadata(title: string, description = SITE_DESCRIPTION): Metadata {
  return {
    title,
    description,
    openGraph: {
      title: `${title} - ${SITE_NAME}`,
      description,
      type: "website",
      siteName: SITE_NAME,
      images: [{ url: "/hero-illustration.webp", alt: "Synapse sticky notes illustration" }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} - ${SITE_NAME}`,
      description,
      images: ["/hero-illustration.webp"],
    },
  };
}
