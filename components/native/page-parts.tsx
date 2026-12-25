import type { ReactNode } from "react";
import { Cards, Closing, Points, Section } from "@/components/Layout";
import type { PageContent, PageSection, PageTable } from "@/lib/content";

type SectionOptions = {
  /** A section's own composition, by id: examples as cards, a formula as a figure. */
  aside?: Record<string, ReactNode>;
  /** A figure or note appended inside a named section, after its parts. */
  append?: Record<string, ReactNode>;
  /** A figure inserted inside a named section, right after its body, mid-run. */
  afterBody?: Record<string, ReactNode>;
  band?: string[];
  reading?: boolean;
};

/** Approved copy with its markdown links live. */
export function md(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const href = m[2];
    out.push(
      href.startsWith("/") ? <a key={i++} href={href}>{m[1]}</a> : <a key={i++} href={href} target="_blank" rel="noopener noreferrer">{m[1]}</a>,
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type TableRow = { cells?: string[] } | string[];

// The caption's own date becomes a <time>, so the check date reads once, in markup.
function captionWithDate(caption: string, iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const long = new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const i = caption.indexOf(long);
  // A caption that already states the day and year (in any date format) is left as written.
  if (i < 0 && caption.includes(String(d)) && caption.includes(String(y))) return <>{caption}</>;
  if (i < 0) return <>{caption} <time dateTime={iso}>{day}</time></>;
  return <>{caption.slice(0, i)}<time dateTime={iso}>{long}</time>{caption.slice(i + long.length)}</>;
}

function Table({ table }: { table: PageTable | undefined }) {
  if (!table) return null;
  return (
    <div className="ss-scroll">
      <table>
        {table.caption ? (
          <caption>
            {table.lastCheckedAt
              ? captionWithDate(table.caption, table.lastCheckedAt)
              : table.caption}
          </caption>
        ) : null}
        <thead><tr>{table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {table.rows.map((row: TableRow, r: number) => {
            const cells = Array.isArray(row) ? row : row.cells ?? [];
            return <tr key={r}>{cells.map((cell, c) => <td key={c} data-label={table.columns[c]}>{md(cell)}</td>)}</tr>;
          })}
        </tbody>
      </table>
    </div>
  );
}

/** The page's sections in their approved order; each is composed from its own shape. */
export function PageSections({ content, options = {} }: { content: PageContent; options?: SectionOptions } , anchorLast = false) {
  return (
    <>
      {content.sections.map((section) => {
        const opts = options.aside?.[section.id];
        const parts: ReactNode[] = [];
        if (section.body) parts.push(<p key="body">{md(section.body)}</p>);
        if (options.afterBody?.[section.id]) parts.push(<div key="after-body">{options.afterBody[section.id]}</div>);
        if (section.steps?.length) parts.push(<Points key="steps" ordered items={section.steps.map((it) => ({ title: it.title, text: it.body }))} />);
        if (section.items?.length) parts.push(<Points key="items" items={section.items.map((it) => ({ title: it.title, text: it.body }))} />);
        if (section.table) parts.push(<Table key="table" table={section.table} />);
        const extra: ReactNode[] = [];
        return (
          <Section key={section.id} id={section.id} title={section.title} band={options.band?.includes(section.id)} aside={opts}>
            {section.id === "worked-examples" ? <Cards>{section.items?.map((it) => <article key={it.title}><h3>{it.title}</h3><p>{md(it.body)}</p></article>)}</Cards> : parts}
            {extra}
            {options.append?.[section.id]}
          </Section>
        );
      })}
    </>
  );
}


/** "On this page": every section reachable by its anchor (owner, 2026-11-29). */
export function sectionToc(sections: PageSection[]) {
  return (
    <nav className="q-toc" aria-label="On this page">
      <p>On this page</p>
      <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>)}</ol>
    </nav>
  );
}

/** A text page's way back into the tool, by the tool's own verb. */
export function legalClosing() {
  return (
    <Closing id="closing" title="Back to comparing two deals" line="Enter both deals and copy the quote." action={<a className="ss-primary q-btn" href="/#tool">Compare two deals</a>} />
  );
}

/** The page's last section: the tool's own verb, back to the tool. */
export function ToolClosing({ id, title, line, label, href, children }: { id?: string; title: string; line?: string; label: string; href: string; children?: ReactNode }) {
  return (
    <>
      {children}
      <Closing id={id} title={title} line={line} action={<a className="ss-primary q-btn" href={href}>{label}</a>} />
    </>
  );
}
