import type { ReactNode } from "react";

const cell = (v: ReactNode) => <td>{v}</td>;

/** A small table drawn in code; wide ones scroll inside .ss-scroll. */
export function FigureTable({ caption, columns, rows }: { caption: string; columns: readonly string[]; rows: readonly (readonly ReactNode[])[] }) {
  return (
    <figure className="q-figure">
      <div className="ss-scroll">
        <table>
          <caption>{caption}</caption>
          <thead><tr>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} data-label={columns[j]}>{v}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </figure>
  );
}

/** Home closing: the worked example the page already states (3 for $300 against 5 for $450). */
export function ExampleFigure() {
  return (
    <FigureTable
      caption="Worked example: the lower total can pay more per video"
      columns={["Deal", "Videos", "Total price", "Rate per video"]}
      rows={[
        ["A", "3", "$300", <strong key="a">$100</strong>],
        ["B", "5", "$450", <strong key="b">$90</strong>],
      ]}
    />
  );
}

/** Methodology: how a rate lands against the one public range. */
export function RangePositionFigure() {
  return (
    <FigureTable
      caption="Where a rate per video sits against the public range ($90 to $300+ per project)"
      columns={["Your rate per video", "Shown as"]}
      rows={[
        ["Under $90", "Below the range"],
        ["$90 to $300", "Inside the range"],
        ["Over $300", "Above the range"],
      ]}
    />
  );
}

/** Contact: what happens to a message, from sending to deletion. */
export function MessagePathFigure() {
  return (
    <FigureTable
      caption="What happens to your message"
      columns={["Step", "What happens"]}
      rows={[
        ["1. You send it", "It reaches the site's own mailbox."],
        ["2. The owner reads it", "The reply comes from that mailbox."],
        ["3. 12 months later", "The message is deleted."],
      ]}
    />
  );
}
