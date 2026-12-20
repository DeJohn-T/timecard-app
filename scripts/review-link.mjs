// Prints a local link to the Time Card page with the development week packed in it.
// Usage: node scripts/review-link.mjs [base]   (base defaults to http://localhost:5009/review.html)
import { pack } from "../src/review/payload.js";
import { DEV_WEEK } from "../src/review/__tests__/devWeek.js";

const base = process.argv[2] || "http://localhost:5009/review.html";
const url = `${base}?w=${pack(DEV_WEEK)}`;
console.log(url);
console.error(`${url.length} characters`);
