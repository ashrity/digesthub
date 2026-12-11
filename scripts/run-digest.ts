// Runs the daily job once from the command line: `npm run digest:run`.
import "dotenv/config";

async function main() {
  const { runDailyDigest } = await import("../src/lib/digest");
  const result = await runDailyDigest();
  console.log(result);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
