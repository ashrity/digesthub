import SignupFlow from "@/components/SignupFlow";
import TopicIcon from "@/components/TopicIcon";

const STEPS = [
  {
    title: "Pick your topics",
    body: "Cars, markets, AI, sports and more. Choose one and we suggest close relatives, like crypto when you pick finance.",
  },
  {
    title: "We read the last 24 hours",
    body: "Early each morning we gather what trusted outlets published since yesterday and boil each topic down to the stories that matter.",
  },
  {
    title: "One email at 7:00 AM",
    body: "A short summary of every story with links to where it came from, so you can read more or check it yourself.",
  },
];

export default function Home() {
  return (
    <SignupFlow>
      <section className="mx-auto max-w-5xl px-5 pb-16">
        <div className="grid gap-4 sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <div key={step.title} className="rounded-2xl border border-line bg-card p-6">
              <p className="font-serif text-4xl text-accent">{i + 1}</p>
              <h2 className="mt-3 text-lg font-semibold text-ink">{step.title}</h2>
              <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 pb-20">
        <div className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-accent">What lands in your inbox</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-5xl">
              Short enough to finish with your coffee.
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-muted">
              Each topic gets its own section with a handful of stories. Every story says what happened in two or three
              sentences and names its sources, so nothing is taken on faith.
            </p>
          </div>

          {/* An illustration of the email's layout, not real news. */}
          <div className="rounded-2xl border border-line bg-card p-6 shadow-lg shadow-black/5 sm:p-8" aria-label="Example of a morning brief">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">OneDigest · Example</p>
            <p className="mt-2 font-serif text-3xl text-ink">Your morning brief</p>
            <div className="mt-5 border-t-2 border-ink pt-3">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-accent">
                <TopicIcon name="car" className="h-4 w-4" />
                Cars &amp; Automotive
              </p>
              <p className="mt-3 font-semibold text-ink">A new electric sedan is revealed</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                What was announced, the numbers that matter, and when it goes on sale, in a couple of sentences.
              </p>
              <p className="mt-2 text-sm text-muted">
                Sources: <span className="text-accent underline">Outlet one</span>,{" "}
                <span className="text-accent underline">Outlet two</span>
              </p>
            </div>
            <div className="mt-5 border-t-2 border-ink pt-3">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-accent">
                <TopicIcon name="chart" className="h-4 w-4" />
                Crypto
              </p>
              <p className="mt-3 font-semibold text-ink">The day&apos;s biggest market move</p>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                What moved, by how much, and the reason reporters are giving for it.
              </p>
              <p className="mt-2 text-sm text-muted">
                Source: <span className="text-accent underline">Outlet three</span>
              </p>
            </div>
          </div>
        </div>
      </section>
    </SignupFlow>
  );
}
