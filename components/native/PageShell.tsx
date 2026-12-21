import type { ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import type { PageContent } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

/** Every page: the site's chrome around the page's own main. */
export function PageShell({ config, path, children }: { config: SiteConfig; path: string; children: ReactNode }) {
  return (
    <>
      <SiteHeader config={config} path={path} />
      <article id="main"><article>{children}</article></article>
      <SiteFooter config={config} />
    </>
  );
}

export function pageProps(content: PageContent, language: string) {
  return { content, language, ui: uiStringsFor(language) };
}
