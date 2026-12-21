"use client";
import { usePathname } from "next/navigation";
import { Brand, Footer, Header } from "@/components/Layout";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";

type NavLink = { label: string; href: string };
const isRoute = (href: string, path: string) => {
  const norm = (s: string) => "/" + s.replace(/^\/+|\/+$/g, "");
  return norm(href) === norm(path);
};

/** One of the site's links, marked as the current page. */
export function SiteLink({ link, path }: { link: NavLink; path?: string }) {
  const current = path ? isRoute(link.href, path) : false;
  return (
    <a href={link.href} aria-current={current ? "page" : undefined}>{link.label}</a>
  );
}

/** The site's header: the brand with its mark, the nav row, a phone menu. */
export function SiteHeader({ config, path: currentPath, className }: { config: SiteConfig; path?: string; currentPath?: string; className?: string }) {
  const fromHook = usePathname();
  const path = currentPath ?? (fromHook && fromHook !== "/" ? fromHook.replace(/\/+$/, "") || "/" : "/");
  const short = (config.brandName ?? "UGC Quote Calculator").split(" (")[0].trim();
  const ui = uiStringsFor(config.language ?? "en");
  const links = (config.nav ?? []).map((link) => <SiteLink key={link.href + link.label} link={link} path={path} />);
  return (
    <>
      <a className="ss-skip" href="#main">{ui.skipToContent}</a>
      <Header
        className={className}
        brand={<Brand name={short} href="/" logo={config.brandLogo ? <img className="brand-logo" src={config.brandLogo} alt="" width={32} height={32} /> : undefined} />}
        links={links}
        menuLabel="Menu"
      />
    </>
  );
}

/** The site's footer: its groups of links, every page, and the small print. */
export function SiteFooter({ config, className }: { config: SiteConfig; className?: string }) {
  const groups: { title: string; links: NavLink[] }[] = config.footerGroups ?? [];
  return (
    <Footer
      className={className}
      smallprint={<p>{config.footerNote}</p>}
    >
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          {group.links.map((link) => <SiteLink key={link.href + link.label} link={link} />)}
        </nav>
      ))}
    </Footer>
  );
}

