# Broadcast Scheduler Engine Architecture

The Broadcast Scheduler Engine processes large-scale WhatsApp marketing campaigns with strict Meta Graph API rate-limiting compliance.

---

## Broadcast Processing Flow

```mermaid
flowchart TD
    Campaign["Campaign Created (Status: SCHEDULED)"] --> Beat["Celery Beat Task<br/>(Every 1 Minute)"]
    Beat --> Claim["Claim Due Campaigns<br/>(SQL SELECT FOR UPDATE)"]
    Claim --> Batch["Split Recipients into Batches<br/>(Batch Size: 20)"]
    Batch --> Push["Push Tasks to Celery Redis Queue"]
    Push --> Worker["Celery Worker Node"]
    Worker --> RateLimit{"Token Bucket Check<br/>(< 50 req/sec)"}
    RateLimit -- Allowed --> Send["Execute Meta Graph API POST"]
    RateLimit -- Exceeded --> Delay["Delay & Retry Task"]
    Send --> Success["Update Recipient (Status: SENT)"]
    Send --> Fail["Update Recipient (Status: FAILED)"]
    Success --> CompleteCheck{"All Recipients Processed?"}
    CompleteCheck -- Yes --> Complete["Campaign Status: COMPLETED"]
```

---

## Token Bucket Rate Limiting Algorithm

To respect Meta WhatsApp Tier limits and prevent account blocks, MetaPilot implements a Redis-backed **Token Bucket Algorithm**:

- **Capacity**: 50 tokens (messages) per second per tenant.
- **Refill Rate**: 50 tokens per second.
- **Enforcement**:
  ```python
  if token_bucket.consume(tenant_id, count=1):
      send_whatsapp_message(recipient)
  else:
      task.retry(countdown=1)
  ```

---

## Error Handling & Exponential Retries

- **Transient Failures (HTTP 429, 503)**: Retried automatically up to 3 times with exponential backoff (`SCHEDULER_RETRY_DELAYS = [60, 300, 900]` seconds).
- **Permanent Failures (Invalid phone number, unsubscribed)**: Marked as `FAILED` immediately without retrying.
