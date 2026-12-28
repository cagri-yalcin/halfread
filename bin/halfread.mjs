#!/usr/bin/env node
import { parseArgs } from "node:util";
import { FIRST, MOST, input, judge } from "../site/bcrypt.js";

const HELP = `halfread [BEFORE] PASSWORD     how much of it does bcrypt read?

  halfread "a made up password"
  halfread "10482:a.very.long.name@example.com:" "a made up password"

BEFORE is what your code puts in front of the password: a user id, a name, a pepper.
Use a made up password. What you type stays in the history of your shell.

  --first WHAT   your code makes a SHA-256 digest first and hands over: ${FIRST.slice(1).join(", ")}
  --json         print the result as JSON
  --help         show this

Exit code: 0 all of it counts everywhere, 1 it does not, 2 could not run`;

const stop = (why) => { console.error(`halfread: ${why}`); process.exit(2); };
let args;
try { args = parseArgs({ allowPositionals: true, options: { first: { type: "string", default: "none" }, json: { type: "boolean" }, help: { type: "boolean" } } }); } catch (e) { stop(e.message); }
const { values: o, positionals: a } = args;
if (o.help) { console.log(HELP); process.exit(0); }
if (a.length < 1 || a.length > 2) stop("give a password, or what stands before it and a password; --help shows how");
if (!FIRST.includes(o.first)) stop(`--first takes ${FIRST.slice(1).join(", ")}`);
const [before, password] = a.length === 2 ? a : ["", a[0]];
if (!password) stop("the password is empty");
const got = await input(before, password, o.first), rows = judge(got), what = o.first === "none" ? "password" : "digest";
const all = rows.every((r) => r.saves && r.checks && r.counted === r.size);
if (o.json) console.log(JSON.stringify({ bytes: got.bytes.length, before: got.from, most: MOST, libraries: rows }, null, 2));
else {
  console.log(`${got.bytes.length} bytes go into bcrypt${got.from ? `, ${got.from} of them stand before the password` : ""}. It reads ${MOST} at most.\n`);
  const say = (r) => (!r.checks ? "refuses it" : r.counted === 0 ? "ANY PASSWORD IS RIGHT" : r.counted < r.size ? `looks at ${r.counted} of ${r.size} bytes of the ${what}` : `looks at the whole ${what}`);
  console.log(`  ${"".padEnd(21)}${"new password".padEnd(22)}login against a hash`);
  for (const r of rows) console.log(`  ${r.name.padEnd(21)}${(r.saves ? "saved" : `refused (${r.why === "long" ? "too long" : "zero byte"})`).padEnd(22)}${say(r)}`);
}
process.exitCode = all ? 0 : 1;
