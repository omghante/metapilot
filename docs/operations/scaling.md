# Horizontal Scaling Guide

Guide for scaling MetaPilot infrastructure to handle high broadcast volumes and tens of thousands of active WebSockets.

---

## 1. Scaling Strategy Overview

```mermaid
graph TB
    LoadBalancer["Nginx / AWS ALB"]
    Daphne1["Daphne Node 1"]
    Daphne2["Daphne Node 2"]
    Daphne3["Daphne Node 3"]
    RedisCluster["Redis Cluster<br/>(Channel Layer & Queue)"]
    PgPool["PgBouncer Pooler"]
    Postgres[(PostgreSQL Primary)]
    Worker1["Celery Worker Node 1"]
    Worker2["Celery Worker Node 2"]

    LoadBalancer --> Daphne1 & Daphne2 & Daphne3
    Daphne1 & Daphne2 & Daphne3 <--> RedisCluster
    Daphne1 & Daphne2 & Daphne3 --> PgPool
    Worker1 & Worker2 <--> RedisCluster
    Worker1 & Worker2 --> PgPool
    PgPool --> Postgres
```

---

## Scaling Components

1. **Daphne ASGI Nodes**: Scale statelessly behind Nginx / AWS ALB.
2. **PostgreSQL Connection Pooling**: Use **PgBouncer** in `transaction` mode to prevent connection exhaustion.
3. **Redis Cluster**: Distribute Celery queue (DB 0) and Channels layer (DB 1) across dedicated Redis instances.
