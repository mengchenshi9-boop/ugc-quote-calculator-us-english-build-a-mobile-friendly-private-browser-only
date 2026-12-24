import { Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, md } from "./page-parts";
import type { NativeRouteProps } from "./registry";

/** A visitor deciding whether this site is trustworthy: who runs it, how it treats their data. */
export default function AboutPage({ content, config }: NativeRouteProps) {
  return (
    <PageShell config={config} path="/about/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)}>
        <p className="q-ctas ss-container">
          {content.ctas.map((cta) => (
            <a key={cta.label} className={cta.primary ? "ss-secondary" : "ss-link"} href={cta.href}>{cta.label}</a>
          ))}
        </p>
      </Section>
      <PageSections content={content} />
    </PageShell>
  );
}
