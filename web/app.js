const $ = (q) => document.querySelector(q);
const main = $("main"),
  dialog = $("dialog");
let state,
  data,
  month,
  mode,
  page = 0,
  selected,
  timeout;
const fmt = (n) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    n / 100,
  );
const short = (d) => d.split("-").reverse().slice(0, 2).join("/");
const value = (n) => (n / 100).toFixed(2);
const pct = (n, t) => (t ? Math.round((n * 1000) / t) / 10 : 0);
const percent = (n) => n.toLocaleString("pt-BR") + "%";
const byId = (type, id) =>
  data[type].find((r) => r.id === id)?.name || "Loja inteira";
const brand =
  '<div class="brand"><img src="/mark.svg" width="40" alt="">Radar da Loja</div>';
function notice(msg) {
  clearTimeout(timeout);
  const el = $("#notice");
  el.textContent = msg;
  timeout = setTimeout(() => (el.textContent = ""), 5200);
}
async function api(body) {
  const res = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) {
    if (res.status === 401 && body.action !== "login") {
      dialog.close();
      await init();
    }
    throw Error(result.error);
  }
  return result;
}
function field(title, key, type = "text", val = "", extra = "") {
  return `<label>${title}<input required name="${key}" type="${type}" value="${val}" ${extra}></label>`;
}
const password = () =>
  field(
    "Senha · mínimo de 12 caracteres",
    "password",
    "password",
    "",
    'minlength="12" maxlength="128"',
  );
const login = () =>
  field("Usuário", "login", "text", "", 'autocomplete="username"');
