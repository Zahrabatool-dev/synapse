import Link from "next/link";
import { SynapseLogo } from "@/components/shared/logo";

export function Footer() {
  return (
    <footer className="bg-background">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 sm:flex-row">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <SynapseLogo size={22} />
          <span>Synapse</span>
        </div>

        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Synapse. Where your ideas connect.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-5 text-sm font-medium text-muted-foreground">
          <Link href="/terms" className="transition-colors hover:text-primary">
            Terms
          </Link>
          <Link href="/privacy" className="transition-colors hover:text-primary">
            Privacy
          </Link>
          <Link href="/login" className="transition-colors hover:text-primary">
            Log in
          </Link>
          <Link href="/signup" className="transition-colors hover:text-primary">
            Sign up
          </Link>
        </div>
      </div>
    </footer>
  );
}
