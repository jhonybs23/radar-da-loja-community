<img src="web/mark.svg" width="58" alt="Radar da Loja">

# Radar da Loja Community Edition

**Open Source Retail Sales Dashboard and Performance Management Platform** · [Português](README.pt-BR.md)

[![Node.js 24](https://img.shields.io/badge/Node.js-24-317344)](https://nodejs.org/en/download)
[![SQLite](https://img.shields.io/badge/database-SQLite-16466d)](https://sqlite.org/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-1264b5)](https://docs.docker.com/compose/)

How much is left to reach the target? Which day brought in the most revenue? Radar gives independent retailers and small sales teams a shared view of tickets, people and campaigns on their own computer.

## Origins in retail

For several months, staff across our stores have used [Radar Indiana](https://radarindiana.com/) daily to track sales and progress toward targets. That experience shaped the Community Edition. The link opens the private system’s sign-in page. To try the Community Edition with fictional data, follow the quick start below.

This independent edition is a pre-release with no verified public adoption yet. The source is available under [AGPL-3.0-only](LICENSE).

![Dashboard with fictional data](docs/dashboard.png)

## Quick start

```sh
docker compose up -d --build
```

Open [localhost:3000](http://localhost:3000) and choose **Explorar demonstração**. Select last month, then tap or tab through the daily bars. This read-only demo uses a separate temporary database. The interface uses Brazilian Portuguese and BRL.

For your own store, exit the demo and retrieve the private setup code with `docker compose exec radar cat /data/setup.txt`. Without Docker use Node 24.14 or later in the 24 series, run `npm start` and read `data/setup.txt`. Keep the administrator password safe.

1. Under **Administração**, add a team, a seller and a sector. Set the monthly goal, store name and accent.
2. Enter one ticket with **＋ Venda** or import a [CSV](web/modelo.csv) with registered names under **Vendas**. Importing twice duplicates sales.
3. Check daily and monthly revenue, average ticket, seller ranking and remaining target. Create date-based campaigns for a sector or the whole store.
4. Create read-only accounts for staff. Only the administrator can change records.

<details><summary>View mobile screenshot</summary>

<img src="docs/mobile.png" width="320" alt="Radar mobile">

</details>

## Maintainer experience

I maintain three live web applications. Operating them informs how I approach data integrity, access control and upgrades in this project.

- [Radar Indiana](https://radarindiana.com/) tracks sales and targets for retail teams.
- [Zelora Agenda](https://zeloraagenda.com/) helps service providers manage appointments and daily operations.
- [Frizzy Barbearia](https://frizzybarbearia.com/) manages bookings and the daily schedule of a barbershop.

These commercial systems have separate, private code and data. Their usage is independent of Community Edition adoption.

## Architecture

```mermaid
flowchart LR
  A[HTML / CSS / JavaScript] -->|JSON| B[Node.js 24]
  B --> C[(SQLite)]
  B --> D[In-memory demo]
```

One store per installation with no production npm packages. [Installation](docs/INSTALLATION.md) · [Architecture](docs/ARCHITECTURE.md) · [Configuration](docs/CONFIGURATION.md) · [Operations and backup](docs/DEPLOYMENT.md)

## Contributing and licensing

To check a change run `npm ci --ignore-scripts`, `npm run lint`, `npm test`, `npm run build` and `npm run test:ui` (Chrome). Use fictional examples only. Use, modification and redistribution are subject to [GNU AGPL version 3 only](LICENSE). If you run a modified version over a network, offer remote users the corresponding source under section 13.

[Contribute](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Security](SECURITY.md) · [Changelog](CHANGELOG.md)
