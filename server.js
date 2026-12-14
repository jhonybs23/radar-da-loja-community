import { createServer } from "node:http";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { promisify } from "node:util";
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { open, check, report, seed, change } from "./db.js";

const token = () => randomBytes(32).toString("hex");
const digest = (s) => createHash("sha256").update(s).digest("hex");
const derive = (password, salt) =>
  promisify(scrypt)(password, salt, 64, {
    N: 131072,
    r: 8,
    p: 1,
    maxmem: 192 * 1024 * 1024,
  });
function today() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: process.env.TZ || "America/Sao_Paulo",
  }).format(new Date());
}
export function create({
  dir = "data",
  origin = "http://localhost:3000",
  demo = true,
} = {}) {
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const db = open(join(dir, "store.sqlite"));
  const setupPath = join(dir, "setup.txt");
  const empty = () => !db.prepare("SELECT 1 FROM users LIMIT 1").get();
  let code = "";
  if (empty()) {
    code = token();
    writeFileSync(setupPath, code + "\n", { mode: 0o600 });
  } else rmSync(setupPath, { force: true });
  const sessions = new Map();
  const attempts = new Map();
  let busy = false,
    sample,
    sampleDay;
  const secure = origin.startsWith("https:");
  const cookie = (key, age) =>
    "radar=" +
    key +
    "; HttpOnly; SameSite=Strict; Path=/; Max-Age=" +
    age +
    (secure ? "; Secure" : "");
  const server = createServer(async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'",
    );
    const send = (obj, status = 200) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8",
      });
      res.end(JSON.stringify(obj));
    };
    try {
      const assets = {
        "/": ["index.html", "text/html"],
        "/app.js": ["app.js", "text/javascript"],
        "/style.css": ["style.css", "text/css"],
        "/mark.svg": ["mark.svg", "image/svg+xml"],
        "/modelo.csv": ["modelo.csv", "text/csv"],
      };
      if (req.method === "GET" && Object.hasOwn(assets, req.url)) {
        const [file, type] = assets[req.url];
        res.setHeader("Content-Type", type + "; charset=utf-8");
        return res.end(readFileSync(new URL("./web/" + file, import.meta.url)));
      }
      if (req.method === "GET" && req.url === "/health")
        return send({ ok: !!db.prepare("SELECT 1").get() });
      check(req.method === "POST" && req.url === "/api", "Rota inválida.", 404);
      check(
        req.headers.origin === origin &&
          req.headers["content-type"] === "application/json",
        "Origem inválida. Confira ORIGIN.",
        403,
      );
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        check(size <= 262144, "Arquivo muito grande.", 413);
        chunks.push(chunk);
      }
      const p = JSON.parse(Buffer.concat(chunks).toString());
      check(p && typeof p === "object");
      const key = digest(
        req.headers.cookie?.match(/(?:^|; *)radar=([a-f0-9]{64})/)?.[1] || "",
      );
      for (const [k, s] of sessions)
        if (s.end <= Date.now()) sessions.delete(k);
      const user = sessions.get(key);
      const day = today();
      if (p.action === "state")
        return send({ setup: empty(), demo, role: user?.role, today: day });
      if (p.action === "demo" && demo) {
        if (sampleDay !== day) {
          sample?.close();
          sample = open(":memory:");
          seed(sample, day);
          sampleDay = day;
        }
        return send(report(sample, p.month));
      }
      if (p.action === "logout") {
        sessions.delete(key);
        res.setHeader("Set-Cookie", cookie("", 0));
        return send({});
      }
      if (["login", "setup", "viewer", "password"].includes(p.action)) {
        if (p.action === "viewer" || p.action === "password")
          check(user?.role === "admin", "Acesso negado.", 403);
        const addr = req.socket.remoteAddress;
        for (const [k, v] of attempts)
          if (v.end < Date.now()) attempts.delete(k);
        const limit = attempts.get(addr) || {
          count: 0,
          end: Date.now() + 300000,
        };
        check(!busy && limit.count < 10, "Aguarde e tente novamente.", 429);
        limit.count++;
        attempts.set(addr, limit);
        check(
          typeof p.login === "string" && /^[a-z0-9._-]{3,32}$/.test(p.login),
          "Use de 3 a 32 letras minúsculas, números, ponto, hífen ou sublinhado.",
        );
        check(
          typeof p.password === "string" &&
            p.password.trim().length >= 12 &&
            p.password.length <= 128,
          "Use de 12 a 128 caracteres na senha.",
        );
        if (p.action === "setup")
          check(empty() && p.code === code, "Código inválido.", 403);
        busy = true;
        try {
          const row = db
            .prepare("SELECT * FROM users WHERE login=?")
            .get(p.login);
          const salt = p.action === "login" && row ? row.salt : token();
          const hash = await derive(p.password, salt);
          if (p.action === "viewer") {
            check(!row || row.role === "viewer", "Login reservado.");
            db.prepare(
              "INSERT OR REPLACE INTO users VALUES(?,?,?,'viewer')",
            ).run(p.login, salt, hash.toString("hex"));
            for (const [k, v] of sessions)
              if (v.login === p.login) sessions.delete(k);
            attempts.delete(addr);
            return send({});
          }
          if (p.action === "password") {
            check(
              user.login === p.login &&
                typeof p.current === "string" &&
                p.current.length <= 128 &&
                timingSafeEqual(
                  await derive(p.current, row.salt),
                  Buffer.from(row.hash, "hex"),
                ),
              "Senha atual inválida.",
              403,
            );
            db.prepare("UPDATE users SET hash=?,salt=? WHERE login=?").run(
              hash.toString("hex"),
              salt,
              p.login,
            );
            sessions.clear();
          } else if (p.action === "setup") {
            db.prepare("INSERT INTO users VALUES(?,?,?,'admin')").run(
              p.login,
              salt,
              hash.toString("hex"),
            );
            code = "";
            rmSync(setupPath, { force: true });
          } else
            check(
              row && timingSafeEqual(hash, Buffer.from(row.hash, "hex")),
              "Login ou senha inválidos.",
              401,
            );
          attempts.delete(addr);
          const sid = token();
          sessions.delete(key);
          sessions.set(digest(sid), {
            login: p.login,
            role: row?.role || "admin",
            end: Date.now() + 28800000,
          });
          res.setHeader("Set-Cookie", cookie(sid, 28800));
          return send({});
        } finally {
          busy = false;
        }
      }
      check(user, "Sessão expirada. Entre novamente.", 401);
      if (p.action === "report") return send(report(db, p.month));
      check(user.role === "admin", "Somente administradores.", 403);
      if (p.action === "revoke") {
        check(
          db
            .prepare("DELETE FROM users WHERE role='viewer' AND login=?")
            .run(p.login).changes,
          "Leitor não encontrado.",
        );
        for (const [k, v] of sessions)
          if (v.login === p.login) sessions.delete(k);
      } else change(db, p);
      send({});
    } catch (e) {
      if (e.status) return send({ error: e.message }, e.status);
      if (e instanceof SyntaxError || e.errcode % 256 === 19)
        return send({ error: "Dados inválidos ou nome já cadastrado." }, 400);
      send({ error: "Erro interno." }, 500);
    }
  });
  server.requestTimeout = 15000;
  server.on("close", () => {
    db.close();
    sample?.close();
  });
  return server;
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const port = Number(process.env.PORT || 3000);
  const origin = process.env.ORIGIN || "http://localhost:" + port;
  check(new URL(origin).origin === origin, "Confira ORIGIN");
  create({
    origin,
    dir: process.env.DATA_DIR || "data",
    demo: process.env.DEMO !== "false",
  }).listen(port, process.env.HOST || "127.0.0.1", () =>
    console.log("Radar • " + origin),
  );
}
