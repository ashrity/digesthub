"use client";

import { useState } from "react";
import Link from "next/link";
import TopicPicker from "./TopicPicker";

interface ManagePanelProps {
  token: string;
  email: string;
  initialTopics: string[];
  initialActive: boolean;
  nextDelivery: string;
}

type Notice = { kind: "ok" | "error"; text: string } | null;

function sameTopics(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((t) => b.includes(t));
}

export default function ManagePanel({ token, email, initialTopics, initialActive, nextDelivery }: ManagePanelProps) {
  const [saved, setSaved] = useState(initialTopics);
  const [topics, setTopics] = useState(initialTopics);
  const [active, setActive] = useState(initialActive);
  const [busy, setBusy] = useState<"save" | "send" | "pause" | "delete" | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleted, setDeleted] = useState(false);

  const dirty = !sameTopics(saved, topics);

  async function call(method: string, path: string, body?: unknown) {
    const res = await fetch(path, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new Error(data?.error || "Something went wrong. Please try again.");
    return data;
  }

  async function run(kind: NonNullable<typeof busy>, action: () => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setNotice(null);
    try {
      await action();
    } catch (error) {
      setNotice({
        kind: "error",
        text: error instanceof TypeError ? "Couldn't reach the server. Try again." : (error as Error).message,
      });
    } finally {
      setBusy(null);
    }
  }

  const save = () =>
    run("save", async () => {
      const data = await call("PATCH", `/api/subscriber/${token}`, { topics });
      setSaved(data.topics);
      setTopics(data.topics);
      setNotice({ kind: "ok", text: "Saved. Your next brief will use these topics." });
    });

  const togglePause = () =>
    run("pause", async () => {
      const data = await call("PATCH", `/api/subscriber/${token}`, { active: !active });
      setActive(data.active);
      setNotice({ kind: "ok", text: data.active ? "Your brief is back on." : "Paused. You won't get briefs until you resume." });
    });

  const sendNow = () =>
    run("send", async () => {
      const data = await call("POST", `/api/subscriber/${token}/send-now`);
      setNotice({
        kind: "ok",
        text: `Sent to ${email}: ${data.storyCount} ${data.storyCount === 1 ? "story" : "stories"} from the last 24 hours.`,
      });
    });

  const unsubscribe = () =>
    run("delete", async () => {
      await call("DELETE", `/api/subscriber/${token}`);
      setDeleted(true);
    });

  if (deleted) {
    return (
      <div className="mx-auto max-w-xl px-5 py-24 text-center">
        <h1 className="font-serif text-5xl text-ink">You&apos;re unsubscribed</h1>
        <p className="mt-4 text-muted">
          {email} has been removed and won&apos;t get any more briefs. You can sign up again any time.
        </p>
        <Link
          href="/"
          className="mt-8 inline-block rounded-xl bg-ink px-5 py-3 font-medium text-paper transition-opacity hover:opacity-90"
        >
          Back to OneDigest
        </Link>
      </div>
    );
  }

  const secondary =
    "rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/40 disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="mx-auto max-w-5xl px-5 pt-6 sm:pt-10">
      <p className="text-sm text-muted">{email}</p>
      <h1 className="mt-2 font-serif text-4xl leading-tight text-ink sm:text-5xl">Your daily brief</h1>

      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-line bg-card p-4">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ${
            active ? "bg-accent-soft text-accent" : "bg-ink/5 text-muted"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${active ? "bg-accent" : "bg-muted"}`} />
          {active ? "On" : "Paused"}
        </span>
        <p className="mr-auto text-sm text-ink">
          {active ? (
            <>
              Next brief: <strong className="font-semibold">{nextDelivery} at 7:00 AM Eastern</strong>
            </>
          ) : (
            "No briefs will be sent until you resume."
          )}
        </p>
        <button type="button" onClick={sendNow} disabled={busy !== null || dirty} className={secondary} title={dirty ? "Save your changes first" : undefined}>
          {busy === "send" ? "Building your brief…" : "Send me one now"}
        </button>
        <button type="button" onClick={togglePause} disabled={busy !== null} className={secondary}>
          {busy === "pause" ? "Saving…" : active ? "Pause" : "Resume"}
        </button>
      </div>

      {busy === "send" && (
        <p className="mt-3 text-sm text-muted" aria-live="polite">
          Reading the last 24 hours for each topic. This can take up to a minute.
        </p>
      )}
      {notice && (
        <p
          role={notice.kind === "error" ? "alert" : "status"}
          className={`mt-3 rounded-xl px-4 py-3 text-sm ${
            notice.kind === "error" ? "bg-accent-soft text-accent" : "bg-ink/5 text-ink"
          }`}
        >
          {notice.text}
        </p>
      )}

      <h2 className="mb-4 mt-10 text-xl font-semibold text-ink">Topics</h2>
      <TopicPicker
        selected={topics}
        onChange={setTopics}
        actions={
          <>
            {dirty && (
              <button type="button" onClick={() => setTopics(saved)} disabled={busy !== null} className={secondary}>
                Undo
              </button>
            )}
            <button
              type="button"
              onClick={save}
              disabled={!dirty || topics.length === 0 || busy !== null}
              className="rounded-xl bg-accent px-5 py-2.5 font-semibold text-accent-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {busy === "save" ? "Saving…" : dirty ? "Save topics" : "Saved"}
            </button>
          </>
        }
      />

      <div className="mb-64 mt-10 border-t border-line pt-6 sm:mb-56">
        {confirmDelete ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-ink">Remove {email} and stop all briefs?</p>
            <button
              type="button"
              onClick={unsubscribe}
              disabled={busy !== null}
              className="rounded-xl bg-ink px-4 py-2.5 text-sm font-medium text-paper transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {busy === "delete" ? "Removing…" : "Yes, unsubscribe"}
            </button>
            <button type="button" onClick={() => setConfirmDelete(false)} disabled={busy !== null} className={secondary}>
              Keep my brief
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="text-sm text-muted underline underline-offset-4 hover:text-ink"
          >
            Unsubscribe
          </button>
        )}
      </div>
    </div>
  );
}
