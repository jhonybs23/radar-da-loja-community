# Installation

Use a clean directory with this repository's files. A current Docker Engine with Compose v2 or Node.js 24.14+ within major 24 is sufficient. Chrome is needed only for browser tests.

## Docker

```sh
docker compose up -d --build
docker compose ps
docker compose exec radar cat /data/setup.txt
```

Open http://localhost:3000 on the same computer. Keep the last command's output private. It is a one-time installation code. The file is recreated on every unconfigured start and removed when the first administrator is saved. Copy the code into **Código de instalação**, choose a lowercase login and a unique passphrase of 12–128 characters. Keep it in your password manager. No automated administrator recovery is included. The named volume persists across ordinary stops. Never remove the volume to upgrade.

## Local Node

From the repository root run `npm start`. No package install is necessary for runtime. In another terminal read `data/setup.txt` using `Get-Content data/setup.txt` in PowerShell or `cat data/setup.txt` on Unix. Follow the same registration flow. For a production directory run `npm run build` then `node dist/server.js` from the project root with environment variables already set. Build copies only runtime files. Stop the first process before starting another.

## First sale

Choose **Administração**. Add a team, a seller assigned to that team and a sector. Set **Meta mensal** and **Identidade da loja**. Choose **＋ Venda**, select a date and enter 125,90. Open **Vendas** to correct the entry. Under **Campanhas**, add a date range and a target. Select a month within that range to inspect progress.

For CSV choose **Vendas → Importar CSV**. Download the template, replace the sample names with exact registered names, and save in UTF-8 with semicolons. Use one ticket per line, no quoted fields, thousands separators or formulas. The first row must be exactly as shown.

```csv
data;vendedor;setor;valor
2026-01-10;Lia Sol;Moda;142,90
```

Limit each file to 1,000 rows and 220,000 bytes in the UI. An invalid row rolls back the whole file. Do not submit a successful file twice. Select the imported month to verify results.

If the browser reports an origin error, check the scheme, hostname and port against ORIGIN. If startup fails, check write access to the data directory, the Node version and port availability. See [operations](DEPLOYMENT.md) before upgrades.
