---
name: backend-architect
description: Comprehensive backend architecture patterns: API design, data modeling, database indexing, caching strategies, auth/security, background jobs, and observability.
---

# Backend Architecture Guidelines & Patterns

This skill outlines industry best practices and architectural patterns for designing robust, scalable, and secure backend systems.

## 1. API & Contract Design
- **RESTful Conventions**: Use semantic HTTP methods (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) and explicit HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `429`, `500`).
- **Standardized Error Payload**:
  ```json
  {
    "error": {
      "code": "INVALID_INPUT",
      "message": "Field 'email' must be a valid email address.",
      "details": [{ "field": "email", "issue": "malformed" }]
    }
  }
  ```
- **Pagination**: Prefer cursor-based pagination (`limit`, `starting_after`/`cursor`) over offset-based pagination for large datasets to avoid performance degradation.

## 2. Database & Data Modeling
- **Indexing Strategy**: Ensure primary keys, foreign keys, and fields used in `WHERE`, `JOIN`, and `ORDER BY` clauses are explicitly indexed.
- **Short Transactions**: Keep database transaction boundaries tight to prevent row locking, connection starvation, and deadlocks.
- **Non-Destructive Migrations**: Perform schema evolution incrementally (e.g. add new nullable/default columns first, migrate data asynchronously, then drop legacy columns in a subsequent deployment).

## 3. Caching & Asynchronous Workflows
- **Cache-Aside Pattern**: Query the cache first. On miss, fetch from DB, write to cache with a explicit TTL (Time-To-Live), and return result.
- **Offload Heavy Tasks**: Push time-consuming operations (email sending, image processing, AI inference, report generation) to dedicated background job queues (e.g., BullMQ, Celery, RabbitMQ).

## 4. Security & Defensive Controls
- **Payload Validation**: Validate and sanitize all incoming request parameters and bodies using schema validators (e.g. Zod, Pydantic, Joi).
- **Authentication & RBAC**: Enforce centralized authentication middleware and role/permission checks before executing controller logic.
- **Rate Limiting**: Apply rate-limiting algorithms (sliding window / token bucket) on public endpoints and login paths to mitigate brute-force and DDoS attempts.

## 5. Observability & System Health
- **Structured Logging**: Emit logs in JSON format enriched with request correlation IDs (`trace_id`).
- **Health Probes**: Provide `/healthz` (liveness) and `/readyz` (readiness check including DB and cache connectivity).
- **Graceful Shutdown**: Intercept `SIGTERM`/`SIGINT` signals to stop accepting new requests, finish processing active jobs, drain connection pools, and exit cleanly.
