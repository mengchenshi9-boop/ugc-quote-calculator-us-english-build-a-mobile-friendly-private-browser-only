import { Faq, HeroTool } from "@/components/Layout";
import QuoteTool from "./QuoteTool";
import { PageShell } from "./PageShell";
import { PageSections, ToolClosing, md } from "./page-parts";
import { ExampleFigure } from "./figures";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "./registry";

/** The tool is the first screen; the approved copy follows under it and the page ends back at the tool. */
export default function HomePage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language ?? "en");
  const closing = content.sections.find((s) => s.id === "closing");
  const sections = content.sections.filter((s) => s.id !== "closing");
  const faq = content.faq ?? [];

  return (
    <PageShell config={config} path="/">
      <HeroTool id="tool" title={content.h1} intro={content.heroText}>
        <QuoteTool strings={ui} language={config.language ?? "en"} />
      </HeroTool>

      <div className="ss-lines">
      <div className="q-ctas ss-container">
        {content.ctas.map((cta) => (
          <a key={cta.label} className={cta.href === "/methodology/" ? "ss-link" : "ss-secondary"} href={cta.href === "/" ? "#tool" : cta.href}>{cta.label}</a>
        ))}
      </div>
      </div>

      <PageSections content={{ ...content, sections }} />
      {content.lastCheckedAt ? (
        <div className="ss-lines">
          <p className="ss-container ss-muted">Last updated <time dateTime={content.lastCheckedAt}>{content.lastCheckedAt}</time></p>
        </div>
      ) : null}
      {faq.length ? <Faq items={faq.map((f) => ({ ...f, answer: md(f.answer) }))} /> : null}

      {closing ? (
        <ToolClosing
          id="closing"
          title={closing.title}
          line={closing.body ?? ""}
          label={closing.items?.[0]?.title ?? "Compare two deals now"}
          href="#tool"
        >
          <ExampleFigure />
        </ToolClosing>
      ) : null}
    </PageShell>
  );
}