function form(action, fields, button = "Salvar") {
  return `<form data-action="${action}">${fields}<output role="alert"></output><button class="primary">${button}</button></form>`;
}
async function init() {
  state = await api({ action: "state" });
  month = state.today.slice(0, 7);
  page = 0;
  selected = null;
  mode = state.role;
  if (mode) return refresh();
  document.documentElement.style.removeProperty("--accent");
  main.innerHTML = `<section class="welcome"><div>${brand}<h1>O ritmo das vendas,<br>dia a dia.</h1><p>Compare resultados, acompanhe metas e veja quem está à frente.</p><small>Community Edition</small></div>
<article><h2>${state.setup ? "Configure sua loja" : "Entre na sua loja"}</h2>
${form(state.setup ? "setup" : "login", (state.setup ? field("Código de instalação", "code", "password") + "<small>Consulte o arquivo setup.txt na pasta de dados.</small>" : "") + login() + password(), state.setup ? "Criar administrador" : "Entrar")}
${state.demo ? '<button id="demo">Explorar demonstração →</button>' : ""}</article></section>`;
}
async function refresh() {
  data = await api({ action: mode === "demo" ? "demo" : "report", month });
  const admin = mode === "admin";
  const pages = [
    "Visão geral",
    "Vendas",
    "Campanhas",
    ...(admin ? ["Administração"] : []),
  ];
  document.documentElement.style.setProperty("--accent", data.store.color);
  main.innerHTML = `<header><div class="wrap top">${brand}<nav>${pages.map((p, i) => `<button data-page="${i}" aria-current="${i === page}">${p}</button>`).join("")}</nav><div class="user"><span>${mode === "demo" ? "Demonstração" : admin ? "Administrador" : "Leitura"}</span><button id="exit">Sair</button></div></div></header>
<div class="wrap"><div class="heading"><div><small class="shop">${data.store.name}</small><h1>${pages[page]}</h1></div><div class="tools"><input aria-label="Mês" type="month" min="2000-01" max="2099-12" value="${month}" id="month">${admin ? '<button class="primary" data-edit="sale">＋ Venda</button>' : ""}</div></div>
${[overview, sales, campaigns, settings][page]()}
<footer>Radar da Loja · <a href="https://github.com/jhonybs23/radar-da-loja-community" rel="noreferrer">Código-fonte · AGPLv3</a> <span>${mode === "demo" ? "Dados fictícios · Somente leitura" : "Valores em reais"}</span></footer></div>`;
  document
    .querySelectorAll("[data-width]")
    .forEach(
      (el) => (el.style.width = Math.min(100, Number(el.dataset.width)) + "%"),
    );
  document
    .querySelectorAll("[data-height]")
    .forEach((el) => (el.style.height = el.dataset.height + "%"));
  if ($("#day"))
    showDay(
      selected ||
        (month === state.today.slice(0, 7)
          ? state.today
          : data.days.at(-1)?.day || month + "-01"),
    );
}
function showDay(day) {
  selected = day;
  const row = data.days.find((r) => r.day === day);
  $("#day").textContent =
    short(day) +
    "   ·   " +
    fmt(row?.total || 0) +
    "   ·   " +
    (row?.tickets || 0) +
    " vendas";
  document
    .querySelectorAll("[data-day]")
    .forEach((el) => el.setAttribute("aria-pressed", day === el.dataset.day));
}
function overview() {
  const { goal, total, tickets, average, sellers, days } = data;
  const progress = pct(total, goal);
  const max = Math.max(1, ...days.map((d) => d.total));
  const length = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(-2)),
    0,
  ).getDate();
  return `<section class="summary">
<div class="target"><div><span>Vendas do mês</span><strong>${fmt(total)}</strong><span>${goal ? "Meta de " + fmt(goal) : "Meta ainda não definida"}</span></div>
<svg viewBox="0 0 120 120" role="img" aria-label="Progresso da meta"><circle cx="60" cy="60" r="50"/><circle cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${Math.min(progress, 100)} 100" transform="rotate(-90 60 60)"/><text x="60" y="65">${goal ? percent(progress) : "—"}</text></svg></div>
<div class="stats">${[
    ["Ticket médio", fmt(average), "por venda"],
    ["Vendas", tickets, days.length + " dias com vendas"],
    [
      "Falta para a meta",
      goal ? fmt(Math.max(goal - total, 0)) : "—",
      goal && total >= goal ? "Meta atingida" : "no mês",
    ],
  ]
    .map(
      ([k, v, h]) => `<div>${k}<strong>${v}</strong><small>${h}</small></div>`,
    )
    .join("")}</div></section>
${!sellers.length && mode === "admin" ? "<p>Comece em Administração. Cadastre uma equipe, um vendedor e um setor antes da primeira venda.</p>" : ""}
<div class="split"><article class="trend"><h2>Vendas por dia</h2><b id="day" aria-live="polite"></b>
<div class="chart">${Array.from({ length }, (_, i) => {
    const day = month + "-" + String(i + 1).padStart(2, "0");
    const amount = days.find((d) => d.day === day)?.total || 0;
    return `<button data-day="${day}" aria-label="${short(day)} · ${fmt(amount)}"><i data-height="${(amount / max) * 100}"></i><small>${i % 5 === 0 ? i + 1 : ""}</small></button>`;
  }).join("")}</div>
<div class="line"><small>Maior dia</small><b>${days.length ? short(days.find((d) => d.total === max).day) + " · " + fmt(max) : "—"}</b></div></article>
<article><h2>Ranking de vendedores</h2>${
    sellers
      .map(
        (s, i) =>
          `<div class="rank"><b>${i + 1}º</b><span class="face">${s.name
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(
              0,
              2,
            )}</span><div>${s.name}<small>${byId("teams", s.team)} · ${s.tickets} vendas</small></div><div>${fmt(s.total)}<div class="track"><i data-width="${pct(s.total, sellers[0].total)}"></i></div></div></div>`,
      )
      .join("") || "Nenhum vendedor."
  }</article></div>
${campaigns(false)}`;
}
function edit(type, id = "", label = "Editar") {
  return mode === "admin"
    ? `<button data-edit="${type}" data-id="${id}">${label}</button>`
    : "";
}
function campaigns(full = true) {
  return `<article><div class="line"><h2>Campanhas do mês</h2>${edit("campaign", "", "＋ Campanha")}</div><div class="grid">${data.campaigns.map((c) => `<section class="campaign"><div class="line"><b>${c.name}</b><strong>${percent(pct(c.total, c.amount))}</strong></div><small>${byId("sectors", c.sector)} · ${short(c.start)} a ${short(c.end)}</small><div class="track"><i data-width="${pct(c.total, c.amount)}"></i></div>${fmt(c.total)} de ${fmt(c.amount)} ${full ? edit("campaign", c.id) : ""}</section>`).join("") || "Nenhuma campanha no período."}</div></article>`;
}
function sales() {
  return `<article><div class="line"><h2>${data.tickets} vendas · ${fmt(data.total)}</h2>${edit("csv", "", "Importar CSV")}</div>
${data.sales.map((s) => `<div class="sale"><time>${short(s.day)}</time><div>${byId("sellers", s.seller)}<small>${byId("sectors", s.sector)}</small></div><b>${fmt(s.amount)}</b>${edit("sale", s.id)}</div>`).join("")}</article>`;
}
const labels = {
  teams: "Equipe",
  sellers: "Vendedor",
  sectors: "Setor",
  sale: "Venda",
  campaign: "Campanha",
  goal: "Meta mensal",
  store: "Identidade da loja",
  csv: "Importar CSV",
  viewer: "Criar leitor ou redefinir senha",
  revoke: "Remover leitor",
  password: "Alterar minha senha",
};
function settings() {
  return `<article><h2>Loja e acesso</h2><div class="tools">${["store", "goal", "viewer", "revoke", "password"].map((k) => edit(k, "", labels[k])).join("")}</div></article>
<div class="grid">${["teams", "sellers", "sectors"].map((k, i) => `<article><div class="line"><h2>${["Equipes", "Vendedores", "Setores"][i]}</h2>${edit(k, "", "Adicionar")}</div>${data[k].map((r) => `<div class="line"><div>${r.name}${r.team ? "<small>" + byId("teams", r.team) + "</small>" : ""}</div>${edit(k, r.id)}</div>`).join("")}</article>`).join("")}</div>`;
}
function modal(action, id) {
  const row =
    (
      data[{ sale: "sales", campaign: "campaigns" }[action] || action] || []
    )?.find?.((s) => s.id === Number(id)) || {};
  const pick = (key, k, optional = false) =>
    `<label>${labels[key]}<select name="${k}" ${optional ? "" : "required"}>${optional ? '<option value="">Loja inteira</option>' : ""}${data[key].map((o) => `<option value="${o.id}" ${row[k] === o.id ? "selected" : ""}>${o.name}</option>`).join("")}</select></label>`;
  if (action === "sale" && (!data.sectors.length || !data.sellers.length))
    return notice("Cadastre equipe, vendedor e setor em Administração.");
  if (action === "sellers" && !data.teams.length)
    return notice("Adicione uma equipe primeiro.");
  const title = field("Nome", "name", "text", row.name || "", 'maxlength="48"');
  const amount = field(
    "Valor em R$",
    "amount",
    "text",
    row.amount ? value(row.amount) : "",
    'inputmode="decimal" placeholder="125,90"',
  );
  const start = month + "-01";
  const content = {
    teams: title,
    sectors: title,
    sellers: title + pick("teams", "team"),
    goal:
      field("Mês", "month", "month", month) +
      field("Meta em R$", "amount", "text", data.goal ? value(data.goal) : ""),
    store:
      field("Nome da loja", "name", "text", data.store.name) +
      field("Cor de destaque", "color", "color", data.store.color),
    sale:
      field(
        "Dia",
        "day",
        "date",
        row.day || (state.today.startsWith(month) ? state.today : start),
      ) +
      pick("sellers", "seller") +
      pick("sectors", "sector") +
      amount,
    campaign:
      title +
      pick("sectors", "sector", true) +
      field("Início", "start", "date", row.start || start) +
      field("Fim", "end", "date", row.end || start) +
      amount,
    csv:
      '<a href="/modelo.csv" download>Baixar modelo</a><small>UTF-8 · até 1.000 linhas. Use nomes já cadastrados. Reimportar soma as vendas novamente.</small>' +
      field("Arquivo CSV", "csv", "file", "", 'accept=".csv"'),
    viewer: login() + password(),
    revoke: login(),
    password:
      login() + field("Senha atual", "current", "password") + password(),
  }[action];
  dialog.innerHTML =
    `<div class="line"><h2>${labels[action]}</h2><button id="close" aria-label="Fechar">×</button></div>` +
    form(
      action,
      content + (id ? `<input type="hidden" name="id" value="${id}">` : ""),
      action === "revoke" ? "Remover" : "Salvar",
    );
  dialog.showModal();
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const p = {
    action: f.dataset.action,
    ...Object.fromEntries(new FormData(f)),
  };
  const button = f.querySelector("button");
  button.disabled = true;
  try {
    if (p.action === "csv") {
      if (p.csv.size > 220000) throw Error("Máximo de 220 KB.");
      p.csv = await p.csv.text();
    }
    await api(p);
    dialog.close();
    if (["login", "setup"].includes(p.action)) return await init();
    if (p.day || p.month || p.start) {
      month = (p.day || p.month || p.start).slice(0, 7);
      selected = p.day;
    }
    if (p.csv) {
      month = p.csv.trim().split(/\r?\n/)[1].trim().slice(0, 7);
      selected = null;
    }
    await refresh();
    notice("Alterações salvas.");
  } catch (err) {
    f.querySelector("output").textContent = err.message;
  } finally {
    button.disabled = false;
  }
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  try {
    if (b.id === "close") dialog.close();
    if (b.id === "demo") {
      mode = "demo";
      await refresh();
    }
    if (b.id === "exit") {
      await api({ action: "logout" });
      await init();
    }
    if (b.dataset.page !== undefined) {
      page = Number(b.dataset.page);
      await refresh();
    }
    if (b.dataset.edit) modal(b.dataset.edit, b.dataset.id);
  } catch (err) {
    notice(err.message);
  }
});
for (const event of ["pointerover", "focusin", "click"])
  document.addEventListener(event, (e) => {
    const b = e.target.closest("[data-day]");
    if (b) showDay(b.dataset.day);
  });
document.addEventListener("change", (e) => {
  if (e.target.id === "month" && e.target.value && e.target.validity.valid) {
    month = e.target.value;
    selected = null;
    refresh().catch((err) => notice(err.message));
  }
});
init().catch((err) => notice(err.message));
