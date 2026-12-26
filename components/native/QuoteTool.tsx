"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fields, Field, PrimaryAction, ToolFrame } from "../Layout";
import { formatMessage, formatPrice, type UiStrings } from "../../lib/ui-strings";

type DealKey = "a_videos" | "a_price" | "a_posting" | "a_posting_fee" | "a_months" | "b_videos" | "b_price" | "b_posting" | "b_posting_fee" | "b_months";
type Values = Record<DealKey, string>;

const EMPTY: Values = {
  a_videos: "", a_price: "", a_posting: "0", a_posting_fee: "0", a_months: "12",
  b_videos: "", b_price: "", b_posting: "0", b_posting_fee: "0", b_months: "12",
};

const EXAMPLE: Values = {
  ...EMPTY, a_videos: "3", a_price: "450", a_months: "12", b_videos: "2", b_price: "400", b_posting: "1", b_posting_fee: "100", b_months: "6",
};

type Deal = { total: number; rate: number; videos: number; months: number; creatorPosts: boolean; fee: number; price: number };
type Computed = { a: Deal; b: Deal; gap: number; winner: "a" | "b" | null };

const money = (n: number) => formatPrice(n, "USD", "en-US");

// A visitor may type "$450", "1,200", "3 videos" or "12 months": read the figure, not the decoration.
function parseNumber(raw: string): number {
  const cleaned = raw.replace(/[\u0024\u20AC\u00A3]/g, "").replace(/(\d),(?=\d{3}\b)/g, "$1").trim();
  const m = /-?\d+(?:\.\d+)?/.exec(cleaned);
  return m ? Number(m[0]) : NaN;
}

// The plan's arithmetic lives in dealOf: total = price + (creator posts ? posting fee : 0); rate = total / videos.
function dealOf(v: Values, side: "a" | "b", strings: UiStrings): { filled: boolean; deal?: Deal; errors: Partial<Record<DealKey, string>> } {
  const num = (k: DealKey) => v[k].trim();
  const videosRaw = num(`${side}_videos`), priceRaw = num(`${side}_price`), feeRaw = num(`${side}_posting_fee`), monthsRaw = num(`${side}_months`);
  if (!videosRaw && !priceRaw) return { filled: false, errors: {} };
  const errors: Partial<Record<DealKey, string>> = {};
  // The fee only counts when the creator posts; left blank it is zero, and ignored while the brand posts.
  const creatorPosts = v[`${side}_posting`] === "1";
  // "none", "n/a" or a dash in the cost field means no cost was added.
  const cost = (raw: string) => (raw.trim() === "" || /^(?:n\/a|none|no|-|–)$/i.test(raw.trim()) ? 0 : parseNumber(raw));
  const videos = parseNumber(videosRaw), price = parseNumber(priceRaw), fee = creatorPosts ? cost(feeRaw) : 0, months = parseNumber(monthsRaw);
  if (videosRaw === "" || !Number.isInteger(videos) || videos < 1 || videos > 100) errors[`${side}_videos`] = strings.errVideos;
  if (priceRaw === "" || Number.isNaN(price) || price < 0) errors[`${side}_price`] = strings.errMoney;
  if (creatorPosts && (Number.isNaN(fee) || fee < 0)) errors[`${side}_posting_fee`] = strings.errMoney;
  if (monthsRaw === "" || !Number.isInteger(months) || months < 1 || months > 120) errors[`${side}_months`] = strings.errMonths;
  if (Object.keys(errors).length) return { filled: true, errors };
  const total = price + (creatorPosts ? fee : 0);
  return { filled: true, errors: {}, deal: { total, rate: total / videos, videos, months, creatorPosts, fee, price } };
}

function quoteLine(t: UiStrings, name: string, d: Deal) {
  return formatMessage(t.quoteLine, {
    deal: name, videos: d.videos, total: money(d.total), rate: money(d.rate),
    rights: formatMessage(t.rights, { months: d.months }),
    posts: d.creatorPosts ? formatMessage(t.postsLineCreator, { fee: money(d.fee) }) : t.postsLineBrand,
  });
}

