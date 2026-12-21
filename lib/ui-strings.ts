// The words the site's own code writes, in every language the site serves.
// Page copy lives in content/*.json; a tool's labels, buttons, states and
// errors come from here, passed by the page as `uiStringsFor(language)`.

/** Every string the site's code uses, in the primary language. */
const primary = {
  toolLabel: "UGC quote calculator",
  dealA: "Deal A",
  dealB: "Deal B",
  videosA: "Videos in deal A",
  videosB: "Videos in deal B",
  priceA: "Price for deal A (USD)",
  priceB: "Price for deal B (USD)",
  postingA: "Who posts deal A",
  postingB: "Who posts deal B",
  brandPosts: "The brand posts",
  creatorPosts: "I post on my account",
  postingFeeA: "My posting fee for deal A (USD)",
  postingFeeB: "My posting fee for deal B (USD)",
  monthsA: "Usage rights for deal A (months)",
  monthsB: "Usage rights for deal B (months)",
  postingFeeHint: "0 if the brand posts",
  postingFeeIdle: "Only if you post",
  compare: "Compare these deals",
  compareHint: "Fill in both deals to compare them",
  resultTitle: "Which deal pays more",
  total: "total",
  ratePerVideo: "per video",
  morePerVideo: "{winner} pays {amount} more per video",
  sameRate: "Both deals pay the same per video",
  rights: "{months} months of usage rights",
  postsLineBrand: "the brand posts",
  postsLineCreator: "you post, with a {fee} posting fee",
  rangeLabel: "Where each rate sits on the public range of {low} to {high} per video",
  rangeBelow: "below the range",
  rangeWithin: "inside the range",
  rangeAbove: "above the range",
  copyQuote: "Copy quote",
  copied: "Quote copied",
  copyFailed: "Could not copy. Select the text and copy it yourself.",
  quoteLine: "{deal}: {videos} videos for {total} ({rate} per video), {rights}, {posts}.",
  quoteFooter: "Rate per video = total / videos. Made with the UGC Quote Calculator.",
  errVideos: "Enter a number between 1 and 100.",
  errMoney: "Enter an amount of $0 or more.",
  errMonths: "Enter a number between 1 and 120.",
  fillBoth: "Fill in both deals to see the comparison.",
  exampleTitle: "Try an example",
  exampleA: "3 videos, $450, brand posts, 12 months",
  exampleB: "2 videos, $400, I post, $100 fee, 6 months",
  loadExample: "Use these deals",
  reset: "Clear both deals",
  menuOpen: "Open menu",
  menuClose: "Close menu",
  skipToContent: "Skip to content",
  backToCalculator: "Back to the calculator",
  contactName: "Your name (optional)",
  contactEmail: "Email for the reply",
  contactMessage: "Your message",
  contactSend: "Send message",
  contactSending: "Sending…",
  contactSent: "Your message was stored. We reply to your email.",
  contactFailed: "Your message was not sent. Check the fields and try again.",
  contactRateLimited: "Too many messages in the last hour. Try again later.",
  contactRetention: "Messages are kept for 12 months, then deleted.",
  invalidEmail: "Enter an email address we can reply to.",
  invalidMessage: "Write at least 10 characters.",
  onThisPage: "On this page",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

const translations: Record<string, Partial<UiStrings>> = {};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots. */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it. */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it. */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
