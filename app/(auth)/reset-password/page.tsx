"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { AlertTriangle, Loader2 } from "lucide-react";

import { supabase } from "@/lib/supabase";
import { friendlyAuthError } from "@/lib/auth-errors";
import {
  resetPasswordSchema,
  PASSWORD_POLICY_TEXT,
  type ResetPasswordFormValues,
} from "@/lib/validations";
import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";

/**
 * Password reset is only unlocked two ways:
 * 1. Arriving from a genuine recovery email link (PASSWORD_RECOVERY), or
 * 2. Being logged in AND re-entering the current password.
 * An ordinary logged-in session on its own is never enough, so an
 * unattended or hijacked session cannot lock the owner out.
 */
type Mode = "verifying" | "recovery" | "reauth" | "invalid";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("verifying");
  const [currentPassword, setCurrentPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const modeRef = useRef<Mode>("verifying");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
  });

  useEffect(() => {
    let cancelled = false;
    const setModeSafe = (next: Mode) => {
      if (cancelled) return;
      // Recovery always wins once proven.
      if (modeRef.current === "recovery" && next !== "recovery") return;
      modeRef.current = next;
      setMode(next);
    };

    const url = new URL(window.location.href);
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const linkType = url.searchParams.get("type") ?? hash.get("type");
    const hasError =
      url.searchParams.has("error") || hash.has("error");
    const looksLikeRecovery =
      linkType === "recovery" ||
      url.searchParams.has("code") ||
      url.searchParams.has("token_hash");

    if (hasError) {
      setModeSafe("invalid");
      return;
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setModeSafe("recovery");
    });

    async function check() {
      // PKCE / token-hash recovery links need an explicit exchange.
      const code = url.searchParams.get("code");
      const tokenHash = url.searchParams.get("token_hash");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) {
          setModeSafe("recovery");
          return;
        }
      } else if (tokenHash && linkType === "recovery") {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: "recovery",
        });
        if (!error) {
          setModeSafe("recovery");
          return;
        }
      }

      // Give the PASSWORD_RECOVERY event a moment to arrive for
      // hash-based links before deciding what this visit is.
      await new Promise((resolve) => setTimeout(resolve, looksLikeRecovery ? 2500 : 600));
      if (cancelled || modeRef.current === "recovery") return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (looksLikeRecovery) {
        // Came from a recovery link but no recovery session formed:
        // the link is expired or already used.
        setModeSafe(session ? "reauth" : "invalid");
      } else if (session) {
        // Plain visit while logged in: require the current password.
        setModeSafe("reauth");
      } else {
        setModeSafe("invalid");
      }
    }

    check();

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(values: ResetPasswordFormValues) {
    setIsLoading(true);

    if (mode === "reauth") {
      if (!currentPassword) {
        setIsLoading(false);
        toast.error("Please enter your current password first.");
        return;
      }
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user?.email) {
        setIsLoading(false);
        toast.error("Your session has expired. Please log in again.");
        router.replace("/login");
        return;
      }
      const { error: reauthError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: currentPassword,
      });
      if (reauthError) {
        setIsLoading(false);
        toast.error("That current password is not correct.");
        return;
      }
    }

    const { error } = await supabase.auth.updateUser({
      password: values.password,
    });
    setIsLoading(false);

    if (error) {
      toast.error(friendlyAuthError(error));
      return;
    }

    toast.success("Password updated. Please log in with your new password.");
    await supabase.auth.signOut();
    router.replace("/login");
  }

  if (mode === "verifying") {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <Loader2 className="h-5 w-5 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">
          Verifying reset link...
        </p>
      </div>
    );
  }

  if (mode === "invalid") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10">
          <AlertTriangle className="h-6 w-6 text-destructive" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          This link did not work
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The password reset link may have expired or already been used.
          Request a fresh one and we will email it to you.
        </p>
        <Button asChild className="mt-6 w-full font-bold" size="lg">
          <Link href="/forgot-password">Request a new reset link</Link>
        </Button>
        <p className="mt-6 text-sm text-muted-foreground">
          <Link href="/login" className="text-primary hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-foreground">
        Set a new password
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {mode === "reauth"
          ? "For your security, confirm your current password, then choose a new one."
          : "Choose a strong password for your account."}
      </p>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
        {mode === "reauth" && (
          <div className="space-y-1.5">
            <label htmlFor="currentPassword" className="text-sm font-medium text-foreground">
              Current password
            </label>
            <PasswordInput
              id="currentPassword"
              placeholder="Enter your current password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <label htmlFor="password" className="text-sm font-medium text-foreground">
            New password
          </label>
          <PasswordInput
            id="password"
            placeholder="Create a new password"
            autoComplete="new-password"
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">{PASSWORD_POLICY_TEXT}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirmPassword" className="text-sm font-medium text-foreground">
            Confirm password
          </label>
          <PasswordInput
            id="confirmPassword"
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            {...register("confirmPassword")}
          />
          {errors.confirmPassword && (
            <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
          )}
        </div>

        <Button type="submit" className="w-full font-bold" size="lg" disabled={isLoading}>
          {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Update password"}
        </Button>
      </form>
    </div>
  );
}
