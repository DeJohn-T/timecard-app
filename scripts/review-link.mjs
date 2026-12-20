// Prints a local link to the Time Card page with the development week packed in it.
// Usage: node scripts/review-link.mjs [base] [--hash]
//   base defaults to http://localhost:5009/review.html; --hash puts the week in the fragment (#w=...)
//   instead of the query (?w=...). The page reads either.
import { pack } from "../src/review/payload.js";
import { DEV_WEEK } from "../src/review/__tests__/devWeek.js";

const args = process.argv.slice(2);
const base = args.find((a) => !a.startsWith("--")) || "http://localhost:5009/review.html";
const url = `${base}${args.includes("--hash") ? "#" : "?"}w=${pack(DEV_WEEK)}`;
console.log(url);
console.error(`${url.length} characters`);
