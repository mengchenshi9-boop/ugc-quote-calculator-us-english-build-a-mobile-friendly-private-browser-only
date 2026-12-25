import { Cards, Points, Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md, sectionToc } from "./page-parts";
import type { PageContent, PageSection } from "@/lib/content";
import type { NativeRouteProps } from "./registry";

/** Sections that list priced decisions or steps: each one an equal-width card. */
const GALLERIES = new Set(["answer-a-brand-brief"]);

/** Anchors of sections the live page listed before its copy was tightened; each lands on the section that now covers it. */
const FORMER_ANCHORS: Record<string, string[]> = {
  "the-rate-answer": ["how-a-ugc-quote-is-built", "set-your-first-rate"],
  "platform-fees": ["what-changes-a-quote-most"],
  "public-range": ["the-only-public-range"],
  "rights-to-confirm": ["check-before-you-send"],
};

/** The worked example's list of mistakes renders after its table, under this heading and a "worked-example-mistakes" anchor. */
const MISTAKES_AFTER = "worked-example";
const MISTAKES_TITLE = "Likely mistakes, and the fix";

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
  const [primary, ...secondary] = content.ctas;
  // "On this page" lists every section id on the page, the mistakes block included.
  const toc = sections.flatMap((s) => (s.id === MISTAKES_AFTER ? [s, { ...s, id: `${s.id}-mistakes`, title: MISTAKES_TITLE }] : [s]));

  return (
    <PageShell config={config} path="/ugc-rates/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(toc)}>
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
        if (s.id === MISTAKES_AFTER && s.items?.length) {
          // The input, the tool's output and the table first; the likely mistakes come after them.
          const { items, ...first } = s;
          return (
            <div key={s.id}>
              <PageSections content={{ ...content, sections: [first] }} />
              <Section id={`${s.id}-mistakes`} title={MISTAKES_TITLE}>
                <Points items={items.map((it) => ({ title: it.title, text: it.body }))} />
              </Section>
            </div>
          );
        }
        // Reading sections keep their place in the approved order, one section per block.
        const former = FORMER_ANCHORS[s.id] ?? [];
        return (
          <div key={s.id}>
            {former.map((id) => <span key={id} id={id} />)}
            <PageSections content={{ ...content, sections: [s] }} />
          </div>
        );
      })}
      <ToolClosing
        id="closing"
        title={primary?.label ?? "Back to the calculator"}
        label={primary?.label ?? "Back to the calculator"}
        href={primary?.href === "/" || !primary ? "/#tool" : primary.href}
      >
        <p className="ss-container">Before you hit send, re-read the brand's brief once more — most disputes start with a term the brief implied and the quote left out.</p>
      </ToolClosing>
    </PageShell>
  );
}
