// What bcrypt reads of the bytes it is given, and what the libraries around it do with the rest. No dependencies.
export const MOST = 72;

// long: what happens above 72 bytes; a number: cut, but refused from that size on. nul: what happens with a zero byte. save: a new hash. check: a login against a hash.
const P = (id, name, save, check) => ({ id, name, save: { long: save[0], nul: save[1] }, check: { long: check[0], nul: check[1] } });
export const PROGRAMS = [
  P("php", "PHP password_hash", ["cut", "refuse"], ["cut", "stop"]),
  P("node", "Node.js bcrypt", ["cut", "read"], ["cut", "read"]),
  P("bcryptjs", "Node.js bcryptjs", ["cut", "read"], ["cut", "read"]),
  P("python5", "Python bcrypt 5", ["refuse", "read"], ["refuse", "read"]),
  P("python4", "Python bcrypt 4", ["cut", "read"], ["cut", "read"]),
  P("go", "Go x/crypto", ["refuse", "read"], ["cut", "read"]),
  P("ruby", "Ruby bcrypt", ["cut", "refuse first"], ["cut", "refuse first"]),
  P("java", "Java jBCrypt", ["cut", "read"], ["cut", "read"]),
  P("rust", "Rust bcrypt", ["cut", "read"], ["cut", "read"]),
  P("pgcrypto", "PostgreSQL crypt()", ["cut", "never"], ["cut", "never"]),
  P("htpasswd", "Apache htpasswd", [256, "never"], [256, "never"]),
];

const zero = (b) => { const i = b.indexOf(0); return i < 0 ? Infinity : i; };
export function refuses(rule, bytes) {
  if (bytes.length >= (rule.long === "refuse" ? MOST + 1 : rule.long === "cut" ? Infinity : rule.long)) return "long";
  if ((rule.nul === "refuse" || rule.nul === "never") && zero(bytes) < Infinity) return "nul";
  if (rule.nul === "refuse first" && zero(bytes) < MOST) return "nul";
  return null;
}
/** How many bytes from the start are read. */
export const reads = (rule, bytes) => Math.min(bytes.length, MOST, rule.nul === "stop" ? zero(bytes) : Infinity);
/** The 72 bytes that bcrypt works with: a zero byte is added at the end, then it starts again from the front. */
function key(rule, bytes) {
  const b = [...bytes.slice(0, rule.nul === "stop" ? Math.min(zero(bytes), bytes.length) : bytes.length), 0];
  return Array.from({ length: MOST }, (_, i) => b[i % b.length]).join();
}
/** Does `tried` open an account whose hash was made from `stored`? own: hash from this library. old: hash from one that cuts. */
export function login(p, stored, tried) {
  const no = refuses(p.check, tried), against = (rule) => (no ? "refuse" : key(rule, stored) === key(p.check, tried) ? "yes" : "no");
  return { own: refuses(p.save, stored) ? "unmade" : against(p.save), old: against({ long: "cut", nul: "read" }) };
}

const utf8 = (t) => new TextEncoder().encode(t);
export const FIRST = ["none", "hex", "base64", "raw"];
/** What reaches bcrypt: the text itself, or its SHA-256 digest in one of three spellings. */
export async function input(before, password, first = "none") {
  if (first === "none") return { bytes: utf8(before + password), from: utf8(before).length };
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", utf8(before + password)));
  if (first === "raw") return { bytes: d, from: 0 };
  return { bytes: utf8(first === "hex" ? [...d].map((x) => x.toString(16).padStart(2, "0")).join("") : btoa(String.fromCharCode(...d))), from: 0 };
}
/** For every library: is it saved, and how many bytes of the password (or of the digest) does a login look at? */
export function judge({ bytes, from }) {
  const size = bytes.length - from;
  return PROGRAMS.map((p) => {
    const why = refuses(p.save, bytes), stop = refuses(p.check, bytes);
    return { id: p.id, name: p.name, saves: !why, why, checks: !stop, counted: Math.max(0, reads(p.check, bytes) - from), size };
  });
}
