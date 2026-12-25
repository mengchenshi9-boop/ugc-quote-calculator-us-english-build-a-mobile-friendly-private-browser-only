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

/** Home: how each input of the comparison changes the result. */
export function HowInputsFigure() {
  return (
    <FigureTable
      caption="How each input changes the comparison"
      columns={["Input", "What it changes"]}
      rows={[
        ["Videos", "Divides the deal's total into the rate per video."],
        ["Price", "The all-inclusive base price the brand pays."],
        ["Posting", "If you post, your fee is added once per deal; if the brand posts, 0."],
        ["Usage rights (months)", "The license period: longer should mean a higher rate per video."],
      ]}
    />
  );
}
