import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/shared/theme-provider";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://synapse-theta-umber.vercel.app"),
  title: {
    default: "Synapse - Where your ideas connect",
    template: "%s - Synapse",
  },
  description:
    "Friendly AI notes that write, link and talk through your ideas with you.",
  openGraph: {
    title: "Synapse - Where your ideas connect",
    description:
      "Friendly AI notes that write, link and talk through your ideas with you.",
    type: "website",
    siteName: "Synapse",
    url: "/",
    images: [
      {
        url: "/hero-illustration.webp",
        alt: "Synapse sticky notes illustration",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Synapse - Where your ideas connect",
    description:
      "Friendly AI notes that write, link and talk through your ideas with you.",
    images: ["/hero-illustration.webp"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          forcedTheme="light"
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}