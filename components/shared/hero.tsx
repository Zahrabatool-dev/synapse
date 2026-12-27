import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SquiggleDoodle, StarDoodle } from "@/components/shared/doodles";

export function Hero() {
  return (
    <section className="doodle-bg relative overflow-hidden border-b border-border bg-hero-bg">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-6 py-16 sm:py-20 lg:grid-cols-2 lg:py-24">
        <div className="text-center lg:text-left">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-sticky-yellow px-3.5 py-1.5 text-xs font-semibold text-foreground">
            <StarDoodle className="h-3.5 w-3.5" />
            Now with AI that thinks alongside you
          </div>

          <h1 className="text-balance text-5xl font-bold leading-[1.08] tracking-tight text-foreground sm:text-6xl">
            Where your ideas{" "}
            <span className="relative inline-block font-display font-normal italic text-primary">
              connect
              <SquiggleDoodle className="absolute -bottom-2 left-0 h-3 w-full" />
            </span>{" "}
            themselves
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed text-muted-foreground lg:mx-0">
            Synapse writes, links and talks through your notes with you.
            Not just a place to store them, a place where they start
            thinking back.
          </p>

          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Button size="lg" asChild className="btn-glossy h-11 px-6 text-base font-bold">
              <Link href="/signup">Start writing smarter</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-11 px-6 text-base font-bold"
            >
              <a href="#demo">Try the demo</a>
            </Button>
          </div>

          <p className="mt-5 text-sm text-muted-foreground">
            Free to start. No credit card.
          </p>
        </div>

        <div className="relative">
          <Image
            src="/hero-illustration.webp"
            alt="An open notebook with study notes, surrounded by sticky notes, a glowing lightbulb, a pencil and playful doodles on a warm cream background"
            width={2288}
            height={1088}
            priority
            className="hero-illustration-fade h-auto w-full"
          />
        </div>
      </div>
    </section>
  );
}
