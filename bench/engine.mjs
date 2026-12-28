// Random passwords: eleven real programs and this tool have to agree on who gets in.
//   bash bench/setup.sh && node bench/engine.mjs 5000 1 [program ...]
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { PROGRAMS, login } from "../site/bcrypt.js";

const root = join(dirname(fileURLToPath(import.meta.url)), ".."), here = join(root, "bench", "programs"), build = join(root, "build");
const total = Number(process.argv[2] ?? 2000), only = process.argv.slice(4);
let s = Number(process.argv[3] ?? 1) * 2654435761 >>> 0;
const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const pick = (l) => l[Math.floor(rnd() * l.length)], maybe = (p) => rnd() < p, upTo = (n) => Math.floor(rnd() * (n + 1));

const RUN = {
  php: ["php", [join(here, "bcrypt.php")]],
  node: ["node", [join(here, "node.cjs"), join(build, "node/node_modules/bcrypt")]],
  bcryptjs: ["node", [join(here, "node.cjs"), join(build, "node/node_modules/bcryptjs"), "text"]],
  python5: [join(build, "py5/bin/python"), [join(here, "login.py")]],
  python4: [join(build, "py4/bin/python"), [join(here, "login.py")]],
  go: [join(build, "login-go"), []],
  ruby: [process.env.RUBY ?? "ruby", [join(here, "bcrypt.rb")]],
  java: ["java", ["-cp", `/usr/share/java/jbcrypt.jar:${join(build, "java")}`, "Login"]],
  rust: [join(build, "rust/release/rs"), []],
  pgcrypto: ["psql", ["-qAt", "-f", join(here, "pgcrypto.sql")]],
  htpasswd: ["bash", [join(here, "htpasswd.sh")]],
};
const TEXT = new Set(["bcryptjs", "java", "pgcrypto", "htpasswd"]), MANY = { htpasswd: 0.1 };

const LETTERS = ["a", "a", "a", "b", "c", "7", "-", " ", "$", "ş", "ğ", "é", "漢", "🔑"];
const piece = (raw, n, nul) => Buffer.concat(Array.from({ length: n }, () => (maybe(nul) ? Buffer.of(0) : raw ? Buffer.of(1 + upTo(254)) : Buffer.from(pick(LETTERS)))));
const size = () => pick([() => upTo(6), () => upTo(40), () => 60 + upTo(20), () => 70 + upTo(5), () => 72, () => 40 + upTo(120), () => 40 + upTo(260)])();
function pair(raw) {
  const nul = maybe(0.35) ? pick([0.01, 0.03, 0.2]) : 0, a = piece(raw, size(), nul), more = () => piece(raw, 1 + upTo(4), nul);
  // Text has to stay text, so cuts are made between letters.
  const cut = (n) => (raw ? a.subarray(0, n) : Buffer.from([...a.toString()].slice(0, n).join("")));
  const b = pick([
    () => a, () => Buffer.concat([a, more()]), () => cut(upTo(a.length)), () => Buffer.concat([cut(upTo(a.length)), more()]),
    () => Buffer.concat([cut(68 + upTo(8)), more()]), () => Buffer.concat([a, Buffer.of(0), a]), () => Buffer.concat([a, Buffer.of(0), more()]),
    () => Buffer.concat([cut(Math.max(0, a.indexOf(0))), Buffer.of(0), more()]), () => piece(raw, size(), nul),
  ])();
  return maybe(0.5) ? [a, b] : [b, a];
}
const call = (id, list) => {
  const [program, args] = RUN[id], r = spawnSync(program, args, { input: list.join("\n") + "\n", maxBuffer: 1 << 28 });
  const out = r.stdout?.toString().trim().split("\n").map((l) => l.split(" ")) ?? [];
  if (r.status || out.length !== list.length) { console.error(id, r.error ?? r.stderr.toString().slice(-1500)); process.exit(2); }
  return out;
};
let bad = 0;
const hex = (b) => `x${b.toString("hex")}`, sum = { asked: 0, same: 0, wrongIn: 0 };
for (const p of PROGRAMS) {
  if (only.length && !only.includes(p.id)) continue;
  const text = TEXT.has(p.id), n = Math.ceil(total * (MANY[p.id] ?? 1)), cases = [];
  while (cases.length < n) { const c = pair(!text && maybe(0.5)); if (p.save.nul !== "never" || !c.some((x) => x.includes(0))) cases.push(c); }
  const made = spawnSync(join(build, "py4/bin/python"), [join(here, "login.py"), "hash"], { input: cases.map(([a]) => hex(a)).join("\n") + "\n", maxBuffer: 1 << 28 }).stdout.toString().trim().split("\n");
  const said = call(p.id, cases.map(([a, b], i) => `${hex(a)} ${hex(b)} ${made[i]}`));
  let same = 0, wrongIn = 0;
  const wrong = [];
  cases.forEach(([a, b], i) => {
    const mine = login(p, a, b);
    ["own", "old"].forEach((k, j) => { if (mine[k] === said[i][j]) same++; else wrong.push(`${k}: it says ${said[i][j]}, the tool ${mine[k]}  ${a.length} ${hex(a)}  ${b.length} ${hex(b)}`); });
    if (said[i][0] === "yes" && !a.equals(b)) wrongIn++;
  });
  bad += wrong.length; sum.asked += n * 2; sum.same += same; sum.wrongIn += wrongIn;
  console.log(`${p.name.padEnd(20)}${same} of ${n * 2} the same   (a different password got in: ${wrongIn})`);
  for (const w of wrong.sort((x, y) => x.length - y.length).slice(0, Number(process.env.SHOW ?? 4))) console.log("   ", w);
}
console.log(`all: ${sum.same} of ${sum.asked} the same`);
process.exit(bad ? 1 : 0);
