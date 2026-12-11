import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="font-serif text-5xl text-ink">This link doesn&apos;t work</h1>
      <p className="mt-4 text-muted">
        The page may have moved, or the settings link belongs to an address that has unsubscribed.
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