export default function QuoteTool({ strings: t, language }: { strings: UiStrings; language: string }) {
  const uid = useId();
  const id = (k: string) => `${k}-${uid}`;
  const [values, setValues] = useState<Values>(EMPTY);
  const [comparePressed, setComparePressed] = useState(false);
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const [moreOpen, setMoreOpen] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  const a = dealOf(values, "a", t);
  const b = dealOf(values, "b", t);
  // Field errors are reported only after the visitor presses Compare: while the form is
  // still being filled, an empty field is incomplete, not a mistake.
  const errors = comparePressed ? { ...a.errors, ...b.errors } : {};
  const computed: Computed | null = a.deal && b.deal
    ? (() => {
        const gap = b.deal.rate - a.deal.rate;
        const winner: Computed["winner"] = Math.abs(gap) < 0.005 ? null : gap > 0 ? "b" : "a";
        return { a: a.deal, b: b.deal, gap, winner };
      })()
    : null;

  // The plan's arithmetic runs as the visitor types: once both deals read, the comparison is there.
  const shown = computed;
  // Compare never leaves the visitor on a frozen idle: once pressed, the tool is done (a comparison) or
  // it says what is missing: a mistaken deal shows its field messages, a deal left empty shows the fill hint.
  const pressed = comparePressed && !shown;
  const state = shown ? "success" : pressed ? "error" : "idle";
  const errorCode = pressed ? "incomplete_input" : undefined;
  const settle = () => { if (resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" }); };

  useEffect(() => {
    if (comparePressed) settle();
  }, [comparePressed]);

  const set = (k: DealKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    setComparePressed(false);
    setCopied("");
  };

  const numberInput = (k: DealKey, label: string, placeholder: string, idle = false, _onChange?: never) => (
    <Field label={label} htmlFor={id(k)} className={idle ? "q-field q-field-idle" : "q-field"}>
      <input id={id(k)} name={k} inputMode="decimal" placeholder={placeholder} value={values[k]} onChange={set(k)}
        aria-invalid={Boolean(errors[k])} aria-describedby={errors[k] ? `${id(k)}-error` : undefined} />
      {errors[k] ? <p className="q-error" id={`${id(k)}-error`} role="alert">{errors[k]}</p> : null}
    </Field>
  );

  const postingSelect = (k: DealKey, label: string) => (
    <Field label={label} htmlFor={id(k)} className="q-field">
      <select id={id(k)} name={k} value={values[k]} onChange={set(k)}>
        <option value="0">{t.brandPosts}</option>
        <option value="1">{t.creatorPosts}</option>
      </select>
    </Field>
  );

  const column = (side: "a" | "b", name: string) => (
    <fieldset className="q-deal">
      <legend>{name}</legend>
      <Fields columns={2}>
        {numberInput(`${side}_videos`, side === "a" ? t.videosA : t.videosB, "e.g. 3")}
        {numberInput(`${side}_price`, side === "a" ? t.priceA : t.priceB, "e.g. 450")}
        {postingSelect(`${side}_posting`, side === "a" ? t.postingA : t.postingB)}
      </Fields>
    </fieldset>
  );

  const copy = async () => {
    if (!shown) return;
    const text = `${quoteLine(t, t.dealA, shown.a)}\n${quoteLine(t, t.dealB, shown.b)}\n${differenceLine(t, shown)}\n${t.quoteFooter}`;
    // navigator.clipboard is missing or refused in some browsers: fall back to a selected textarea.
    const legacyCopy = () => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      if (!ok) throw new Error("copy refused");
    };
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else legacyCopy();
      setCopied("ok");
    } catch {
      try {
        legacyCopy();
        setCopied("ok");
      } catch {
        setCopied("fail");
      }
    }
  };

  let result: ReactNode = null;
  if (shown) {
    const { a: da, b: db, winner } = shown;
    const row = (name: string, d: Deal, wins: boolean) => (
      <div className={`q-row${wins ? " q-wins" : ""}`}>
        <div className="q-row-head"><span className="q-name">{name}</span><span className="q-total">{money(d.total)}<small>{t.total}</small></span></div>
        <p className="q-rate"><span className={wins ? "hl" : undefined}>{money(d.rate)}</span> {t.ratePerVideo}</p>
        <p className="q-meta">{formatMessage(t.rights, { months: d.months})} · {d.creatorPosts ? formatMessage(t.postsLineCreator, { fee: money(d.fee) }) : t.postsLineBrand}</p>
      </div>
    );
    result = (
      <div className="q-result" ref={resultRef} data-tool-output="" aria-live="polite">
        <h3 className="q-result-title">{t.resultTitle}</h3>
        <div className="q-rows">
          {row(t.dealA, da, winner === "a")}
          {row(t.dealB, db, winner === "b")}
        </div>
        <p className="q-diff">{differenceLine(t, shown)}</p>
        <div className="q-actions">
          <PrimaryAction onClick={copy}>{t.copyQuote}</PrimaryAction>
          <button type="button" className="ss-secondary" onClick={() => { setValues(EMPTY); setComparePressed(false); setCopied(""); }}>{t.reset}</button>
        </div>
        {copied === "ok" ? <p className="q-copied" role="status">{t.copied}</p> : null}
        {copied === "fail" ? <p className="q-error" role="status">{t.copyFailed}</p> : null}
      </div>
    );
  }

  const ready = Boolean(computed);
  return (
    <div className="q-tool-card" data-capability="quote-compare" data-operation="formula" data-action="quote-compare" data-state={state}>
      <ToolFrame id="quote-calculator" label={t.toolLabel} state={state} error={errorCode} className="q-tool">
        <div className="q-deals">
          {column("a", t.dealA)}
          {column("b", t.dealB)}
        </div>
        <div className="q-footer">
          <PrimaryAction type="button" data-jtbd-action="quote-compare" onClick={() => { setComparePressed(true); setCopied(""); if (shown) settle(); else if (!a.filled && !b.filled) { setValues(EXAMPLE); } }}>
            {t.compare}
          </PrimaryAction>
          {comparePressed && !ready ? <p className="q-fill-hint" role="status">{t.fillBoth}</p> : null}
        </div>
        {result}
      </ToolFrame>
      {/* The advanced fold and the worked example sit below the tool's first screen: the frame itself asks for six decisions. */}
      <div className="q-tool-extras">
        {(() => {
          // Posting fee and license months sit behind one "More options".
          const moreNeeded = comparePressed && (["a_posting_fee", "a_months", "b_posting_fee", "b_months"] as const).some((k) => errors[k]);
          return (
            <details
              className="ss-tool-more q-more"
              open={moreOpen || moreNeeded}
              onToggle={(e) => setMoreOpen((e.target as HTMLDetailsElement).open)}
            >
              <summary>{t.moreOptions}</summary>
              {moreOpen || moreNeeded ? (
                <Fields columns={2}>
                  {/* The fee field is idle (not added) while the brand posts. */}
                  {numberInput("a_posting_fee", t.postingFeeA, t.postingFeeHint, values.a_posting !== "1")}
                  {numberInput("a_months", t.monthsA, "e.g. 12")}
                  {numberInput("b_posting_fee", t.postingFeeB, t.postingFeeHint, values.b_posting !== "1")}
                  {numberInput("b_months", t.monthsB, "e.g. 12")}
                </Fields>
              ) : null}
            </details>
          );
        })()}
        <details className="ss-tool-more q-example">
          <summary>{t.exampleTitle}</summary>
          <p className="q-example-text">{t.dealA}: {t.exampleA}. {t.dealB}: {t.exampleB}.</p>
          <button type="button" className="ss-secondary" onClick={() => { setValues(EXAMPLE); setComparePressed(true); }}>{t.loadExample}</button>
        </details>
      </div>
    </div>
  );
}

function differenceLine(t: UiStrings, c: Computed) {
  if (c.winner === null) return t.sameRate;
  return formatMessage(t.morePerVideo, { winner: c.winner === "a" ? t.dealA : t.dealB, amount: money(Math.abs(c.gap)) });
}
