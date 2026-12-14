# Operations and recovery

Start with [installation](INSTALLATION.md). Keep the default loopback binding. Before any network exposure complete setup locally, disable demo if unnecessary, configure a TLS reverse proxy, set the matching HTTPS ORIGIN, enforce independent rate limits and restrict access to intended staff. The process sees the proxy address for throttling. Use one replica, a local volume and restricted OS accounts. Monitor /health and disk space. Plan downtime for changes.

## Offline backup

Stop all writers. With native Node, stop the process and copy the entire data directory to a new, access-controlled directory outside the checkout. With Compose, after setup, use a fresh destination for each backup.

```sh
docker compose stop radar
docker compose cp radar:/data/store.sqlite ../store-backup.sqlite
docker compose start radar
```

The current configuration uses SQLite's default rollback journal. After an abnormal shutdown recover by starting the app and stopping normally before copying. If journal or WAL files persist, preserve the complete directory and investigate before restoring. Encrypt backups, retain multiple generations and rehearse restoration in isolation.

## Restore

Stop the app. Preserve a separate snapshot of the current data first. For native Node copy the backup to a fresh DATA_DIR as store.sqlite with owner-only access. Start the matching application version. For Compose, from the project root with the service stopped and a known good backup, run the following in a POSIX shell. The helper uses the same volume and non-root user.

```sh
docker compose run --rm --no-deps -T radar sh -ec 'umask 077; cat > /data/restore.tmp; test -s /data/restore.tmp; mv /data/restore.tmp /data/store.sqlite' < ../store-backup.sqlite
docker compose start radar
```

Verify login, a known month's totals and recent tickets before reopening access. A restore also restores passwords and reader permissions. Revoke obsolete access again. For upgrades back up first, review schema changes, then rebuild. To roll back use the prior build with its matching backup. Do not downgrade a migrated database in place.
