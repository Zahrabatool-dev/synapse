import Link from "next/link";
import { EmptyNotesDoodle } from "@/components/shared/doodles";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 text-center">
      <EmptyNotesDoodle className="mb-4 h-28 w-28" />
      <p className="text-sm font-bold uppercase tracking-widest text-primary">
        404
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
        This page does not exist
      </h1>
      <p className="mt-2 max-w-sm text-sm text-muted-foreground">
        The page you are looking for may have moved, or the link may be
        incorrect.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground shadow-sm transition-opacity hover:opacity-90"
        >
          Back to home
        </Link>
        <Link
          href="/login"
          className="rounded-xl border border-border bg-white px-5 py-2.5 text-sm font-bold text-foreground transition-colors hover:bg-muted"
        >
          Log in
        </Link>
      </div>
    </div>
  );
}
