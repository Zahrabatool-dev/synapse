/**
 * Turns raw Supabase Auth errors into friendly, human messages.
 * Raw backend strings are never shown to users.
 */

interface AuthErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export function isEmailNotConfirmedError(error: AuthErrorLike | null | undefined): boolean {
  if (!error) return false;
  const msg = (error.message ?? "").toLowerCase();
  return (
    error.code === "email_not_confirmed" ||
    msg.includes("email not confirmed") ||
    msg.includes("not confirmed")
  );
}

export function friendlyAuthError(error: AuthErrorLike | null | undefined): string {
  if (!error) return "Something went wrong. Please try again.";
  const msg = (error.message ?? "").toLowerCase();
  const code = error.code ?? "";

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    msg.includes("rate limit") ||
    error.status === 429
  ) {
    return "Too many emails have been sent recently. Please wait a few minutes and try again.";
  }
  if (
    code === "user_already_exists" ||
    code === "email_exists" ||
    msg.includes("already registered") ||
    msg.includes("already exists")
  ) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (isEmailNotConfirmedError(error)) {
    return "Please confirm your email first. Check your inbox for the confirmation link, or resend it below.";
  }
  if (
    code === "invalid_credentials" ||
    msg.includes("invalid login credentials") ||
    msg.includes("invalid credentials")
  ) {
    return "That email and password combination does not match our records. Please check and try again.";
  }
  if (
    code === "email_address_invalid" ||
    msg.includes("is invalid") ||
    msg.includes("invalid email") ||
    msg.includes("unable to validate email")
  ) {
    return "That email address does not look valid. Please use a real email address you can receive mail at.";
  }
  if (code === "weak_password" || msg.includes("password should be") || msg.includes("weak password")) {
    return "That password is too weak. Use at least 8 characters with one lowercase letter, one uppercase letter and one number.";
  }
  if (msg.includes("same password") || code === "same_password") {
    return "Your new password must be different from your current password.";
  }
  if (
    msg.includes("expired") ||
    msg.includes("invalid or has expired") ||
    code === "otp_expired" ||
    code === "flow_state_expired"
  ) {
    return "This link has expired or was already used. Please request a new one.";
  }
  if (msg.includes("failed to fetch") || msg.includes("network")) {
    return "We could not reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again in a moment.";
}

/**
 * Only allow internal return paths (for example "/dashboard" or "/notes/123").
 * Anything else falls back to the dashboard, which prevents open-redirect abuse.
 */
export function safeNextPath(next: string | null | undefined): string {
  if (!next) return "/dashboard";
  if (!next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return "/dashboard";
  }
  // Never bounce back into the auth pages after a successful login.
  if (next.startsWith("/login") || next.startsWith("/signup")) return "/dashboard";
  return next;
}
