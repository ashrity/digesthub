// Builds a brief from live feeds without a database or sending anything, and
// writes it to an HTML file: `npm run digest:preview -- automotive finance crypto`.
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { gatherTopicItems } from "../src/lib/feeds";
import { writeTopicBrief } from "../src/lib/summarize";
import { renderDigestEmail } from "../src/lib/email";
import { resolveTopic } from "../src/lib/topics";
import { dateKeyFor, longDate } from "../src/lib/time";

async function main() {
  const keys = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const outFlag = process.argv.find((a) => a.startsWith("--out="));
  const outFile = outFlag ? outFlag.slice("--out=".length) : "brief-preview.html";
  const now = new Date();

  const briefs = [];
  for (const key of keys.length ? keys : ["automotive"]) {
    const topic = resolveTopic(key);
    if (!topic) {
      console.warn(`Unknown topic: ${key}`);
      continue;
    }
    const items = await gatherTopicItems(topic, now);
    const brief = await writeTopicBrief(topic, items);
    console.log(`${topic.label}: ${items.length} articles in the last 24h, ${brief.stories.length} stories (${brief.writtenBy})`);
    const deep = brief.stories.filter((s) => s.detail).length;
    console.log(`  ${deep} of ${brief.stories.length} stories have an in-depth version`);
    if (process.argv.includes("--print")) console.log(JSON.stringify(brief.stories.slice(0, 2), null, 2));
    briefs.push(brief);
  }

  const email = renderDigestEmail({
    briefs,
    dateLabel: longDate(dateKeyFor(now)),
    manageLink: "http://localhost:3000/manage/preview",
    briefLink: "http://localhost:3000/brief/preview",
  });
  writeFileSync(outFile, email.html);
  console.log(`\n${email.subject}\nWrote ${outFile}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
