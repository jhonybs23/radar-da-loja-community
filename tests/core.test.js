import test from "node:test";
import assert from "node:assert/strict";
import { open, change, report, money, seed } from "../db.js";
import { create } from "../server.js";
import { randomBytes } from "node:crypto";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  existsSync,
  copyFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("money is exact and input bounded", () => {
  assert.equal(money("0,29"), 29);
  for (const v of ["1.234", "-1", "0", "1e2", "NaN", "10000000"])
    assert.throws(() => money(v));
});
test("atomic CSV, totals, edit, sector campaigns, boundaries", () => {
  const db = open(":memory:");
  const run = (action, p) => change(db, { action, ...p });
  run("teams", { name: "A" });
  run("sectors", { name: "A" });
  run("sectors", { name: "B" });
  run("sellers", { name: "One", team: 1 });
  run("sellers", { name: "Two", team: 1 });
  const csv =
    "data;vendedor;setor;valor\r\n2026-01-01;One;A;1,23\r\n2026-01-02;Two;B;2.55";
  const get = () => report(db, "2026-01");
  assert.throws(() => run("csv", { csv: csv + "\n2026-02-30;Two;B;12" }));
  assert.equal(get().tickets, 0);
  run("csv", { csv });
  run("campaign", {
    name: "A",
    sector: 1,
    start: "2026-01-01",
    end: "2026-01-02",
    amount: "4",
  });
  run("goal", { month: "2026-01", amount: "10" });
  const result = get();
  assert.deepEqual(
    [
      result.tickets,
      result.total,
      result.average,
      result.goal,
      result.days[0].total,
      result.campaigns[0].total,
      result.sellers[0].name,
    ],
    [2, 378, 189, 1000, 123, 123, "Two"],
  );
  run("sale", { id: 2, seller: 1, sector: 2, day: "2026-02-01", amount: "4" });
  assert.equal(get().total, 123);
  assert.equal(report(db, "2026-02").total, 400);
  assert.throws(() => run("teams", { name: "<a>" }));
  db.close();
});
test("demo handles leap years", () => {
  const db = open(":memory:");
  seed(db, "2024-03-01");
  assert.equal(report(db, "2024-02").days.length, 29);
  db.close();
});
test("first run, access, origin, revocation, persistence and offline restore", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "radar-test-"));
  const origin = "http://localhost:3000";
  const server = create({ dir, origin });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const stop = () =>
    new Promise((r) => {
      server.close(r);
      server.closeAllConnections();
    });
  t.after(async () => {
    if (server.listening) await stop();
    rmSync(dir, { recursive: true, force: true });
  });
  const url = "http://127.0.0.1:" + server.address().port;
  async function post(action, body = {}, cookie = "", site = origin) {
    return fetch(url + "/api", {
      method: "POST",
      headers: { origin: site, cookie, "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...body }),
    });
  }
  const cookie = (r) => r.headers.get("set-cookie").split(";")[0];
  const month = "2026-01";
  const account = { login: "owner", password: randomBytes(20).toString("hex") };
  assert.equal(
    (await post("state", {}, "", "https://example.org")).status,
    403,
  );
  assert.equal((await post("report", { month })).status, 401);
  assert.equal((await post("setup", account)).status, 403);
  const setup = join(dir, "setup.txt");
  const admin = await post("setup", {
    ...account,
    code: readFileSync(setup, "utf8").trim(),
  });
  assert.match(admin.headers.get("set-cookie"), /HttpOnly; SameSite=Strict/);
  assert.ok(!existsSync(setup));
  assert.equal((await post("setup", account)).status, 403);
  assert.equal((await post("teams", { name: "A" }, cookie(admin))).status, 200);
  const reader = { ...account, login: "reader" };
  await post("viewer", reader, cookie(admin));
  const viewer = cookie(await post("login", reader));
  assert.equal((await post("teams", { name: "B" }, viewer)).status, 403);
  assert.equal(
    (await (await post("report", { month }, viewer)).json()).tickets,
    0,
  );
  await post("revoke", { login: "reader" }, cookie(admin));
  assert.equal((await post("report", { month }, viewer)).status, 401);
  await post("logout", {}, cookie(admin));
  assert.equal((await post("report", { month }, cookie(admin))).status, 401);
  await stop();
  const path = join(dir, "store.sqlite");
  assert.ok(!readFileSync(path).includes(account.password));
  copyFileSync(path, join(dir, "restore.sqlite"));
  const db = open(join(dir, "restore.sqlite"));
  assert.equal(report(db, month).teams[0].name, "A");
  db.close();
});
