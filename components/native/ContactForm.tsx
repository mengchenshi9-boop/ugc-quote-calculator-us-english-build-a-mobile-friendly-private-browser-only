"use client";

import { useState, type FormEvent } from "react";
import type { UiStrings } from "../../lib/ui-strings";

type Props = { ui: UiStrings; path: string };

/** The site's contact form: posts to the site's own Worker, and says in its status line whether the message was stored. */
export function ContactForm({ ui, path }: Props) {
  const [status, setStatus] = useState<"" | "sending" | "ok" | "error">("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries()) as Record<string, string>;
    setStatus("sending");
    setError("");
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ path, name: data.name ?? "", email: data.email, message: data.message }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const code = body?.error;
        // The server's own reason decides the line; a 503 not_connected or a 5xx never reads as sent.
        throw new Error(code === "rate_limited" || res.status === 429 ? "rate" : "fail");
      }
      if (!body || body.ok !== true) throw new Error("no_confirm");
      form.reset();
      setStatus("ok");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error && err.message === "rate" ? ui.contactRateLimited : ui.contactFailed);
    }
  }

  const text = status === "sending" ? ui.contactSending : status === "ok" ? ui.contactSent : status === "error" ? error : "";

  return (
    <form className="q-form" data-shipsite-contact onSubmit={submit} noValidate={false}>
      <div>
        <label htmlFor="contact-name">{ui.contactName}</label>
        <input id="contact-name" name="name" type="text" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="contact-email">{ui.contactEmail}</label>
        <input id="contact-email" name="email" type="email" required autoComplete="email" aria-describedby="contact-status" />
      </div>
      <div>
        <label htmlFor="contact-message">{ui.contactMessage}</label>
        <textarea id="contact-message" name="message" required minLength={10} aria-describedby="contact-status" />
      </div>
      <button className="ss-primary" type="submit" aria-busy={status === "sending"}>{status === "sending" ? ui.contactSending : ui.contactSend}</button>
      <p className="q-status" data-kind={status || undefined} data-shipsite-status role="status" aria-live="polite">{text}</p>
      <p className="ss-hint">{ui.contactRetention}</p>
    </form>
  );
}
