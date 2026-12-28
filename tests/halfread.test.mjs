import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { PROGRAMS, input, judge, login } from "../site/bcrypt.js";

const p = Object.fromEntries(PROGRAMS.map((x) => [x.id, x])), b = (t) => new TextEncoder().encode(t), A = "a".repeat(72);
const row = async (id, ...a) => judge(await input(...a)).find((r) => r.id === id);

test("what stands behind 72 bytes does not count", () => {
  assert.deepEqual(login(p.node, b(`${A}x`), b(`${A}y`)), { own: "yes", old: "yes" });
  assert.deepEqual(login(p.node, b(A), b(A.slice(1))), { own: "no", old: "no" });
  assert.deepEqual(login(p.python5, b(`${A}x`), b(`${A}y`)), { own: "unmade", old: "refuse" });
  assert.deepEqual(login(p.go, b(`${A}x`), b(`${A}y`)), { own: "unmade", old: "yes" });
  assert.deepEqual(login(p.go, b(A), b(`${A}y`)), { own: "yes", old: "yes" });
  assert.deepEqual(login(p.htpasswd, b("a".repeat(255)), b(A)), { own: "yes", old: "yes" });
  assert.deepEqual(login(p.htpasswd, b("a".repeat(256)), b("a".repeat(256))), { own: "unmade", old: "refuse" });
});

test("a zero byte", () => {
  assert.deepEqual(login(p.php, b("ab"), b("ab\0y")), { own: "yes", old: "yes" });
  assert.deepEqual(login(p.php, b("ab\0x"), b("ab\0y")), { own: "unmade", old: "no" });
  assert.deepEqual(login(p.ruby, b("ab"), b("ab\0y")), { own: "refuse", old: "refuse" });
  assert.deepEqual(login(p.ruby, b(`${A}\0`), b(A)), { own: "yes", old: "yes" });
  assert.deepEqual(login(p.python4, b("ab"), b("ab\0y")), { own: "no", old: "no" });
  assert.deepEqual(login(p.python4, b("ab"), b("ab\0ab")), { own: "yes", old: "yes" });
});

test("something in front of the password", async () => {
  assert.equal((await row("php", A, "secret")).counted, 0);
  assert.equal((await row("php", A.slice(4), "secret")).counted, 4);
  assert.equal((await row("php", A, "secret", "base64")).counted, 44);
  assert.equal((await row("php", A, "secret", "hex")).size, 64);
  assert.equal((await row("php", "", "ş".repeat(37))).counted, 72);
  assert.equal((await row("go", A, "secret")).saves, false);
});

test("the command line", () => {
  const cli = (...a) => spawnSync(process.execPath, [fileURLToPath(new URL("../bin/halfread.mjs", import.meta.url)), ...a], { encoding: "utf8" });
  const cut = cli(A, "secret");
  assert.equal(cut.status, 1);
  assert.match(cut.stdout, /ANY PASSWORD IS RIGHT/);
  assert.equal(cli("secret").status, 0);
  assert.equal(cli("--first", "base64", A, "secret").status, 0);
  assert.equal(JSON.parse(cli("--json", A, "secret").stdout).libraries.length, PROGRAMS.length);
  assert.equal(cli().status, 2);
  assert.equal(cli("--first", "md5", "x").status, 2);
});
