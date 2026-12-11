"use client";

import { useEffect, useRef } from "react";

/**
 * The expandable longer write-up under a story. It opens by itself when the
 * page was reached through a link to this story (from the email).
 */
export default function StoryDetail({ anchor, detail }: { anchor: string; detail: string }) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    function openIfTargeted() {
      if (window.location.hash === `#${anchor}` && ref.current) {
        ref.current.open = true;
        ref.current.closest("article")?.scrollIntoView({ block: "start" });
      }
    }
    openIfTargeted();
    window.addEventListener("hashchange", openIfTargeted);
    return () => window.removeEventListener("hashchange", openIfTargeted);
  }, [anchor]);

  const paragraphs = detail.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

  return (
    <details ref={ref} className="group mt-3 rounded-xl border border-line bg-paper/60 open:bg-paper">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:text-accent [&::-webkit-details-marker]:hidden">
        <svg
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 text-accent transition-transform group-open:rotate-180"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z"
            clipRule="evenodd"
          />
        </svg>
        <span className="group-open:hidden">Read the in-depth version</span>
        <span className="hidden group-open:inline">Hide the in-depth version</span>
      </summary>
      <div className="space-y-3 px-4 pb-4 pt-1 leading-relaxed text-ink/90">
        {paragraphs.map((paragraph, i) => (
          <p key={i}>{paragraph}</p>
        ))}
      </div>
    </details>
  );
}
