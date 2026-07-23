# Webhook Processing System Architecture

The Webhook Processing System ingests real-time events from Meta WhatsApp Cloud API v22.0, including incoming customer messages, delivery receipts, and status changes.

---

## Webhook Processing Lifecycle

```mermaid
flowchart TD
    Meta["Meta WhatsApp Servers"] -->|1. HTTP POST /api/webhooks/whatsapp/| View["MetaWebhookView"]
    View --> SignatureCheck{"2. Verify X-Hub-Signature-256"}
    SignatureCheck -- Invalid --> Reject["3. HTTP 403 Forbidden"]
    SignatureCheck -- Valid --> Verification{"4. Mode: Verification / Event?"}
    Verification -- Verification Challenge --> Challenge["5. Return hub.challenge (HTTP 200)"]
    Verification -- Event Payload --> Process["6. Parse Entry Payload"]
    Process --> Distribute["7. Dispatch to Async Handlers"]
    Distribute --> MessageEvent["Inbound Message Handler"]
    Distribute --> StatusEvent["Status Update Handler (sent, delivered, read)"]
    MessageEvent --> SaveMsg["Save Message to DB & Publish WS Event"]
    StatusEvent --> UpdateStatus["Update Message Status in DB & Publish WS Event"]
    SaveMsg --> Respond["8. Return HTTP 200 OK (< 200ms)"]
```

---

## HMAC SHA-256 Verification

Meta encrypts the HTTP request body using HMAC SHA-256 signed with the tenant's Meta App Secret:

```python
def verify_signature(payload_bytes: bytes, signature_header: str, app_secret: str) -> bool:
    expected_sig = hmac.new(
        app_secret.encode('utf-8'),
        msg=payload_bytes,
        digestmod=hashlib.sha256
    ).hexdigest()
    return hmac.compare_digest(f"sha256={expected_sig}", signature_header)
```

---

## Message Status Tracking Lifecycles

```mermaid
stateDiagram-v2
    [*] --> Sent: Sent to Meta API
    Sent --> Delivered: Webhook status='delivered'
    Delivered --> Read: Webhook status='read'
    Sent --> Failed: Webhook status='failed'
    Delivered --> Failed: Meta Error
    Read --> [*]
    Failed --> [*]
```
