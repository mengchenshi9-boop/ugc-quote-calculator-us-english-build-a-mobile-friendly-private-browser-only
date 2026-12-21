import { Section } from "@/components/Layout";
import { PageShell } from "./PageShell";
import { PageSections, md, sectionToc, legalClosing } from "./page-parts";
import type { NativeRouteProps } from "./registry";

/** A short policy: two sections, read in a minute, each reachable from the list beside the lead. */
export default function CookiesPage({ content, config }: NativeRouteProps) {
  return (
    <PageShell config={config} path="/cookies/">
      <Section id="top" level={1} title={content.h1} lead={md(content.heroText)} aside={sectionToc(content.sections)} />
      <PageSections content={content} />
      {legalClosing()}
    </PageShell>
  );
}
