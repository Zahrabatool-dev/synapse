import Link from "next/link";
import { Button } from "@/components/ui/button";
import { PencilDoodle, StarDoodle } from "@/components/shared/doodles";

export function CtaSection() {
  return (
    <section className="border-b border-border bg-background">
      <div className="mx-auto max-w-6xl px-6 py-16 sm:py-20">
        <div className="sticky-card relative overflow-hidden rounded-3xl border border-[#e8d98a] bg-sticky-yellow px-6 py-14 text-center sm:py-16">
          <StarDoodle className="absolute left-8 top-8 h-6 w-6 rotate-12" />
          <PencilDoodle className="absolute bottom-8 right-8 hidden h-12 w-12 rotate-6 sm:block" />
          <div className="relative">
            <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Start writing{" "}
              <span className="font-display font-normal italic text-primary">
                smarter
              </span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-balance font-medium text-foreground/75">
              Free to start. No credit card. Your notes, thinking back at
              you within minutes.
            </p>
            <div className="mt-8 flex justify-center">
              <Button size="lg" asChild className="btn-glossy h-11 px-6 text-base font-bold">
                <Link href="/signup">Create your first note</Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
