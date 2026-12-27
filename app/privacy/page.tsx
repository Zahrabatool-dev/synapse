import type { Metadata } from "next";
import Link from "next/link";
import { Navbar } from "@/components/shared/navbar";
import { Footer } from "@/components/shared/footer";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What data Synapse stores, where it goes, and how to delete it.",
};

export default function PrivacyPage() {
  return (
    <main className="relative z-10 flex min-h-screen flex-col bg-background">
      <Navbar />
      <article className="mx-auto w-full max-w-3xl flex-1 px-6 py-14">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Last updated: 27 December 2026
        </p>

        <div className="mt-10 space-y-8 text-sm leading-relaxed text-muted-foreground">
          <section>
            <h2 className="text-base font-bold text-foreground">What we store</h2>
            <p className="mt-2">
              When you create an account we store your name, email address and
              a securely hashed password. When you use Synapse we store the
              notes you write, the links between them, images you add to
              notes, your AI chat conversations, and flashcards generated
              from your notes. We also store simple preferences, such as your
              chosen AI tone and voice language.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Where your data lives</h2>
            <p className="mt-2">
              Accounts, notes and images are stored with Supabase, our
              database and authentication provider. The Synapse website itself
              is hosted on Vercel. Your notes are private to your account:
              database rules (row level security) restrict every note, chat
              and image to its owner.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">AI processing</h2>
            <p className="mt-2">
              When you chat with your notes, generate flashcards, or clean up
              a voice note, the relevant note text or transcript is sent to
              Google Gemini to produce the result. Only the content needed
              for that request is sent. Please avoid putting highly sensitive
              information in notes you use with AI features.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Voice notes</h2>
            <p className="mt-2">
              Voice-to-note uses your browser&apos;s built-in speech
              recognition. In Chrome, that means your audio is sent to
              Google&apos;s speech service for transcription. It is not
              transcribed only on your device, and Synapse cannot change
              how your browser handles it. Synapse itself does not receive
              or store your audio. It only receives the resulting text,
              and that text is saved in your note only if you choose to
              add it, like anything you type. If you choose Clean up with
              AI, the transcript text is also sent to Google Gemini, as
              described above.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Email</h2>
            <p className="mt-2">
              We send only account email: address confirmation when you sign
              up and password reset links when you ask for them. We do not
              send marketing email.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Cookies and local storage</h2>
            <p className="mt-2">
              Synapse stores your login session in your browser&apos;s local
              storage so you stay signed in. We do not use advertising or
              cross-site tracking cookies.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Deleting your data</h2>
            <p className="mt-2">
              You can delete individual notes at any time inside the app. To
              delete your whole account and all of its data, contact the
              project owner at{" "}
              <span className="text-foreground">zahrabatoolmns@gmail.com</span>{" "}
              from your account email address, and your account, notes,
              chats, flashcards and images will be removed.
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-foreground">Changes and contact</h2>
            <p className="mt-2">
              This policy may be updated as Synapse grows, and the date above
              will change when it is. Questions about privacy can be sent to{" "}
              <span className="text-foreground">zahrabatoolmns@gmail.com</span>.
              See also our{" "}
              <Link href="/terms" className="text-primary hover:underline">
                Terms of Service
              </Link>
              .
            </p>
          </section>
        </div>
      </article>
      <Footer />
    </main>
  );
}
