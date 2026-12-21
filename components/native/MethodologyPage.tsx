import { Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md, sectionToc } from "./page-parts";
import type { NativeRouteProps } from "./registry";

/** The formula as the page states it: one figure, both deals on the same scale. */
function FormulaFigure() {
  const box = { fill: "var(--surface)", stroke: "var(--ink)" } as const;
  const text = { fill: "var(--ink)", fontSize: 18, fontFamily: "inherit" } as const;
  return (
    <figure className="q-figure">
      <svg viewBox="0 0 400 180" role="img" aria-labelledby="q-formula-title q-formula-cap">
        <title id="q-formula-title">Total price equals videos times rate plus the posting fee; effective rate per video equals total price divided by videos.</title>
        <rect x="2" y="12" width="396" height="68" rx="12" {...box} />
        <text x="14" y="58" {...text}>Total price = (videos × rate) + posting fee</text>
        <rect x="2" y="96" width="396" height="68" rx="12" {...box} />
        <text x="14" y="142" {...text}>Rate per video = total price ÷ videos</text>
      </svg>
      <figcaption id="q-formula-cap">Deal A and Deal B each go through the same two sums.</figcaption>
    </figure>
  );
}

/** A reader who wants to check a result by hand: the formula first, then each input, then the range. */
export default function MethodologyPage({ content, config }: NativeRouteProps) {
  const main = content.sections.filter((s) => s.id !== "why-nothing-is-saved");
  const last = content.sections.find((s) => s.id === "why-nothing-is-saved");

  return (
    <PageShell config={config} path="/methodology/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(content.sections)}>
        <p className="q-ctas ss-container">
          {content.ctas.map((cta) => (
            <a key={cta.label} className={cta.primary ? "ss-secondary" : "ss-link"} href={cta.href}>{cta.label}</a>
          ))}
        </p>
      </Section>
      <PageSections content={{ ...content, sections: main }} options={{ aside: { "the-formula": <FormulaFigure /> } }} />
      {last ? <PageSections content={{ ...content, sections: [last] }} /> : null}
      <ToolClosing title="Ready to check your own numbers?" label="Compare two deals" href="/#quote-calculator" />
    </PageShell>
  );
}
