"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { friendlyAuthError } from "@/lib/auth-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * Landing page for email confirmation links.
 * Supabase sends the user here after they click the link in their inbox.
 * We complete the session from the URL, then send them to their notes.
 * Expired or already-used links get a friendly error with a resend option,
 * never an endless spinner.
 */
export default function AuthCallbackPage() {
  const router = useRouter();
  const [failed, setFailed] = useState(false);
  const [email, setEmail] = useState("");
  const [isResending, setIsResending] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    let settled = false;
    const succeed = () => {
      if (settled) return;
      settled = true;
      toast.success("Email confirmed. Welcome to Synapse!");
      router.replace("/dashboard");
    };
    const fail = () => {
      if (settled) return;
      settled = true;
      setFailed(true);
    };

    // Give Supabase a few seconds to turn the link into a session.
    const timeout = setTimeout(fail, 8000);

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        clearTimeout(timeout);
        succeed();
      }
    });

    async function completeFromUrl() {
      const url = new URL(window.location.href);
      const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));

      // Supabase reports link problems in the URL itself.
      const errorDescription =
        url.searchParams.get("error_description") ?? hash.get("error_description");
      if (errorDescription) {
        clearTimeout(timeout);
        fail();
        return;
      }

      // PKCE style link: ?code=...
      const code = url.searchParams.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          clearTimeout(timeout);
          succeed();
          return;
        }
      }

      // Token hash style link: ?token_hash=...&type=signup
      const tokenHash = url.searchParams.get("token_hash");
      const type = url.searchParams.get("type");
      if (tokenHash && type) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: type as "signup" | "email" | "recovery" | "invite" | "magiclink",
        });
        if (!error) {
          clearTimeout(timeout);
          succeed();
          return;
        }
      }

      // Implicit style link: tokens in the hash, picked up automatically.
      // Also covers "already confirmed and logged in" revisits.
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        clearTimeout(timeout);
        succeed();
      }
      // Otherwise the timeout above shows the friendly error state.
    }

    completeFromUrl();

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
    };
  }, [router]);

  async function handleResend(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || isResending) return;
    setIsResending(true);

    const { error } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setIsResending(false);

    if (error) {
      toast.error(friendlyAuthError(error));
      return;
    }

    toast.success("Confirmation email sent. Please check your inbox.");
  }

  return (
    <main className="relative z-10 flex min-h-screen items-center justify-center bg-background px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        {!failed ? (
          <>
            <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
            <h1 className="mt-4 text-xl font-medium tracking-tight text-foreground">
              Confirming your email
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              One moment while we finish setting up your account.
            </p>
          </>
        ) : (
          <>
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
              <AlertTriangle className="h-6 w-6 text-destructive" />
            </div>
            <h1 className="text-xl font-medium tracking-tight text-foreground">
              This link did not work
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The confirmation link may have expired or already been used.
              Enter your email and we will send a fresh one. If you already
              confirmed your account, just log in.
            </p>

            <form onSubmit={handleResend} className="mt-6 space-y-3">
              <label htmlFor="resend-email" className="sr-only">
                Email
              </label>
              <Input
                id="resend-email"
                type="email"
                placeholder="you@gmail.com"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={isResending || !email.trim()}
              >
                {isResending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Resend confirmation email"
                )}
              </Button>
            </form>

            <p className="mt-6 text-sm text-muted-foreground">
              <Link href="/login" className="text-primary hover:underline">
                Back to login
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}
