import { chromium } from "playwright-core";
import { mkdtempSync, readFileSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { create } from "../dist/server.js";
import { randomBytes } from "node:crypto";
const dir = mkdtempSync(join(tmpdir(), "radar-ui-"));
const origin = "http://127.0.0.1:34827";
const server = create({ dir, origin }).listen(34827, "127.0.0.1");
let browser;
try {
  browser = await chromium.launch({ channel: "chrome" });
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(origin);
  await p.click("#demo");
  await p.waitForSelector(".rank");
  assert.equal(await p.locator("[data-edit]").count(), 0);
  const month = await p.inputValue("#month");
  const prev = new Date(month + "-01");
  prev.setUTCMonth(prev.getUTCMonth() - 1);
  await p.fill("#month", prev.toISOString().slice(0, 7));
  await p
    .locator('[data-day^="' + prev.toISOString().slice(0, 7) + '"]')
    .first()
    .waitFor();
  await p.click('[data-day$="-05"]');
  assert.match(await p.innerText("#day"), /^05/);
  assert.ok((await p.locator(".chart i").first().boundingBox()).height > 4);
  mkdirSync("docs", { recursive: true });
  for (const width of [1440, 390, 320]) {
    await p.mouse.move(1, 1);
    await p.setViewportSize({ width, height: 950 });
    await p.focus('[data-day$="-05"]');
    assert.ok(
      await p.evaluate(
        () =>
          globalThis.document.documentElement.scrollWidth <=
          globalThis.innerWidth,
      ),
    );
    if (width > 320 && process.env.CAPTURE)
      await p.screenshot({
        path: "docs/" + (width === 390 ? "mobile" : "dashboard") + ".png",
        fullPage: true,
      });
  }
  await p.click("#exit");
  const fill = (key, v) => p.fill("[name=" + key + "]", v);
  const pass = randomBytes(16).toString("hex");
  await fill("code", readFileSync(join(dir, "setup.txt"), "utf8").trim());
  await fill("login", "demo-admin");
  await fill("password", pass);
  await p.click("form button");
  await p.click('[data-page="3"]');
  async function save() {
    await p.click("form button");
    await p.waitForSelector("dialog", { state: "hidden" });
  }
  for (const [k, v] of [
    ["teams", "Equipe A"],
    ["sellers", "Lia Sol"],
    ["sectors", "Moda"],
  ]) {
    await p.click("[data-edit=" + k + "]");
    await fill("name", v);
    await save();
    await p.getByText(v).first().waitFor();
  }
  await p.click("[data-edit=store]");
  await fill("name", "Loja Teste");
  await fill("color", "#275096");
  await save();
  await p.getByText("Loja Teste").waitFor();
  await p.click("[data-edit=goal]");
  await fill("amount", "100");
  await save();
  await p.click('[data-page="2"]');
  await p.click("[data-edit=campaign]");
  await fill("name", "Semana");
  await fill("amount", "71");
  await fill("end", month + "-28");
  await save();
  await p.getByText("Semana").waitFor();
  await p.click("[data-edit=sale]");
  await fill("day", month + "-01");
  await fill("amount", "35,50");
  await save();
  await p.getByText("50%").waitFor();
  await p.click('[data-page="0"]');
  await p.getByText("35,5%").waitFor();
  await p.click('[data-page="1"]');
  await p.click(".sale button");
  await fill("amount", "45,50");
  await save();
  await p.getByText(/45,50/).first().waitFor();
  await p.click("[data-edit=csv]");
  await p.setInputFiles("[name=csv]", "web/modelo.csv");
  await save();
  await p
    .getByText(/142,90/)
    .first()
    .waitFor();
  await p.click("#exit");
  await fill("login", "demo-admin");
  await fill("password", pass);
  await p.click("form button");
  await p.waitForSelector(".rank");
  assert.deepEqual(errors, []);
  console.log(
    "Chrome: chart, month, layout, setup, team, seller, sector, sale, edit, CSV, login OK",
  );
} finally {
  await browser?.close();
  server.close();
  server.closeAllConnections();
  await new Promise((r) => server.once("close", r));
  rmSync(dir, { recursive: true, force: true });
}
