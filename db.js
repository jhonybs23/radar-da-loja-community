import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
export function check(
  ok,
  message = "Confira os campos informados.",
  status = 400,
) {
  if (!ok) throw Object.assign(new Error(message), { status });
}
export function open(path) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000");
  if (!db.prepare("PRAGMA user_version").get().user_version)
    db.exec(readFileSync(new URL("./001.sql", import.meta.url), "utf8"));
  check(
    db.prepare("PRAGMA user_version").get().user_version === 1,
    "Versão incompatível",
  );
  return db;
}
function date(v) {
  check(
    typeof v === "string" &&
      /^20\d\d-\d\d-\d\d$/.test(v) &&
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().startsWith(v),
    "Data inválida.",
  );
  return v;
}
function name(v) {
  check(
    typeof v === "string" &&
      /^[\p{L}\d][\p{L}\p{M} .&'_-]{0,47}$/u.test(v.trim()),
    "Use um nome de até 48 caracteres.",
  );
  return v.trim();
}
function id(v) {
  check(/^[1-9]\d{0,8}$/.test(String(v)));
  return Number(v);
}
export function money(v) {
  check(
    typeof v === "string" && /^\d{1,7}([.,]\d{1,2})?$/.test(v),
    "Valor inválido. Exemplo: 125,90",
  );
  const [a, b = ""] = v.split(/[.,]/);
  const cents = Number(a) * 100 + Number(b.padEnd(2, "0"));
  check(cents > 0);
  return cents;
}
function sale(db, p) {
  const values = [date(p.day), id(p.seller), id(p.sector), money(p.amount)];
  if (p.id)
    check(
      db
        .prepare("UPDATE sales SET day=?,seller=?,sector=?,amount=? WHERE id=?")
        .run(...values, id(p.id)).changes,
    );
  else
    db.prepare(
      "INSERT INTO sales(day,seller,sector,amount) VALUES(?,?,?,?)",
    ).run(...values);
}
export function change(db, p) {
  switch (p.action) {
    case "store":
      check(/^#[a-f0-9]{6}$/i.test(p.color));
      return db
        .prepare("UPDATE store SET name=?,color=?")
        .run(name(p.name), p.color);
    case "teams":
    case "sectors":
    case "sellers": {
      const person = p.action === "sellers";
      const values = [name(p.name)];
      if (person) values.push(id(p.team));
      if (p.id)
        check(
          db
            .prepare(
              "UPDATE " +
                p.action +
                " SET name=?" +
                (person ? ",team=?" : "") +
                " WHERE id=?",
            )
            .run(...values, id(p.id)).changes,
        );
      else
        db.prepare(
          "INSERT INTO " +
            p.action +
            "(name" +
            (person ? ",team" : "") +
            ") VALUES(" +
            (person ? "?,?" : "?") +
            ")",
        ).run(...values);
      break;
    }
    case "goal":
      date(p.month + "-01");
      return db
        .prepare("INSERT OR REPLACE INTO goals VALUES(?,?)")
        .run(p.month, money(p.amount));
    case "campaign": {
      const values = [
        name(p.name),
        date(p.start),
        date(p.end),
        money(p.amount),
        p.sector ? id(p.sector) : null,
      ];
      check(p.start <= p.end, "Revise o período.");
      if (p.id)
        check(
          db
            .prepare(
              "UPDATE campaigns SET name=?,start=?,end=?,amount=?,sector=? WHERE id=?",
            )
            .run(...values, id(p.id)).changes,
        );
      else
        db.prepare(
          "INSERT INTO campaigns(name,start,end,amount,sector) VALUES(?,?,?,?,?)",
        ).run(...values);
      break;
    }
    case "sale":
      return sale(db, p);
    case "csv": {
      check(typeof p.csv === "string");
      const [header, ...rows] = p.csv.trim().split(/\r?\n/);
      check(
        header === "data;vendedor;setor;valor" &&
          rows.length &&
          rows.length <= 1000,
        "Use o modelo CSV com 1 a 1000 linhas.",
      );
      db.exec("BEGIN");
      let line = 1;
      try {
        for (const row of rows) {
          line++;
          const cells = row.split(";").map((s) => s.trim());
          check(cells.length === 4);
          const [day, person, area, amount] = cells;
          const seller = db
            .prepare("SELECT id FROM sellers WHERE name=?")
            .get(person)?.id;
          const sector = db
            .prepare("SELECT id FROM sectors WHERE name=?")
            .get(area)?.id;
          sale(db, { day, seller, sector, amount });
        }
        db.exec("COMMIT");
      } catch {
        db.exec("ROLLBACK");
        check(
          false,
          "Linha " +
            line +
            " inválida. Confira data, nomes cadastrados e valor. Nenhuma linha importada.",
        );
      }
      break;
    }
    default:
      check(false);
  }
}
export function report(db, month) {
  date(month + "-01");
  const all = (q) => db.prepare(q).all();
  const days = db
    .prepare(
      "SELECT day,sum(amount) total,count(*) tickets FROM sales WHERE day LIKE ? GROUP BY day ORDER BY day",
    )
    .all(month + "%");
  const total = days.reduce((s, d) => s + d.total, 0),
    tickets = days.reduce((s, d) => s + d.tickets, 0);
  check(Number.isSafeInteger(total));
  return {
    month,
    store: all("SELECT * FROM store")[0],
    days,
    total,
    tickets,
    average: tickets ? Math.round(total / tickets) : 0,
    goal:
      db.prepare("SELECT amount FROM goals WHERE month=?").get(month)?.amount ||
      0,
    teams: all("SELECT * FROM teams"),
    sectors: all("SELECT * FROM sectors"),
    sellers: db
      .prepare(
        "SELECT s.*,coalesce(sum(v.amount),0) total,count(v.id) tickets FROM sellers s LEFT JOIN sales v ON s.id=v.seller AND v.day LIKE ? GROUP BY s.id ORDER BY total DESC,s.name",
      )
      .all(month + "%"),
    campaigns: db
      .prepare(
        "SELECT c.*,coalesce(sum(v.amount),0) total FROM campaigns c LEFT JOIN sales v ON v.day BETWEEN c.start AND c.end AND (c.sector IS NULL OR c.sector=v.sector) WHERE substr(c.start,1,7)<=? AND substr(c.end,1,7)>=? GROUP BY c.id ORDER BY c.start",
      )
      .all(month, month),
    sales: db
      .prepare("SELECT * FROM sales WHERE day LIKE ? ORDER BY day DESC,id DESC")
      .all(month + "%"),
  };
}
export function seed(db, today) {
  db.exec(
    "INSERT INTO teams VALUES(1,'Aurora'),(2,'Horizonte'); INSERT INTO sectors VALUES(1,'Moda'),(2,'Acessórios'),(3,'Calçados');UPDATE store SET name='Loja Exemplo'",
  );
  const people = [
    "Lia Sol",
    "Caio Luz",
    "Eva Mar",
    "Tom Vale",
    "Bia Flor",
    "Leo Reis",
  ];
  people.forEach((name, i) =>
    change(db, { action: "sellers", name, team: (i % 2) + 1 }),
  );
  for (const offset of [-1, 0]) {
    const d = new Date(today);
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + offset);
    const month = d.toISOString().slice(0, 7);
    d.setUTCMonth(d.getUTCMonth() + 1, 0);
    const end = d.toISOString().slice(0, 10);
    change(db, { action: "goal", month, amount: "98000" });
    change(db, {
      action: "campaign",
      name: "Festival de moda",
      start: month + "-01",
      end,
      sector: 1,
      amount: "32000",
    });
    change(db, {
      action: "campaign",
      name: "Passo a passo",
      start: month + "-01",
      end,
      sector: 3,
      amount: "28000",
    });
    for (
      let i = 1;
      i <= (offset ? d.getUTCDate() : Number(today.slice(-2)));
      i++
    )
      for (let j = 0; j < 8 + ((i * 7) % 11); j++)
        sale(db, {
          day: month + "-" + String(i).padStart(2, "0"),
          seller: 1 + ((j + i) % 6),
          sector: 1 + ((j + 2 * i) % 3),
          amount: String(72 + ((i * 37 + j * 59) % 280) + ((j + i) % 6) * 19),
        });
  }
}
