# Security policy

During preview only the latest reviewed revision receives fixes. No external security audit is claimed. Use [private vulnerability reporting](https://github.com/jhonybs23/radar-da-loja-community/security/advisories/new). If unavailable, contact the project owner privately through an established channel. Never open a public issue with sensitive details.

Include version, impact and a minimal fictional example. Exclude secrets, setup codes, DBs and production logs. Maintainers should confirm receipt privately, assess affected versions, test a fix and coordinate disclosure after remediation.

## Operator responsibilities

- Keep the data directory and backups owner-only on encrypted storage. SQLite is unencrypted. Run one instance on a trusted machine. Do not expose setup to the Internet.
- Registration requires a random local code. Passwords use salted scrypt (N=131072, r=8, p=1). Only one derivation flow runs at a time. Ten failed account attempts per peer in five minutes trigger throttling. A successful authentication resets the counter.
- Session identifiers are random, stored as hashes in memory and expire after eight hours. Cookies are HttpOnly and SameSite Strict with Secure on HTTPS. Restart invalidates sessions. Use TLS for remote access. Protect the proxy separately.
- The API checks origin and JSON type, limits request bodies to 256 KiB and enforces roles server-side. All readers see all sales. The public demo uses synthetic records only.
- Revoke departing readers. Change the administrator password after suspected compromise, review backups and restart. There is no built-in reset service, MFA or tamper-proof audit log. Maintain an incident plan and test offline recovery.

See [deployment](docs/DEPLOYMENT.md) and [OWASP password storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
