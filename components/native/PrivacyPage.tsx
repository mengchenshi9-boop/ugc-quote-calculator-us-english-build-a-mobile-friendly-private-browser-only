import { Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, md, sectionToc, legalClosing } from "./page-parts";
import type { NativeRouteProps } from "./registry";

/** A reader looking for one clause: the sections in order, each reachable from the list beside the lead. */
export default function PrivacyPage({ content, config }: NativeRouteProps) {
  return (
    <PageShell config={config} path="/privacy/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(content.sections)}>
        {content.lastCheckedAt && (
          <p className="ss-container ss-muted">Last updated <time dateTime={content.lastCheckedAt}>{content.lastCheckedAt}</time></p>
        )}
        <p className="q-ctas ss-container">
          {content.ctas.map((cta) => (
            <a key={cta.label} className={cta.primary ? "ss-secondary" : "ss-link"} href={cta.href}>{cta.label}</a>
          ))}
        </p>
      </Section>
      <PageSections content={content} />
      {legalClosing()}
    </PageShell>
  );
}
