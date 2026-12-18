import Image from "next/image";
import { Reveal } from "@/components/ui/Reveal";

export function MeetFounder() {
  return (
    <section id="founder" className="container-x py-10 md:py-16">
      <div className="rounded-card bg-grey px-6 py-12 md:px-14 md:py-16">
        <div className="grid items-center gap-10 md:grid-cols-[0.85fr_1.15fr] md:gap-14">
          <Reveal delay={0.1} className="order-2 md:order-1">
            <div className="mx-auto max-w-[380px] overflow-hidden rounded-[28px] bg-white p-2.5 shadow-high">
              <Image
                src="/images/founder.jpg"
                alt="Nishantt Bhaskaran, Founder of BRIVA"
                width={1169}
                height={1280}
                className="aspect-[11/12] w-full rounded-[20px] object-cover object-top"
              />
            </div>
          </Reveal>

          <Reveal className="order-1 md:order-2">
            <span className="pill-label bg-white shadow-xs">Founder</span>
            <h2 className="mt-5 text-[30px] leading-tight font-bold tracking-[-0.035em] md:text-[42px]">
              Meet the Founder – Nishantt Bhaskaran
            </h2>
            <p className="mt-6 text-[16px] leading-relaxed text-charcoal/80 md:text-[17px]">
              BRIVA was founded by Nishantt Bhaskaran, an entrepreneur with experience in the health-focused food and
              beverage industry and a keen understanding of product quality, ingredients and evolving consumer
              preferences. Driven by his passion for better food choices and product innovation, Nishantt set out to
              build a brand that makes real ingredients, thoughtful processes and great taste come together. Starting
              with Kerala&apos;s much-loved jackfruit, Nishantt envisions BRIVA growing into a contemporary food brand
              that brings together tradition, innovation and evolving consumer preferences.
            </p>
            <p className="mt-5 border-l-4 border-yellow pl-4 font-display text-[17px] leading-snug font-semibold text-charcoal md:text-[19px]">
              His vision is simple: to make real ingredients the centre of a more thoughtful snacking experience.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
