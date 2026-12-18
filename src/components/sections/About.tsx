import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";

export function About() {
  return (
    <section id="about" className="container-x py-16 md:py-24">
      <div className="grid items-center gap-10 md:grid-cols-2 md:gap-16">
        <Reveal>
          <span className="pill-label bg-grey">About us</span>
          <h2 className="mt-5 text-[32px] leading-tight font-bold tracking-[-0.035em] md:text-[44px]">
            BRIVA – Real Fruit. Elevated.
          </h2>
          <p className="mt-6 max-w-[540px] text-[17px] leading-relaxed text-charcoal/80">
            BRIVA is a modern food brand built on a simple belief: great food starts with great ingredients. Founded
            with the vision of reimagining everyday snacking, we bring together real ingredients, thoughtful processing
            and great taste. Starting with Kerala&apos;s much-loved jackfruit, our vacuum-fried chips offer a
            distinctive snacking experience that celebrates the natural character of fruit while embracing a more
            thoughtful approach to food.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="relative overflow-hidden rounded-card bg-yellow p-8 md:p-12">
            <Image
              src="/images/step-1-jackfruit.jpg"
              alt="Naturally ripe Kerala jackfruit"
              width={512}
              height={512}
              className="mx-auto aspect-square w-full max-w-[360px] rounded-[24px] object-cover shadow-high"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
