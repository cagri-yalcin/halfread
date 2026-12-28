import { MOST, input, judge } from "./bcrypt.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const TRY = {
  start: ["40213778:maximilian.featherstonehaugh-wright@accounts.northwind.example:", "correct horse", "none"],
  long: ["", "It was a dark and stormy night, and nobody could remember the long password that I had chosen", "none"],
  emoji: ["", "👩‍💻🔑👩‍💻🔑👩‍💻🔑👩‍💻🔑👩‍💻🔑 ok", "none"],
  zero: ["", "", "raw"],
  good: ["40213778:maximilian.featherstonehaugh-wright@accounts.northwind.example:", "correct horse", "base64"],
};
const letters = (t) => [...new Intl.Segmenter("en").segment(t)].map((x) => x.segment);
const size = (t) => new TextEncoder().encode(t).length;

/** One tile for each letter, or for each byte of a raw digest. */
function tiles(before, password, first, bytes) {
  const list = [];
  let at = 0;
  const add = (text, wide, kind) => {
    const read = Math.max(0, Math.min(wide, MOST - at));
    list.push(el("span", { className: `t ${kind}${read === wide ? "" : read ? " part" : " off"}`, textContent: text === " " ? "\u00a0" : text }));
    at += wide;
    if (at >= MOST && at - wide < MOST) list.push(el("i", { textContent: `${MOST} bytes` }));
  };
  if (first === "raw") for (const b of bytes) add(b.toString(16).padStart(2, "0"), 1, b ? "p" : "p zero");
  else if (first !== "none") for (const c of new TextDecoder().decode(bytes)) add(c, 1, "p");
  else { for (const c of letters(before)) add(c, size(c), "b"); for (const c of letters(password)) add(c, size(c), "p"); }
  return list.slice(0, 400);
}

let turn = 0;
async function go() {
  const mine = ++turn, before = $("before").value, password = $("password").value, first = $("first").value;
  const got = await input(before, password, first);
  if (mine !== turn) return;
  const { bytes, from } = got, n = bytes.length - from, left = Math.max(0, Math.min(n, MOST - from)), rows = judge(got);
  const nul = bytes.indexOf(0), what = first === "none" ? "password" : "digest";
  $("tape").replaceChildren(...tiles(before, password, first, bytes));
  $("answer").textContent = !n ? "Type a password." : nul >= 0 ? `Byte ${nul + 1} of the ${what} is zero. Not everyone gets past it.` : !left ? "Any password opens this account." : left < n ? `Only ${left} of the ${n} password bytes count.` : first === "none" ? "The whole password counts." : "The whole digest counts, so the whole password does.";
  $("why").textContent = !n ? "" : nul >= 0 ? "PHP and Ruby refuse to save it, so this user cannot choose this password. A login in PHP looks only at the bytes before the zero."
    : !left ? `${from} bytes stand before the password, and bcrypt reads ${MOST}. It never sees the password at all.`
    : left < n ? (from ? `${from} bytes stand before the password, so ${left} ${left === 1 ? "is" : "are"} left for it. Everything behind that may be wrong.` : `It has ${n} bytes, and bcrypt reads ${MOST}. A login works with anything behind that. Somebody still has to know the first ${MOST}.`)
    : first === "none" ? `${bytes.length} bytes go in, ${MOST - bytes.length} more would fit.${from ? " A longer name could use them up." : ""}` : `However long the name and the password are, ${bytes.length} bytes go in.${first === "raw" ? " But with another password one of them can be zero." : " Use an HMAC with a secret key instead of plain SHA-256."}`;
  $("rows").replaceChildren(...rows.map((r) => {
    const good = r.checks && r.counted === r.size;
    return el("tr", {}, el("th", { scope: "row", textContent: r.name }), el("td", { textContent: r.saves ? "saved" : r.why === "long" ? "refused, too long" : "refused, zero byte", className: r.saves ? "" : "no" }),
      el("td", { className: good ? "" : r.checks ? "bad" : "no", textContent: !n ? "" : !r.checks ? "refused" : !r.counted ? `any ${what} is right` : good ? "looks at all of it" : `looks at ${r.counted} of ${r.size} bytes` }));
  }));
}
/** Looks for a made up password whose digest has a zero byte near the front. */
async function withZero() {
  for (let i = 1; ; i++) { const { bytes } = await input("", `winter-${i}`, "raw"), at = bytes.indexOf(0); if (at >= 0 && at < 4) return `winter-${i}`; }
}
async function use(name) {
  const [before, password, first] = TRY[name];
  $("before").value = before; $("password").value = password || await withZero(); $("first").value = first;
  await go();
}
for (const b of document.querySelectorAll("[data-n]")) b.addEventListener("click", () => use(b.dataset.n));
$("ask").addEventListener("input", go);
$("ask").addEventListener("submit", (e) => e.preventDefault());
use("start");
