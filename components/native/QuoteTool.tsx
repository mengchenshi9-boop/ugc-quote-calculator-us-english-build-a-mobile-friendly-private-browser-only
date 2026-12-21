"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Fields, Field, PrimaryAction, ToolFrame } from "../Layout";
import { formatMessage, formatPrice, type UiStrings } from "../../lib/ui-strings";

type DealKey = "a_videos" | "a_price" | "a_posting" | "a_posting_fee" | "a_months" | "b_videos" | "b_price" | "b_posting" | "b_posting_fee" | "b_months";
type Values = Record<DealKey, string>;

const EMPTY: Values = {
  a_videos: "", a_price: "", a_posting: "0", a_posting_fee: "0", a_months: "",
  b_videos: "", b_price: "", b_posting: "0", b_posting_fee: "0", b_months: "",
};

const EXAMPLE: Values = {
  ...EMPTY, a_videos: "3", a_price: "450", a_months: "12", b_videos: "2", b_price: "400", b_posting: "1", b_posting_fee: "100", b_months: "6",
};

const RANGE_LOW = 90;
const RANGE_HIGH = 300;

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
  if (!videosRaw && !priceRaw && !monthsRaw) return { filled: false, errors: {} };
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
  // comparePressed shows the result of a valid comparison; submitted shows the whole form's
  // messages after a Compare press on an incomplete form; touched holds each field a visitor
  // has edited, so a message never fires on a form that is still being filled.
  const [comparePressed, setComparePressed] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<DealKey, true>>>({});
  const [copied, setCopied] = useState<"" | "ok" | "fail">("");
  const resultRef = useRef<HTMLDivElement>(null);

  const a = dealOf(values, "a", t);
  const b = dealOf(values, "b", t);
  const allErrors = { ...a.errors, ...b.errors };
  // A deal left wholly blank is incomplete too: after a Compare press its empty fields get their message.
  const required: Record<"a" | "b", [DealKey, DealKey, DealKey]> = {
    a: ["a_videos", "a_price", "a_months"], b: ["b_videos", "b_price", "b_months"],
  };
  const messages = [t.errVideos, t.errMoney, t.errMonths];
  if (submitted) {
    for (const side of ["a", "b"] as const) {
      if (!(side === "a" ? a : b).filled) required[side].forEach((k, i) => { allErrors[k] = messages[i]; });
    }
  }
  const hasErrors = Object.keys(allErrors).length > 0;
  // A message is shown only for a field the visitor edited and left invalid, or for every
  // invalid field once they pressed Compare on an incomplete form.
  const errors: Partial<Record<DealKey, string>> = {};
  for (const k of Object.keys(allErrors) as DealKey[]) {
    if (submitted || touched[k]) errors[k] = allErrors[k];
  }
  const computed: Computed | null = a.deal && b.deal
    ? (() => {
        const gap = b.deal.rate - a.deal.rate;
        const winner: Computed["winner"] = Math.abs(gap) < 0.005 ? null : gap > 0 ? "b" : "a";
        return { a: a.deal, b: b.deal, gap, winner };
      })()
    : null;

  // One deal alone is not a comparison and not a mistake: the result waits.
  // The answer arrives when the visitor presses Compare, never before.
  const shown = computed && comparePressed ? computed : null;
  const showError = submitted && hasErrors;
  const state = showError ? "error" : shown ? "success" : "idle";
  const errorCode = showError ? "invalid_input" : undefined;

  useEffect(() => {
    if (shown && resultRef.current) resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [comparePressed, Boolean(shown)]);

  const set = (k: DealKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const next = { ...values, [k]: e.target.value };
    setValues(next);
    setTouched((s) => ({ ...s, [k]: true }));
    setComparePressed(false);
    setCopied("");
    // An edit that makes both deals valid ends the whole form's message.
    // Any edit after a failed Compare drops the form's error state; a touched field keeps its own message.
    setSubmitted(false);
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
        {/* The fee field is always in the form; it is idle (not added) while the brand posts. */}
        {numberInput(`${side}_posting_fee`, side === "a" ? t.postingFeeA : t.postingFeeB, t.postingFeeHint, values[`${side}_posting`] !== "1")}
        {numberInput(`${side}_months`, side === "a" ? t.monthsA : t.monthsB, "e.g. 12")}
      </Fields>
    </fieldset>
  );

  const rangePos = (rate: number) => (rate < RANGE_LOW ? t.rangeBelow : rate > RANGE_HIGH ? t.rangeAbove : t.rangeWithin);
  const pct = (rate: number) => Math.max(0, Math.min(100, ((rate - RANGE_LOW) / (RANGE_HIGH - RANGE_LOW)) * 100));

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
    const row = (name: string, d: Deal, wins: boolean, low: boolean, label: string) => (
      <div className={`q-row${wins ? " q-wins" : ""}`}>
        <div className="q-row-head"><span className="q-name">{name}</span><span className="q-total">{money(d.total)}<small>{t.total}</small></span></div>
        <p className="q-rate"><span className={wins ? "hl" : undefined}>{money(d.rate)}</span> {t.ratePerVideo}</p>
        <p className="q-meta">{formatMessage(t.rights, { months: d.months})} · {d.creatorPosts ? formatMessage(t.postsLineCreator, { fee: money(d.fee) }) : t.postsLineBrand}</p>
        <div className="q-range" role="img" aria-label={`${label}: ${money(d.rate)} ${rangePos(d.rate)}`}>
          <span className="q-track" />
          <span className={`q-marker${low ? " q-marker-a" : ""}`} style={{ left: `${pct(d.rate)}%` }} />
        </div>
        <p className="q-range-read">{money(d.rate)} {rangePos(d.rate)}</p>
      </div>
    );
    result = (
      <div className="q-result" ref={resultRef} data-tool-output="" aria-live="polite">
        <h3 className="q-result-title">{t.resultTitle}</h3>
        <div className="q-rows">
          {row(t.dealA, da, winner === "a", true, t.dealA)}
          {row(t.dealB, db, winner === "b", false, t.dealB)}
        </div>
        <p className="q-scale"><span>{money(RANGE_LOW)}</span><span>{money(RANGE_HIGH)}</span></p>
        <p className="q-diff">{differenceLine(t, shown)}</p>
        <div className="q-actions">
          <PrimaryAction onClick={copy}>{t.copyQuote}</PrimaryAction>
          <button type="button" className="ss-secondary" onClick={() => { setValues(EMPTY); setComparePressed(false); setSubmitted(false); setTouched({}); setCopied(""); }}>{t.reset}</button>
        </div>
        {copied === "ok" ? <p className="q-copied" role="status">{t.copied}</p> : null}
        {copied === "fail" ? <p className="q-error" role="status">{t.copyFailed}</p> : null}
      </div>
    );
  }

  // Compare is always usable: with two valid deals it shows the result, otherwise the messages.
  const compare = () => {
    if (computed) {
      setSubmitted(false);
      setComparePressed(true);
      if (resultRef.current) resultRef.current.focus?.();
    } else {
      setComparePressed(false);
      setSubmitted(true);
    }
  };
  return (
    <div data-capability="quote-compare" data-operation="formula" data-state={state}>
      <ToolFrame id="quote-calculator" label={t.toolLabel} state={state} error={errorCode} className="q-tool">
        <div className="q-deals">
          {column("a", t.dealA)}
          {column("b", t.dealB)}
        </div>
        <div className="q-footer">
          <PrimaryAction onClick={compare}>{t.compare}</PrimaryAction>
          <details className="ss-tool-more q-example">
            <summary>{t.exampleTitle}</summary>
            <p className="q-example-text">{t.dealA}: {t.exampleA}. {t.dealB}: {t.exampleB}.</p>
            <button type="button" className="ss-secondary" onClick={() => { setValues(EXAMPLE); setComparePressed(true); setSubmitted(false); setTouched({}); setCopied(""); }}>{t.loadExample}</button>
          </details>
        </div>
        {result}
      </ToolFrame>
    </div>
  );
}

function differenceLine(t: UiStrings, c: Computed) {
  if (c.winner === null) return t.sameRate;
  return formatMessage(t.morePerVideo, { winner: c.winner === "a" ? t.dealA : t.dealB, amount: money(Math.abs(c.gap)) });
}
