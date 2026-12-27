import Image from "next/image";
import Link from "next/link";
import { SynapseLogo } from "@/components/shared/logo";
import { StarDoodle } from "@/components/shared/doodles";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-2">
      <div className="doodle-bg relative hidden flex-col justify-between overflow-hidden bg-hero-bg p-10 lg:flex">
        <Link href="/" className="flex items-center gap-2.5">
          <SynapseLogo size={34} />
          <span className="text-lg font-bold tracking-tight text-foreground">
            Synapse
          </span>
        </Link>

        <div className="max-w-lg">
          <Image
            src="/hero-illustration.webp"
            alt="An open notebook with study notes, surrounded by sticky notes, a glowing lightbulb, a pencil and playful doodles on a warm cream background"
            width={2288}
            height={1088}
            className="hero-illustration-fade h-auto w-full"
          />
          <p className="mt-2 text-2xl font-bold leading-snug tracking-tight text-foreground">
            Notes that{" "}
            <span className="font-display font-normal italic text-primary">
              connect
            </span>
            , so your ideas build on each other instead of getting lost.
          </p>
          <p className="mt-3 text-sm font-medium text-foreground/70">
            Write, link, ask and study, all in one place. Your notes stay
            private to your account.
          </p>
        </div>

        <p className="flex items-center gap-2 text-xs font-medium text-foreground/60">
          <StarDoodle className="h-4 w-4" />
          © {new Date().getFullYear()} Synapse
        </p>
      </div>

      <div className="doodle-bg flex flex-col items-center justify-center bg-[#fffdf8] px-6 py-12">
        <div className="w-full max-w-sm">
          <Link href="/" className="mb-8 flex items-center gap-2.5 lg:hidden">
            <SynapseLogo size={34} />
            <span className="text-lg font-bold tracking-tight text-foreground">
              Synapse
            </span>
          </Link>
          <div className="sticky-card rounded-3xl border border-border bg-card p-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
