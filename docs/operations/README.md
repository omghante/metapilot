# Operations & Production Manuals Directory

Welcome to the **Operations & Runbooks** section of the MetaPilot documentation. This section covers production deployment, performance tuning, system monitoring, disaster recovery, and operational runbooks.

## Operational Manuals

- **[Production Deployment](operations/deployment.md)**: Render / Docker / Systemd deployment configurations.
- **[Performance Tuning](operations/performance.md)**: Database indexing, query optimizations, Celery worker concurrency, and caching.
- **[System Monitoring](operations/monitoring.md)**: Health checks, logging, error tracking, and Celery Flower setup.
- **[Backup & Recovery](operations/backup-recovery.md)**: Database backup procedures, disaster recovery, and key backup policies.
- **[Horizontal Scaling Guide](operations/scaling.md)**: Scaling Daphne nodes, Redis Channel Layer, and PostgreSQL connection pooling.

---

## Production Runbooks (`docs/operations/runbooks/`)

- **[Runbooks Index](operations/runbooks/README.md)**: Emergency step-by-step procedures for operators.
- **[Restart Celery Workers](operations/runbooks/restart-celery.md)**: How to safely restart worker nodes and Celery Beat.
- **[Recover Failed Broadcasts](operations/runbooks/recover-broadcasts.md)**: How to inspect and re-trigger stalled/failed campaign broadcasts.
- **[Rotate Fernet Encryption Keys](operations/runbooks/rotate-fernet-keys.md)**: Procedure for zero-downtime key rotation.
- **[Restore PostgreSQL Database](operations/runbooks/restore-backups.md)**: Restoring database backups and verifying data integrity.
- **[Handle Webhook Outages](operations/runbooks/handle-webhook-outages.md)**: Managing Meta API outages and webhook queue backlogs.
