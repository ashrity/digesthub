"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import TopicPicker from "./TopicPicker";

type Step = "email" | "topics" | "done";

interface Outcome {
  status: "created" | "existing";
  firstDelivery?: string;
  managePath?: string;
  emailSent: boolean;
  emailError?: string | null;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function SignupFlow({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [topics, setTopics] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  function continueToTopics(event: React.FormEvent) {
    event.preventDefault();
    if (!EMAIL_PATTERN.test(email.trim())) {
      setEmailError("That doesn't look like an email address.");
      return;
    }
    setEmailError("");
    setStep("topics");
    window.scrollTo({ top: 0 });
  }

  async function subscribe() {
    if (topics.length === 0 || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), topics }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setSubmitError(data?.error || "Something went wrong. Please try again.");
        return;
      }
      setOutcome(data as Outcome);
      setStep("done");
      window.scrollTo({ top: 0 });
    } catch {
      setSubmitError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "done" && outcome) {
    return (
      <div className="mx-auto max-w-xl px-5 py-16 text-center sm:py-24">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent text-accent-ink">
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-7 w-7" aria-hidden="true">
            <path
              fillRule="evenodd"
              d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z"
              clipRule="evenodd"
            />
          </svg>
        </span>
        {outcome.status === "created" ? (
          <>
            <h1 className="mt-6 font-serif text-5xl leading-tight text-ink">You&apos;re in.</h1>
            <p className="mt-4 text-lg text-muted">
              Your first brief arrives{" "}
              <strong className="font-semibold text-ink">{outcome.firstDelivery} at 7:00 AM Eastern</strong>, then
              every morning after that.
            </p>
            <p className="mt-4 text-muted">
              {outcome.emailSent
                ? `A confirmation is on its way to ${email.trim()}. It has your private link for changing topics.`
                : outcome.emailError
                  ? `You're signed up, but the confirmation email couldn't be sent (${outcome.emailError}). Save the settings link below.`
                  : "You're signed up. Email sending isn't switched on for this server yet, so save the settings link below."}
            </p>
            {outcome.managePath && (
              <Link
                href={outcome.managePath}
                className="mt-8 inline-block rounded-xl bg-ink px-5 py-3 font-medium text-paper transition-opacity hover:opacity-90"
              >
                Review my topics
              </Link>
            )}
          </>
        ) : (
          <>
            <h1 className="mt-6 font-serif text-5xl leading-tight text-ink">You&apos;re already signed up</h1>
            <p className="mt-4 text-lg text-muted">
              {outcome.emailSent
                ? `We sent your settings link to ${email.trim()}. Open it to change your topics.`
                : `${email.trim()} is already receiving the brief. Use the settings link in any brief to change topics.`}
            </p>
          </>
        )}
      </div>
    );
  }

  if (step === "topics") {
    return (
      <div className="mx-auto max-w-5xl px-5 pt-6 sm:pt-10">
        <button
          type="button"
          onClick={() => setStep("email")}
          className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline"
        >
          ← {email.trim()}
        </button>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-5xl">What do you want to hear about?</h1>
        <p className="mb-8 mt-3 max-w-2xl text-lg text-muted">
          Pick a few. When you choose one, we&apos;ll suggest closely related topics you can add with a tap.
        </p>
        <TopicPicker
          selected={topics}
          onChange={setTopics}
          actions={
            <>
              {submitError && (
                <span role="alert" className="hidden text-sm text-accent sm:inline">
                  {submitError}
                </span>
              )}
              <button
                type="button"
                onClick={subscribe}
                disabled={topics.length === 0 || submitting}
                className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                {submitting ? "Signing you up…" : "Start my daily brief"}
              </button>
            </>
          }
        />
        <div className="h-64 sm:h-56" aria-hidden="true" />
        {submitError && (
          <p role="alert" className="fixed inset-x-0 top-0 z-50 bg-accent px-4 py-2 text-center text-sm text-accent-ink sm:hidden">
            {submitError}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <section className="mx-auto max-w-3xl px-5 pb-14 pt-12 text-center sm:pt-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-accent">Every morning at 7:00 AM Eastern</p>
        <h1 className="mt-4 font-serif text-5xl leading-[1.05] text-ink sm:text-7xl">
          The last 24 hours,
          <br />
          <em>only the parts you care about.</em>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-muted">
          Choose your topics. Each morning you get one email that summarizes what&apos;s new in each of them, with a
          link to every source.
        </p>

        <form onSubmit={continueToTopics} noValidate className="mx-auto mt-9 max-w-md">
          <div className="flex flex-col gap-2 rounded-2xl border border-line bg-card p-2 shadow-sm sm:flex-row">
            <label htmlFor="email" className="sr-only">
              Email address
            </label>
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setEmailError("");
              }}
              placeholder="you@example.com"
              aria-invalid={Boolean(emailError)}
              aria-describedby={emailError ? "email-error" : undefined}
              className="min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3 text-ink placeholder:text-muted focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-accent px-5 py-3 font-semibold text-accent-ink transition-opacity hover:opacity-90"
            >
              Choose my topics
            </button>
          </div>
          {emailError ? (
            <p id="email-error" role="alert" className="mt-3 text-sm text-accent">
              {emailError}
            </p>
          ) : (
            <p className="mt-3 text-sm text-muted">Free. No password. Unsubscribe from any email.</p>
          )}
        </form>
      </section>
      {children}
    </>
  );
}
