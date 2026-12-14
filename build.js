import { mkdirSync, copyFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
mkdirSync("dist/web", { recursive: true });
for (const file of [
  "LICENSE",
  "001.sql",
  "server.js",
  "db.js",
  "package.json",
  "web/app.js",
  "web/index.html",
  "web/style.css",
  "web/mark.svg",
  "web/modelo.csv",
]) {
  if (file.endsWith(".js")) execFileSync(process.execPath, ["--check", file]);
  copyFileSync(file, "dist/" + file);
}
