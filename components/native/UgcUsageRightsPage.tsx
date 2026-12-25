import { Cards, Faq, Section } from "@/components/Layout";
import { imageDerivatives } from "@/lib/images";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md, sectionToc } from "./page-parts";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** Sections whose lists read as choices or steps side by side: equal-width cards. */
const GALLERIES = new Set(["usage-rights-are-separate", "worked-example", "clarify-before-quoting"]);

function CardGallery({ section }: { section: PageSection }) {
  return (
    <Section id={section.id} title={section.title}>
      {section.body ? <p>{md(section.body)}</p> : null}
      <Cards>
        {(section.items ?? section.steps ?? []).map((it) => (
          <article key={it.title}>
            <h3>{it.title}</h3>
            <p>{md(it.body)}</p>
          </article>
        ))}
      </Cards>
    </Section>
  );
}

/** The usage-rights guide: approved sections in order, the questions, then the way into the calculator. */
export default function UgcUsageRightsPage({ content, config }: NativeRouteProps) {
  const sections = content.sections;
  const galleries = sections.filter((s) => GALLERIES.has(s.id) && (s.items?.length || s.steps?.length));
  const primary = content.ctas.find((c) => c.primary) ?? content.ctas[0];
  const media = imageDerivatives("/images/creator-filming-product.jpg");

  return (
    <PageShell config={config} path="/ugc-usage-rights/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(sections)}>
        <p className="q-ctas ss-container">
          {content.ctas.map((cta) => (
            <a
              key={cta.label}
              className={cta === primary ? "ss-secondary" : "ss-link"}
              href={cta.href === "/" ? "/#tool" : cta.href}
            >
              {cta.label}
            </a>
          ))}
        </p>
        {media ? (
          <figure className="q-hero-media">
            <picture>
              {media.sources.map((s) => <source key={s.type} type={s.type} srcSet={s.srcSet} />)}
              <img src="/images/creator-filming-product.jpg" width={media.width} height={media.height} alt="A UGC creator filming product footage for a brand at a desk" loading="lazy" />
            </picture>
            <figcaption>Usage rights and paid posting are the parts of a deal this page helps you price.</figcaption>
          </figure>
        ) : null}
      </Section>
      {sections.map((s) => (
        galleries.includes(s)
          ? <CardGallery key={s.id} section={s} />
          : <PageSections key={s.id} content={{ ...content, sections: [s] }} />
      ))}
      {content.faq?.length ? (
        <Section id="faq" title="Frequently asked questions">
          <Faq items={content.faq.map((item) => ({ question: item.question, answer: md(item.answer) }))} />
        </Section>
      ) : null}
      <ToolClosing
        id="closing"
        title={primary?.label ?? "Back to the calculator"}
        label={primary?.label ?? "Back to the calculator"}
        href={primary?.href === "/" || !primary ? "/#tool" : primary.href}
      />
    </PageShell>
  );
}
