import { Cards, Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md, sectionToc } from "./page-parts";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** Sections that list priced decisions or steps: each one an equal-width card. */
const GALLERIES = new Set(["how-a-ugc-quote-is-built", "set-your-first-rate", "what-changes-a-quote-most", "answer-a-brand-brief"]);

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

/** The rate guide: approved sections in their approved order, then the way into the calculator. */
export default function UgcRatesPage({ content, config }: NativeRouteProps) {
  const sections = content.sections;
  const galleries = sections.filter((s) => GALLERIES.has(s.id) && (s.items?.length || s.steps?.length));
  const rest: PageContent = { ...content, sections: sections.filter((s) => !galleries.includes(s)) };
  const [primary, ...secondary] = content.ctas;

  return (
    <PageShell config={config} path="/ugc-rates/">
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
      </Section>
      {sections.map((s) => {
        if (galleries.includes(s)) return <CardGallery key={s.id} section={s} />;
        // Reading sections keep their place in the approved order, one section per block.
        return <PageSections key={s.id} content={{ ...rest, sections: [s] }} />;
      })}
      <ToolClosing
        id="closing"
        title={primary?.label ?? "Back to the calculator"}
        label={primary?.label ?? "Back to the calculator"}
        href={primary?.href === "/" || !primary ? "/#tool" : primary.href}
      />
    </PageShell>
  );
}
