"use client";

import { useState, type ReactNode } from "react";
import TopicIcon from "./TopicIcon";
import { FEATURED_TOPICS, MAX_TOPICS, customTopicKey, resolveTopic, type Topic } from "@/lib/topics";

interface TopicPickerProps {
  selected: string[];
  onChange: (next: string[]) => void;
  /** Controls shown in the bar docked to the bottom of the screen. */
  actions: ReactNode;
}

function CheckIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 111.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M10 4a1 1 0 011 1v4h4a1 1 0 110 2h-4v4a1 1 0 11-2 0v-4H5a1 1 0 110-2h4V5a1 1 0 011-1z" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
      <path d="M5.3 5.3a1 1 0 011.4 0L10 8.6l3.3-3.3a1 1 0 111.4 1.4L11.4 10l3.3 3.3a1 1 0 01-1.4 1.4L10 11.4l-3.3 3.3a1 1 0 01-1.4-1.4L8.6 10 5.3 6.7a1 1 0 010-1.4z" />
    </svg>
  );
}

export default function TopicPicker({ selected, onChange, actions }: TopicPickerProps) {
  /** The topic whose related suggestions are showing. */
  const [suggestFor, setSuggestFor] = useState<string | null>(null);
  const [custom, setCustom] = useState("");
  const [customError, setCustomError] = useState("");

  const atLimit = selected.length >= MAX_TOPICS;
  const selectedTopics = selected.map(resolveTopic).filter((t): t is Topic => Boolean(t));

  function add(id: string) {
    if (selected.includes(id) || atLimit) return;
    onChange([...selected, id]);
  }

  function remove(id: string) {
    onChange(selected.filter((s) => s !== id));
    if (suggestFor === id) setSuggestFor(null);
  }

  function toggleFeatured(topic: Topic) {
    if (selected.includes(topic.id)) {
      remove(topic.id);
      return;
    }
    if (atLimit) return;
    add(topic.id);
    setSuggestFor(topic.related.length > 0 ? topic.id : null);
  }

  function addCustom(event: React.FormEvent) {
    event.preventDefault();
    const key = customTopicKey(custom);
    if (!key) {
      setCustomError("Type at least two letters.");
      return;
    }
    if (atLimit) {
      setCustomError(`You can follow up to ${MAX_TOPICS} topics.`);
      return;
    }
    if (!selected.some((s) => s.toLowerCase() === key.toLowerCase())) onChange([...selected, key]);
    setCustom("");
    setCustomError("");
  }

  const suggestTopic = suggestFor ? resolveTopic(suggestFor) : null;
  const suggestions = suggestTopic
    ? suggestTopic.related.map(resolveTopic).filter((t): t is Topic => Boolean(t))
    : [];

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {FEATURED_TOPICS.map((topic) => {
          const isOn = selected.includes(topic.id);
          return (
            <button
              key={topic.id}
              type="button"
              aria-pressed={isOn}
              disabled={!isOn && atLimit}
              onClick={() => toggleFeatured(topic)}
              className={`group relative flex flex-col items-start gap-3 rounded-2xl border p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-50 ${
                isOn
                  ? "border-accent bg-accent-soft shadow-sm"
                  : "border-line bg-card hover:-translate-y-0.5 hover:border-ink/30 hover:shadow-sm"
              }`}
            >
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-xl transition-colors ${
                  isOn ? "bg-accent text-accent-ink" : "bg-ink/5 text-ink"
                }`}
              >
                <TopicIcon name={topic.icon} />
              </span>
              <span>
                <span className="block font-semibold leading-snug text-ink">{topic.label}</span>
                <span className="mt-1 block text-sm leading-snug text-muted">{topic.blurb}</span>
              </span>
              {isOn && (
                <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-accent text-accent-ink">
                  <CheckIcon />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <form onSubmit={addCustom} className="mt-8 rounded-2xl border border-dashed border-line p-4 sm:p-5">
        <label htmlFor="custom-topic" className="block font-semibold text-ink">
          Something more specific?
        </label>
        <p className="mt-1 text-sm text-muted">
          Add a brand, a team, a company or anything else you want news about, like Porsche or Nvidia.
        </p>
        <div className="mt-3 flex gap-2">
          <input
            id="custom-topic"
            type="text"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              setCustomError("");
            }}
            maxLength={40}
            placeholder="Add your own topic"
            className="min-w-0 flex-1 rounded-xl border border-line bg-card px-4 py-2.5 text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-xl border border-ink/20 bg-card px-4 py-2.5 font-medium text-ink transition-colors hover:border-ink/50"
          >
            Add
          </button>
        </div>
        {customError && (
          <p role="alert" className="mt-2 text-sm text-accent">
            {customError}
          </p>
        )}
      </form>

      {/* Docked to the bottom: related suggestions, current picks, and the page's actions. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-5">
        <div className="pointer-events-auto mx-auto flex max-w-3xl flex-col gap-2">
          {suggestTopic && suggestions.length > 0 && (
            <section
              key={suggestTopic.id}
              aria-label={`Topics related to ${suggestTopic.label}`}
              className="animate-rise rounded-2xl border border-accent/40 bg-card p-4 shadow-xl shadow-black/10"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-ink">
                  <span className="font-semibold">{suggestTopic.label} added.</span>{" "}
                  <span className="text-muted">People who follow it often add these too:</span>
                </p>
                <button
                  type="button"
                  onClick={() => setSuggestFor(null)}
                  aria-label="Close suggestions"
                  className="-mr-1 -mt-1 rounded-lg p-1.5 text-muted transition-colors hover:bg-ink/5 hover:text-ink"
                >
                  <CloseIcon />
                </button>
              </div>
              <div className="-mx-4 mt-3 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                {suggestions.map((topic) => {
                  const isOn = selected.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      aria-pressed={isOn}
                      disabled={!isOn && atLimit}
                      onClick={() => (isOn ? remove(topic.id) : add(topic.id))}
                      className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                        isOn
                          ? "border-accent bg-accent text-accent-ink"
                          : "border-line bg-paper text-ink hover:border-accent hover:text-accent"
                      }`}
                    >
                      {isOn ? <CheckIcon /> : <PlusIcon />}
                      {topic.label}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          <div className="rounded-2xl border border-line bg-card/95 p-3 shadow-xl shadow-black/10 backdrop-blur sm:p-4">
            {selectedTopics.length > 0 && (
              <ul aria-label="Your topics" className="mb-3 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
                {selectedTopics.map((topic) => (
                  <li key={topic.id}>
                    <button
                      type="button"
                      onClick={() => remove(topic.id)}
                      aria-label={`Remove ${topic.label}`}
                      className="flex items-center gap-1 rounded-full bg-ink/5 py-1 pl-3 pr-2 text-sm text-ink transition-colors hover:bg-ink/10"
                    >
                      {topic.label}
                      <span className="text-muted">
                        <CloseIcon />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted" aria-live="polite">
                {selected.length === 0
                  ? "Pick at least one topic"
                  : `${selected.length} of ${MAX_TOPICS} topics${atLimit ? " (that's the limit)" : ""}`}
              </p>
              <div className="flex items-center gap-2">{actions}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
