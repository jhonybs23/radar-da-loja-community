# Architecture and scope

One deployment represents one store. A Node 24 process serves a fixed list of browser files and a same-origin JSON endpoint. There is no runtime npm install, remote font, tracker, cloud identity or outbound application integration. A local SQLite file keeps setup simple for a small team. Synchronous queries and in-memory sessions favor one instance and a modest monthly ledger. Do not run replicas against a shared volume.

## Design decisions

The predecessor separates dashboards, management, authentication and ingestion. The new implementation retains those workflows, the hierarchy of key figures, daily detail and ranking. All source, artwork, fixtures and SQL were written independently. A browser module replaces framework rendering. A first administrator and read-only accounts replace tenant routing. Manual sales and CSV replace automated feeds. The demonstration has a separate, ephemeral database, seeded for this and the preceding month.

## Data flow

1. server.js opens store.sqlite and applies 001.sql in a transaction when user_version is zero. Unknown versions stop startup. Add ordered forward migrations and backup tests before changing the schema.
2. POST /api carries an action. state exposes initialization flags, the local date and current role. demo reads the sample. report requires a session and a YYYY-MM month. Only admins can mutate persistent records. GET /health probes SQLite.
3. db.js validates dates (2000–2099), positive amounts up to 9,999,999.99 BRL, entity IDs and restricted names. SQL values use parameters. Only fixed action names can select tables.
4. web/app.js renders Portuguese forms, rankings, progress and an interactive chart. A sale is one ticket for one person and sector. Revenue is the sum of positive integer cents. Average ticket rounds to the nearest cent, zero when empty. Monthly progress compares revenue with the store target. No target displays a dash. Ranking uses descending revenue then name. Seller names and team membership reflect current assignments.
5. A campaign appears in each overlapping month. It counts its full inclusive date range, optionally filtered by sector. Campaigns may overlap. Never add their totals to calculate store revenue.

## Limits

No returns, tax engine, payroll, currency conversion, customer records or accounting exports. Sales can be corrected in place. No deletion or audit trail for sales. A repeated CSV adds tickets again. Reports include all tickets for the month. Benchmark your workload before using large imports. Sessions and throttling reset on restart.
