import { Section } from "@/components/Layout";
import { ContactForm } from "./ContactForm";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md, sectionToc } from "./page-parts";
import { MessagePathFigure } from "./figures";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The form is what the visitor came for: it sits beside the first section, the rest follows. */
export default function ContactPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language ?? "en");
  const [first, ...rest] = content.sections;

  return (
    <PageShell config={config} path="/contact/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(content.sections)}>
        <p className="q-ctas ss-container">
          {content.ctas.filter((c) => c.href !== "/contact/").map((cta) => (
            <a key={cta.label} className={cta.primary ? "ss-secondary" : "ss-link"} href={cta.href}>{cta.label}</a>
          ))}
        </p>
      </Section>
      <Section id={first.id} title={first.title} aside={<ContactForm ui={ui} path="/contact/" />}>
        <p>{md(first.body ?? "")}</p>
        {first.items?.length ? <ul className="q-list">{first.items.map((it) => <li key={it.title}><strong>{it.title}.</strong> {md(it.body)}</li>)}</ul> : null}
      </Section>
      <PageSections content={{ ...content, sections: rest }} options={{ aside: { "what-to-expect": <MessagePathFigure /> } }} />
      {content.lastCheckedAt ? (
        <section className="ss-section ss-lines">
          <p className="ss-container ss-muted">Last updated <time dateTime={content.lastCheckedAt}>{content.lastCheckedAt}</time></p>
        </section>
      ) : null}
      <ToolClosing title="Still comparing two deals?" label="Back to the calculator" href="/#tool" />
    </PageShell>
  );
}
