# Testing Architecture Specification

Comprehensive testing methodology, coverage policies, and performance benchmark targets for MetaPilot.

---

## 1. Testing Pyramid & Methodology

```mermaid
pyramid
    title MetaPilot Testing Pyramid
    End-to-End E2E Tests (Playwright / Cypress) : 10%
    Integration & API Endpoint Tests (Django DRF APITestCase) : 30%
    Unit Tests (Pytest / Django Test) : 60%
```

---

## 2. Test Coverage Policies

- **Minimum Code Coverage**: Target **> 85%** code coverage for backend services and domain models.
- **Mandatory Test Cases**:
  - All multi-tenant boundary checks (`request.tenant` isolation).
  - Cryptographic encryption/decryption roundtrips.
  - Webhook HMAC signature verifications.
  - Role-based authorization matrix (`SUPER_ADMIN` vs `TENANT_USER`).

---

## 3. Performance Benchmark Targets

| Component / Subsystem | Metric Target | SLA Threshold |
| :--- | :--- | :--- |
| **REST API Latency** | p95 < 80ms | p99 < 200ms |
| **WebSocket Delivery** | Message broadcast latency < 50ms | Max latency < 100ms |
| **Broadcast Scheduler** | Token bucket rate limit enforcement: 50 msgs/sec | Zero rate limit violation errors |
| **Meta Webhook Ingestion** | Response time < 150ms | HTTP 200 returned < 200ms |
